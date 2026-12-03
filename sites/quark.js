import { Result } from "@findrss/core";
import { get } from "@findrss/get";

// get/quark.js

export class QuarkSite {
  constructor(ctx) { this.ctx = ctx; }
  async get() {
    const ctx = this.ctx;
    try { return Result.Ok(await get.drive(ctx, "quark")); }
    catch (error) { return Result.Err(error, error.code || "UPSTREAM_INVALID_RESPONSE"); }
  }
}
