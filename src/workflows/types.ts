export type CreateSupplierInput = {
  name: string;
  // Defaults to the name as a slug.
  handle?: string;
  email?: string | null;
  is_active?: boolean;
  metadata?: Record<string, unknown> | null;
  // Use this stock location for the supplier's stock instead of creating one.
  stock_location_id?: string;
  // Sales channels that sell from a new stock location. Default: all of them.
  sales_channel_ids?: string[];
};

export type UpdateSupplierInput = {
  id: string;
  name?: string;
  handle?: string;
  email?: string | null;
  is_active?: boolean;
  metadata?: Record<string, unknown> | null;
};

export type UpsertSupplierVariantInput = {
  // The supplier's reference; offers are matched by (supplier, external_id).
  external_id: string;
  // The product variant it supplies. Undefined keeps the current one.
  variant_id?: string;
  cost_amount?: number | null;
  currency_code?: string | null;
  is_available?: boolean;
  metadata?: Record<string, unknown> | null;
};

export type SupplierInventoryInput = {
  external_id: string;
  // Units the supplier has. Undefined leaves the stock as it is.
  stocked_quantity?: number;
  cost_amount?: number | null;
  currency_code?: string | null;
  // False sets the stock to 0.
  is_available?: boolean;
};

export type UpdateSupplierOrderInput = {
  id: string;
  status?: "pending" | "sent" | "confirmed" | "shipped" | "failed" | "canceled";
  external_id?: string | null;
  tracking_number?: string | null;
  tracking_url?: string | null;
  metadata?: Record<string, unknown> | null;
};

export type UpsertSupplierCategoryInput = {
  supplier_id: string;
  external_id: string;
  name?: string | null;
  // The product category it maps to. Null removes the mapping; undefined keeps it.
  product_category_id?: string | null;
  metadata?: Record<string, unknown> | null;
};
