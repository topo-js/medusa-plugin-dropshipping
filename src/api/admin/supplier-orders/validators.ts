import type { AdditionalData } from "@medusajs/framework/types";
import { z } from "@medusajs/framework/zod";
import {
  createFindParams,
  createSelectParams,
  WithAdditionalData,
} from "@medusajs/medusa/api/utils/validators";

const statuses = [
  "pending",
  "sent",
  "confirmed",
  "shipped",
  "failed",
  "canceled",
] as const;

const oneOrMany = <T extends z.ZodTypeAny>(schema: T) =>
  z.union([schema, z.array(schema)]).optional();

export const GetAdminSupplierOrderSchema = createSelectParams();

export const GetAdminSupplierOrdersSchema = createFindParams({
  limit: 20,
  offset: 0,
  order: "-created_at",
}).extend({
  id: oneOrMany(z.string()),
  order_id: oneOrMany(z.string()),
  supplier_id: oneOrMany(z.string()),
  status: oneOrMany(z.enum(statuses)),
});

// shipped is left out: POST /admin/supplier-orders/:id/ship marks it, with
// the Medusa fulfillment.
export const UpdateSupplierOrderSchema = z.object({
  status: z
    .enum(["pending", "sent", "confirmed", "failed", "canceled"])
    .optional(),
  external_id: z.string().trim().max(200).nullish(),
  tracking_number: z.string().trim().max(200).nullish(),
  tracking_url: z.url().max(2000).nullish(),
  metadata: z.record(z.string(), z.unknown()).nullish(),
});

export const PostAdminUpdateSupplierOrderSchema = WithAdditionalData(
  UpdateSupplierOrderSchema,
);

export const ShipSupplierOrderSchema = z.object({
  tracking_number: z.string().trim().max(200).nullish(),
  tracking_url: z.url().max(2000).nullish(),
  no_notification: z.boolean().optional(),
});

export const PostAdminShipSupplierOrderSchema = WithAdditionalData(
  ShipSupplierOrderSchema,
);

export type GetAdminSupplierOrdersSchemaType = z.infer<
  typeof GetAdminSupplierOrdersSchema
>;

export type PostAdminUpdateSupplierOrderSchemaType = z.infer<
  typeof UpdateSupplierOrderSchema
> &
  AdditionalData;

export type PostAdminShipSupplierOrderSchemaType = z.infer<
  typeof ShipSupplierOrderSchema
> &
  AdditionalData;
