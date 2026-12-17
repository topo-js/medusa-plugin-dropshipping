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
import { upsertSupplierVariantsStep } from "./steps/upsert-supplier-variants";
import { validateSupplierStep } from "./steps/validate-supplier";
import type { UpsertSupplierVariantInput } from "./types";

export type UpsertSupplierVariantsWorkflowInput = {
  supplier_id: string;
  supplier_variants: UpsertSupplierVariantInput[];
} & AdditionalData;

export const upsertSupplierVariantsWorkflowId = "upsert-supplier-variants";

// Creates or updates a supplier's offers by external_id and links each one to
// its product variant. Imports call it with the whole catalog page by page.
export const upsertSupplierVariantsWorkflow = createWorkflow(
  upsertSupplierVariantsWorkflowId,
  (input: UpsertSupplierVariantsWorkflowInput) => {
    validateSupplierStep(input.supplier_id);

    const variantIds = transform(input, ({ supplier_variants }) => [
      ...new Set(
        supplier_variants
          .map((v) => v.variant_id)
          .filter((id): id is string => !!id),
      ),
    ]);

    when({ variantIds }, ({ variantIds }) => variantIds.length > 0).then(() => {
      useQueryGraphStep({
        entity: "product_variant",
        fields: ["id"],
        filters: { id: variantIds },
        options: { throwIfKeyNotFound: true },
      }).config({ name: "validate-product-variants" });
    });

    const supplierVariants = upsertSupplierVariantsStep({
      supplier_id: input.supplier_id,
      supplier_variants: input.supplier_variants,
    });

    const supplierVariantIds = transform(supplierVariants, (variants) =>
      variants.map((v) => v.id),
    );

    // The variant each offer is linked to now, to replace one that changed.
    // Queried through the offer, not the link's entry point: importing the
    // link here would define it twice when a project imports this workflow.
    const { data: existingLinks } = useQueryGraphStep({
      entity: "supplier_variant",
      fields: ["id", "product_variant.id"],
      filters: { id: supplierVariantIds },
    }).config({ name: "get-supplier-variant-links" });

    const links = transform(
      { input, supplierVariants, existingLinks },
      ({ input, supplierVariants, existingLinks }) => {
        const link = (
          variantId: string,
          supplierVariantId: string,
        ): LinkDefinition => ({
          [Modules.PRODUCT]: { product_variant_id: variantId },
          [DROPSHIPPING_MODULE]: { supplier_variant_id: supplierVariantId },
        });

        const dismiss: LinkDefinition[] = [];
        const create: LinkDefinition[] = [];

        for (const item of input.supplier_variants) {
          const offer = supplierVariants.find(
            (v) => v.external_id === item.external_id,
          );

          if (!offer || !item.variant_id) {
            continue;
          }

          const current = existingLinks.find((l) => l.id === offer.id)
            ?.product_variant?.id as string | undefined;

          if (current === item.variant_id) {
            continue;
          }

          if (current) {
            dismiss.push(link(current, offer.id));
          }

          create.push(link(item.variant_id, offer.id));
        }

        return { dismiss, create };
      },
    );

    dismissRemoteLinkStep(links.dismiss);
    createRemoteLinkStep(links.create);

    const supplierVariantsUpserted = createHook("supplierVariantsUpserted", {
      supplier_variants: supplierVariants,
      additional_data: input.additional_data,
    });

    return new WorkflowResponse(supplierVariants, {
      hooks: [supplierVariantsUpserted],
    });
  },
);
