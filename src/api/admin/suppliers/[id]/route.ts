import type {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http";
import { deleteSuppliersWorkflow } from "../../../../workflows/delete-suppliers";
import { updateSuppliersWorkflow } from "../../../../workflows/update-suppliers";
import { refetchSupplier } from "../helpers";
import type { PostAdminUpdateSupplierSchemaType } from "../validators";

export const GET = async (
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse,
) => {
  const supplier = await refetchSupplier(
    req.params.id,
    req.scope,
    req.queryConfig.fields,
  );

  res.json({ supplier });
};

export const POST = async (
  req: AuthenticatedMedusaRequest<PostAdminUpdateSupplierSchemaType>,
  res: MedusaResponse,
) => {
  const { additional_data, ...update } = req.validatedBody;

  await updateSuppliersWorkflow(req.scope).run({
    input: { suppliers: [{ id: req.params.id, ...update }], additional_data },
  });

  const supplier = await refetchSupplier(
    req.params.id,
    req.scope,
    req.queryConfig.fields,
  );

  res.json({ supplier });
};

export const DELETE = async (
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse,
) => {
  await deleteSuppliersWorkflow(req.scope).run({
    input: { ids: [req.params.id] },
  });

  res.json({ id: req.params.id, object: "supplier", deleted: true });
};
