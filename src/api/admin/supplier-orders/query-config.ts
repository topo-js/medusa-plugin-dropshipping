export const defaultAdminSupplierOrderFields = [
  "id",
  "order_id",
  "status",
  "external_id",
  "location_id",
  "currency_code",
  "tracking_number",
  "tracking_url",
  "fulfillment_id",
  "sent_at",
  "shipped_at",
  "attempts",
  "error",
  "metadata",
  "created_at",
  "updated_at",
  "supplier.id",
  "supplier.name",
  "supplier.email",
  "items.*",
  "order.id",
  "order.display_id",
];

export const adminSupplierOrderQueryConfig = {
  retrieve: { defaults: defaultAdminSupplierOrderFields, isList: false },
  list: { defaults: defaultAdminSupplierOrderFields, isList: true },
};
