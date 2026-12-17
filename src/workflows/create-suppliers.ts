import {
  createHook,
  createWorkflow,
  transform,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk";
import type { AdditionalData, LinkDefinition } from "@medusajs/framework/types";
import { Modules, toHandle } from "@medusajs/framework/utils";
import {
  createRemoteLinkStep,
  useQueryGraphStep,
} from "@medusajs/medusa/core-flows";
import { DROPSHIPPING_MODULE } from "../modules/dropshipping";
import { createSupplierStockLocationsStep } from "./steps/create-supplier-stock-locations";
import { createSuppliersStep } from "./steps/create-suppliers";
import type { CreateSupplierInput } from "./types";

export type CreateSuppliersWorkflowInput = {
  suppliers: CreateSupplierInput[];
} & AdditionalData;

export const createSuppliersWorkflowId = "create-suppliers";

// Creates the suppliers, each with its stock location: a new one, sold through
// the given sales channels (default: all), or the stock_location_id passed in.
export const createSuppliersWorkflow = createWorkflow(
  createSuppliersWorkflowId,
  (input: CreateSuppliersWorkflowInput) => {
    const toCreate = transform(input, ({ suppliers }) =>
      suppliers.map(
        ({
          stock_location_id: _stockLocationId,
          sales_channel_ids: _salesChannelIds,
          ...supplier
        }) => ({
          ...supplier,
          handle: toHandle(supplier.handle || supplier.name),
        }),
      ),
    );

    const suppliers = createSuppliersStep(toCreate);

    const locations = createSupplierStockLocationsStep(
      transform({ input, suppliers }, ({ input, suppliers }) =>
        suppliers.map((supplier, i) => ({
          supplier_id: supplier.id,
          name: supplier.name,
          stock_location_id: input.suppliers[i].stock_location_id,
        })),
      ),
    );

    const { data: salesChannels } = useQueryGraphStep({
      entity: "sales_channel",
      fields: ["id"],
    }).config({ name: "get-sales-channels" });

    const links = transform(
      { input, locations, salesChannels },
      ({ input, locations, salesChannels }): LinkDefinition[] =>
        locations.flatMap((location, i) => [
          {
            [DROPSHIPPING_MODULE]: { supplier_id: location.supplier_id },
            [Modules.STOCK_LOCATION]: {
              stock_location_id: location.stock_location_id,
            },
          },
          // Only a new location is added to sales channels; an existing one
          // keeps its own.
          ...(location.created
            ? (
                input.suppliers[i].sales_channel_ids ??
                salesChannels.map((channel) => channel.id)
              ).map((salesChannelId) => ({
                [Modules.SALES_CHANNEL]: { sales_channel_id: salesChannelId },
                [Modules.STOCK_LOCATION]: {
                  stock_location_id: location.stock_location_id,
                },
              }))
            : []),
        ]),
    );

    createRemoteLinkStep(links);

    const suppliersCreated = createHook("suppliersCreated", {
      suppliers,
      additional_data: input.additional_data,
    });

    return new WorkflowResponse(suppliers, {
      hooks: [suppliersCreated],
    });
  },
);
