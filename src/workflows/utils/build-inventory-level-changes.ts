// Turns a supplier feed into inventory level changes at the supplier's stock
// location. Pure, so it is unit tested.

export type InventorySyncOffer = {
  inventory_item_ids: string[];
  // Units the supplier has. Undefined leaves the level as it is.
  stocked_quantity?: number;
  // False sets the level to 0, whatever stocked_quantity says.
  is_available?: boolean;
};

type Input = {
  location_id: string;
  offers: InventorySyncOffer[];
  // Inventory items that already have a level at the location.
  existing_inventory_item_ids: string[];
};

export type InventoryLevelChanges = {
  create: {
    inventory_item_id: string;
    location_id: string;
    stocked_quantity: number;
  }[];
  update: {
    inventory_item_id: string;
    location_id: string;
    stocked_quantity: number;
  }[];
};

const quantityOf = (offer: InventorySyncOffer): number | undefined => {
  if (offer.is_available === false) {
    return 0;
  }

  if (offer.stocked_quantity === undefined) {
    return undefined;
  }

  return Math.max(0, Math.floor(offer.stocked_quantity));
};

export const buildInventoryLevelChanges = ({
  location_id,
  offers,
  existing_inventory_item_ids,
}: Input): InventoryLevelChanges => {
  const existing = new Set(existing_inventory_item_ids);
  // One entry per inventory item: the last offer that mentions it wins.
  const quantities = new Map<string, number>();

  for (const offer of offers) {
    const quantity = quantityOf(offer);

    if (quantity === undefined) {
      continue;
    }

    for (const id of offer.inventory_item_ids) {
      quantities.set(id, quantity);
    }
  }

  const changes: InventoryLevelChanges = { create: [], update: [] };

  for (const [inventory_item_id, stocked_quantity] of quantities) {
    const level = { inventory_item_id, location_id, stocked_quantity };
    (existing.has(inventory_item_id) ? changes.update : changes.create).push(
      level,
    );
  }

  return changes;
};
