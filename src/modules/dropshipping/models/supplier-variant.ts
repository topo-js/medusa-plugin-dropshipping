import { model } from "@medusajs/framework/utils";
import Supplier from "./supplier";

// What a supplier offers for one product variant (link
// product-variant-supplier-variant): its own reference and what it costs the
// store. A variant can have one offer per supplier. Stock is not stored here:
// it is the inventory level at the supplier's stock location.
const SupplierVariant = model
  .define(
    { name: "supplier_variant", tableName: "topojs_supplier_variant" },
    {
      id: model.id({ prefix: "supvar" }).primaryKey(),
      // The supplier's reference (SKU, product id...).
      external_id: model.text(),
      // Purchase price per unit, excluding tax.
      cost_amount: model.bigNumber().nullable(),
      currency_code: model.text().nullable(),
      // False when the supplier discontinued it or stopped selling it.
      is_available: model.boolean().default(true),
      // Last time a feed sync touched it.
      synced_at: model.dateTime().nullable(),
      metadata: model.json().nullable(),
      supplier: model.belongsTo(() => Supplier, { mappedBy: "variants" }),
    },
  )
  .indexes([
    {
      on: ["supplier_id", "external_id"],
      unique: true,
      where: "deleted_at IS NULL",
    },
  ]);

export default SupplierVariant;
