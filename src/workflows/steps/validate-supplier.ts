import { createStep } from "@medusajs/framework/workflows-sdk";
import { DROPSHIPPING_MODULE } from "../../modules/dropshipping";
import type DropshippingModuleService from "../../modules/dropshipping/service";

export const validateSupplierStepId = "validate-supplier";

// Throws NOT_FOUND when the supplier does not exist.
export const validateSupplierStep = createStep(
  validateSupplierStepId,
  async (id: string, { container }) => {
    const service =
      container.resolve<DropshippingModuleService>(DROPSHIPPING_MODULE);

    await service.retrieveSupplier(id);
  },
);
