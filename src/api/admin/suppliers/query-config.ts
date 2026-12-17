export const defaultAdminSupplierFields = [
  "id",
  "name",
  "handle",
  "email",
  "is_active",
  "metadata",
  "created_at",
  "updated_at",
  "stock_location.id",
  "stock_location.name",
];

export const adminSupplierQueryConfig = {
  retrieve: { defaults: defaultAdminSupplierFields, isList: false },
  list: { defaults: defaultAdminSupplierFields, isList: true },
};

export const defaultAdminSupplierVariantFields = [
  "id",
  "supplier_id",
  "external_id",
  "cost_amount",
  "currency_code",
  "is_available",
  "synced_at",
  "metadata",
  "created_at",
  "updated_at",
  "product_variant.id",
  "product_variant.title",
  "product_variant.sku",
  "product_variant.product.id",
  "product_variant.product.title",
  "product_variant.product.thumbnail",
];

export const adminSupplierVariantQueryConfig = {
  list: { defaults: defaultAdminSupplierVariantFields, isList: true },
};
