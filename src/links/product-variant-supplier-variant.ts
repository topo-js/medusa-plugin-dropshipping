import { defineLink } from "@medusajs/framework/utils";
import ProductModule from "@medusajs/medusa/product";
import DropshippingModule from "../modules/dropshipping";

// A variant can be offered by several suppliers; each offer is for one variant.
// query.graph: product_variant -> "supplier_variants.*",
// supplier_variant -> "product_variant.*"
export default defineLink(
  ProductModule.linkable.productVariant,
  { linkable: DropshippingModule.linkable.supplierVariant, isList: true },
  { database: { table: "topojs_product_variant_supplier_variant" } },
);
