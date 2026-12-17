import { defineLink } from "@medusajs/framework/utils";
import StockLocationModule from "@medusajs/medusa/stock-location";
import DropshippingModule from "../modules/dropshipping";

// Each supplier has its own stock location, where its stock is kept.
// query.graph: supplier -> "stock_location.*", stock_location -> "supplier.*"
export default defineLink(
  DropshippingModule.linkable.supplier,
  StockLocationModule.linkable.stockLocation,
  { database: { table: "topojs_supplier_stock_location" } },
);
