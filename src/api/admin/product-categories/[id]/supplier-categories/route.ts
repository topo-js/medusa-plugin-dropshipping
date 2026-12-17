import type {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http";
import {
  ContainerRegistrationKeys,
  MedusaError,
} from "@medusajs/framework/utils";
import { upsertSupplierCategoriesWorkflow } from "../../../../../workflows/upsert-supplier-categories";
import type { PostAdminCreateProductCategorySupplierCategorySchemaType } from "./validators";

const fields = [
  "id",
  "supplier_id",
  "external_id",
  "name",
  "supplier.id",
  "supplier.name",
];

// The supplier categories mapped to this product category.
export const GET = async (
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse,
) => {
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY);
  const {
    data: [category],
  } = await query.graph({
    entity: "product_category",
    fields: ["id", ...fields.map((f) => `supplier_categories.${f}`)],
    filters: { id: req.params.id },
  });

  if (!category) {
    throw new MedusaError(
      MedusaError.Types.NOT_FOUND,
      `Product category with id: ${req.params.id} was not found`,
    );
  }

  res.json({
    supplier_categories: (category.supplier_categories ?? []).filter(Boolean),
  });
};

// Maps a supplier category (created if new) to this product category. A
// supplier category maps to one product category: this moves it here.
export const POST = async (
  req: AuthenticatedMedusaRequest<PostAdminCreateProductCategorySupplierCategorySchemaType>,
  res: MedusaResponse,
) => {
  const { result } = await upsertSupplierCategoriesWorkflow(req.scope).run({
    input: {
      supplier_categories: [
        { ...req.validatedBody, product_category_id: req.params.id },
      ],
    },
  });

  res.json({ supplier_category: result[0] });
};
