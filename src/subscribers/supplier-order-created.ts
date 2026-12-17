import type { SubscriberArgs, SubscriberConfig } from "@medusajs/framework";
import { DROPSHIPPING_MODULE } from "../modules/dropshipping";
import type DropshippingModuleService from "../modules/dropshipping/service";
import { SupplierOrderEvents } from "../modules/dropshipping/types";
import { sendSupplierOrderWorkflow } from "../workflows/send-supplier-order";

// Emails each new supplier order to its supplier, unless the notifySuppliers
// option is off.
export default async function supplierOrderCreatedHandler({
  event: { data },
  container,
}: SubscriberArgs<{ id: string }>) {
  const service =
    container.resolve<DropshippingModuleService>(DROPSHIPPING_MODULE);

  const { notifySuppliers } = await service.getOptions();

  if (!notifySuppliers) {
    return;
  }

  await sendSupplierOrderWorkflow(container).run({ input: { id: data.id } });
}

export const config: SubscriberConfig = {
  event: SupplierOrderEvents.CREATED,
  context: { subscriberId: "topojs-dropshipping-send-supplier-order" },
};
