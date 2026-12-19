import { MedusaService } from "@medusajs/framework/utils";
import Supplier from "./models/supplier";
import SupplierCategory from "./models/supplier-category";
import SupplierOrder from "./models/supplier-order";
import SupplierOrderItem from "./models/supplier-order-item";
import SupplierVariant from "./models/supplier-variant";
import {
  DEFAULT_MAX_SEND_ATTEMPTS,
  DEFAULT_SUPPLIER_ORDER_CHANNEL,
  DEFAULT_SUPPLIER_ORDER_TEMPLATE,
  type DropshippingModuleOptions,
} from "./types";

// Generated CRUD: listSuppliers, createSupplierVariants, updateSupplierOrders,
// softDeleteSupplierCategories...
class DropshippingModuleService extends MedusaService({
  Supplier,
  SupplierVariant,
  SupplierOrder,
  SupplierOrderItem,
  SupplierCategory,
}) {
  protected readonly options_: Required<DropshippingModuleOptions>;

  // Medusa passes (container, options); both go on to MedusaService.
  constructor(
    ...args: [Record<string, unknown>, DropshippingModuleOptions?, ...unknown[]]
  ) {
    super(...args);
    const [, options = {}] = args;

    this.options_ = {
      template: options.template || DEFAULT_SUPPLIER_ORDER_TEMPLATE,
      channel: options.channel || DEFAULT_SUPPLIER_ORDER_CHANNEL,
      notifySuppliers: options.notifySuppliers ?? true,
      createFulfillment: options.createFulfillment ?? true,
      senders: options.senders ?? {},
      maxSendAttempts: options.maxSendAttempts ?? DEFAULT_MAX_SEND_ATTEMPTS,
      cancelOrderOnRejection: options.cancelOrderOnRejection ?? false,
    };
  }

  // Async: Medusa requires every public service method to be.
  async getOptions(): Promise<Required<DropshippingModuleOptions>> {
    return { ...this.options_ };
  }
}

export default DropshippingModuleService;
