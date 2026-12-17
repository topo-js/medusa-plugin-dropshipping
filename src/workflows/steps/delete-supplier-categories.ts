import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk";
import { DROPSHIPPING_MODULE } from "../../modules/dropshipping";
import type DropshippingModuleService from "../../modules/dropshipping/service";

export const deleteSupplierCategoriesStepId = "delete-supplier-categories";

export const deleteSupplierCategoriesStep = createStep(
  deleteSupplierCategoriesStepId,
  async (ids: string[], { container }) => {
    const service =
      container.resolve<DropshippingModuleService>(DROPSHIPPING_MODULE);

    await service.softDeleteSupplierCategories(ids);

    return new StepResponse(ids, ids);
  },
  async (ids, { container }) => {
    if (!ids?.length) {
      return;
    }

    const service =
      container.resolve<DropshippingModuleService>(DROPSHIPPING_MODULE);

    await service.restoreSupplierCategories(ids);
  },
);
