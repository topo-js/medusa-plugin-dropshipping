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
  // Suppliers that take orders through their API: supplier handle -> the
  // container key of a service implementing SupplierOrderSender (usually your
  // own module). Suppliers not listed get the email.
  senders?: Record<string, string>;
  // Sends tried for a supplier order before it waits for the admin. Transient
  // failures are retried after 5, 10, 20... minutes. Default 5.
  maxSendAttempts?: number;
  // Cancel the customer order (Medusa refunds or cancels its payment) when a
  // supplier rejects its supplier order for good. Default false.
  cancelOrderOnRejection?: boolean;
};

export const DEFAULT_SUPPLIER_ORDER_TEMPLATE = "supplier-order-created";
export const DEFAULT_SUPPLIER_ORDER_CHANNEL = "email";
export const DEFAULT_MAX_SEND_ATTEMPTS = 5;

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

// supplier_order.failed: `rejected` when the supplier refused it for good (no
// stock, invalid address...), so it is not retried.
export type SupplierOrderFailedEventData = { id: string; rejected: boolean };

export type SupplierOrderSenderInput = {
  supplier_order: {
    id: string;
    // Sends tried before this one: above 0, the last one may have reached the
    // supplier, so look the order up before sending it again.
    attempts: number;
    created_at: Date;
    sent_at: Date | null;
    currency_code: string;
    items: {
      line_item_id: string;
      title: string;
      sku: string | null;
      external_id: string | null;
      quantity: number;
    }[];
  };
  supplier: { id: string; handle: string; name: string };
  order: {
    id: string;
    display_id: number | null;
    email: string | null;
    shipping_address: Record<string, unknown> | null;
  };
};

// What a supplier API integration implements. Throw a SupplierOrderRejectedError
// when the supplier refuses the order for good; any other error is retried.
export interface SupplierOrderSender {
  sendSupplierOrder(
    input: SupplierOrderSenderInput,
  ): Promise<{ external_id?: string | null }>;
}

export class SupplierOrderRejectedError extends Error {
  readonly rejected = true;

  constructor(message: string) {
    super(message);
    this.name = "SupplierOrderRejectedError";
  }
}

// By its flag, not instanceof: the error may come from another copy of the package.
export const isSupplierOrderRejection = (e: unknown): boolean =>
  !!e &&
  typeof e === "object" &&
  (e as { rejected?: unknown }).rejected === true;
