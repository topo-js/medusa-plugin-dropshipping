import {
  Container,
  createDataTableColumnHelper,
  DataTable,
  Heading,
  Text,
  useDataTable,
} from "@medusajs/ui";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { supplierOrderCost } from "../hooks/table/use-supplier-order-table-columns";
import type { SupplierOrder, SupplierOrderItem } from "../lib/types";
import { formatAmount } from "../lib/utils";

const columnHelper = createDataTableColumnHelper<SupplierOrderItem>();

// The lines the supplier has to ship, with their references and costs.
export const SupplierOrderItemSection = ({
  supplierOrder,
}: {
  supplierOrder: SupplierOrder;
}) => {
  const { t, i18n } = useTranslation();
  const currency = supplierOrder.currency_code;
  const items = supplierOrder.items ?? [];

  const columns = useMemo(
    () => [
      columnHelper.accessor("title", {
        header: t("topojsDropshipping.fields.product"),
        cell: ({ row }) => (
          <div className="flex flex-col">
            <Text size="small" leading="compact" weight="plus">
              {row.original.title}
            </Text>
            {row.original.sku && (
              <Text
                size="small"
                leading="compact"
                className="text-ui-fg-subtle"
              >
                {row.original.sku}
              </Text>
            )}
          </div>
        ),
      }),
      columnHelper.accessor("external_id", {
        header: t("topojsDropshipping.fields.externalId"),
        cell: ({ getValue }) => getValue() ?? "-",
      }),
      columnHelper.accessor("quantity", {
        header: t("topojsDropshipping.fields.quantity"),
      }),
      columnHelper.accessor("unit_cost", {
        header: t("topojsDropshipping.fields.unitCost"),
        cell: ({ getValue }) =>
          formatAmount(getValue(), currency, i18n.language),
      }),
      columnHelper.display({
        id: "total",
        header: t("topojsDropshipping.fields.total"),
        cell: ({ row }) =>
          formatAmount(
            row.original.unit_cost === null
              ? null
              : row.original.unit_cost * row.original.quantity,
            currency,
            i18n.language,
          ),
      }),
    ],
    [currency, i18n.language, t],
  );

  const table = useDataTable({
    columns,
    data: items,
    getRowId: (item) => item.id,
    rowCount: items.length,
  });

  return (
    <Container className="divide-y p-0">
      <DataTable instance={table}>
        <DataTable.Toolbar className="flex items-center justify-between">
          <Heading level="h2">{t("topojsDropshipping.fields.items")}</Heading>
          <Text size="small" weight="plus">
            {t("topojsDropshipping.fields.cost")}:{" "}
            {formatAmount(
              supplierOrderCost(supplierOrder),
              currency,
              i18n.language,
            )}
          </Text>
        </DataTable.Toolbar>
        <DataTable.Table
          emptyState={{
            empty: { heading: t("topojsDropshipping.supplierOrders.noItems") },
          }}
        />
      </DataTable>
    </Container>
  );
};
