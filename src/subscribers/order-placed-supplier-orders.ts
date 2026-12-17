import type { SubscriberArgs, SubscriberConfig } from "@medusajs/framework";
import { createSupplierOrdersWorkflow } from "../workflows/create-supplier-orders";

// Splits every placed order into supplier orders.
export default async function orderPlacedSupplierOrdersHandler({
  event: { data },
  container,
}: SubscriberArgs<{ id: string }>) {
  await createSupplierOrdersWorkflow(container).run({
    input: { order_id: data.id },
  });
}

export const config: SubscriberConfig = {
  event: "order.placed",
  context: { subscriberId: "topojs-dropshipping-order-placed" },
};
