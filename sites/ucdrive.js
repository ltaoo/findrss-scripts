import { Result } from "@findrss/core";
import { get } from "@findrss/get";

// get/ucdrive.js

export class UcdriveSite {
  constructor(ctx) { this.ctx = ctx; }
  async get() {
    const ctx = this.ctx;
    try { return Result.Ok(await get.drive(ctx, "ucdrive")); }
    catch (error) { return Result.Err(error, error.code || "UPSTREAM_INVALID_RESPONSE"); }
  }
}
