import type { SubscriberArgs, SubscriberConfig } from "@medusajs/framework";
import { ContainerRegistrationKeys } from "@medusajs/framework/utils";
import { cancelOrderWorkflow } from "@medusajs/medusa/core-flows";
import { DROPSHIPPING_MODULE } from "../modules/dropshipping";
import type DropshippingModuleService from "../modules/dropshipping/service";
import {
  SupplierOrderEvents,
  type SupplierOrderFailedEventData,
} from "../modules/dropshipping/types";

// With cancelOrderOnRejection, a supplier order the supplier refused for good
// cancels the customer order: Medusa cancels or refunds its payment and emits
// order.canceled, which tells the customer.
export default async function supplierOrderFailedHandler({
  event: { data },
  container,
}: SubscriberArgs<SupplierOrderFailedEventData>) {
  if (!data.rejected) {
    return;
  }

  const service =
    container.resolve<DropshippingModuleService>(DROPSHIPPING_MODULE);

  if (!(await service.getOptions()).cancelOrderOnRejection) {
    return;
  }

  const supplierOrder = await service.retrieveSupplierOrder(data.id, {
    select: ["id", "order_id", "error"],
  });

  try {
    await cancelOrderWorkflow(container).run({
      input: { order_id: supplierOrder.order_id },
    });
  } catch (e) {
    // Already fulfilled or canceled: the admin decides.
    container
      .resolve(ContainerRegistrationKeys.LOGGER)
      .error(
        `Supplier order ${data.id} was rejected (${supplierOrder.error}) but order ${supplierOrder.order_id} could not be canceled: ${String(e)}`,
      );
  }
}

export const config: SubscriberConfig = {
  event: SupplierOrderEvents.FAILED,
  context: { subscriberId: "topojs-dropshipping-supplier-order-failed" },
};
