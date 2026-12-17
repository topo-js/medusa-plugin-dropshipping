import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk";
import { MedusaError } from "@medusajs/framework/utils";
import { DROPSHIPPING_MODULE } from "../../modules/dropshipping";
import type DropshippingModuleService from "../../modules/dropshipping/service";
import { SupplierOrderStatus } from "../../modules/dropshipping/types";

export const validateSupplierOrderShippableStepId =
  "validate-supplier-order-shippable";

// Returns the supplier order with its items; throws if it already shipped or
// was canceled.
export const validateSupplierOrderShippableStep = createStep(
  validateSupplierOrderShippableStepId,
  async (id: string, { container }) => {
    const service =
      container.resolve<DropshippingModuleService>(DROPSHIPPING_MODULE);

    const supplierOrder = await service.retrieveSupplierOrder(id, {
      relations: ["items"],
    });

    if (
      supplierOrder.status === SupplierOrderStatus.SHIPPED ||
      supplierOrder.status === SupplierOrderStatus.CANCELED
    ) {
      throw new MedusaError(
        MedusaError.Types.NOT_ALLOWED,
        `Supplier order ${id} is ${supplierOrder.status}`,
      );
    }

    return new StepResponse({
      id: supplierOrder.id,
      order_id: supplierOrder.order_id,
      location_id: supplierOrder.location_id,
      fulfillment_id: supplierOrder.fulfillment_id,
      items: supplierOrder.items.map((item) => ({
        id: item.line_item_id,
        quantity: item.quantity,
      })),
    });
  },
);
