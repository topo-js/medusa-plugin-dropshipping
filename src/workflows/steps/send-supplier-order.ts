import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk";
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils";
import { DROPSHIPPING_MODULE } from "../../modules/dropshipping";
import type DropshippingModuleService from "../../modules/dropshipping/service";
import {
  isSupplierOrderRejection,
  SupplierOrderRejectedError,
  type SupplierOrderSender,
  type SupplierOrderSenderInput,
  SupplierOrderStatus,
} from "../../modules/dropshipping/types";
import { nextSendAttemptAt } from "../utils/next-send-attempt-at";

export const sendSupplierOrderStepId = "send-supplier-order";

const SENDABLE: string[] = [
  SupplierOrderStatus.PENDING,
  SupplierOrderStatus.FAILED,
];

export type SendSupplierOrderStepOutput = {
  status: string;
  sent: boolean;
  // The supplier refused it for good: it is not retried.
  rejected: boolean;
};

// Sends a pending or failed supplier order: through the supplier's
// SupplierOrderSender when the senders option names one, else by email through
// the Notification Module. It never throws for a failed send: the order is
// marked "failed" with the error, the attempt count and, for a transient
// error, when it is retried. No compensation: an order the supplier received
// cannot be taken back.
export const sendSupplierOrderStep = createStep(
  sendSupplierOrderStepId,
  async (id: string, { container }) => {
    const service =
      container.resolve<DropshippingModuleService>(DROPSHIPPING_MODULE);

    const supplierOrder = await service.retrieveSupplierOrder(id, {
      relations: ["items", "supplier"],
    });

    if (!SENDABLE.includes(supplierOrder.status)) {
      return new StepResponse<SendSupplierOrderStepOutput>({
        status: supplierOrder.status,
        sent: false,
        rejected: false,
      });
    }

    const options = await service.getOptions();
    const attempts = supplierOrder.attempts + 1;

    try {
      const query = container.resolve(ContainerRegistrationKeys.QUERY);
      const {
        data: [order],
      } = await query.graph({
        entity: "order",
        fields: ["id", "display_id", "email", "shipping_address.*"],
        filters: { id: supplierOrder.order_id },
      });

      const input: SupplierOrderSenderInput = {
        supplier_order: {
          id: supplierOrder.id,
          attempts: supplierOrder.attempts,
          created_at: supplierOrder.created_at,
          sent_at: supplierOrder.sent_at,
          currency_code: supplierOrder.currency_code,
          items: supplierOrder.items.map((item) => ({
            line_item_id: item.line_item_id,
            title: item.title,
            sku: item.sku,
            external_id: item.external_id,
            quantity: item.quantity,
          })),
        },
        supplier: {
          id: supplierOrder.supplier.id,
          handle: supplierOrder.supplier.handle,
          name: supplierOrder.supplier.name,
        },
        order: {
          id: supplierOrder.order_id,
          display_id: (order?.display_id as number | undefined) ?? null,
          email: (order?.email as string | undefined) ?? null,
          shipping_address:
            (order?.shipping_address as Record<string, unknown> | null) ?? null,
        },
      };

      const senderKey = options.senders[supplierOrder.supplier.handle];
      let externalId = supplierOrder.external_id;

      if (senderKey) {
        const sender = container.resolve<SupplierOrderSender>(senderKey);
        const result = await sender.sendSupplierOrder(input);
        externalId = result.external_id ?? externalId;
      } else {
        if (!supplierOrder.supplier.email) {
          throw new SupplierOrderRejectedError(
            `Supplier ${supplierOrder.supplier.name} has no email`,
          );
        }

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
            supplier: input.supplier,
            order: {
              id: order?.id,
              display_id: order?.display_id,
              shipping_address: order?.shipping_address ?? null,
            },
          },
        });
      }

      await service.updateSupplierOrders({
        id,
        status: SupplierOrderStatus.SENT,
        external_id: externalId,
        sent_at: new Date(),
        attempts,
        error: null,
        next_attempt_at: null,
      });

      return new StepResponse<SendSupplierOrderStepOutput>({
        status: SupplierOrderStatus.SENT,
        sent: true,
        rejected: false,
      });
    } catch (e) {
      const rejected = isSupplierOrderRejection(e);

      await service.updateSupplierOrders({
        id,
        status: SupplierOrderStatus.FAILED,
        attempts,
        error: e instanceof Error ? e.message : String(e),
        next_attempt_at: rejected
          ? null
          : nextSendAttemptAt(attempts, options.maxSendAttempts),
      });

      return new StepResponse<SendSupplierOrderStepOutput>({
        status: SupplierOrderStatus.FAILED,
        sent: false,
        rejected,
      });
    }
  },
);
