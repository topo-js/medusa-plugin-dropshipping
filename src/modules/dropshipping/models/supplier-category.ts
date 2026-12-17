import { model } from "@medusajs/framework/utils";
import Supplier from "./supplier";

// A category of the supplier's catalog, mapped to a product category (link
// product-category-supplier-category) so imports can place products.
const SupplierCategory = model
  .define(
    { name: "supplier_category", tableName: "topojs_supplier_category" },
    {
      id: model.id({ prefix: "supcat" }).primaryKey(),
      // The category id in the supplier's catalog.
      external_id: model.text(),
      // Optional label, to read the mapping in the admin.
      name: model.text().nullable(),
      metadata: model.json().nullable(),
      supplier: model.belongsTo(() => Supplier, { mappedBy: "categories" }),
    },
  )
  .indexes([
    {
      on: ["supplier_id", "external_id"],
      unique: true,
      where: "deleted_at IS NULL",
    },
  ]);

export default SupplierCategory;
