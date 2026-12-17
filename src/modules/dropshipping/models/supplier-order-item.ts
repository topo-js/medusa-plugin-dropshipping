import { model } from "@medusajs/framework/utils";
import SupplierOrder from "./supplier-order";

// One order line sent to a supplier, with what it was called and cost then.
const SupplierOrderItem = model.define(
  { name: "supplier_order_item", tableName: "topojs_supplier_order_item" },
  {
    id: model.id({ prefix: "supordi" }).primaryKey(),
    line_item_id: model.text(),
    variant_id: model.text().nullable(),
    supplier_variant_id: model.text().nullable(),
    // The supplier's reference, as it was when the order was placed.
    external_id: model.text().nullable(),
    title: model.text(),
    sku: model.text().nullable(),
    quantity: model.number(),
    unit_cost: model.bigNumber().nullable(),
    supplier_order: model.belongsTo(() => SupplierOrder, {
      mappedBy: "items",
    }),
  },
);

export default SupplierOrderItem;
