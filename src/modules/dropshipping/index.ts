import { Module } from "@medusajs/framework/utils";
import DropshippingModuleService from "./service";

export const DROPSHIPPING_MODULE = "dropshipping";

export default Module(DROPSHIPPING_MODULE, {
  service: DropshippingModuleService,
});

export * from "./types";
