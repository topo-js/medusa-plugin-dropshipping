import { defineLink } from "@medusajs/framework/utils";
import OrderModule from "@medusajs/medusa/order";
import DropshippingModule from "../modules/dropshipping";

// Read-only: supplier_order.order_id already holds the order, no link table.
// query.graph: supplier_order -> "order.*"
export default defineLink(
  { linkable: DropshippingModule.linkable.supplierOrder, field: "order_id" },
  OrderModule.linkable.order,
  { readOnly: true },
);
