import {
  createHook,
  createWorkflow,
  transform,
  when,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk";
import type { AdditionalData, LinkDefinition } from "@medusajs/framework/types";
import { Modules } from "@medusajs/framework/utils";
import {
  createRemoteLinkStep,
  dismissRemoteLinkStep,
  useQueryGraphStep,
} from "@medusajs/medusa/core-flows";
import { DROPSHIPPING_MODULE } from "../modules/dropshipping";
import { upsertSupplierCategoriesStep } from "./steps/upsert-supplier-categories";
import type { UpsertSupplierCategoryInput } from "./types";

export type UpsertSupplierCategoriesWorkflowInput = {
  supplier_categories: UpsertSupplierCategoryInput[];
} & AdditionalData;

export const upsertSupplierCategoriesWorkflowId = "upsert-supplier-categories";

// Maps categories of the suppliers' catalogs to product categories, so an
// import can place each product: query supplier_category with
// "product_category.*" by (supplier_id, external_id).
export const upsertSupplierCategoriesWorkflow = createWorkflow(
  upsertSupplierCategoriesWorkflowId,
  (input: UpsertSupplierCategoriesWorkflowInput) => {
    const supplierIds = transform(input, ({ supplier_categories }) => [
      ...new Set(supplier_categories.map((c) => c.supplier_id)),
    ]);

    useQueryGraphStep({
      entity: "supplier",
      fields: ["id"],
      filters: { id: supplierIds },
      options: { throwIfKeyNotFound: true },
    }).config({ name: "validate-suppliers" });

    const categoryIds = transform(input, ({ supplier_categories }) => [
      ...new Set(
        supplier_categories
          .map((c) => c.product_category_id)
          .filter((id): id is string => !!id),
      ),
    ]);

    when({ categoryIds }, ({ categoryIds }) => categoryIds.length > 0).then(
      () => {
        useQueryGraphStep({
          entity: "product_category",
          fields: ["id"],
          filters: { id: categoryIds },
          options: { throwIfKeyNotFound: true },
        }).config({ name: "validate-product-categories" });
      },
    );

    const supplierCategories = upsertSupplierCategoriesStep(
      input.supplier_categories,
    );

    // The product category each one maps to now. Queried through the supplier
    // category, not the link's entry point: importing the link here would
    // define it twice when a project imports this workflow.
    const { data: existingLinks } = useQueryGraphStep({
      entity: "supplier_category",
      fields: ["id", "product_category.id"],
      filters: {
        id: transform(supplierCategories, (categories) =>
          categories.map((c) => c.id),
        ),
      },
    }).config({ name: "get-supplier-category-links" });

    const links = transform(
      { input, supplierCategories, existingLinks },
      ({ input, supplierCategories, existingLinks }) => {
        const link = (
          categoryId: string,
          supplierCategoryId: string,
        ): LinkDefinition => ({
          [Modules.PRODUCT]: { product_category_id: categoryId },
          [DROPSHIPPING_MODULE]: { supplier_category_id: supplierCategoryId },
        });

        const dismiss: LinkDefinition[] = [];
        const create: LinkDefinition[] = [];

        for (const item of input.supplier_categories) {
          if (item.product_category_id === undefined) {
            continue;
          }

          const category = supplierCategories.find(
            (c) =>
              c.supplier_id === item.supplier_id &&
              c.external_id === item.external_id,
          );

          if (!category) {
            continue;
          }

          const current = existingLinks.find((l) => l.id === category.id)
            ?.product_category?.id as string | undefined;

          if (current === item.product_category_id) {
            continue;
          }

          if (current) {
            dismiss.push(link(current, category.id));
          }

          if (item.product_category_id) {
            create.push(link(item.product_category_id, category.id));
          }
        }

        return { dismiss, create };
      },
    );

    dismissRemoteLinkStep(links.dismiss);
    createRemoteLinkStep(links.create);

    const supplierCategoriesUpserted = createHook(
      "supplierCategoriesUpserted",
      {
        supplier_categories: supplierCategories,
        additional_data: input.additional_data,
      },
    );

    return new WorkflowResponse(supplierCategories, {
      hooks: [supplierCategoriesUpserted],
    });
  },
);
