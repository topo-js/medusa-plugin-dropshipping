import type {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http";
import { shipSupplierOrderWorkflow } from "../../../../../workflows/ship-supplier-order";
import { refetchSupplierOrder } from "../../helpers";
import type { PostAdminShipSupplierOrderSchemaType } from "../../validators";

// Marks the supplier order as shipped, with the Medusa fulfillment and shipment.
export const POST = async (
  req: AuthenticatedMedusaRequest<PostAdminShipSupplierOrderSchemaType>,
  res: MedusaResponse,
) => {
  const { additional_data, ...body } = req.validatedBody;

  await shipSupplierOrderWorkflow(req.scope).run({
    input: { id: req.params.id, ...body, additional_data },
  });

  const supplierOrder = await refetchSupplierOrder(
    req.params.id,
    req.scope,
    req.queryConfig.fields,
  );

  res.json({ supplier_order: supplierOrder });
};
