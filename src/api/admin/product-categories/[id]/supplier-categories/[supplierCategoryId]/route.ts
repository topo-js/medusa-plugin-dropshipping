import type {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http";
import { deleteSupplierCategoriesWorkflow } from "../../../../../../workflows/delete-supplier-categories";

// Deletes the supplier category, and with it its mapping.
export const DELETE = async (
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse,
) => {
  const id = req.params.supplierCategoryId;

  await deleteSupplierCategoriesWorkflow(req.scope).run({
    input: { ids: [id] },
  });

  res.json({ id, object: "supplier_category", deleted: true });
};
