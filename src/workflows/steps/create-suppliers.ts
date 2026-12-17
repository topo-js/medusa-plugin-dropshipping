import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk";
import { DROPSHIPPING_MODULE } from "../../modules/dropshipping";
import type DropshippingModuleService from "../../modules/dropshipping/service";

export type CreateSuppliersStepInput = {
  name: string;
  handle: string;
  email?: string | null;
  is_active?: boolean;
  metadata?: Record<string, unknown> | null;
}[];

export const createSuppliersStepId = "create-suppliers";

export const createSuppliersStep = createStep(
  createSuppliersStepId,
  async (input: CreateSuppliersStepInput, { container }) => {
    const service =
      container.resolve<DropshippingModuleService>(DROPSHIPPING_MODULE);

    const suppliers = await service.createSuppliers(input);

    return new StepResponse(
      suppliers,
      suppliers.map((supplier) => supplier.id),
    );
  },
  async (ids, { container }) => {
    if (!ids?.length) {
      return;
    }

    const service =
      container.resolve<DropshippingModuleService>(DROPSHIPPING_MODULE);

    await service.deleteSuppliers(ids);
  },
);
