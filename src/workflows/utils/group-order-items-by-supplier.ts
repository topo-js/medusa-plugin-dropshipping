// Decides which supplier ships each order line. Pure, so it is unit tested.
//
// 1. A line reserved at a supplier's stock location goes to that supplier:
//    Medusa reserved it there because that supplier had the stock.
// 2. A line with no reservation (the variant does not manage inventory) goes to
//    the cheapest available offer of an active supplier.
// 3. Anything else (reserved at one of the store's own locations, or no offer)
//    is the store's own stock and is left out.

export type RoutableOrderItem = {
  id: string;
  title: string;
  variant_id: string | null;
  variant_sku: string | null;
  quantity: number;
};

export type RoutableReservation = {
  line_item_id: string | null;
  location_id: string;
};

export type RoutableSupplier = {
  id: string;
  is_active: boolean;
  location_id: string | null;
};

export type RoutableOffer = {
  id: string;
  supplier_id: string;
  variant_id: string;
  external_id: string;
  cost_amount: number | null;
  is_available: boolean;
};

export type SupplierOrderItemDraft = {
  line_item_id: string;
  variant_id: string | null;
  supplier_variant_id: string | null;
  external_id: string | null;
  title: string;
  sku: string | null;
  quantity: number;
  unit_cost: number | null;
};

export type SupplierOrderDraft = {
  supplier_id: string;
  location_id: string | null;
  items: SupplierOrderItemDraft[];
};

type Input = {
  items: RoutableOrderItem[];
  reservations: RoutableReservation[];
  suppliers: RoutableSupplier[];
  offers: RoutableOffer[];
};

const byCost = (a: RoutableOffer, b: RoutableOffer) => {
  if (a.cost_amount === b.cost_amount) {
    return a.supplier_id.localeCompare(b.supplier_id);
  }

  if (a.cost_amount === null) {
    return 1;
  }

  if (b.cost_amount === null) {
    return -1;
  }

  return a.cost_amount - b.cost_amount;
};

export const groupOrderItemsBySupplier = ({
  items,
  reservations,
  suppliers,
  offers,
}: Input): SupplierOrderDraft[] => {
  const supplierByLocation = new Map(
    suppliers
      .filter((s) => s.location_id)
      .map((s) => [s.location_id as string, s]),
  );

  const supplierById = new Map(suppliers.map((s) => [s.id, s]));
  const groups = new Map<string, SupplierOrderDraft>();

  for (const item of items) {
    const itemReservations = reservations.filter(
      (r) => r.line_item_id === item.id,
    );

    let supplier: RoutableSupplier | undefined;

    if (itemReservations.length) {
      supplier = itemReservations
        .map((r) => supplierByLocation.get(r.location_id))
        .find(Boolean);
    } else if (item.variant_id) {
      const best = offers
        .filter(
          (o) =>
            o.variant_id === item.variant_id &&
            o.is_available &&
            supplierById.get(o.supplier_id)?.is_active,
        )
        .sort(byCost)[0];

      supplier = best ? supplierById.get(best.supplier_id) : undefined;
    }

    if (!supplier) {
      continue;
    }

    const offer = offers.find(
      (o) => o.supplier_id === supplier.id && o.variant_id === item.variant_id,
    );

    const group = groups.get(supplier.id) ?? {
      supplier_id: supplier.id,
      location_id: supplier.location_id,
      items: [],
    };

    group.items.push({
      line_item_id: item.id,
      variant_id: item.variant_id,
      supplier_variant_id: offer?.id ?? null,
      external_id: offer?.external_id ?? null,
      title: item.title,
      sku: item.variant_sku,
      quantity: item.quantity,
      unit_cost: offer?.cost_amount ?? null,
    });
    groups.set(supplier.id, group);
  }

  return [...groups.values()];
};
