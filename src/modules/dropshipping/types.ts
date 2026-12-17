// Options of the plugin entry in medusa-config.ts. They reach the dropshipping
// module, which hands them to the workflows.
export type DropshippingModuleOptions = {
  // Notification Module template of the email to the supplier.
  // Default "supplier-order-created".
  template?: string;
  // Notification channel. Default "email".
  channel?: string;
  // Email each new supplier order to its supplier. Default true. Turn it off
  // when the project sends orders another way (an API, from the
  // supplierOrdersCreated hook).
  notifySuppliers?: boolean;
  // Create the Medusa fulfillment and shipment when a supplier order is marked
  // as shipped, so the customer gets the shipping email. Default true.
  createFulfillment?: boolean;
};

export const DEFAULT_SUPPLIER_ORDER_TEMPLATE = "supplier-order-created";
export const DEFAULT_SUPPLIER_ORDER_CHANNEL = "email";

export const SupplierOrderStatus = {
  PENDING: "pending",
  SENT: "sent",
  CONFIRMED: "confirmed",
  SHIPPED: "shipped",
  FAILED: "failed",
  CANCELED: "canceled",
} as const;

export type SupplierOrderStatus =
  (typeof SupplierOrderStatus)[keyof typeof SupplierOrderStatus];

export const SupplierOrderEvents = {
  CREATED: "supplier_order.created",
  SENT: "supplier_order.sent",
  FAILED: "supplier_order.failed",
  SHIPPED: "supplier_order.shipped",
} as const;
