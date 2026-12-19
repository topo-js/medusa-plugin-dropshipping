import {
  createWorkflow,
  transform,
  when,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk";
import {
  acquireLockStep,
  emitEventStep,
  releaseLockStep,
} from "@medusajs/medusa/core-flows";
import {
  SupplierOrderEvents,
  SupplierOrderStatus,
} from "../modules/dropshipping/types";
import { sendSupplierOrderStep } from "./steps/send-supplier-order";

export type SendSupplierOrderWorkflowInput = { id: string };

export const sendSupplierOrderWorkflowId = "send-supplier-order";

// Sends the supplier order to its supplier, through its API (the senders
// option) or by email, and emits supplier_order.sent or supplier_order.failed
// ({ id, rejected }). Orders that are not pending or failed are left as they
// are. Locked per supplier order, so the retry job and the admin's "send
// again" never send it twice at once.
export const sendSupplierOrderWorkflow = createWorkflow(
  sendSupplierOrderWorkflowId,
  (input: SendSupplierOrderWorkflowInput) => {
    const lockKey = transform(input, ({ id }) => `send-supplier-order:${id}`);

    acquireLockStep({ key: lockKey, timeout: 30, ttl: 120 });

    const result = sendSupplierOrderStep(input.id);

    releaseLockStep({ key: lockKey });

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
        data: transform({ input, result }, ({ input, result }) => ({
          id: input.id,
          rejected: result.rejected,
        })),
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
