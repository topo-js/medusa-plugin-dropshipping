import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk";
import { DROPSHIPPING_MODULE } from "../../modules/dropshipping";
import type DropshippingModuleService from "../../modules/dropshipping/service";
import type { UpsertSupplierCategoryInput } from "../types";

export const upsertSupplierCategoriesStepId = "upsert-supplier-categories";

// Creates or updates supplier categories matched by (supplier, external_id).
// product_category_id is a link, not a field: the workflow sets it.
export const upsertSupplierCategoriesStep = createStep(
  upsertSupplierCategoriesStepId,
  async (input: UpsertSupplierCategoryInput[], { container }) => {
    const service =
      container.resolve<DropshippingModuleService>(DROPSHIPPING_MODULE);

    const existing = await service.listSupplierCategories(
      {
        $or: input.map((c) => ({
          supplier_id: c.supplier_id,
          external_id: c.external_id,
        })),
      },
      { take: null },
    );

    const find = (c: UpsertSupplierCategoryInput) =>
      existing.find(
        (e) =>
          e.supplier_id === c.supplier_id && e.external_id === c.external_id,
      );

    const fields = ({
      product_category_id: _categoryId,
      ...rest
    }: UpsertSupplierCategoryInput) => rest;

    const toCreate = input.filter((c) => !find(c)).map(fields);
    const toUpdate = input
      .filter((c) => find(c))
      .map((c) => ({ ...fields(c), id: find(c)!.id }));

    const created = toCreate.length
      ? await service.createSupplierCategories(toCreate)
      : [];

    const updated = toUpdate.length
      ? await service.updateSupplierCategories(toUpdate)
      : [];

    return new StepResponse([...created, ...updated], {
      created: created.map((c) => c.id),
      previous: existing
        .filter((e) => toUpdate.some((u) => u.id === e.id))
        .map(({ id, name, metadata }) => ({ id, name, metadata })),
    });
  },
  async (compensation, { container }) => {
    if (!compensation) {
      return;
    }

    const service =
      container.resolve<DropshippingModuleService>(DROPSHIPPING_MODULE);

    if (compensation.created.length) {
      await service.deleteSupplierCategories(compensation.created);
    }

    if (compensation.previous.length) {
      await service.updateSupplierCategories(compensation.previous);
    }
  },
);
