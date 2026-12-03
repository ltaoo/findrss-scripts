import { View, Form, Input, For, Modal, ref, computed } from "timeless";
import { create_market_model } from "./script_market.js";

const empty_fields = [];

export function create_market_view_model(data, write_clipboard) {
  const changes = ref(0);
  const model = create_market_model(data.scripts, write_clipboard);
  model.on_change = () => changes.as(value => value + 1);
  return { ...data, model, watch: read => computed(changes, read) };
}

// 原生标签保留既有语义和样式，属性与事件仍由 Timeless 管理。
function element(tag, name, attributes = {}, children = [], events = {}) {
  const view = (tag === "form" ? Form : View)({ attributes: {
    "data-n": name, n: name, ...(tag === "button" ? { type: "button" } : {}), ...attributes,
  }, ...events }, children);
  view.state.tag = tag;
  view.state.svg = ["svg", "path", "rect", "circle"].includes(tag);
  return view;
}

function input(name, attributes, value, onInput) {
  return Input({ attributes: { "data-n": name, n: name, ...attributes }, value, onInput });
}

function icon(name, kind) {
  const paths = {
    copy: [element("rect", "copy-icon-front", { x: 8, y: 8, width: 13, height: 13, rx: 2 }),
      element("path", "copy-icon-back", { d: "M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3" })],
    add: [element("path", "add-example-icon-lines", { d: "M12 5v14M5 12h14" })],
    rss: [element("path", "rss-icon-waves", { d: "M4 4a16 16 0 0 1 16 16M4 11a9 9 0 0 1 9 9" }),
      element("circle", "rss-icon-dot", { cx: 4, cy: 20, r: 1, fill: "currentColor", stroke: "none" })],
    settings: [element("path", "settings-icon-gear", { d: "m9 3-.6 2.3-1.5.9-2.3-.6-3 5.2 1.7 1.7v1.8L1.6 16l3 5.2 2.3-.6 1.5.9L9 24h6l.6-2.5 1.5-.9 2.3.6 3-5.2-1.7-1.7v-1.8l1.7-1.7-3-5.2-2.3.6-1.5-.9L15 3Z", transform: "translate(1 0) scale(.92 .85)" }),
      element("circle", "settings-icon-center", { cx: 12, cy: 11.5, r: 3 })],
  };
  return element("svg", name, { width: kind === "settings" ? 22 : 18, height: kind === "settings" ? 22 : 18,
    viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", "stroke-width": kind === "add" ? 2 : 1.7,
    "stroke-linecap": "round", "stroke-linejoin": "round", "aria-hidden": "true", focusable: "false" }, paths[kind]);
}

function header(vm) {
  const { model, watch } = vm;
  return element("div", "market-toolbar", { class: "toolbar" }, [
    element("h1", "project-brand", { class: "brand" }, [element("img", "project-logo", { src: vm.logo, alt: "", width: 36, height: 36 }), element("span", "project-name", {}, ["FindRSS"])]),
    element("div", "market-navigation", { class: "navigation" }, [
      element("div", "script-tabs", { class: "tabs", role: "tablist", "aria-label": "脚本类型" },
        [["rss", "RSS"], ["hot", "Hot"], ["clip", "Clip"], ["detect", "Detect"], ["get", "Get 提取"]].map(([kind, label]) =>
          element("button", "script-tab", { class: "tab", id: "tab-" + kind, role: "tab", "data-kind": kind,
            "aria-selected": watch(() => String(model.kind === kind)), "aria-controls": "script-panel", tabindex: watch(() => model.kind === kind ? 0 : -1) }, [
            element("span", "script-tab-label", {}, [label]), element("span", "script-tab-count", { class: "kind tab-count" }, [String(model.scripts.filter(script => script.kind === kind).length)]),
          ], { onClick: () => model.select_kind(kind), onKeyDown(event) {
            if (model.move_tab(event.key)) {
              event.preventDefault();
              event.currentTarget.parentElement.querySelector(`[data-kind="${model.kind}"]`).focus();
            }
          } }))),
    ]),
    element("div", "header-actions", { class: "header-actions" }, [
      element("span", "check-time", {}, ["最近巡检：", element("time", "checked-at", { datetime: vm.checked_at || "" }, [vm.checked])]),
      element("button", "open-settings", { class: "copy-icon settings-button", "aria-label": "设置", title: "设置" }, [icon("settings-icon", "settings")], { onClick: () => model.open_settings() }),
    ]),
  ]);
}

function card(vm, script, visible) {
  const { model, watch } = vm;
  const status = watch(() => model.script_status(script));
  return element("article", "script-card", { class: "card", id: script.id, "aria-labelledby": script.id + "-title", hidden: computed(visible, ids => !ids.includes(script.id)) }, [
    element("div", "script-card-body", { class: "card-body" }, [
      element("div", "script-heading", { class: "script-heading" }, [
        element("div", "script-icon-container", { class: "icon" }, [script.icon_data_url
          ? element("img", "script-icon", { class: "script-icon", src: script.icon_data_url, alt: "", width: 32, height: 32 })
          : element("span", "script-icon-fallback", { class: "icon-fallback", "aria-hidden": "true" }, [script.title.slice(0, 1)])]),
        element("div", "script-identity", { class: "script-identity" }, [
          element("h2", "script-title", { id: script.id + "-title" }, [script.title]),
          element("span", "script-version", { class: "script-version", "aria-label": "版本：" + script.version }, ["v" + script.version]),
        ]),
        element("div", "script-status-stack", { class: "script-status-stack" }, [
          element("button", "inspect-script", { class: computed(status, value => "inspection-trigger status " + (value.failed ? "failed" : value.passed === value.total && value.total ? "passed" : "unknown")),
            "data-script": script.id, "aria-label": script.title + " 巡检结果与产物" }, [computed(status, value => `实例 ${value.passed}/${value.total} 成功`)], { onClick: () => model.inspect(script.id) }),
        ]),
      ]),
      element("div", "script-metadata", { class: "metadata" }, [
        element("a", "script-raw-link", { class: "raw-link", href: script.raw_url }, [script.file]),
        element("button", "copy-raw-url", { class: "copy-icon", "data-script": script.id, "aria-label": "复制 Raw 地址：" + script.file,
          title: "复制 Raw 地址", disabled: watch(() => model.copying) }, [icon("copy-icon", "copy")], { onClick: () => model.copy(script.id) }),
      ]),
    ]),
  ]);
}

function example_card(vm, route, example) {
  const { model, watch } = vm;
  const name = example.deletable ? watch(() => model.route_examples(route.key).find(value => value.id === example.id)?.name || "") : example.name;
  return element("article", "script-example", { class: "script-example", "data-example": example.id }, [
    element("div", "example-heading", { class: "example-heading" }, [
      element("button", "open-example", { class: "example-name", title: name, disabled: route.configurable === false }, [name], { onClick: () => model.open_request(route.key, example.id) }),
      ...(example.artifact ? [element("a", "artifact-link", { class: "copy-icon artifact-icon", href: example.artifact.url, target: "_blank", rel: "noopener noreferrer",
        "aria-label": "查看产物", title: "查看产物" }, [icon("artifact-rss-icon", "rss")])] : []),
      ...(example.deletable ? [element("button", "delete-example", { class: "copy-icon", title: "删除实例", "aria-label": computed(name, value => "删除实例：" + value) }, ["×"], { onClick(event) {
        const add = event.currentTarget.closest('table').querySelector('[data-n="configure-route"]');
        if (model.delete_example(route.key, example.id)) add.focus();
      } })] : []),
    ]),
  ]);
}

function inspection_results(vm, script) {
  const { model, watch } = vm;
  return element("section", "inspection-results", { "data-script": script.id, hidden: watch(() => model.inspection?.id !== script.id) }, script.inspection_rows.length ? [
    element("div", "table-scroll-container", { class: "table-scroll", role: "region", "aria-label": script.title + " 巡检详情", tabindex: 0 }, [
      element("table", "results-table", {}, [
        element("thead", "results-head", {}, [element("tr", "column-headings", {}, [
          ["title", "标题"], ["route", "路由"], ["output", "实例 / 产物"], ["status", "结果"],
        ].map(([name, title]) => element("th", name + "-heading", { scope: "col" }, name === "output" ? [
          element("div", "output-column-header", { class: "output-column-header" }, [
            element("span", "output-column-label", {}, [title]),
            element("button", "configure-route", { class: "copy-icon add-example", "data-script": script.id,
              disabled: script.inspection_rows.every(row => row.request.configurable === false), "aria-label": "添加实例：" + script.title,
              title: "添加实例" }, [icon("add-example-icon", "add")], { onClick: () => model.add_example(script.id) }),
          ]),
        ] : [title])))]),
        ...script.inspection_rows.map(row => element("tbody", "results-rows", {}, [
          For({ each: watch(() => model.route_examples(row.request.key)), key: "id", render: example => {
            const first = example.id === row.request.examples[0]?.id;
            const rowspan = first ? watch(() => model.route_examples(row.request.key).length) : undefined;
            return element("tr", "example-result", {}, [
              ...(first ? [
                element("th", "route-title", { scope: "rowgroup", rowspan }, [row.request.name || row.path]),
                element("td", "route-identity", { rowspan }, [
                  element("code", "route-path", {}, [row.path]),
                  ...row.request.fields.filter(field => field.in === "query").map(field =>
                    element("div", "route-query-parameter", { class: "route-query-parameter" }, [
                      element("code", "route-query-name", {}, ["?" + field.name]),
                      element("span", "route-query-description", {}, [field.description]),
                    ])),
                ]),
              ] : []),
              element("td", "route-output", {}, [example_card(vm, row.request, example)]),
              element("td", "example-status", {}, [
                element(example.detail ? "a" : "span", example.detail ? "detail-link" : "status-label", {
                  class: "status " + (example.ok === null ? "unknown" : example.ok ? "passed" : "failed"),
                  ...(example.detail ? { href: example.detail.url, target: "_blank", rel: "noopener noreferrer", title: "查看详情",
                    "aria-label": (example.ok ? "成功" : "失败") + "，查看详情" } : {}),
                }, [example.ok === null ? "未巡检" : example.ok ? "成功" : "失败"]),
                ...(example.reason ? [element("p", "output-reason", { class: "output-reason" }, [example.reason])] : []),
              ]),
            ]);
          } }),
        ])),
      ]),
    ]),
  ] : [element("p", "empty-inspection", {}, ["暂无巡检结果。"])]);
}

function feedback(vm, target) {
  return element("p", target === "page" ? "copy-feedback" : target + "-copy-feedback", {
    class: "feedback", role: "status", "aria-live": "polite", hidden: vm.watch(() => vm.model.feedback_target !== target),
  }, [vm.watch(() => vm.model.message)]);
}

function dialog(vm, name, class_name, title, open, close, children) {
  return Modal({ attributes: { "data-n": name + "-dialog", n: name + "-dialog", class: class_name, "aria-labelledby": name + "-title" }, open, onClose: close }, [
    element("div", name === "inspection" ? "inspection-header" : name + "-header", { class: "inspection-header" }, [
      element("h2", name + "-title", { class: "inspection-title", id: name + "-title" }, [title]),
      element("div", name + "-header-actions", { class: "dialog-actions" }, [
        ...(name === "request" ? [element("button", "request-settings", { class: "button" }, ["设置 baseURL / token"], { onClick: () => vm.model.open_settings() })] : []),
        element("button", "close-" + name, { class: "button" }, ["关闭"], { onClick: close }),
      ]),
    ]), ...children, feedback(vm, name),
  ]);
}

function request_dialog(vm) {
  const { model, watch } = vm;
  const output = watch(() => model.request_output);
  return dialog(vm, "request", "", watch(() => (model.example_id ? "编辑实例" : "添加实例") + (model.request ? " · " + model.request.path : "")),
    watch(() => Boolean(model.request)), () => model.close_request(), [
      element("form", "request-form", { novalidate: true }, [
        element("fieldset", "example-route-selector", { class: "route-selector", hidden: watch(() => model.request_routes.length < 2 || Boolean(model.example_id)) }, [
          element("legend", "example-route-label", { class: "form-label" }, ["路由"]),
          For({ each: watch(() => model.request_routes), key: "key", render: route => element("button", "select-example-route", {
            class: "button route-choice", "aria-pressed": watch(() => String(model.request?.key === route.key)),
          }, [route.name, element("code", "example-route-path", {}, [route.path])], { onClick: () => model.open_request(route.key) }) }),
        ]),
        element("label", "example-name-field", { class: "form-field", for: "example-name" }, [
          element("span", "example-name-label", { class: "form-label" }, ["实例名称"]),
          input("example-name-input", { class: "form-input", id: "example-name", autocomplete: "off" }, watch(() => model.example_name), event => model.set_example_name(event.target.value)),
        ]),
        element("div", "request-fields", { class: "request-fields" }, [For({ each: watch(() => model.request?.fields || empty_fields), render: (field, index) =>
          element("label", "route-parameter-field", { class: "form-field", for: computed(index, value => "route-parameter-" + value) }, [
            element("span", "route-parameter-label", { class: "form-label" }, [field.name + (field.required ? " *" : "")]),
            input("route-parameter-input", { class: "form-input", id: computed(index, value => "route-parameter-" + value), "data-parameter": field.name,
              required: field.required, autocomplete: "off" }, watch(() => model.route_values[field.name] || ""), event => model.set_route_value(field.name, event.target.value)),
          ]) })]),
        element("div", "request-actions", { class: "form-actions" }, [
          element("button", "save-request", { class: "button", type: "submit" }, [watch(() => model.example_id ? "保存修改" : "保存实例")]),
          element("span", "request-status", { class: "form-status", role: "status" }, [watch(() => model.request_status || (model.request ? model.request_output.error : ""))]),
        ]),
      ], { onSubmit(event) { event.preventDefault(); model.save_request(); } }),
      ...[["url", "GET URL", "复制 URL"], ["rss_url", "RSS URL", "复制 RSS URL"], ["curl", "POST curl", "复制 curl"]].map(([kind, title, copy_label]) =>
        element("section", "request-" + kind + "-section", { class: "request-output", hidden: computed(output, value => kind === "rss_url" && !value.rss_url) }, [
          element("h3", "request-" + kind + "-title", {}, [title]),
          element("pre", "request-" + kind, { class: "command" }, [computed(output, value => value[kind])]),
          element("div", "request-" + kind + "-actions", { class: "form-actions" }, [
            element("button", "copy-request-" + kind, { class: "button", "data-request-copy": kind, disabled: watch(() => model.copying || !model.request_output[kind]) }, [copy_label], { onClick: () => model.copy_request(kind) }),
            ...(kind === "url" ? [element("button", "copy-request-debug-url", { class: "button", "data-request-copy": "debug_url", disabled: watch(() => model.copying || !model.request_output.debug_url) }, ["复制 Debug 链接"], { onClick: () => model.copy_request("debug_url") })] : []),
            ...(kind === "url" ? [element("a", "open-request-url", { target: "_blank", rel: "noopener noreferrer", href: computed(output, value => value.url || undefined), hidden: computed(output, value => !value.url) }, ["打开 URL"])] : []),
          ]),
        ])),
    ]);
}

function settings_dialog(vm) {
  const { model, watch } = vm;
  return dialog(vm, "settings", "settings-dialog", "设置", watch(() => model.settings_open), () => model.close_settings(), [
    element("form", "settings-form", { novalidate: true }, [
      ...[["baseURL", "base-url", "url"], ["token", "token", "password"]].map(([key, name, type]) =>
        element("label", "settings-" + name + "-field", { class: "form-field", for: "settings-" + name }, [
          element("span", "settings-" + name + "-label", { class: "form-label" }, [key]),
          input("settings-" + name, { class: "form-input", id: "settings-" + name, type,
            ...(key === "baseURL" ? { placeholder: "http://localhost:8801", autocomplete: "url", required: true } : { autocomplete: "off", spellcheck: "false" }) },
          watch(() => model.settings_draft[key]), event => model.set_setting(key, event.target.value)),
        ])),
      element("p", "settings-storage-help", { class: "form-help" }, ["设置与路由参数仅保存在当前浏览器。"]),
      element("p", "settings-error", { class: "form-status", role: "alert" }, [watch(() => model.settings_error)]),
      element("div", "settings-actions", { class: "form-actions" }, [element("button", "save-settings", { class: "button", type: "submit" }, ["保存设置"])]),
    ], { onSubmit(event) { event.preventDefault(); model.save_settings(); } }),
  ]);
}

export function MarketPage(vm) {
  const { model, watch } = vm;
  const visible = watch(() => model.visible_ids);
  return element("div", "market-app", {}, [
    element("a", "skip-to-scripts", { class: "skip", href: "#scripts" }, ["跳转到脚本列表"]),
    element("div", "market-page", { class: "page" }, [
      header(vm),
      element("section", "market-search", { class: "search-area", "aria-label": "搜索脚本" }, [
        input("script-search", { class: "search", id: "script-search", type: "search", "aria-label": "搜索脚本", placeholder: "搜索名称、文件路径、类型或路由，例如 GitHub、热榜、rss", autocomplete: "off", "aria-controls": "scripts" }, watch(() => model.query), event => model.search(event.target.value)),
      ]),
      element("main", "script-catalog", { id: "scripts" }, [
        element("div", "script-panel", { id: "script-panel", role: "tabpanel", "aria-labelledby": watch(() => "tab-" + model.kind), tabindex: 0 }, [
          ...model.groups.map(group => {
            const state = watch(() => model.group_state(group.id));
            return element("section", "source-group", { class: "source-group", "data-group": group.id,
              "aria-labelledby": "group-heading-" + group.id, hidden: computed(state, value => value.hidden) }, [
              element("h2", "source-group-heading", { class: "group-heading", id: "group-heading-" + group.id }, [
                element("span", "source-group-chevron", { class: computed(state, value => "group-chevron" + (value.expanded ? " expanded" : "")), "aria-hidden": "true" }, ["›"]),
                element("button", "toggle-source-group", { class: "group-toggle", "aria-controls": "group-scripts-" + group.id,
                  "aria-expanded": computed(state, value => String(value.expanded)) }, [
                  element("span", "source-group-title", {}, [group.title]),
                ], { onClick: () => model.toggle_group(group.id) }),
                element("span", "source-group-count", { class: "kind" }, [computed(state, value => String(value.count))]),
              ]),
              element("div", "script-list", { class: "catalog", id: "group-scripts-" + group.id,
                hidden: computed(state, value => !value.expanded) }, group.scripts.map(script => card(vm, script, visible))),
            ]);
          }),
          element("p", "empty-search", { class: "empty-state", hidden: computed(visible, ids => ids.length > 0) }, ["当前分类没有匹配的脚本，请切换分类、尝试其他关键词或清空搜索。"]),
        ]),
      ]),
      feedback(vm, "page"),
    ]),
    dialog(vm, "inspection", "inspection-dialog", watch(() => model.inspection ? model.inspection.title + " · 巡检结果" : "巡检结果"),
      watch(() => Boolean(model.inspection)), () => model.close_inspection(), [
        element("p", "inspection-status", { class: "form-status", role: "alert" }, [watch(() => model.inspection_status)]),
        ...model.scripts.map(script => inspection_results(vm, script)),
      ]),
    request_dialog(vm), settings_dialog(vm),
  ]);
}
