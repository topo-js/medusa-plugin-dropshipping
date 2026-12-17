import type {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http";
import { ContainerRegistrationKeys } from "@medusajs/framework/utils";
import type { GetAdminSupplierOrdersSchemaType } from "./validators";

export const GET = async (
  req: AuthenticatedMedusaRequest<unknown, GetAdminSupplierOrdersSchemaType>,
  res: MedusaResponse,
) => {
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY);
  const { data: supplierOrders, metadata } = await query.graph({
    entity: "supplier_order",
    fields: req.queryConfig.fields,
    filters: req.filterableFields,
    pagination: req.queryConfig.pagination,
  });

  res.json({
    supplier_orders: supplierOrders,
    count: metadata?.count ?? supplierOrders.length,
    offset: metadata?.skip ?? 0,
    limit: metadata?.take ?? supplierOrders.length,
  });
};
