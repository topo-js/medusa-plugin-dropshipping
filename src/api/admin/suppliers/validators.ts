import type { AdditionalData } from "@medusajs/framework/types";
import { z } from "@medusajs/framework/zod";
import {
  createFindParams,
  createSelectParams,
  WithAdditionalData,
} from "@medusajs/medusa/api/utils/validators";

export const GetAdminSupplierSchema = createSelectParams();

export const GetAdminSuppliersSchema = createFindParams({
  limit: 50,
  offset: 0,
  order: "name",
}).extend({
  q: z.string().optional(),
  id: z.union([z.string(), z.array(z.string())]).optional(),
  handle: z.union([z.string(), z.array(z.string())]).optional(),
  is_active: z
    .preprocess(
      (v) => (v === "true" ? true : v === "false" ? false : v),
      z.boolean(),
    )
    .optional(),
});

const handle = z
  .string()
  .trim()
  .max(100)
  .regex(/^[a-z0-9-]*$/, "Use lowercase letters, numbers and hyphens");

const metadata = z.record(z.string(), z.unknown()).nullish();

export const CreateSupplierSchema = z.object({
  name: z.string().trim().min(1).max(200),
  handle: handle.optional(),
  email: z.email().max(320).nullish(),
  is_active: z.boolean().optional(),
  metadata,
  stock_location_id: z.string().min(1).optional(),
  sales_channel_ids: z.array(z.string().min(1)).optional(),
});

export const UpdateSupplierSchema = z.object({
  name: z.string().trim().min(1).max(200).optional(),
  handle: handle.min(1).optional(),
  email: z.email().max(320).nullish(),
  is_active: z.boolean().optional(),
  metadata,
});

// Accept `additional_data`, like core's POST /admin/products. Projects validate
// it with `additionalDataValidator` in their middlewares and read it in the
// workflow hooks.
export const PostAdminCreateSupplierSchema =
  WithAdditionalData(CreateSupplierSchema);

export const PostAdminUpdateSupplierSchema =
  WithAdditionalData(UpdateSupplierSchema);

export const GetAdminSupplierVariantsSchema = createFindParams({
  limit: 20,
  offset: 0,
  order: "external_id",
}).extend({
  q: z.string().optional(),
  external_id: z.union([z.string(), z.array(z.string())]).optional(),
});

export const UpsertSupplierVariantSchema = z.object({
  external_id: z.string().trim().min(1).max(200),
  variant_id: z.string().min(1).optional(),
  cost_amount: z.number().min(0).nullish(),
  currency_code: z.string().trim().toLowerCase().length(3).nullish(),
  is_available: z.boolean().optional(),
  metadata,
});

export const PostAdminUpsertSupplierVariantsSchema = WithAdditionalData(
  z.object({
    supplier_variants: z.array(UpsertSupplierVariantSchema).min(1).max(500),
  }),
);

export type GetAdminSuppliersSchemaType = z.infer<
  typeof GetAdminSuppliersSchema
>;

export type PostAdminCreateSupplierSchemaType = z.infer<
  typeof CreateSupplierSchema
> &
  AdditionalData;

export type PostAdminUpdateSupplierSchemaType = z.infer<
  typeof UpdateSupplierSchema
> &
  AdditionalData;

export type GetAdminSupplierVariantsSchemaType = z.infer<
  typeof GetAdminSupplierVariantsSchema
>;

export type PostAdminUpsertSupplierVariantsSchemaType = {
  supplier_variants: z.infer<typeof UpsertSupplierVariantSchema>[];
} & AdditionalData;
