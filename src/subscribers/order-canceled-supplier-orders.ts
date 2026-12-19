import type { SubscriberArgs, SubscriberConfig } from "@medusajs/framework";
import { ContainerRegistrationKeys } from "@medusajs/framework/utils";
import { DROPSHIPPING_MODULE } from "../modules/dropshipping";
import type DropshippingModuleService from "../modules/dropshipping/service";
import { SupplierOrderStatus } from "../modules/dropshipping/types";
import { updateSupplierOrdersWorkflow } from "../workflows/update-supplier-orders";

// A canceled order cancels its supplier orders that were never sent. Those the
// supplier already has are left for the admin to cancel with the supplier.
export default async function orderCanceledSupplierOrdersHandler({
  event: { data },
  container,
}: SubscriberArgs<{ id: string }>) {
  const service =
    container.resolve<DropshippingModuleService>(DROPSHIPPING_MODULE);

  const supplierOrders = await service.listSupplierOrders(
    { order_id: data.id },
    { select: ["id", "status"] },
  );

  const unsent = supplierOrders.filter((o) =>
    [SupplierOrderStatus.PENDING, SupplierOrderStatus.FAILED].includes(
      o.status as "pending" | "failed",
    ),
  );

  const sent = supplierOrders.filter((o) =>
    [SupplierOrderStatus.SENT, SupplierOrderStatus.CONFIRMED].includes(
      o.status as "sent" | "confirmed",
    ),
  );

  if (sent.length) {
    container
      .resolve(ContainerRegistrationKeys.LOGGER)
      .warn(
        `Order ${data.id} was canceled but its supplier orders ${sent.map((o) => o.id).join(", ")} were already sent: cancel them with the supplier`,
      );
  }

  if (!unsent.length) {
    return;
  }

  await updateSupplierOrdersWorkflow(container).run({
    input: {
      supplier_orders: unsent.map((o) => ({
        id: o.id,
        status: SupplierOrderStatus.CANCELED,
      })),
    },
  });
}

export const config: SubscriberConfig = {
  event: "order.canceled",
  context: { subscriberId: "topojs-dropshipping-order-canceled" },
};
