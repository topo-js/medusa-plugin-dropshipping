import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk";
import { DROPSHIPPING_MODULE } from "../../modules/dropshipping";
import type DropshippingModuleService from "../../modules/dropshipping/service";
import type { SupplierInventoryInput } from "../types";

export type SyncSupplierVariantsStepInput = {
  supplier_id: string;
  items: SupplierInventoryInput[];
};

export const syncSupplierVariantsStepId = "sync-supplier-variants";

// Updates cost and availability of the supplier's existing offers, matched by
// external_id, and stamps synced_at. Unknown references are returned in
// not_found; they are not created (an offer needs a product variant).
export const syncSupplierVariantsStep = createStep(
  syncSupplierVariantsStepId,
  async (input: SyncSupplierVariantsStepInput, { container }) => {
    const service =
      container.resolve<DropshippingModuleService>(DROPSHIPPING_MODULE);

    const existing = await service.listSupplierVariants(
      {
        supplier_id: input.supplier_id,
        external_id: input.items.map((i) => i.external_id),
      },
      { take: null },
    );

    const byExternalId = new Map(existing.map((v) => [v.external_id, v]));
    const now = new Date();

    const updates = input.items
      .filter((item) => byExternalId.has(item.external_id))
      .map(({ external_id, stocked_quantity: _stock, ...fields }) => ({
        ...fields,
        id: byExternalId.get(external_id)!.id,
        synced_at: now,
      }));

    const supplierVariants = updates.length
      ? await service.updateSupplierVariants(updates)
      : [];

    return new StepResponse(
      {
        supplier_variants: supplierVariants,
        not_found: input.items
          .filter((item) => !byExternalId.has(item.external_id))
          .map((item) => item.external_id),
      },
      existing.map(
        ({ id, cost_amount, currency_code, is_available, synced_at }) => ({
          id,
          cost_amount: cost_amount === null ? null : Number(cost_amount),
          currency_code,
          is_available,
          synced_at,
        }),
      ),
    );
  },
  async (previous, { container }) => {
    if (!previous?.length) {
      return;
    }

    const service =
      container.resolve<DropshippingModuleService>(DROPSHIPPING_MODULE);

    await service.updateSupplierVariants(previous);
  },
);
