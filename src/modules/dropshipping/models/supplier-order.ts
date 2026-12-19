import { model } from "@medusajs/framework/utils";
import Supplier from "./supplier";
import SupplierOrderItem from "./supplier-order-item";

// The part of a customer order that one supplier ships. Created when the order
// is placed, then sent to the supplier and marked as shipped by the admin.
const SupplierOrder = model
  .define(
    { name: "supplier_order", tableName: "topojs_supplier_order" },
    {
      id: model.id({ prefix: "supord" }).primaryKey(),
      // The customer order (read-only link order-supplier-order).
      order_id: model.text(),
      status: model
        .enum(["pending", "sent", "confirmed", "shipped", "failed", "canceled"])
        .default("pending"),
      // The supplier's own order number, once it has one.
      external_id: model.text().nullable(),
      // The stock location the items were reserved at.
      location_id: model.text().nullable(),
      currency_code: model.text(),
      tracking_number: model.text().nullable(),
      tracking_url: model.text().nullable(),
      // The Medusa fulfillment created when it shipped.
      fulfillment_id: model.text().nullable(),
      sent_at: model.dateTime().nullable(),
      shipped_at: model.dateTime().nullable(),
      // Send attempts and the last error, to retry from the admin.
      attempts: model.number().default(0),
      error: model.text().nullable(),
      // When a failed send is tried again by itself; null: it waits for the admin.
      next_attempt_at: model.dateTime().nullable(),
      metadata: model.json().nullable(),
      supplier: model.belongsTo(() => Supplier, { mappedBy: "orders" }),
      items: model.hasMany(() => SupplierOrderItem, {
        mappedBy: "supplier_order",
      }),
    },
  )
  .cascades({ delete: ["items"] })
  .indexes([{ on: ["order_id"] }, { on: ["status"] }]);

export default SupplierOrder;
