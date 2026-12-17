import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk";
import { MedusaError } from "@medusajs/framework/utils";
import { DROPSHIPPING_MODULE } from "../../modules/dropshipping";
import type DropshippingModuleService from "../../modules/dropshipping/service";
import type { UpdateSupplierInput } from "../types";

export const updateSuppliersStepId = "update-suppliers";

export const updateSuppliersStep = createStep(
  updateSuppliersStepId,
  async (input: UpdateSupplierInput[], { container }) => {
    const service =
      container.resolve<DropshippingModuleService>(DROPSHIPPING_MODULE);

    const ids = input.map((supplier) => supplier.id);
    const previous = await service.listSuppliers({ id: ids });
    const missing = ids.filter((id) => !previous.some((s) => s.id === id));

    if (missing.length) {
      throw new MedusaError(
        MedusaError.Types.NOT_FOUND,
        `Supplier with id: ${missing.join(", ")} was not found`,
      );
    }

    const suppliers = await service.updateSuppliers(input);

    return new StepResponse(suppliers, previous);
  },
  async (previous, { container }) => {
    if (!previous?.length) {
      return;
    }

    const service =
      container.resolve<DropshippingModuleService>(DROPSHIPPING_MODULE);

    await service.updateSuppliers(
      previous.map(({ id, name, handle, email, is_active, metadata }) => ({
        id,
        name,
        handle,
        email,
        is_active,
        metadata,
      })),
    );
  },
);
