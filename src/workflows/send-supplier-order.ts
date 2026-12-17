import {
  createWorkflow,
  transform,
  when,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk";
import { emitEventStep } from "@medusajs/medusa/core-flows";
import {
  SupplierOrderEvents,
  SupplierOrderStatus,
} from "../modules/dropshipping/types";
import { sendSupplierOrderStep } from "./steps/send-supplier-order";

export type SendSupplierOrderWorkflowInput = { id: string };

export const sendSupplierOrderWorkflowId = "send-supplier-order";

// Emails the supplier order to its supplier (template and channel from the
// plugin options) and emits supplier_order.sent or supplier_order.failed.
// Orders that are not pending or failed are left as they are.
export const sendSupplierOrderWorkflow = createWorkflow(
  sendSupplierOrderWorkflowId,
  (input: SendSupplierOrderWorkflowInput) => {
    const result = sendSupplierOrderStep(input.id);

    when({ result }, ({ result }) => result.sent).then(() => {
      emitEventStep({
        eventName: SupplierOrderEvents.SENT,
        data: { id: input.id },
      }).config({ name: "emit-supplier-order-sent" });
    });

    when(
      { result },
      ({ result }) => result.status === SupplierOrderStatus.FAILED,
    ).then(() => {
      emitEventStep({
        eventName: SupplierOrderEvents.FAILED,
        data: { id: input.id },
      }).config({ name: "emit-supplier-order-failed" });
    });

    return new WorkflowResponse(
      transform({ input, result }, ({ input, result }) => ({
        id: input.id,
        ...result,
      })),
    );
  },
);
