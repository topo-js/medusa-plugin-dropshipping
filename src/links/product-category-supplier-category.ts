import { defineLink } from "@medusajs/framework/utils";
import ProductModule from "@medusajs/medusa/product";
import DropshippingModule from "../modules/dropshipping";

// Several supplier categories (one or more per supplier) can map to the same
// product category; each supplier category maps to one product category.
// query.graph: product_category -> "supplier_categories.*",
// supplier_category -> "product_category.*"
export default defineLink(
  ProductModule.linkable.productCategory,
  { linkable: DropshippingModule.linkable.supplierCategory, isList: true },
  { database: { table: "topojs_product_category_supplier_category" } },
);
