import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk";
import { DROPSHIPPING_MODULE } from "../../modules/dropshipping";
import type DropshippingModuleService from "../../modules/dropshipping/service";
import type { UpsertSupplierVariantInput } from "../types";

export type UpsertSupplierVariantsStepInput = {
  supplier_id: string;
  supplier_variants: UpsertSupplierVariantInput[];
  synced_at?: Date;
};

export const upsertSupplierVariantsStepId = "upsert-supplier-variants";

// Creates or updates offers matched by (supplier, external_id). variant_id is
// a link, not a field: the workflow sets it.
export const upsertSupplierVariantsStep = createStep(
  upsertSupplierVariantsStepId,
  async (input: UpsertSupplierVariantsStepInput, { container }) => {
    const service =
      container.resolve<DropshippingModuleService>(DROPSHIPPING_MODULE);

    const externalIds = input.supplier_variants.map((v) => v.external_id);
    const existing = await service.listSupplierVariants({
      supplier_id: input.supplier_id,
      external_id: externalIds,
    });

    const byExternalId = new Map(existing.map((v) => [v.external_id, v]));
    const fields = (v: UpsertSupplierVariantInput) => {
      const { variant_id: _variantId, ...rest } = v;

      return input.synced_at ? { ...rest, synced_at: input.synced_at } : rest;
    };

    const toCreate = input.supplier_variants
      .filter((v) => !byExternalId.has(v.external_id))
      .map((v) => ({ ...fields(v), supplier_id: input.supplier_id }));

    const toUpdate = input.supplier_variants
      .filter((v) => byExternalId.has(v.external_id))
      .map((v) => ({ ...fields(v), id: byExternalId.get(v.external_id)!.id }));

    const created = toCreate.length
      ? await service.createSupplierVariants(toCreate)
      : [];

    const updated = toUpdate.length
      ? await service.updateSupplierVariants(toUpdate)
      : [];

    return new StepResponse([...created, ...updated], {
      created: created.map((v) => v.id),
      previous: existing
        .filter((v) => toUpdate.some((u) => u.id === v.id))
        .map(
          ({
            id,
            cost_amount,
            currency_code,
            is_available,
            synced_at,
            metadata,
          }) => ({
            id,
            cost_amount: cost_amount === null ? null : Number(cost_amount),
            currency_code,
            is_available,
            synced_at,
            metadata,
          }),
        ),
    });
  },
  async (compensation, { container }) => {
    if (!compensation) {
      return;
    }

    const service =
      container.resolve<DropshippingModuleService>(DROPSHIPPING_MODULE);

    if (compensation.created.length) {
      await service.deleteSupplierVariants(compensation.created);
    }

    if (compensation.previous.length) {
      await service.updateSupplierVariants(compensation.previous);
    }
  },
);
