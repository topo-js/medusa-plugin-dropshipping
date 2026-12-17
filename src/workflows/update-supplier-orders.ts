import {
  createHook,
  createWorkflow,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk";
import type { AdditionalData } from "@medusajs/framework/types";
import { updateSupplierOrdersStep } from "./steps/update-supplier-orders";
import type { UpdateSupplierOrderInput } from "./types";

export type UpdateSupplierOrdersWorkflowInput = {
  supplier_orders: UpdateSupplierOrderInput[];
} & AdditionalData;

export const updateSupplierOrdersWorkflowId = "update-supplier-orders";

// Changes status, the supplier's order number or tracking. To mark an order as
// shipped with a Medusa fulfillment, use shipSupplierOrderWorkflow instead.
export const updateSupplierOrdersWorkflow = createWorkflow(
  updateSupplierOrdersWorkflowId,
  (input: UpdateSupplierOrdersWorkflowInput) => {
    const supplierOrders = updateSupplierOrdersStep(input.supplier_orders);

    const supplierOrdersUpdated = createHook("supplierOrdersUpdated", {
      supplier_orders: supplierOrders,
      additional_data: input.additional_data,
    });

    return new WorkflowResponse(supplierOrders, {
      hooks: [supplierOrdersUpdated],
    });
  },
);
