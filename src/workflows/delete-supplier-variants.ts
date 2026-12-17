import {
  createWorkflow,
  transform,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk";
import { removeRemoteLinkStep } from "@medusajs/medusa/core-flows";
import { DROPSHIPPING_MODULE } from "../modules/dropshipping";
import { deleteSupplierVariantsStep } from "./steps/delete-supplier-variants";

export type DeleteSupplierVariantsWorkflowInput = { ids: string[] };

export const deleteSupplierVariantsWorkflowId = "delete-supplier-variants";

// Deletes offers and their links to product variants. Stock already synced to
// the supplier's location stays until the next sync or a manual change.
export const deleteSupplierVariantsWorkflow = createWorkflow(
  deleteSupplierVariantsWorkflowId,
  (input: DeleteSupplierVariantsWorkflowInput) => {
    const ids = deleteSupplierVariantsStep(input.ids);

    removeRemoteLinkStep(
      transform(input, ({ ids }): Record<string, Record<string, string[]>> => ({
        [DROPSHIPPING_MODULE]: { supplier_variant_id: ids },
      })),
    );

    return new WorkflowResponse(ids);
  },
);
