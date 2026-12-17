import {
  createWorkflow,
  transform,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk";
import { removeRemoteLinkStep } from "@medusajs/medusa/core-flows";
import { DROPSHIPPING_MODULE } from "../modules/dropshipping";
import { deleteSupplierCategoriesStep } from "./steps/delete-supplier-categories";

export type DeleteSupplierCategoriesWorkflowInput = { ids: string[] };

export const deleteSupplierCategoriesWorkflowId = "delete-supplier-categories";

export const deleteSupplierCategoriesWorkflow = createWorkflow(
  deleteSupplierCategoriesWorkflowId,
  (input: DeleteSupplierCategoriesWorkflowInput) => {
    const ids = deleteSupplierCategoriesStep(input.ids);

    removeRemoteLinkStep(
      transform(input, ({ ids }): Record<string, Record<string, string[]>> => ({
        [DROPSHIPPING_MODULE]: { supplier_category_id: ids },
      })),
    );

    return new WorkflowResponse(ids);
  },
);
