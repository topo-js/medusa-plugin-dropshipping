import path from "path";
import { medusaIntegrationTestRunner } from "@medusajs/test-utils";
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils";
import {
  createProductCategoriesWorkflow,
  createProductsWorkflow,
  createSalesChannelsWorkflow,
} from "@medusajs/medusa/core-flows";
// Import the workflow files directly: the workflows index also loads the
// plugin's links, and defining them twice breaks the app's links.
import { createSuppliersWorkflow } from "@topo-js/medusa-plugin-dropshipping/workflows/create-suppliers";
import { syncSupplierInventoryWorkflow } from "@topo-js/medusa-plugin-dropshipping/workflows/sync-supplier-inventory";
import { updateSuppliersWorkflow } from "@topo-js/medusa-plugin-dropshipping/workflows/update-suppliers";
import { upsertSupplierVariantsWorkflow } from "@topo-js/medusa-plugin-dropshipping/workflows/upsert-supplier-variants";
import { createAdminHeaders } from "../helpers/auth";

jest.setTimeout(120 * 1000);

type Headers = { headers: Record<string, string> };

// What a project's hooks would receive, see the plugin README.
const hookCalls: { hook: string; additional_data: unknown }[] = [];

createSuppliersWorkflow.hooks.suppliersCreated(({ additional_data }) => {
  hookCalls.push({ hook: "suppliersCreated", additional_data });
});

updateSuppliersWorkflow.hooks.suppliersUpdated(({ additional_data }) => {
  hookCalls.push({ hook: "suppliersUpdated", additional_data });
});

upsertSupplierVariantsWorkflow.hooks.supplierVariantsUpserted(
  ({ additional_data }) => {
    hookCalls.push({ hook: "supplierVariantsUpserted", additional_data });
  },
);

medusaIntegrationTestRunner({
  cwd: path.join(__dirname, "../app"),
  env: {},
  testSuite: ({ api, getContainer }) => {
    describe("Suppliers", () => {
      let admin: Headers;

      beforeEach(async () => {
        admin = await createAdminHeaders(getContainer());
        hookCalls.length = 0;
      });

      it("creates a supplier with its own stock location in every sales channel", async () => {
        const container = getContainer();
        const {
          result: [channel],
        } = await createSalesChannelsWorkflow(container).run({
          input: { salesChannelsData: [{ name: "Web" }] },
        });

        const created = await api.post(
          "/admin/suppliers",
          {
            name: "Hortitec Pro",
            email: "orders@hortitec.test",
            additional_data: { erp_code: "H1" },
          },
          admin,
        );

        expect(created.status).toBe(201);
        expect(created.data.supplier).toMatchObject({
          id: expect.stringMatching(/^supp_/),
          name: "Hortitec Pro",
          handle: "hortitec-pro",
          email: "orders@hortitec.test",
          is_active: true,
          stock_location: { id: expect.any(String), name: "Hortitec Pro" },
        });
        expect(hookCalls).toEqual([
          { hook: "suppliersCreated", additional_data: { erp_code: "H1" } },
        ]);

        const query = container.resolve(ContainerRegistrationKeys.QUERY);
        const {
          data: [location],
        } = await query.graph({
          entity: "stock_location",
          fields: ["id", "sales_channels.id"],
          filters: { id: created.data.supplier.stock_location.id },
        });

        expect(location.sales_channels?.map((c) => c?.id)).toContain(
          channel.id,
        );

        await api.post("/admin/suppliers", { name: "Zeta" }, admin);

        const searched = await api.get("/admin/suppliers?q=hortitec", admin);

        expect(searched.data.count).toBe(1);

        const updated = await api.post(
          `/admin/suppliers/${created.data.supplier.id}`,
          { is_active: false, additional_data: { erp_code: "H2" } },
          admin,
        );

        expect(updated.data.supplier.is_active).toBe(false);
        expect(hookCalls).toContainEqual({
          hook: "suppliersUpdated",
          additional_data: { erp_code: "H2" },
        });

        const deleted = await api.delete(
          `/admin/suppliers/${created.data.supplier.id}`,
          admin,
        );

        expect(deleted.data).toEqual({
          id: created.data.supplier.id,
          object: "supplier",
          deleted: true,
        });

        const missing = await api
          .get(`/admin/suppliers/${created.data.supplier.id}`, admin)
          .catch((e) => e.response);

        expect(missing.status).toBe(404);
      });

      it("links offers to variants and syncs their stock to the supplier's location", async () => {
        const container = getContainer();
        const {
          result: [product],
        } = await createProductsWorkflow(container).run({
          input: {
            products: [
              {
                title: "Grow tent",
                options: [{ title: "Size", values: ["S", "L"] }],
                variants: [
                  {
                    title: "S",
                    sku: "TENT-S",
                    options: { Size: "S" },
                    manage_inventory: true,
                    prices: [{ amount: 100, currency_code: "eur" }],
                  },
                  {
                    title: "L",
                    sku: "TENT-L",
                    options: { Size: "L" },
                    manage_inventory: true,
                    prices: [{ amount: 150, currency_code: "eur" }],
                  },
                ],
              },
            ],
          },
        });
        const [small, large] = product.variants;

        const {
          data: { supplier },
        } = await api.post("/admin/suppliers", { name: "Hortitec" }, admin);

        const upserted = await api.post(
          `/admin/suppliers/${supplier.id}/variants`,
          {
            supplier_variants: [
              {
                external_id: "H-100",
                variant_id: small.id,
                cost_amount: 60,
                currency_code: "EUR",
              },
              { external_id: "H-101", variant_id: large.id, cost_amount: 90 },
            ],
            additional_data: { source: "import" },
          },
          admin,
        );

        expect(upserted.status).toBe(200);
        expect(upserted.data.supplier_variants).toHaveLength(2);
        expect(hookCalls).toContainEqual({
          hook: "supplierVariantsUpserted",
          additional_data: { source: "import" },
        });

        // Upserting again by external_id updates, it doesn't duplicate.
        await api.post(
          `/admin/suppliers/${supplier.id}/variants`,
          { supplier_variants: [{ external_id: "H-100", cost_amount: 55 }] },
          admin,
        );

        const listed = await api.get(
          `/admin/suppliers/${supplier.id}/variants`,
          admin,
        );

        expect(listed.data.count).toBe(2);
        expect(
          listed.data.supplier_variants.find(
            (v) => v.external_id === "H-100",
          ),
        ).toMatchObject({
          cost_amount: 55,
          currency_code: "eur",
          product_variant: { id: small.id, sku: "TENT-S" },
        });

        const { result } = await syncSupplierInventoryWorkflow(container).run({
          input: {
            supplier_id: supplier.id,
            items: [
              { external_id: "H-100", stocked_quantity: 7 },
              { external_id: "H-101", stocked_quantity: 3, is_available: false },
              { external_id: "H-999", stocked_quantity: 1 },
            ],
          },
        });

        expect(result).toMatchObject({
          not_found: ["H-999"],
          inventory_levels_created: 2,
          inventory_levels_updated: 0,
        });

        const query = container.resolve(ContainerRegistrationKeys.QUERY);
        const levelsOf = async () => {
          const { data } = await query.graph({
            entity: "product_variant",
            fields: [
              "sku",
              "inventory_items.inventory.location_levels.location_id",
              "inventory_items.inventory.location_levels.stocked_quantity",
            ],
            filters: { id: [small.id, large.id] },
          });

          return Object.fromEntries(
            data.map((v) => [
              v.sku,
              v.inventory_items?.[0]?.inventory?.location_levels
                ?.filter((l) => l?.location_id === supplier.stock_location.id)
                .map((l) => l?.stocked_quantity),
            ]),
          );
        };

        expect(await levelsOf()).toEqual({ "TENT-S": [7], "TENT-L": [0] });

        const second = await syncSupplierInventoryWorkflow(container).run({
          input: {
            supplier_id: supplier.id,
            items: [{ external_id: "H-100", stocked_quantity: 2 }],
          },
        });

        expect(second.result.inventory_levels_updated).toBe(1);
        expect(await levelsOf()).toEqual({ "TENT-S": [2], "TENT-L": [0] });

        const widget = await api.get(
          `/admin/products/${product.id}/supplier-variants`,
          admin,
        );
        const widgetSmall = widget.data.variants.find((v) => v.id === small.id);

        expect(widgetSmall).toMatchObject({
          sku: "TENT-S",
          prices: [{ amount: 100, currency_code: "eur" }],
          supplier_variants: [
            {
              external_id: "H-100",
              cost_amount: 55,
              is_available: true,
              supplier: { id: supplier.id, name: "Hortitec" },
              stocked_quantity: 2,
              reserved_quantity: 0,
            },
          ],
        });

        const offerId = listed.data.supplier_variants.find(
          (v) => v.external_id === "H-101",
        ).id;
        const removed = await api.delete(
          `/admin/suppliers/${supplier.id}/variants/${offerId}`,
          admin,
        );

        expect(removed.data.deleted).toBe(true);

        const after = await api.get(
          `/admin/suppliers/${supplier.id}/variants`,
          admin,
        );

        expect(after.data.count).toBe(1);
      });

      it("maps supplier categories to a product category", async () => {
        const container = getContainer();
        const {
          result: [category],
        } = await createProductCategoriesWorkflow(container).run({
          input: { product_categories: [{ name: "Fertilizers" }] },
        });
        const {
          data: { supplier },
        } = await api.post("/admin/suppliers", { name: "Hortitec" }, admin);

        const mapped = await api.post(
          `/admin/product-categories/${category.id}/supplier-categories`,
          { supplier_id: supplier.id, external_id: "123", name: "Abonos" },
          admin,
        );

        expect(mapped.data.supplier_category).toMatchObject({
          external_id: "123",
          name: "Abonos",
        });

        const listed = await api.get(
          `/admin/product-categories/${category.id}/supplier-categories`,
          admin,
        );

        expect(listed.data.supplier_categories).toEqual([
          expect.objectContaining({
            external_id: "123",
            supplier: expect.objectContaining({ name: "Hortitec" }),
          }),
        ]);

        await api.delete(
          `/admin/product-categories/${category.id}/supplier-categories/${mapped.data.supplier_category.id}`,
          admin,
        );

        const empty = await api.get(
          `/admin/product-categories/${category.id}/supplier-categories`,
          admin,
        );

        expect(empty.data.supplier_categories).toEqual([]);
      });
    });
  },
});
