export type Supplier = {
  id: string;
  name: string;
  handle: string;
  email: string | null;
  is_active: boolean;
  metadata: Record<string, unknown> | null;
  created_at: string;
  updated_at: string;
  stock_location?: { id: string; name: string } | null;
};

export type SupplierInput = {
  name: string;
  handle?: string;
  email: string | null;
  is_active: boolean;
  metadata?: Record<string, unknown> | null;
};

export type SupplierResponse = { supplier: Supplier };

export type SupplierListResponse = {
  suppliers: Supplier[];
  count: number;
  offset: number;
  limit: number;
};

export type SupplierVariant = {
  id: string;
  supplier_id: string;
  external_id: string;
  cost_amount: number | null;
  currency_code: string | null;
  is_available: boolean;
  synced_at: string | null;
  product_variant?: {
    id: string;
    title: string | null;
    sku: string | null;
    product?: { id: string; title: string; thumbnail: string | null } | null;
  } | null;
};

export type SupplierVariantListResponse = {
  supplier_variants: SupplierVariant[];
  count: number;
  offset: number;
  limit: number;
};

export type SupplierOrderStatus =
  "pending" | "sent" | "confirmed" | "shipped" | "failed" | "canceled";

export type SupplierOrderItem = {
  id: string;
  line_item_id: string;
  variant_id: string | null;
  external_id: string | null;
  title: string;
  sku: string | null;
  quantity: number;
  unit_cost: number | null;
};

export type SupplierOrder = {
  id: string;
  order_id: string;
  status: SupplierOrderStatus;
  external_id: string | null;
  location_id: string | null;
  currency_code: string;
  tracking_number: string | null;
  tracking_url: string | null;
  fulfillment_id: string | null;
  sent_at: string | null;
  shipped_at: string | null;
  attempts: number;
  error: string | null;
  next_attempt_at: string | null;
  metadata: Record<string, unknown> | null;
  created_at: string;
  updated_at: string;
  supplier?: { id: string; name: string; email: string | null } | null;
  order?: { id: string; display_id: number } | null;
  items?: SupplierOrderItem[];
};

export type SupplierOrderResponse = { supplier_order: SupplierOrder };

export type SupplierOrderListResponse = {
  supplier_orders: SupplierOrder[];
  count: number;
  offset: number;
  limit: number;
};

// GET /admin/products/:id/supplier-variants
export type ProductSupplierVariant = {
  id: string;
  external_id: string;
  cost_amount: number | null;
  currency_code: string | null;
  is_available: boolean;
  synced_at: string | null;
  supplier: { id: string; name: string };
  stocked_quantity: number | null;
  reserved_quantity: number | null;
};

export type ProductSupplierVariantsResponse = {
  variants: {
    id: string;
    title: string | null;
    sku: string | null;
    prices: { amount: number; currency_code: string }[];
    supplier_variants: ProductSupplierVariant[];
  }[];
};

export type SupplierCategory = {
  id: string;
  supplier_id: string;
  external_id: string;
  name: string | null;
  supplier?: { id: string; name: string } | null;
};
