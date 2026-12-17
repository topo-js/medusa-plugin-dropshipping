import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk";
import { DROPSHIPPING_MODULE } from "../../modules/dropshipping";
import type DropshippingModuleService from "../../modules/dropshipping/service";

export const deleteSuppliersStepId = "delete-suppliers";

// Soft delete (with their offers and categories): the handle is free again,
// and compensation can restore them. Their supplier orders are kept.
export const deleteSuppliersStep = createStep(
  deleteSuppliersStepId,
  async (ids: string[], { container }) => {
    const service =
      container.resolve<DropshippingModuleService>(DROPSHIPPING_MODULE);

    await service.softDeleteSuppliers(ids);

    return new StepResponse(ids, ids);
  },
  async (ids, { container }) => {
    if (!ids?.length) {
      return;
    }

    const service =
      container.resolve<DropshippingModuleService>(DROPSHIPPING_MODULE);

    await service.restoreSuppliers(ids);
  },
);
