import type { SupplierOrderStatus } from "./types";

export const formatAmount = (
  amount: number | null | undefined,
  currencyCode: string | null | undefined,
  locale?: string,
) => {
  if (amount === null || amount === undefined) {
    return "-";
  }

  if (!currencyCode) {
    return amount.toString();
  }

  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency: currencyCode.toUpperCase(),
  }).format(amount);
};

export const formatDate = (
  value: string | null | undefined,
  locale?: string,
) =>
  value
    ? new Intl.DateTimeFormat(locale, {
        dateStyle: "medium",
        timeStyle: "short",
      }).format(new Date(value))
    : "-";

// StatusBadge colors, as the dashboard uses them for order statuses.
export const supplierOrderStatusColor: Record<
  SupplierOrderStatus,
  "grey" | "blue" | "green" | "orange" | "red" | "purple"
> = {
  pending: "orange",
  sent: "blue",
  confirmed: "purple",
  shipped: "green",
  failed: "red",
  canceled: "grey",
};

export const SUPPLIER_ORDER_STATUSES: SupplierOrderStatus[] = [
  "pending",
  "sent",
  "confirmed",
  "shipped",
  "failed",
  "canceled",
];
