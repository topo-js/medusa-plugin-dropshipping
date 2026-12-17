import {
  Container,
  DataTable,
  type DataTablePaginationState,
  Heading,
  useDataTable,
} from "@medusajs/ui";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { useSupplierOrderTableColumns } from "../hooks/table/use-supplier-order-table-columns";
import { useSupplierOrders } from "../lib/queries";
import type { Supplier, SupplierOrder } from "../lib/types";

const PAGE_SIZE = 10;

// The supplier's latest supplier orders.
export const SupplierOrderSection = ({ supplier }: { supplier: Supplier }) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const columns = useSupplierOrderTableColumns({ showSupplier: false });
  const [pagination, setPagination] = useState<DataTablePaginationState>({
    pageIndex: 0,
    pageSize: PAGE_SIZE,
  });

  const { data, isLoading } = useSupplierOrders({
    supplier_id: supplier.id,
    limit: pagination.pageSize,
    offset: pagination.pageIndex * pagination.pageSize,
  });

  const table = useDataTable({
    columns,
    data: data?.supplier_orders ?? [],
    getRowId: (order) => order.id,
    rowCount: data?.count ?? 0,
    isLoading,
    onRowClick: (_, row) =>
      navigate(
        `/supplier-orders/${(row as unknown as { original: SupplierOrder }).original.id}`,
      ),
    pagination: { state: pagination, onPaginationChange: setPagination },
  });

  return (
    <Container className="divide-y p-0">
      <DataTable instance={table}>
        <DataTable.Toolbar>
          <Heading level="h2">
            {t("topojsDropshipping.supplierOrders.title")}
          </Heading>
        </DataTable.Toolbar>
        <DataTable.Table
          emptyState={{
            empty: { heading: t("topojsDropshipping.supplierOrders.empty") },
          }}
        />
        <DataTable.Pagination />
      </DataTable>
    </Container>
  );
};
