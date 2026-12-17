import { buildInventoryLevelChanges } from "../build-inventory-level-changes";

describe("buildInventoryLevelChanges", () => {
  it("updates existing levels and creates missing ones", () => {
    expect(
      buildInventoryLevelChanges({
        location_id: "sloc_1",
        offers: [
          { inventory_item_ids: ["iitem_1"], stocked_quantity: 5 },
          { inventory_item_ids: ["iitem_2"], stocked_quantity: 3.7 },
        ],
        existing_inventory_item_ids: ["iitem_1"],
      }),
    ).toEqual({
      create: [
        { inventory_item_id: "iitem_2", location_id: "sloc_1", stocked_quantity: 3 },
      ],
      update: [
        { inventory_item_id: "iitem_1", location_id: "sloc_1", stocked_quantity: 5 },
      ],
    });
  });

  it("sets unavailable offers to 0 and never goes below 0", () => {
    const { update } = buildInventoryLevelChanges({
      location_id: "sloc_1",
      offers: [
        { inventory_item_ids: ["iitem_1"], stocked_quantity: 8, is_available: false },
        { inventory_item_ids: ["iitem_2"], stocked_quantity: -2 },
      ],
      existing_inventory_item_ids: ["iitem_1", "iitem_2"],
    });

    expect(update.map((l) => l.stocked_quantity)).toEqual([0, 0]);
  });

  it("leaves levels alone when the feed has no quantity", () => {
    expect(
      buildInventoryLevelChanges({
        location_id: "sloc_1",
        offers: [{ inventory_item_ids: ["iitem_1"], is_available: true }],
        existing_inventory_item_ids: ["iitem_1"],
      }),
    ).toEqual({ create: [], update: [] });
  });
});
