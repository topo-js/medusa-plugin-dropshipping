import type {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http";
import { MedusaError } from "@medusajs/framework/utils";
import { DROPSHIPPING_MODULE } from "../../../../../../modules/dropshipping";
import type DropshippingModuleService from "../../../../../../modules/dropshipping/service";
import { deleteSupplierVariantsWorkflow } from "../../../../../../workflows/delete-supplier-variants";

export const DELETE = async (
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse,
) => {
  const { id, supplierVariantId } = req.params;
  const service =
    req.scope.resolve<DropshippingModuleService>(DROPSHIPPING_MODULE);

  const [offer] = await service.listSupplierVariants({
    id: supplierVariantId,
    supplier_id: id,
  });

  if (!offer) {
    throw new MedusaError(
      MedusaError.Types.NOT_FOUND,
      `Supplier variant with id: ${supplierVariantId} was not found`,
    );
  }

  await deleteSupplierVariantsWorkflow(req.scope).run({
    input: { ids: [supplierVariantId] },
  });

  res.json({
    id: supplierVariantId,
    object: "supplier_variant",
    deleted: true,
  });
};
