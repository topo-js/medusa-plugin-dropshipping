import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk";
import { MedusaError } from "@medusajs/framework/utils";
import { DROPSHIPPING_MODULE } from "../../modules/dropshipping";
import type DropshippingModuleService from "../../modules/dropshipping/service";

export type UpdateSupplierOrdersStepInput = {
  id: string;
  status?: "pending" | "sent" | "confirmed" | "shipped" | "failed" | "canceled";
  external_id?: string | null;
  tracking_number?: string | null;
  tracking_url?: string | null;
  fulfillment_id?: string | null;
  shipped_at?: Date | null;
  metadata?: Record<string, unknown> | null;
}[];

export const updateSupplierOrdersStepId = "update-supplier-orders";

export const updateSupplierOrdersStep = createStep(
  updateSupplierOrdersStepId,
  async (input: UpdateSupplierOrdersStepInput, { container }) => {
    const service =
      container.resolve<DropshippingModuleService>(DROPSHIPPING_MODULE);

    const ids = input.map((o) => o.id);
    const previous = await service.listSupplierOrders({ id: ids });
    const missing = ids.filter((id) => !previous.some((o) => o.id === id));

    if (missing.length) {
      throw new MedusaError(
        MedusaError.Types.NOT_FOUND,
        `Supplier order with id: ${missing.join(", ")} was not found`,
      );
    }

    const supplierOrders = await service.updateSupplierOrders(input);

    return new StepResponse(supplierOrders, previous);
  },
  async (previous, { container }) => {
    if (!previous?.length) {
      return;
    }

    const service =
      container.resolve<DropshippingModuleService>(DROPSHIPPING_MODULE);

    await service.updateSupplierOrders(
      previous.map(
        ({
          id,
          status,
          external_id,
          tracking_number,
          tracking_url,
          fulfillment_id,
          shipped_at,
          metadata,
        }) => ({
          id,
          status,
          external_id,
          tracking_number,
          tracking_url,
          fulfillment_id,
          shipped_at,
          metadata,
        }),
      ),
    );
  },
);
