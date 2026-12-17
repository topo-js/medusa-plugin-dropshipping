import { z } from "@medusajs/framework/zod";

export const PostAdminCreateProductCategorySupplierCategorySchema = z.object({
  supplier_id: z.string().min(1),
  external_id: z.string().trim().min(1).max(200),
  name: z.string().trim().max(200).nullish(),
});

export type PostAdminCreateProductCategorySupplierCategorySchemaType = z.infer<
  typeof PostAdminCreateProductCategorySupplierCategorySchema
>;
