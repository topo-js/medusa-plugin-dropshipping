import {
  createHook,
  createWorkflow,
  transform,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk";
import type { AdditionalData } from "@medusajs/framework/types";
import { emitEventStep, useQueryGraphStep } from "@medusajs/medusa/core-flows";
import { SupplierOrderEvents } from "../modules/dropshipping/types";
import { createSupplierOrdersStep } from "./steps/create-supplier-orders";
import { getOrderReservationsStep } from "./steps/get-order-reservations";
import { groupOrderItemsBySupplier } from "./utils/group-order-items-by-supplier";

export type CreateSupplierOrdersWorkflowInput = {
  order_id: string;
} & AdditionalData;

export const createSupplierOrdersWorkflowId = "create-supplier-orders";

// Splits a placed order into one supplier order per supplier (see
// groupOrderItemsBySupplier for the rules) and emits supplier_order.created
// for each. Lines from the store's own stock are left out. Runs on
// order.placed; safe to run again for the same order.
export const createSupplierOrdersWorkflow = createWorkflow(
  createSupplierOrdersWorkflowId,
  (input: CreateSupplierOrdersWorkflowInput) => {
    const { data: orders } = useQueryGraphStep({
      entity: "order",
      fields: [
        "id",
        "currency_code",
        "items.id",
        "items.title",
        "items.variant_id",
        "items.variant_sku",
        "items.quantity",
      ],
      filters: { id: input.order_id },
      options: { throwIfKeyNotFound: true },
    }).config({ name: "get-order" });

    const order = transform(orders, (orders) => orders[0]);

    const variantIds = transform(order, (order) => [
      ...new Set(
        (order.items ?? [])
          .map((item) => item?.variant_id)
          .filter((id): id is string => !!id),
      ),
    ]);

    const reservations = getOrderReservationsStep(
      transform(order, (order) =>
        (order.items ?? []).map((item) => item!.id as string),
      ),
    );

    const { data: suppliers } = useQueryGraphStep({
      entity: "supplier",
      fields: ["id", "is_active", "stock_location.id"],
    }).config({ name: "get-suppliers" });

    const { data: variants } = useQueryGraphStep({
      entity: "product_variant",
      fields: [
        "id",
        "supplier_variants.id",
        "supplier_variants.supplier_id",
        "supplier_variants.external_id",
        "supplier_variants.cost_amount",
        "supplier_variants.is_available",
      ],
      filters: { id: variantIds },
    }).config({ name: "get-supplier-variants" });

    const drafts = transform(
      { order, reservations, suppliers, variants },
      ({ order, reservations, suppliers, variants }) =>
        groupOrderItemsBySupplier({
          items: (order.items ?? []).map((item) => ({
            id: item!.id as string,
            title: item!.title as string,
            variant_id: (item!.variant_id as string | null) ?? null,
            variant_sku: (item!.variant_sku as string | null) ?? null,
            quantity: Number(item!.quantity),
          })),
          reservations,
          suppliers: suppliers.map((s) => ({
            id: s.id as string,
            is_active: !!s.is_active,
            location_id: (s.stock_location?.id as string | undefined) ?? null,
          })),
          offers: variants.flatMap((variant) =>
            (variant.supplier_variants ?? []).map((offer) => ({
              id: offer!.id as string,
              supplier_id: offer!.supplier_id as string,
              variant_id: variant.id as string,
              external_id: offer!.external_id as string,
              cost_amount:
                offer!.cost_amount === null || offer!.cost_amount === undefined
                  ? null
                  : Number(offer!.cost_amount),
              is_available: !!offer!.is_available,
            })),
          ),
        }),
    );

    const supplierOrders = createSupplierOrdersStep({
      order_id: input.order_id,
      currency_code: order.currency_code as string,
      drafts,
    });

    emitEventStep({
      eventName: SupplierOrderEvents.CREATED,
      data: transform(supplierOrders, (orders) =>
        orders.map((o) => ({ id: o.id, order_id: o.order_id })),
      ),
    });

    const supplierOrdersCreated = createHook("supplierOrdersCreated", {
      supplier_orders: supplierOrders,
      additional_data: input.additional_data,
    });

    return new WorkflowResponse(supplierOrders, {
      hooks: [supplierOrdersCreated],
    });
  },
);
