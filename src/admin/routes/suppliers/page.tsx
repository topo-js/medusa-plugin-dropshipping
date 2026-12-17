import { defineRouteConfig } from "@medusajs/admin-sdk";
import { BuildingStorefront, PencilSquare, Trash } from "@medusajs/icons";
import {
  Container,
  createDataTableColumnHelper,
  DataTable,
  type DataTablePaginationState,
  type DataTableSortingState,
  Heading,
  StatusBadge,
  Text,
  toast,
  useDataTable,
  usePrompt,
} from "@medusajs/ui";
import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { CreateSupplierForm } from "../../components/create-supplier-form";
import { useDeleteSupplier, useSuppliers } from "../../lib/queries";
import type { Supplier } from "../../lib/types";

const PAGE_SIZE = 20;

const columnHelper = createDataTableColumnHelper<Supplier>();

const SuppliersPage = () => {
  const { t } = useTranslation();
  const prompt = usePrompt();
  const remove = useDeleteSupplier();
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [sorting, setSorting] = useState<DataTableSortingState | null>(null);
  const [pagination, setPagination] = useState<DataTablePaginationState>({
    pageIndex: 0,
    pageSize: PAGE_SIZE,
  });

  const { data, isLoading, error } = useSuppliers({
    q: search,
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

  const columns = useMemo(() => {
    const confirmDelete = async (supplier: Supplier) => {
      const ok = await prompt({
        title: t("topojsDropshipping.deletePrompt.title", {
          name: supplier.name,
        }),
        description: t("topojsDropshipping.deletePrompt.description"),
        confirmText: t("topojsDropshipping.deletePrompt.confirm"),
        cancelText: t("topojsDropshipping.actions.cancel"),
      });

      if (!ok) {
        return;
      }

      remove.mutate(supplier.id, {
        onSuccess: () => toast.success(t("topojsDropshipping.toast.deleted")),
        onError: (err) =>
          toast.error(
            t("topojsDropshipping.toast.deleteFailed", {
              message: err.message,
            }),
          ),
      });
    };

    return [
      columnHelper.accessor("name", {
        header: t("topojsDropshipping.fields.name"),
        enableSorting: true,
        sortLabel: t("topojsDropshipping.fields.name"),
      }),
      columnHelper.accessor("email", {
        header: t("topojsDropshipping.fields.email"),
        cell: ({ getValue }) => getValue() ?? "-",
      }),
      columnHelper.accessor("stock_location.name", {
        header: t("topojsDropshipping.fields.stockLocation"),
        cell: ({ row }) => row.original.stock_location?.name ?? "-",
      }),
      columnHelper.accessor("is_active", {
        header: t("topojsDropshipping.fields.status"),
        cell: ({ getValue }) => (
          <StatusBadge color={getValue() ? "green" : "grey"}>
            {t(
              getValue()
                ? "topojsDropshipping.active"
                : "topojsDropshipping.inactive",
            )}
          </StatusBadge>
        ),
      }),
      columnHelper.action({
        actions: [
          [
            {
              label: t("actions.edit"),
              icon: <PencilSquare />,
              onClick: ({ row }) => navigate(`${row.original.id}/edit`),
            },
          ],
          [
            {
              label: t("actions.delete"),
              icon: <Trash />,
              onClick: ({ row }) => confirmDelete(row.original),
            },
          ],
        ],
      }),
    ];
  }, [navigate, prompt, remove, t]);

  const table = useDataTable({
    columns,
    data: data?.suppliers ?? [],
    getRowId: (supplier) => supplier.id,
    rowCount: data?.count ?? 0,
    isLoading,
    // @medusajs/ui 4.3 hands over the table row here, not the supplier its
    // types promise.
    onRowClick: (_, row) =>
      navigate((row as unknown as { original: Supplier }).original.id),
    search: { state: search, onSearchChange: setSearch },
    sorting: { state: sorting, onSortingChange: setSorting },
    pagination: { state: pagination, onPaginationChange: setPagination },
  });

  return (
    <Container className="divide-y p-0">
      <div className="flex items-center justify-between px-6 py-4">
        <div>
          <Heading level="h1">
            {t("topojsDropshipping.suppliers.title")}
          </Heading>
          <Text size="small" className="text-ui-fg-subtle">
            {t("topojsDropshipping.suppliers.subtitle")}
          </Text>
        </div>
        <CreateSupplierForm />
      </div>
      <DataTable instance={table}>
        <DataTable.Toolbar className="flex items-center justify-end gap-x-2">
          <DataTable.Search
            placeholder={t("topojsDropshipping.suppliers.search")}
          />
          <DataTable.SortingMenu />
        </DataTable.Toolbar>
        <DataTable.Table
          emptyState={{
            empty: { heading: t("topojsDropshipping.suppliers.empty") },
            filtered: { heading: t("topojsDropshipping.suppliers.noResults") },
          }}
        />
        <DataTable.Pagination />
      </DataTable>
    </Container>
  );
};

export const config = defineRouteConfig({
  label: "topojsDropshipping.suppliers.menu",
  translationNs: "translation",
  icon: BuildingStorefront,
});

export default SuppliersPage;
