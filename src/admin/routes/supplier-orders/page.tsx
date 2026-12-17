import { defineRouteConfig } from "@medusajs/admin-sdk";
import { TruckFast } from "@medusajs/icons";
import {
  Container,
  createDataTableFilterHelper,
  DataTable,
  type DataTableFilteringState,
  type DataTablePaginationState,
  type DataTableSortingState,
  Heading,
  Text,
  toast,
  useDataTable,
} from "@medusajs/ui";
import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { useSupplierOrderTableColumns } from "../../hooks/table/use-supplier-order-table-columns";
import { useSupplierOrders } from "../../lib/queries";
import type { SupplierOrder, SupplierOrderStatus } from "../../lib/types";
import { SUPPLIER_ORDER_STATUSES } from "../../lib/utils";

const PAGE_SIZE = 20;

const filterHelper = createDataTableFilterHelper<SupplierOrder>();

const SupplierOrdersPage = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const columns = useSupplierOrderTableColumns();
  const [filtering, setFiltering] = useState<DataTableFilteringState>({});
  const [sorting, setSorting] = useState<DataTableSortingState | null>(null);
  const [pagination, setPagination] = useState<DataTablePaginationState>({
    pageIndex: 0,
    pageSize: PAGE_SIZE,
  });

  const filters = useMemo(
    () => [
      filterHelper.accessor("status", {
        type: "multiselect",
        label: t("topojsDropshipping.fields.status"),
        options: SUPPLIER_ORDER_STATUSES.map((status) => ({
          label: t(`topojsDropshipping.status.${status}`),
          value: status,
        })),
      }),
    ],
    [t],
  );

  const { data, isLoading, error } = useSupplierOrders({
    status: filtering.status as SupplierOrderStatus[] | undefined,
    limit: pagination.pageSize,
    offset: pagination.pageIndex * pagination.pageSize,
    order: sorting ? `${sorting.desc ? "-" : ""}${sorting.id}` : undefined,
  });

  useEffect(() => {
    if (error) {
      toast.error(
        t("topojsDropshipping.toast.loadFailed", { message: error.message }),
      );
    }
  }, [error, t]);

  const table = useDataTable({
    columns,
    filters,
    data: data?.supplier_orders ?? [],
    getRowId: (order) => order.id,
    rowCount: data?.count ?? 0,
    isLoading,
    // @medusajs/ui 4.3 hands over the table row here, not the order its
    // types promise.
    onRowClick: (_, row) =>
      navigate((row as unknown as { original: SupplierOrder }).original.id),
    filtering: { state: filtering, onFilteringChange: setFiltering },
    sorting: { state: sorting, onSortingChange: setSorting },
    pagination: { state: pagination, onPaginationChange: setPagination },
  });

  return (
    <Container className="divide-y p-0">
      <DataTable instance={table}>
        <DataTable.Toolbar className="flex items-center justify-between gap-x-2">
          <div>
            <Heading level="h1">
              {t("topojsDropshipping.supplierOrders.title")}
            </Heading>
            <Text size="small" className="text-ui-fg-subtle">
              {t("topojsDropshipping.supplierOrders.subtitle")}
            </Text>
          </div>
          <div className="flex items-center gap-x-2">
            <DataTable.FilterMenu />
            <DataTable.SortingMenu />
          </div>
        </DataTable.Toolbar>
        <DataTable.Table
          emptyState={{
            empty: { heading: t("topojsDropshipping.supplierOrders.empty") },
            filtered: {
              heading: t("topojsDropshipping.supplierOrders.noResults"),
            },
          }}
        />
        <DataTable.Pagination />
      </DataTable>
    </Container>
  );
};

export const config = defineRouteConfig({
  label: "topojsDropshipping.supplierOrders.menu",
  translationNs: "translation",
  icon: TruckFast,
});

export default SupplierOrdersPage;
