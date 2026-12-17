import { defineMiddlewares } from "@medusajs/framework/http";
import { adminProductCategorySupplierCategoryRoutesMiddlewares } from "./admin/product-categories/[id]/supplier-categories/middlewares";
import { adminSupplierOrderRoutesMiddlewares } from "./admin/supplier-orders/middlewares";
import { adminSupplierRoutesMiddlewares } from "./admin/suppliers/middlewares";

export default defineMiddlewares({
  routes: [
    ...adminSupplierRoutesMiddlewares,
    ...adminSupplierOrderRoutesMiddlewares,
    ...adminProductCategorySupplierCategoryRoutesMiddlewares,
  ],
});
