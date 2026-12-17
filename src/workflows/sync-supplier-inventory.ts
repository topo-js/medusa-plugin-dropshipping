import {
  createHook,
  createWorkflow,
  transform,
  when,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk";
import type { AdditionalData } from "@medusajs/framework/types";
import {
  createInventoryLevelsWorkflow,
  updateInventoryLevelsWorkflow,
  useQueryGraphStep,
} from "@medusajs/medusa/core-flows";
import { getSupplierStockLocationStep } from "./steps/get-supplier-stock-location";
import { syncSupplierVariantsStep } from "./steps/sync-supplier-variants";
import { buildInventoryLevelChanges } from "./utils/build-inventory-level-changes";
import type { SupplierInventoryInput } from "./types";

export type SyncSupplierInventoryWorkflowInput = {
  supplier_id: string;
  items: SupplierInventoryInput[];
} & AdditionalData;

export const syncSupplierInventoryWorkflowId = "sync-supplier-inventory";

// Applies a supplier feed: cost and availability on the offers, and stock as
// inventory levels at the supplier's stock location. Call it from a scheduled
// job with the supplier's latest stock, in pages of a few hundred items.
export const syncSupplierInventoryWorkflow = createWorkflow(
  syncSupplierInventoryWorkflowId,
  (input: SyncSupplierInventoryWorkflowInput) => {
    const { data: suppliers } = useQueryGraphStep({
      entity: "supplier",
      fields: ["id", "stock_location.id"],
      filters: { id: input.supplier_id },
      options: { throwIfKeyNotFound: true },
    }).config({ name: "get-supplier" });

    const locationId = getSupplierStockLocationStep(suppliers);

    const synced = syncSupplierVariantsStep({
      supplier_id: input.supplier_id,
      items: input.items,
    });

    const supplierVariantIds = transform(synced, ({ supplier_variants }) =>
      supplier_variants.map((v) => v.id),
    );

    const { data: offers } = useQueryGraphStep({
      entity: "supplier_variant",
      fields: [
        "id",
        "external_id",
        "product_variant.inventory_items.inventory_item_id",
      ],
      filters: { id: supplierVariantIds },
    }).config({ name: "get-supplier-variant-inventory" });

    const inventoryItemIds = transform(offers, (offers) =>
      offers.flatMap(
        (offer) =>
          offer.product_variant?.inventory_items?.map(
            (i) => i?.inventory_item_id as string,
          ) ?? [],
      ),
    );

    const { data: levels } = useQueryGraphStep({
      entity: "inventory_level",
      fields: ["inventory_item_id"],
      filters: { location_id: locationId, inventory_item_id: inventoryItemIds },
    }).config({ name: "get-inventory-levels" });

    const changes = transform(
      { input, offers, levels, locationId },
      ({ input, offers, levels, locationId }) =>
        buildInventoryLevelChanges({
          location_id: locationId,
          existing_inventory_item_ids: levels.map(
            (l) => l.inventory_item_id as string,
          ),
          offers: offers.map((offer) => {
            const item = input.items.find(
              (i) => i.external_id === offer.external_id,
            );

            return {
              inventory_item_ids:
                offer.product_variant?.inventory_items?.map(
                  (i) => i?.inventory_item_id as string,
                ) ?? [],
              stocked_quantity: item?.stocked_quantity,
              is_available: item?.is_available,
            };
          }),
        }),
    );

    when({ changes }, ({ changes }) => changes.create.length > 0).then(() => {
      createInventoryLevelsWorkflow.runAsStep({
        input: { inventory_levels: changes.create },
      });
    });

    when({ changes }, ({ changes }) => changes.update.length > 0).then(() => {
      updateInventoryLevelsWorkflow.runAsStep({
        input: { updates: changes.update },
      });
    });

    const result = transform({ synced, changes }, ({ synced, changes }) => ({
      supplier_variants: synced.supplier_variants,
      not_found: synced.not_found,
      inventory_levels_created: changes.create.length,
      inventory_levels_updated: changes.update.length,
    }));

    const supplierInventorySynced = createHook("supplierInventorySynced", {
      result,
      additional_data: input.additional_data,
    });

    return new WorkflowResponse(result, {
      hooks: [supplierInventorySynced],
    });
  },
);
