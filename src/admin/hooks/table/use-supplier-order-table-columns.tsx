import { createDataTableColumnHelper } from "@medusajs/ui";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { SupplierOrderStatusBadge } from "../../components/supplier-order-status-badge";
import type { SupplierOrder } from "../../lib/types";
import { formatAmount, formatDate } from "../../lib/utils";

const columnHelper = createDataTableColumnHelper<SupplierOrder>();

export const supplierOrderCost = (order: SupplierOrder) =>
  (order.items ?? []).every((item) => item.unit_cost === null)
    ? null
    : (order.items ?? []).reduce(
        (sum, item) => sum + (item.unit_cost ?? 0) * item.quantity,
        0,
      );

// Columns shared by the supplier orders page and the supplier's orders section.
export const useSupplierOrderTableColumns = ({
  showSupplier = true,
}: { showSupplier?: boolean } = {}) => {
  const { t, i18n } = useTranslation();

  return useMemo(
    () => [
      columnHelper.accessor("order.display_id", {
        header: t("topojsDropshipping.fields.order"),
        cell: ({ row }) =>
          row.original.order ? `#${row.original.order.display_id}` : "-",
      }),
      ...(showSupplier
        ? [
            columnHelper.accessor("supplier.name", {
              header: t("topojsDropshipping.fields.supplier"),
              cell: ({ row }) => row.original.supplier?.name ?? "-",
            }),
          ]
        : []),
      columnHelper.accessor("status", {
        header: t("topojsDropshipping.fields.status"),
        cell: ({ row }) => (
          <SupplierOrderStatusBadge status={row.original.status} />
        ),
      }),
      columnHelper.display({
        id: "items",
        header: t("topojsDropshipping.fields.items"),
        cell: ({ row }) =>
          (row.original.items ?? []).reduce((n, i) => n + i.quantity, 0),
      }),
      columnHelper.display({
        id: "cost",
        header: t("topojsDropshipping.fields.cost"),
        cell: ({ row }) =>
          formatAmount(
            supplierOrderCost(row.original),
            row.original.currency_code,
            i18n.language,
          ),
      }),
      columnHelper.accessor("created_at", {
        header: t("topojsDropshipping.fields.createdAt"),
        enableSorting: true,
        sortLabel: t("topojsDropshipping.fields.createdAt"),
        cell: ({ getValue }) => formatDate(getValue(), i18n.language),
      }),
    ],
    [i18n.language, showSupplier, t],
  );
};
