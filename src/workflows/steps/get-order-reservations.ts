import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk";
import { Modules } from "@medusajs/framework/utils";

export const getOrderReservationsStepId = "get-order-reservations";

// Where Medusa reserved each order line: the location tells the supplier.
export const getOrderReservationsStep = createStep(
  getOrderReservationsStepId,
  async (lineItemIds: string[], { container }) => {
    if (!lineItemIds.length) {
      return new StepResponse([]);
    }

    const reservations = await container
      .resolve(Modules.INVENTORY)
      .listReservationItems(
        { line_item_id: lineItemIds },
        { select: ["line_item_id", "location_id"], take: null },
      );

    return new StepResponse(
      reservations.map((r) => ({
        line_item_id: r.line_item_id ?? null,
        location_id: r.location_id,
      })),
    );
  },
);
