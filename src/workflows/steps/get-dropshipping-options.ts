import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk";
import { DROPSHIPPING_MODULE } from "../../modules/dropshipping";
import type DropshippingModuleService from "../../modules/dropshipping/service";

export const getDropshippingOptionsStepId = "get-dropshipping-options";

// The plugin options (medusa-config.ts), with their defaults.
export const getDropshippingOptionsStep = createStep(
  getDropshippingOptionsStepId,
  async (_: void, { container }) => {
    const service =
      container.resolve<DropshippingModuleService>(DROPSHIPPING_MODULE);

    return new StepResponse(await service.getOptions());
  },
);
