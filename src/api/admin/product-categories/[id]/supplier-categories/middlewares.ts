import {
  type MiddlewareRoute,
  validateAndTransformBody,
} from "@medusajs/framework/http";
import { PostAdminCreateProductCategorySupplierCategorySchema } from "./validators";

export const adminProductCategorySupplierCategoryRoutesMiddlewares: MiddlewareRoute[] =
  [
    {
      method: ["POST"],
      matcher: "/admin/product-categories/:id/supplier-categories",
      middlewares: [
        validateAndTransformBody(
          PostAdminCreateProductCategorySupplierCategorySchema,
        ),
      ],
    },
  ];
