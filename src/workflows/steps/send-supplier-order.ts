import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk";
import {
  ContainerRegistrationKeys,
  MedusaError,
  Modules,
} from "@medusajs/framework/utils";
import { DROPSHIPPING_MODULE } from "../../modules/dropshipping";
import type DropshippingModuleService from "../../modules/dropshipping/service";
import { SupplierOrderStatus } from "../../modules/dropshipping/types";

export const sendSupplierOrderStepId = "send-supplier-order";

const SENDABLE: string[] = [
  SupplierOrderStatus.PENDING,
  SupplierOrderStatus.FAILED,
];

// Emails a pending or failed supplier order to its supplier through the
// Notification Module. It never throws for a failed send: the order is marked
// "failed" with the error and the attempt count, to retry from the admin.
// No compensation: an email that went out cannot be taken back.
export const sendSupplierOrderStep = createStep(
  sendSupplierOrderStepId,
  async (id: string, { container }) => {
    const service =
      container.resolve<DropshippingModuleService>(DROPSHIPPING_MODULE);

    const supplierOrder = await service.retrieveSupplierOrder(id, {
      relations: ["items", "supplier"],
    });

    if (!SENDABLE.includes(supplierOrder.status)) {
      return new StepResponse({ status: supplierOrder.status, sent: false });
    }

    const options = await service.getOptions();
    const attempts = supplierOrder.attempts + 1;

    try {
      if (!supplierOrder.supplier.email) {
        throw new MedusaError(
          MedusaError.Types.INVALID_DATA,
          `Supplier ${supplierOrder.supplier.name} has no email`,
        );
      }

      const query = container.resolve(ContainerRegistrationKeys.QUERY);
      const {
        data: [order],
      } = await query.graph({
        entity: "order",
        fields: ["id", "display_id", "email", "shipping_address.*"],
        filters: { id: supplierOrder.order_id },
      });

      await container.resolve(Modules.NOTIFICATION).createNotifications({
        to: supplierOrder.supplier.email,
        channel: options.channel,
        template: options.template,
        trigger_type: "supplier_order.created",
        resource_id: supplierOrder.id,
        resource_type: "supplier_order",
        idempotency_key: `supplier-order-${supplierOrder.id}-${attempts}`,
        data: {
          supplier_order: {
            id: supplierOrder.id,
            currency_code: supplierOrder.currency_code,
            items: supplierOrder.items.map((item) => ({
              title: item.title,
              sku: item.sku,
              external_id: item.external_id,
              quantity: item.quantity,
              unit_cost:
                item.unit_cost === null ? null : Number(item.unit_cost),
            })),
          },
          supplier: {
            id: supplierOrder.supplier.id,
            name: supplierOrder.supplier.name,
          },
          order: {
            id: order?.id,
            display_id: order?.display_id,
            shipping_address: order?.shipping_address ?? null,
          },
        },
      });

      await service.updateSupplierOrders({
        id,
        status: SupplierOrderStatus.SENT,
        sent_at: new Date(),
        attempts,
        error: null,
      });

      return new StepResponse({ status: SupplierOrderStatus.SENT, sent: true });
    } catch (e) {
      await service.updateSupplierOrders({
        id,
        status: SupplierOrderStatus.FAILED,
        attempts,
        error: e instanceof Error ? e.message : String(e),
      });

      return new StepResponse({
        status: SupplierOrderStatus.FAILED,
        sent: false,
      });
    }
  },
);
