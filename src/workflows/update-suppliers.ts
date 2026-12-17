import {
  createHook,
  createWorkflow,
  transform,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk";
import type { AdditionalData } from "@medusajs/framework/types";
import { toHandle } from "@medusajs/framework/utils";
import { updateSuppliersStep } from "./steps/update-suppliers";
import type { UpdateSupplierInput } from "./types";

export type UpdateSuppliersWorkflowInput = {
  suppliers: UpdateSupplierInput[];
} & AdditionalData;

export const updateSuppliersWorkflowId = "update-suppliers";

export const updateSuppliersWorkflow = createWorkflow(
  updateSuppliersWorkflowId,
  (input: UpdateSuppliersWorkflowInput) => {
    const toUpdate = transform(input, ({ suppliers }) =>
      suppliers.map((supplier) =>
        supplier.handle === undefined
          ? supplier
          : { ...supplier, handle: toHandle(supplier.handle) },
      ),
    );

    const suppliers = updateSuppliersStep(toUpdate);

    const suppliersUpdated = createHook("suppliersUpdated", {
      suppliers,
      additional_data: input.additional_data,
    });

    return new WorkflowResponse(suppliers, {
      hooks: [suppliersUpdated],
    });
  },
);
