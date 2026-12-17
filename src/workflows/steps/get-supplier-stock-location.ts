import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk";
import { MedusaError } from "@medusajs/framework/utils";

export const getSupplierStockLocationStepId = "get-supplier-stock-location";

// The id of the supplier's stock location; throws if it has none.
export const getSupplierStockLocationStep = createStep(
  getSupplierStockLocationStepId,
  async (
    suppliers: { id: string; stock_location?: { id: string } | null }[],
  ) => {
    const [supplier] = suppliers;
    const id = supplier?.stock_location?.id;

    if (!id) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        `Supplier ${supplier?.id} has no stock location`,
      );
    }

    return new StepResponse(id);
  },
);
