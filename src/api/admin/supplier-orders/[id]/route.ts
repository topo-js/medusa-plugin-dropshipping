import type {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http";
import { updateSupplierOrdersWorkflow } from "../../../../workflows/update-supplier-orders";
import { refetchSupplierOrder } from "../helpers";
import type { PostAdminUpdateSupplierOrderSchemaType } from "../validators";

export const GET = async (
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse,
) => {
  const supplierOrder = await refetchSupplierOrder(
    req.params.id,
    req.scope,
    req.queryConfig.fields,
  );

  res.json({ supplier_order: supplierOrder });
};

export const POST = async (
  req: AuthenticatedMedusaRequest<PostAdminUpdateSupplierOrderSchemaType>,
  res: MedusaResponse,
) => {
  const { additional_data, ...update } = req.validatedBody;

  await updateSupplierOrdersWorkflow(req.scope).run({
    input: {
      supplier_orders: [{ id: req.params.id, ...update }],
      additional_data,
    },
  });

  const supplierOrder = await refetchSupplierOrder(
    req.params.id,
    req.scope,
    req.queryConfig.fields,
  );

  res.json({ supplier_order: supplierOrder });
};
