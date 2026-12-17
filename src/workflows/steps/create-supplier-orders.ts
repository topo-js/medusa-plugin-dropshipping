import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk";
import { DROPSHIPPING_MODULE } from "../../modules/dropshipping";
import type DropshippingModuleService from "../../modules/dropshipping/service";
import type { SupplierOrderDraft } from "../utils/group-order-items-by-supplier";

export type CreateSupplierOrdersStepInput = {
  order_id: string;
  currency_code: string;
  drafts: SupplierOrderDraft[];
};

type SupplierOrderDTO = Awaited<
  ReturnType<DropshippingModuleService["createSupplierOrders"]>
>[number];

export const createSupplierOrdersStepId = "create-supplier-orders";

// One supplier order per draft. Does nothing if the order already has supplier
// orders, so running it twice for the same order is safe.
export const createSupplierOrdersStep = createStep(
  createSupplierOrdersStepId,
  async (input: CreateSupplierOrdersStepInput, { container }) => {
    const service =
      container.resolve<DropshippingModuleService>(DROPSHIPPING_MODULE);

    const [existing] = await service.listSupplierOrders(
      { order_id: input.order_id },
      { take: 1 },
    );

    if (existing || !input.drafts.length) {
      return new StepResponse([] as SupplierOrderDTO[], [] as string[]);
    }

    const created = await service.createSupplierOrders(
      input.drafts.map((draft) => ({
        order_id: input.order_id,
        currency_code: input.currency_code,
        supplier_id: draft.supplier_id,
        location_id: draft.location_id,
      })),
    );

    await service.createSupplierOrderItems(
      input.drafts.flatMap((draft, i) =>
        draft.items.map((item) => ({
          ...item,
          supplier_order_id: created[i].id,
        })),
      ),
    );

    return new StepResponse(
      created as SupplierOrderDTO[],
      created.map((order) => order.id),
    );
  },
  async (ids, { container }) => {
    if (!ids?.length) {
      return;
    }

    const service =
      container.resolve<DropshippingModuleService>(DROPSHIPPING_MODULE);

    await service.deleteSupplierOrders(ids);
  },
);
