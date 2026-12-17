import {
  createHook,
  createWorkflow,
  transform,
  when,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk";
import type { AdditionalData } from "@medusajs/framework/types";
import {
  createOrderFulfillmentWorkflow,
  createOrderShipmentWorkflow,
  emitEventStep,
} from "@medusajs/medusa/core-flows";
import { SupplierOrderEvents } from "../modules/dropshipping/types";
import { getDropshippingOptionsStep } from "./steps/get-dropshipping-options";
import { updateSupplierOrdersStep } from "./steps/update-supplier-orders";
import { validateSupplierOrderShippableStep } from "./steps/validate-supplier-order-shippable";

export type ShipSupplierOrderWorkflowInput = {
  id: string;
  tracking_number?: string | null;
  tracking_url?: string | null;
  // Don't send the customer the shipping notification.
  no_notification?: boolean;
} & AdditionalData;

export const shipSupplierOrderWorkflowId = "ship-supplier-order";

// Marks a supplier order as shipped. With the createFulfillment option (default)
// it also fulfills its lines from the supplier's stock location and creates the
// shipment with the tracking, so the order shows as shipped and the customer
// gets Medusa's shipment.created notification.
export const shipSupplierOrderWorkflow = createWorkflow(
  shipSupplierOrderWorkflowId,
  (input: ShipSupplierOrderWorkflowInput) => {
    const supplierOrder = validateSupplierOrderShippableStep(input.id);
    const options = getDropshippingOptionsStep();

    const labels = transform(input, ({ tracking_number, tracking_url }) =>
      tracking_number
        ? [
            {
              tracking_number,
              tracking_url: tracking_url ?? "",
              label_url: tracking_url ?? "",
            },
          ]
        : [],
    );

    const fulfillmentId = when(
      "create-supplier-order-fulfillment",
      { options, supplierOrder },
      ({ options, supplierOrder }) =>
        options.createFulfillment && !supplierOrder.fulfillment_id,
    ).then(() => {
      const fulfillment = createOrderFulfillmentWorkflow.runAsStep({
        input: {
          order_id: supplierOrder.order_id,
          location_id: supplierOrder.location_id,
          items: supplierOrder.items,
          no_notification: true,
        },
      });

      createOrderShipmentWorkflow.runAsStep({
        input: {
          order_id: supplierOrder.order_id,
          fulfillment_id: fulfillment.id,
          items: supplierOrder.items,
          labels,
          no_notification: input.no_notification,
        },
      });

      return fulfillment.id;
    });

    const updated = updateSupplierOrdersStep(
      transform(
        { input, supplierOrder, fulfillmentId },
        ({ input, supplierOrder, fulfillmentId }) => [
          {
            id: input.id,
            status: "shipped" as const,
            shipped_at: new Date(),
            tracking_number: input.tracking_number ?? null,
            tracking_url: input.tracking_url ?? null,
            fulfillment_id: fulfillmentId ?? supplierOrder.fulfillment_id,
          },
        ],
      ),
    );

    const shipped = transform(updated, (orders) => orders[0]);

    emitEventStep({
      eventName: SupplierOrderEvents.SHIPPED,
      data: { id: input.id },
    });

    const supplierOrderShipped = createHook("supplierOrderShipped", {
      supplier_order: shipped,
      additional_data: input.additional_data,
    });

    return new WorkflowResponse(shipped, {
      hooks: [supplierOrderShipped],
    });
  },
);
