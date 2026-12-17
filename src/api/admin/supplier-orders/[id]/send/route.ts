import type {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http";
import { sendSupplierOrderWorkflow } from "../../../../../workflows/send-supplier-order";
import { refetchSupplierOrder } from "../../helpers";

// Sends (or resends) a pending or failed supplier order by email.
export const POST = async (
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse,
) => {
  await refetchSupplierOrder(req.params.id, req.scope, ["id"]);

  await sendSupplierOrderWorkflow(req.scope).run({
    input: { id: req.params.id },
  });

  const supplierOrder = await refetchSupplierOrder(
    req.params.id,
    req.scope,
    req.queryConfig.fields,
  );

  res.json({ supplier_order: supplierOrder });
};
