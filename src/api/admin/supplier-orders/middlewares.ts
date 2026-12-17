import {
  type MiddlewareRoute,
  validateAndTransformBody,
  validateAndTransformQuery,
} from "@medusajs/framework/http";
import { adminSupplierOrderQueryConfig } from "./query-config";
import {
  GetAdminSupplierOrderSchema,
  GetAdminSupplierOrdersSchema,
  PostAdminShipSupplierOrderSchema,
  PostAdminUpdateSupplierOrderSchema,
} from "./validators";

const retrieve = validateAndTransformQuery(
  GetAdminSupplierOrderSchema,
  adminSupplierOrderQueryConfig.retrieve,
);

export const adminSupplierOrderRoutesMiddlewares: MiddlewareRoute[] = [
  {
    method: ["GET"],
    matcher: "/admin/supplier-orders",
    middlewares: [
      validateAndTransformQuery(
        GetAdminSupplierOrdersSchema,
        adminSupplierOrderQueryConfig.list,
      ),
    ],
  },
  {
    method: ["GET"],
    matcher: "/admin/supplier-orders/:id",
    middlewares: [retrieve],
  },
  {
    method: ["POST"],
    matcher: "/admin/supplier-orders/:id",
    middlewares: [
      validateAndTransformBody(PostAdminUpdateSupplierOrderSchema),
      retrieve,
    ],
  },
  {
    method: ["POST"],
    matcher: "/admin/supplier-orders/:id/send",
    middlewares: [retrieve],
  },
  {
    method: ["POST"],
    matcher: "/admin/supplier-orders/:id/ship",
    middlewares: [
      validateAndTransformBody(PostAdminShipSupplierOrderSchema),
      retrieve,
    ],
  },
];
