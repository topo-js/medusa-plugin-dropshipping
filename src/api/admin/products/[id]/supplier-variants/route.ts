import type {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http";
import {
  ContainerRegistrationKeys,
  MedusaError,
} from "@medusajs/framework/utils";

type LocationLevel = {
  location_id: string;
  stocked_quantity: number;
  reserved_quantity: number;
};

// The product's variants with every supplier offer, its cost and the stock at
// that supplier's location: what the product page widget shows.
export const GET = async (
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse,
) => {
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY);
  const {
    data: [product],
  } = await query.graph({
    entity: "product",
    fields: [
      "id",
      "variants.id",
      "variants.title",
      "variants.sku",
      "variants.prices.amount",
      "variants.prices.currency_code",
      "variants.prices.price_rules.attribute",
      "variants.inventory_items.inventory.location_levels.location_id",
      "variants.inventory_items.inventory.location_levels.stocked_quantity",
      "variants.inventory_items.inventory.location_levels.reserved_quantity",
      "variants.supplier_variants.id",
      "variants.supplier_variants.external_id",
      "variants.supplier_variants.cost_amount",
      "variants.supplier_variants.currency_code",
      "variants.supplier_variants.is_available",
      "variants.supplier_variants.synced_at",
      "variants.supplier_variants.supplier.id",
      "variants.supplier_variants.supplier.name",
      "variants.supplier_variants.supplier.stock_location.id",
    ],
    filters: { id: req.params.id },
  });

  if (!product) {
    throw new MedusaError(
      MedusaError.Types.NOT_FOUND,
      `Product with id: ${req.params.id} was not found`,
    );
  }

  const variants = (product.variants ?? []).filter(Boolean).map((variant) => {
    const levels = (variant!.inventory_items ?? []).flatMap(
      (item) =>
        (item?.inventory?.location_levels ?? []).filter(
          Boolean,
        ) as LocationLevel[],
    );

    return {
      id: variant!.id,
      title: variant!.title,
      sku: variant!.sku,
      // Base prices only (no price-list or rule prices), to work out margins.
      prices: (variant!.prices ?? [])
        .filter((price) => !price?.price_rules?.length)
        .map((price) => ({
          amount: Number(price!.amount),
          currency_code: price!.currency_code,
        })),
      supplier_variants: (variant!.supplier_variants ?? [])
        .filter(Boolean)
        .map((offer) => {
          const locationId = offer!.supplier?.stock_location?.id;
          const level = levels.find((l) => l.location_id === locationId);

          return {
            id: offer!.id,
            external_id: offer!.external_id,
            cost_amount:
              offer!.cost_amount === null ? null : Number(offer!.cost_amount),
            currency_code: offer!.currency_code,
            is_available: offer!.is_available,
            synced_at: offer!.synced_at,
            supplier: {
              id: offer!.supplier?.id,
              name: offer!.supplier?.name,
            },
            stocked_quantity: level ? Number(level.stocked_quantity) : null,
            reserved_quantity: level ? Number(level.reserved_quantity) : null,
          };
        }),
    };
  });

  res.json({ variants });
};
