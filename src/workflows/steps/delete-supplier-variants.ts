import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk";
import { DROPSHIPPING_MODULE } from "../../modules/dropshipping";
import type DropshippingModuleService from "../../modules/dropshipping/service";

export const deleteSupplierVariantsStepId = "delete-supplier-variants";

export const deleteSupplierVariantsStep = createStep(
  deleteSupplierVariantsStepId,
  async (ids: string[], { container }) => {
    const service =
      container.resolve<DropshippingModuleService>(DROPSHIPPING_MODULE);

    await service.softDeleteSupplierVariants(ids);

    return new StepResponse(ids, ids);
  },
  async (ids, { container }) => {
    if (!ids?.length) {
      return;
    }

    const service =
      container.resolve<DropshippingModuleService>(DROPSHIPPING_MODULE);

    await service.restoreSupplierVariants(ids);
  },
);
