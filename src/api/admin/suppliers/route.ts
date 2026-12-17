import type {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http";
import { ContainerRegistrationKeys } from "@medusajs/framework/utils";
import { createSuppliersWorkflow } from "../../../workflows/create-suppliers";
import { refetchSupplier } from "./helpers";
import type {
  GetAdminSuppliersSchemaType,
  PostAdminCreateSupplierSchemaType,
} from "./validators";

export const GET = async (
  req: AuthenticatedMedusaRequest<unknown, GetAdminSuppliersSchemaType>,
  res: MedusaResponse,
) => {
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY);
  const { data: suppliers, metadata } = await query.graph({
    entity: "supplier",
    fields: req.queryConfig.fields,
    filters: req.filterableFields,
    pagination: req.queryConfig.pagination,
  });

  res.json({
    suppliers,
    count: metadata?.count ?? suppliers.length,
    offset: metadata?.skip ?? 0,
    limit: metadata?.take ?? suppliers.length,
  });
};

export const POST = async (
  req: AuthenticatedMedusaRequest<PostAdminCreateSupplierSchemaType>,
  res: MedusaResponse,
) => {
  const { additional_data, ...supplier } = req.validatedBody;

  const { result } = await createSuppliersWorkflow(req.scope).run({
    input: { suppliers: [supplier], additional_data },
  });

  res.status(201).json({
    supplier: await refetchSupplier(
      result[0].id,
      req.scope,
      req.queryConfig.fields,
    ),
  });
};
