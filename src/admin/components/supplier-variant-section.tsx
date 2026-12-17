import { Trash } from "@medusajs/icons";
import {
  Container,
  createDataTableColumnHelper,
  DataTable,
  type DataTablePaginationState,
  Heading,
  StatusBadge,
  Text,
  toast,
  useDataTable,
  usePrompt,
} from "@medusajs/ui";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { useDeleteSupplierVariant, useSupplierVariants } from "../lib/queries";
import type { Supplier, SupplierVariant } from "../lib/types";
import { formatAmount, formatDate } from "../lib/utils";

const PAGE_SIZE = 10;

const columnHelper = createDataTableColumnHelper<SupplierVariant>();

// What the supplier offers: one row per product variant, with its cost.
export const SupplierVariantSection = ({
  supplier,
}: {
  supplier: Supplier;
}) => {
  const { t, i18n } = useTranslation();
  const prompt = usePrompt();
  const navigate = useNavigate();
  const remove = useDeleteSupplierVariant();
  const [search, setSearch] = useState("");
  const [pagination, setPagination] = useState<DataTablePaginationState>({
    pageIndex: 0,
    pageSize: PAGE_SIZE,
  });

  const { data, isLoading } = useSupplierVariants(supplier.id, {
    q: search,
    limit: pagination.pageSize,
    offset: pagination.pageIndex * pagination.pageSize,
  });

  const columns = useMemo(
    () => [
      columnHelper.accessor("product_variant.product.title", {
        header: t("topojsDropshipping.fields.product"),
        cell: ({ row }) => {
          const variant = row.original.product_variant;

          return variant ? (
            <div className="flex flex-col">
              <Text size="small" leading="compact" weight="plus">
                {variant.product?.title ?? "-"}
              </Text>
              <Text
                size="small"
                leading="compact"
                className="text-ui-fg-subtle"
              >
                {[variant.title, variant.sku].filter(Boolean).join(" · ")}
              </Text>
            </div>
          ) : (
            "-"
          );
        },
      }),
      columnHelper.accessor("external_id", {
        header: t("topojsDropshipping.fields.externalId"),
      }),
      columnHelper.accessor("cost_amount", {
        header: t("topojsDropshipping.fields.costAmount"),
        cell: ({ row }) =>
          formatAmount(
            row.original.cost_amount,
            row.original.currency_code,
            i18n.language,
          ),
      }),
      columnHelper.accessor("is_available", {
        header: t("topojsDropshipping.fields.available"),
        cell: ({ getValue }) => (
          <StatusBadge color={getValue() ? "green" : "red"}>
            {t(getValue() ? "topojsDropshipping.yes" : "topojsDropshipping.no")}
          </StatusBadge>
        ),
      }),
      columnHelper.accessor("synced_at", {
        header: t("topojsDropshipping.fields.syncedAt"),
        cell: ({ getValue }) => formatDate(getValue(), i18n.language),
      }),
      columnHelper.action({
        actions: [
          {
            label: t("topojsDropshipping.actions.remove"),
            icon: <Trash />,
            onClick: async ({ row }) => {
              const ok = await prompt({
                title: t("topojsDropshipping.offers.removePrompt.title"),
                description: t(
                  "topojsDropshipping.offers.removePrompt.description",
                  { ref: row.original.external_id },
                ),
                confirmText: t("topojsDropshipping.actions.remove"),
                cancelText: t("topojsDropshipping.actions.cancel"),
              });

              if (!ok) {
                return;
              }

              remove.mutate(
                { supplierId: supplier.id, id: row.original.id },
                {
                  onSuccess: () =>
                    toast.success(t("topojsDropshipping.toast.deleted")),
                  onError: (err) =>
                    toast.error(
                      t("topojsDropshipping.toast.deleteFailed", {
                        message: err.message,
                      }),
                    ),
                },
              );
            },
          },
        ],
      }),
    ],
    [i18n.language, prompt, remove, supplier.id, t],
  );

  const table = useDataTable({
    columns,
    data: data?.supplier_variants ?? [],
    getRowId: (offer) => offer.id,
    rowCount: data?.count ?? 0,
    isLoading,
    onRowClick: (_, row) => {
      const productId = (row as unknown as { original: SupplierVariant })
        .original.product_variant?.product?.id;

      if (productId) {
        navigate(`/products/${productId}`);
      }
    },
    search: { state: search, onSearchChange: setSearch },
    pagination: { state: pagination, onPaginationChange: setPagination },
  });

  return (
    <Container className="divide-y p-0">
      <DataTable instance={table}>
        <DataTable.Toolbar className="flex items-center justify-between gap-x-2">
          <div>
            <Heading level="h2">{t("topojsDropshipping.offers.title")}</Heading>
            <Text size="small" className="text-ui-fg-subtle">
              {t("topojsDropshipping.offers.subtitle")}
            </Text>
          </div>
          <DataTable.Search
            placeholder={t("topojsDropshipping.offers.search")}
          />
        </DataTable.Toolbar>
        <DataTable.Table
          emptyState={{
            empty: { heading: t("topojsDropshipping.offers.empty") },
            filtered: { heading: t("topojsDropshipping.offers.noResults") },
          }}
        />
        <DataTable.Pagination />
      </DataTable>
    </Container>
  );
};
