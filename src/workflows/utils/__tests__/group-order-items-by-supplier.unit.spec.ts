import { groupOrderItemsBySupplier } from "../group-order-items-by-supplier";

const suppliers = [
  { id: "supp_a", is_active: true, location_id: "sloc_a" },
  { id: "supp_b", is_active: true, location_id: "sloc_b" },
  { id: "supp_off", is_active: false, location_id: "sloc_off" },
];

const item = (id: string, variant_id: string | null, quantity = 1) => ({
  id,
  title: `Item ${id}`,
  variant_id,
  variant_sku: variant_id ? `sku-${variant_id}` : null,
  quantity,
});

const offer = (
  id: string,
  supplier_id: string,
  variant_id: string,
  cost_amount: number | null,
  is_available = true,
) => ({
  id,
  supplier_id,
  variant_id,
  external_id: `ext-${id}`,
  cost_amount,
  is_available,
});

describe("groupOrderItemsBySupplier", () => {
  it("routes a reserved line to the supplier of its stock location", () => {
    const groups = groupOrderItemsBySupplier({
      items: [item("li_1", "var_1", 2)],
      reservations: [{ line_item_id: "li_1", location_id: "sloc_b" }],
      suppliers,
      offers: [offer("sv_a", "supp_a", "var_1", 5), offer("sv_b", "supp_b", "var_1", 7)],
    });

    expect(groups).toEqual([
      {
        supplier_id: "supp_b",
        location_id: "sloc_b",
        items: [
          {
            line_item_id: "li_1",
            variant_id: "var_1",
            supplier_variant_id: "sv_b",
            external_id: "ext-sv_b",
            title: "Item li_1",
            sku: "sku-var_1",
            quantity: 2,
            unit_cost: 7,
          },
        ],
      },
    ]);
  });

  it("leaves out lines reserved at the store's own locations", () => {
    const groups = groupOrderItemsBySupplier({
      items: [item("li_1", "var_1")],
      reservations: [{ line_item_id: "li_1", location_id: "sloc_store" }],
      suppliers,
      offers: [offer("sv_a", "supp_a", "var_1", 5)],
    });

    expect(groups).toEqual([]);
  });

  it("sends an unreserved line to the cheapest available active offer", () => {
    const groups = groupOrderItemsBySupplier({
      items: [item("li_1", "var_1")],
      reservations: [],
      suppliers,
      offers: [
        offer("sv_off", "supp_off", "var_1", 1),
        offer("sv_a", "supp_a", "var_1", 9),
        offer("sv_b", "supp_b", "var_1", 4, false),
        offer("sv_b2", "supp_b", "var_1", null),
      ],
    });

    expect(groups.map((g) => g.supplier_id)).toEqual(["supp_a"]);
    expect(groups[0].items[0].unit_cost).toBe(9);
  });

  it("groups several lines of the same supplier in one draft", () => {
    const groups = groupOrderItemsBySupplier({
      items: [item("li_1", "var_1"), item("li_2", "var_2"), item("li_3", null)],
      reservations: [
        { line_item_id: "li_1", location_id: "sloc_a" },
        { line_item_id: "li_2", location_id: "sloc_a" },
      ],
      suppliers,
      offers: [],
    });

    expect(groups).toHaveLength(1);
    expect(groups[0].items.map((i) => i.line_item_id)).toEqual(["li_1", "li_2"]);
    expect(groups[0].items[0].supplier_variant_id).toBeNull();
  });
});
