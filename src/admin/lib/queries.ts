import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { sdk } from "./sdk";
import type {
  ProductSupplierVariantsResponse,
  Supplier,
  SupplierCategory,
  SupplierInput,
  SupplierListResponse,
  SupplierOrderListResponse,
  SupplierOrderResponse,
  SupplierOrderStatus,
  SupplierResponse,
  SupplierVariantListResponse,
} from "./types";

// Every query key of the plugin starts with this, so one invalidation
// refreshes suppliers, offers and supplier orders alike.
const DROPSHIPPING = "topojs-dropshipping";

const useInvalidate = () => {
  const client = useQueryClient();

  return () => client.invalidateQueries({ queryKey: [DROPSHIPPING] });
};

type PageQuery = { q?: string; limit: number; offset: number; order?: string };

export const useSuppliers = (query: PageQuery) =>
  useQuery({
    queryKey: [DROPSHIPPING, "suppliers", query],
    queryFn: () =>
      sdk.client.fetch<SupplierListResponse>("/admin/suppliers", {
        query: { ...query, q: query.q || undefined },
      }),
    placeholderData: keepPreviousData,
  });

export const supplierDetailQuery = (id: string) => ({
  queryKey: [DROPSHIPPING, "supplier", id],
  queryFn: () => sdk.client.fetch<SupplierResponse>(`/admin/suppliers/${id}`),
});

export const useSupplier = (id: string, initialData?: SupplierResponse) =>
  useQuery({ ...supplierDetailQuery(id), initialData });

export const useCreateSupplier = () => {
  const invalidate = useInvalidate();

  return useMutation({
    mutationFn: (body: SupplierInput) =>
      sdk.client.fetch<{ supplier: Supplier }>("/admin/suppliers", {
        method: "POST",
        body,
      }),
    onSuccess: invalidate,
  });
};

export const useUpdateSupplier = (id: string) => {
  const invalidate = useInvalidate();

  return useMutation({
    mutationFn: (body: Partial<SupplierInput>) =>
      sdk.client.fetch<{ supplier: Supplier }>(`/admin/suppliers/${id}`, {
        method: "POST",
        body,
      }),
    onSuccess: invalidate,
  });
};

export const useDeleteSupplier = () => {
  const invalidate = useInvalidate();

  return useMutation({
    mutationFn: (id: string) =>
      sdk.client.fetch(`/admin/suppliers/${id}`, { method: "DELETE" }),
    onSuccess: invalidate,
  });
};

export const useSupplierVariants = (supplierId: string, query: PageQuery) =>
  useQuery({
    queryKey: [DROPSHIPPING, "supplier-variants", supplierId, query],
    queryFn: () =>
      sdk.client.fetch<SupplierVariantListResponse>(
        `/admin/suppliers/${supplierId}/variants`,
        { query: { ...query, q: query.q || undefined } },
      ),
    placeholderData: keepPreviousData,
  });

export type UpsertSupplierVariantBody = {
  external_id: string;
  variant_id?: string;
  cost_amount?: number | null;
  currency_code?: string | null;
  is_available?: boolean;
};

export const useUpsertSupplierVariant = (supplierId: string) => {
  const invalidate = useInvalidate();

  return useMutation({
    mutationFn: (body: UpsertSupplierVariantBody) =>
      sdk.client.fetch(`/admin/suppliers/${supplierId}/variants`, {
        method: "POST",
        body: { supplier_variants: [body] },
      }),
    onSuccess: invalidate,
  });
};

export const useDeleteSupplierVariant = () => {
  const invalidate = useInvalidate();

  return useMutation({
    mutationFn: ({ supplierId, id }: { supplierId: string; id: string }) =>
      sdk.client.fetch(`/admin/suppliers/${supplierId}/variants/${id}`, {
        method: "DELETE",
      }),
    onSuccess: invalidate,
  });
};

export const useProductSupplierVariants = (productId: string) =>
  useQuery({
    queryKey: [DROPSHIPPING, "product", productId],
    queryFn: () =>
      sdk.client.fetch<ProductSupplierVariantsResponse>(
        `/admin/products/${productId}/supplier-variants`,
      ),
  });

export type SupplierOrderQuery = {
  limit: number;
  offset: number;
  order?: string;
  status?: SupplierOrderStatus[];
  supplier_id?: string;
  order_id?: string;
};

export const useSupplierOrders = (query: SupplierOrderQuery) =>
  useQuery({
    queryKey: [DROPSHIPPING, "supplier-orders", query],
    queryFn: () =>
      sdk.client.fetch<SupplierOrderListResponse>("/admin/supplier-orders", {
        query: {
          ...query,
          status: query.status?.length ? query.status : undefined,
        },
      }),
    placeholderData: keepPreviousData,
  });

export const supplierOrderDetailQuery = (id: string) => ({
  queryKey: [DROPSHIPPING, "supplier-order", id],
  queryFn: () =>
    sdk.client.fetch<SupplierOrderResponse>(`/admin/supplier-orders/${id}`),
});

export const useSupplierOrder = (
  id: string,
  initialData?: SupplierOrderResponse,
) => useQuery({ ...supplierOrderDetailQuery(id), initialData });

export const useUpdateSupplierOrder = (id: string) => {
  const invalidate = useInvalidate();

  return useMutation({
    mutationFn: (body: {
      status?: Exclude<SupplierOrderStatus, "shipped">;
      external_id?: string | null;
    }) =>
      sdk.client.fetch<SupplierOrderResponse>(`/admin/supplier-orders/${id}`, {
        method: "POST",
        body,
      }),
    onSuccess: invalidate,
  });
};

export const useSendSupplierOrder = (id: string) => {
  const invalidate = useInvalidate();

  return useMutation({
    mutationFn: () =>
      sdk.client.fetch<SupplierOrderResponse>(
        `/admin/supplier-orders/${id}/send`,
        { method: "POST" },
      ),
    onSuccess: invalidate,
  });
};

export const useShipSupplierOrder = (id: string) => {
  const invalidate = useInvalidate();

  return useMutation({
    mutationFn: (body: {
      tracking_number?: string | null;
      tracking_url?: string | null;
      no_notification?: boolean;
    }) =>
      sdk.client.fetch<SupplierOrderResponse>(
        `/admin/supplier-orders/${id}/ship`,
        { method: "POST", body },
      ),
    onSuccess: invalidate,
  });
};

export const useCategorySupplierCategories = (categoryId: string) =>
  useQuery({
    queryKey: [DROPSHIPPING, "category", categoryId],
    queryFn: () =>
      sdk.client.fetch<{ supplier_categories: SupplierCategory[] }>(
        `/admin/product-categories/${categoryId}/supplier-categories`,
      ),
  });

export const useAddCategorySupplierCategory = (categoryId: string) => {
  const invalidate = useInvalidate();

  return useMutation({
    mutationFn: (body: {
      supplier_id: string;
      external_id: string;
      name?: string | null;
    }) =>
      sdk.client.fetch(
        `/admin/product-categories/${categoryId}/supplier-categories`,
        { method: "POST", body },
      ),
    onSuccess: invalidate,
  });
};

export const useRemoveCategorySupplierCategory = (categoryId: string) => {
  const invalidate = useInvalidate();

  return useMutation({
    mutationFn: (id: string) =>
      sdk.client.fetch(
        `/admin/product-categories/${categoryId}/supplier-categories/${id}`,
        { method: "DELETE" },
      ),
    onSuccess: invalidate,
  });
};
