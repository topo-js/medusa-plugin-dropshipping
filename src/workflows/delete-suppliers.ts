import {
  createWorkflow,
  transform,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk";
import { removeRemoteLinkStep } from "@medusajs/medusa/core-flows";
import { DROPSHIPPING_MODULE } from "../modules/dropshipping";
import { deleteSuppliersStep } from "./steps/delete-suppliers";

export type DeleteSuppliersWorkflowInput = { ids: string[] };

export const deleteSuppliersWorkflowId = "delete-suppliers";

// Deletes the suppliers, their offers and category mappings, and their links.
// The stock location stays (with its stock): delete it in Settings > Locations
// to stop selling from it.
export const deleteSuppliersWorkflow = createWorkflow(
  deleteSuppliersWorkflowId,
  (input: DeleteSuppliersWorkflowInput) => {
    const ids = deleteSuppliersStep(input.ids);

    removeRemoteLinkStep(
      transform(input, ({ ids }): Record<string, Record<string, string[]>> => ({
        [DROPSHIPPING_MODULE]: { supplier_id: ids },
      })),
    );

    return new WorkflowResponse(ids);
  },
);
