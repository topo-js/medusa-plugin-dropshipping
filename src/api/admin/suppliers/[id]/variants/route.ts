import type {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http";
import { ContainerRegistrationKeys } from "@medusajs/framework/utils";
import { upsertSupplierVariantsWorkflow } from "../../../../../workflows/upsert-supplier-variants";
import { refetchSupplier } from "../../helpers";
import type {
  GetAdminSupplierVariantsSchemaType,
  PostAdminUpsertSupplierVariantsSchemaType,
} from "../../validators";

// The supplier's offers, with the product variant each one supplies.
export const GET = async (
  req: AuthenticatedMedusaRequest<unknown, GetAdminSupplierVariantsSchemaType>,
  res: MedusaResponse,
) => {
  await refetchSupplier(req.params.id, req.scope, ["id"]);

  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY);
  const { q, ...filters } = req.filterableFields as Record<string, unknown>;
  const { data: supplierVariants, metadata } = await query.graph({
    entity: "supplier_variant",
    fields: req.queryConfig.fields,
    filters: {
      ...filters,
      supplier_id: req.params.id,
      ...(q ? { external_id: { $ilike: `%${q}%` } } : {}),
    },
    pagination: req.queryConfig.pagination,
  });

  res.json({
    supplier_variants: supplierVariants,
    count: metadata?.count ?? supplierVariants.length,
    offset: metadata?.skip ?? 0,
    limit: metadata?.take ?? supplierVariants.length,
  });
};

// Creates or updates offers by external_id (up to 500 per request).
export const POST = async (
  req: AuthenticatedMedusaRequest<PostAdminUpsertSupplierVariantsSchemaType>,
  res: MedusaResponse,
) => {
  const { additional_data, supplier_variants } = req.validatedBody;

  const { result } = await upsertSupplierVariantsWorkflow(req.scope).run({
    input: { supplier_id: req.params.id, supplier_variants, additional_data },
  });

  res.json({ supplier_variants: result });
};
