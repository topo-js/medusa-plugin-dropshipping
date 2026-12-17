import {
  type MiddlewareRoute,
  validateAndTransformBody,
  validateAndTransformQuery,
} from "@medusajs/framework/http";
import {
  adminSupplierQueryConfig,
  adminSupplierVariantQueryConfig,
} from "./query-config";
import {
  GetAdminSupplierSchema,
  GetAdminSuppliersSchema,
  GetAdminSupplierVariantsSchema,
  PostAdminCreateSupplierSchema,
  PostAdminUpdateSupplierSchema,
  PostAdminUpsertSupplierVariantsSchema,
} from "./validators";

export const adminSupplierRoutesMiddlewares: MiddlewareRoute[] = [
  {
    method: ["GET"],
    matcher: "/admin/suppliers",
    middlewares: [
      validateAndTransformQuery(
        GetAdminSuppliersSchema,
        adminSupplierQueryConfig.list,
      ),
    ],
  },
  {
    method: ["POST"],
    matcher: "/admin/suppliers",
    middlewares: [
      validateAndTransformBody(PostAdminCreateSupplierSchema),
      validateAndTransformQuery(
        GetAdminSupplierSchema,
        adminSupplierQueryConfig.retrieve,
      ),
    ],
  },
  {
    method: ["GET"],
    matcher: "/admin/suppliers/:id",
    middlewares: [
      validateAndTransformQuery(
        GetAdminSupplierSchema,
        adminSupplierQueryConfig.retrieve,
      ),
    ],
  },
  {
    method: ["POST"],
    matcher: "/admin/suppliers/:id",
    middlewares: [
      validateAndTransformBody(PostAdminUpdateSupplierSchema),
      validateAndTransformQuery(
        GetAdminSupplierSchema,
        adminSupplierQueryConfig.retrieve,
      ),
    ],
  },
  {
    method: ["GET"],
    matcher: "/admin/suppliers/:id/variants",
    middlewares: [
      validateAndTransformQuery(
        GetAdminSupplierVariantsSchema,
        adminSupplierVariantQueryConfig.list,
      ),
    ],
  },
  {
    method: ["POST"],
    matcher: "/admin/suppliers/:id/variants",
    middlewares: [
      validateAndTransformBody(PostAdminUpsertSupplierVariantsSchema),
    ],
  },
];
