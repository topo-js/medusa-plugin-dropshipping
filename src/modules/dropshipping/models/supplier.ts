import { model } from "@medusajs/framework/utils";
import SupplierCategory from "./supplier-category";
import SupplierOrder from "./supplier-order";
import SupplierVariant from "./supplier-variant";

// A company the store buys from and that ships to the customer. Its stock lives
// in its own stock location (link supplier-stock-location), so Medusa reserves
// order items there and the plugin knows which supplier serves each item.
// Table prefixed with "topojs_" so it never clashes with a project's own table.
const Supplier = model
  .define(
    { name: "supplier", tableName: "topojs_supplier" },
    {
      id: model.id({ prefix: "supp" }).primaryKey(),
      name: model.text().searchable(),
      handle: model.text().unique(),
      // Where supplier orders are sent. Null: the project sends them another way.
      email: model.text().nullable(),
      is_active: model.boolean().default(true),
      metadata: model.json().nullable(),
      variants: model.hasMany(() => SupplierVariant, { mappedBy: "supplier" }),
      orders: model.hasMany(() => SupplierOrder, { mappedBy: "supplier" }),
      categories: model.hasMany(() => SupplierCategory, {
        mappedBy: "supplier",
      }),
    },
  )
  .cascades({ delete: ["variants", "categories"] });

export default Supplier;
