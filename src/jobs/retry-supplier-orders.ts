import type { MedusaContainer } from "@medusajs/framework/types";
import { ContainerRegistrationKeys } from "@medusajs/framework/utils";
import { DROPSHIPPING_MODULE } from "../modules/dropshipping";
import type DropshippingModuleService from "../modules/dropshipping/service";
import { SupplierOrderStatus } from "../modules/dropshipping/types";
import { sendSupplierOrderWorkflow } from "../workflows/send-supplier-order";

// Sends again the supplier orders whose last send failed for a transient
// reason, once their next_attempt_at has come.
export default async function retrySupplierOrdersJob(
  container: MedusaContainer,
) {
  const service =
    container.resolve<DropshippingModuleService>(DROPSHIPPING_MODULE);

  const logger = container.resolve(ContainerRegistrationKeys.LOGGER);

  const due = await service.listSupplierOrders(
    {
      status: SupplierOrderStatus.FAILED,
      next_attempt_at: { $lte: new Date() },
    },
    { select: ["id"], take: 50, order: { next_attempt_at: "ASC" } },
  );

  for (const { id } of due) {
    try {
      await sendSupplierOrderWorkflow(container).run({ input: { id } });
    } catch (e) {
      // Another send holds the lock: the next run picks it up.
      // Workflows reject with plain { message } objects.
      logger.warn(
        `Supplier order ${id} retry skipped: ${(e as { message?: string })?.message ?? String(e)}`,
      );
    }
  }
}

export const config = {
  name: "topojs-dropshipping-retry-supplier-orders",
  schedule: "*/5 * * * *",
};
