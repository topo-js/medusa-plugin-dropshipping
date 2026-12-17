import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk";
import { Modules } from "@medusajs/framework/utils";

export type CreateSupplierStockLocationsStepInput = {
  supplier_id: string;
  name: string;
  stock_location_id?: string;
}[];

export const createSupplierStockLocationsStepId =
  "create-supplier-stock-locations";

// Gives every supplier without one its own stock location, named after it.
// Returns supplier_id -> stock_location_id for all of them.
export const createSupplierStockLocationsStep = createStep(
  createSupplierStockLocationsStepId,
  async (input: CreateSupplierStockLocationsStepInput, { container }) => {
    const stockLocationService = container.resolve(Modules.STOCK_LOCATION);
    const missing = input.filter((s) => !s.stock_location_id);

    if (input.some((s) => s.stock_location_id)) {
      // Throws NOT_FOUND for a location that does not exist.
      await Promise.all(
        input
          .filter((s) => s.stock_location_id)
          .map((s) =>
            stockLocationService.retrieveStockLocation(s.stock_location_id!),
          ),
      );
    }

    const created = missing.length
      ? await stockLocationService.createStockLocations(
          missing.map((s) => ({ name: s.name })),
        )
      : [];

    const result = input.map((s) => ({
      supplier_id: s.supplier_id,
      stock_location_id: s.stock_location_id ?? created[missing.indexOf(s)].id,
      created: !s.stock_location_id,
    }));

    return new StepResponse(
      result,
      created.map((location) => location.id),
    );
  },
  async (ids, { container }) => {
    if (!ids?.length) {
      return;
    }

    await container.resolve(Modules.STOCK_LOCATION).deleteStockLocations(ids);
  },
);
