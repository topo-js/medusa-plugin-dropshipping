import path from "path";
import { medusaIntegrationTestRunner } from "@medusajs/test-utils";
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils";
import {
  createOrderWorkflow,
  createProductsWorkflow,
  createSalesChannelsWorkflow,
} from "@medusajs/medusa/core-flows";
// Import the workflow files directly: the workflows index also loads the
// plugin's links, and defining them twice breaks the app's links.
import { createSupplierOrdersWorkflow } from "@topo-js/medusa-plugin-dropshipping/workflows/create-supplier-orders";
import { shipSupplierOrderWorkflow } from "@topo-js/medusa-plugin-dropshipping/workflows/ship-supplier-order";
import { syncSupplierInventoryWorkflow } from "@topo-js/medusa-plugin-dropshipping/workflows/sync-supplier-inventory";
import { sendSupplierOrderWorkflow } from "@topo-js/medusa-plugin-dropshipping/workflows/send-supplier-order";
import {
  SupplierOrderRejectedError,
  type SupplierOrderSender,
} from "@topo-js/medusa-plugin-dropshipping/modules/dropshipping";
import { asValue } from "@medusajs/framework/awilix";
import { createAdminHeaders } from "../helpers/auth";

jest.setTimeout(120 * 1000);

type Headers = { headers: Record<string, string> };

const hookCalls: { hook: string; additional_data: unknown }[] = [];

createSupplierOrdersWorkflow.hooks.supplierOrdersCreated(
  ({ supplier_orders, additional_data }) => {
    hookCalls.push({
      hook: `supplierOrdersCreated:${supplier_orders.length}`,
      additional_data,
    });
  },
);

shipSupplierOrderWorkflow.hooks.supplierOrderShipped(({ additional_data }) => {
  hookCalls.push({ hook: "supplierOrderShipped", additional_data });
});

medusaIntegrationTestRunner({
  cwd: path.join(__dirname, "../app"),
  env: {},
  testSuite: ({ api, getContainer }) => {
    describe("Supplier orders", () => {
      let admin: Headers;

      beforeEach(async () => {
        admin = await createAdminHeaders(getContainer());
        hookCalls.length = 0;
      });

      it("splits an order by supplier, emails it and ships it with a fulfillment", async () => {
        const container = getContainer();
        const link = container.resolve(ContainerRegistrationKeys.LINK);
        const query = container.resolve(ContainerRegistrationKeys.QUERY);
        const fulfillment = container.resolve(Modules.FULFILLMENT);

        const {
          result: [channel],
        } = await createSalesChannelsWorkflow(container).run({
          input: { salesChannelsData: [{ name: "Web" }] },
        });
        const region = await container
          .resolve(Modules.REGION)
          .createRegions({ name: "Spain", currency_code: "eur", countries: ["es"] });

        // The store's own warehouse, with the shipping option customers pick.
        const storeLocation = await container
          .resolve(Modules.STOCK_LOCATION)
          .createStockLocations({ name: "Store" });
        const profile = await fulfillment.createShippingProfiles({
          name: "Default",
          type: "default",
        });
        const fulfillmentSet = await fulfillment.createFulfillmentSets({
          name: "Store shipping",
          type: "shipping",
          service_zones: [
            {
              name: "Spain",
              geo_zones: [{ type: "country", country_code: "es" }],
            },
          ],
        });

        await link.create([
          {
            [Modules.SALES_CHANNEL]: { sales_channel_id: channel.id },
            [Modules.STOCK_LOCATION]: { stock_location_id: storeLocation.id },
          },
          {
            [Modules.STOCK_LOCATION]: { stock_location_id: storeLocation.id },
            [Modules.FULFILLMENT]: { fulfillment_set_id: fulfillmentSet.id },
          },
          {
            [Modules.STOCK_LOCATION]: { stock_location_id: storeLocation.id },
            [Modules.FULFILLMENT]: { fulfillment_provider_id: "manual_manual" },
          },
        ]);

        const shippingOption = await fulfillment.createShippingOptions({
          name: "Standard",
          service_zone_id: fulfillmentSet.service_zones[0].id,
          shipping_profile_id: profile.id,
          provider_id: "manual_manual",
          price_type: "flat",
          type: { label: "Standard", description: "2-3 days", code: "standard" },
        });

        const {
          result: [product],
        } = await createProductsWorkflow(container).run({
          input: {
            products: [
              {
                title: "Fertilizer",
                status: "published",
                shipping_profile_id: profile.id,
                sales_channels: [{ id: channel.id }],
                options: [{ title: "Size", values: ["1L", "5L"] }],
                variants: [
                  {
                    title: "1L",
                    sku: "FERT-1",
                    options: { Size: "1L" },
                    manage_inventory: true,
                    prices: [{ amount: 15, currency_code: "eur" }],
                  },
                  {
                    title: "5L",
                    sku: "FERT-5",
                    options: { Size: "5L" },
                    manage_inventory: true,
                    prices: [{ amount: 50, currency_code: "eur" }],
                  },
                ],
              },
            ],
          },
        });
        const [oneLitre, fiveLitre] = product.variants;

        const {
          data: { supplier },
        } = await api.post(
          "/admin/suppliers",
          { name: "Acme", email: "orders@acme.test" },
          admin,
        );

        await api.post(
          `/admin/suppliers/${supplier.id}/variants`,
          {
            supplier_variants: [
              {
                external_id: "H-1",
                variant_id: oneLitre.id,
                cost_amount: 10,
                currency_code: "eur",
              },
            ],
          },
          admin,
        );
        await syncSupplierInventoryWorkflow(container).run({
          input: {
            supplier_id: supplier.id,
            items: [{ external_id: "H-1", stocked_quantity: 20 }],
          },
        });

        // The 5L is the store's own stock.
        const { data: inventory } = await query.graph({
          entity: "product_variant",
          fields: ["id", "inventory_items.inventory_item_id"],
          filters: { id: [oneLitre.id, fiveLitre.id] },
        });
        const inventoryItemOf = (variantId: string) =>
          inventory.find((v) => v.id === variantId)!.inventory_items![0]!
            .inventory_item_id as string;

        await container.resolve(Modules.INVENTORY).createInventoryLevels({
          inventory_item_id: inventoryItemOf(fiveLitre.id),
          location_id: storeLocation.id,
          stocked_quantity: 5,
        });

        const address = {
          first_name: "Ana",
          last_name: "García",
          address_1: "Calle Mayor 1",
          city: "Madrid",
          postal_code: "28001",
          country_code: "es",
        };
        const { result: order } = await createOrderWorkflow(container).run({
          input: {
            region_id: region.id,
            sales_channel_id: channel.id,
            email: "ana@example.com",
            currency_code: "eur",
            shipping_address: address,
            billing_address: address,
            items: [
              { variant_id: oneLitre.id, quantity: 2, unit_price: 15 },
              { variant_id: fiveLitre.id, quantity: 1, unit_price: 50 },
            ],
            shipping_methods: [
              {
                name: "Standard",
                amount: 5,
                shipping_option_id: shippingOption.id,
              },
            ],
          },
        });

        // What completing a cart does: reserve each line where there's stock.
        const lineOf = (variantId: string) =>
          order.items!.find((i) => i.variant_id === variantId)!;

        await container.resolve(Modules.INVENTORY).createReservationItems([
          {
            line_item_id: lineOf(oneLitre.id).id,
            inventory_item_id: inventoryItemOf(oneLitre.id),
            location_id: supplier.stock_location.id,
            quantity: 2,
          },
          {
            line_item_id: lineOf(fiveLitre.id).id,
            inventory_item_id: inventoryItemOf(fiveLitre.id),
            location_id: storeLocation.id,
            quantity: 1,
          },
        ]);

        await createSupplierOrdersWorkflow(container).run({
          input: { order_id: order.id, additional_data: { note: "hi" } },
        });
        // Running it again for the same order creates nothing new.
        await createSupplierOrdersWorkflow(container).run({
          input: { order_id: order.id },
        });

        expect(hookCalls).toEqual([
          {
            hook: "supplierOrdersCreated:1",
            additional_data: { note: "hi" },
          },
          { hook: "supplierOrdersCreated:0", additional_data: undefined },
        ]);

        const listed = await api.get(
          `/admin/supplier-orders?order_id=${order.id}`,
          admin,
        );

        expect(listed.data.count).toBe(1);

        const [supplierOrder] = listed.data.supplier_orders;

        expect(supplierOrder).toMatchObject({
          status: "pending",
          currency_code: "eur",
          location_id: supplier.stock_location.id,
          supplier: { id: supplier.id, name: "Acme" },
          order: { id: order.id, display_id: order.display_id },
          items: [
            expect.objectContaining({
              line_item_id: lineOf(oneLitre.id).id,
              external_id: "H-1",
              sku: "FERT-1",
              quantity: 2,
              unit_cost: 10,
            }),
          ],
        });

        const sent = await api.post(
          `/admin/supplier-orders/${supplierOrder.id}/send`,
          {},
          admin,
        );

        expect(sent.data.supplier_order).toMatchObject({
          status: "sent",
          attempts: 1,
          error: null,
        });

        const [notification] = await container
          .resolve(Modules.NOTIFICATION)
          .listNotifications({ resource_id: supplierOrder.id });

        expect(notification).toMatchObject({
          to: "orders@acme.test",
          template: "supplier-order-created",
          channel: "email",
        });

        // Sending a sent order again does nothing.
        const again = await api.post(
          `/admin/supplier-orders/${supplierOrder.id}/send`,
          {},
          admin,
        );

        expect(again.data.supplier_order.attempts).toBe(1);

        const updated = await api.post(
          `/admin/supplier-orders/${supplierOrder.id}`,
          { status: "confirmed", external_id: "HT-555" },
          admin,
        );

        expect(updated.data.supplier_order).toMatchObject({
          status: "confirmed",
          external_id: "HT-555",
        });

        const shipped = await api.post(
          `/admin/supplier-orders/${supplierOrder.id}/ship`,
          {
            tracking_number: "TRK1",
            tracking_url: "https://track.example.com/TRK1",
            additional_data: { carrier: "SEUR" },
          },
          admin,
        );

        expect(shipped.data.supplier_order).toMatchObject({
          status: "shipped",
          tracking_number: "TRK1",
          fulfillment_id: expect.any(String),
          shipped_at: expect.any(String),
        });
        expect(hookCalls).toContainEqual({
          hook: "supplierOrderShipped",
          additional_data: { carrier: "SEUR" },
        });

        const {
          data: [fulfilled],
        } = await query.graph({
          entity: "order",
          fields: [
            "fulfillments.id",
            "fulfillments.location_id",
            "fulfillments.shipped_at",
            "fulfillments.labels.tracking_number",
            "items.id",
            "items.detail.fulfilled_quantity",
            "items.detail.shipped_quantity",
          ],
          filters: { id: order.id },
        });

        expect(fulfilled.fulfillments).toEqual([
          expect.objectContaining({
            id: shipped.data.supplier_order.fulfillment_id,
            location_id: supplier.stock_location.id,
            shipped_at: expect.any(Date),
            labels: [expect.objectContaining({ tracking_number: "TRK1" })],
          }),
        ]);

        const fulfilledLine = fulfilled.items!.find(
          (i) => i!.id === lineOf(oneLitre.id).id,
        );

        expect(fulfilledLine!.detail!.shipped_quantity).toBe(2);

        const twice = await api
          .post(`/admin/supplier-orders/${supplierOrder.id}/ship`, {}, admin)
          .catch((e) => e.response);

        expect(twice.status).toBe(400);
      });

      it("marks a supplier order as failed when the supplier has no email", async () => {
        const container = getContainer();
        const {
          data: { supplier },
        } = await api.post("/admin/suppliers", { name: "No email" }, admin);

        const [supplierOrder] = await container
          .resolve("dropshipping")
          .createSupplierOrders([
            {
              order_id: "order_missing",
              currency_code: "eur",
              supplier_id: supplier.id,
            },
          ]);

        const sent = await api.post(
          `/admin/supplier-orders/${supplierOrder.id}/send`,
          {},
          admin,
        );

        expect(sent.data.supplier_order).toMatchObject({
          status: "failed",
          attempts: 1,
          error: "Supplier No email has no email",
          // Refused for good: not retried by itself.
          next_attempt_at: null,
        });

        const failed = await api.get(
          "/admin/supplier-orders?status=failed",
          admin,
        );

        expect(failed.data.supplier_orders.map((o) => o.id)).toEqual([
          supplierOrder.id,
        ]);
      });

      it("sends through the supplier's sender and retries only transient failures", async () => {
        const container = getContainer();
        const outcomes: (() => Promise<{ external_id?: string | null }>)[] = [
          async () => ({ external_id: "API-1" }),
          async () => {
            throw new Error("socket hang up");
          },
          async () => {
            throw new SupplierOrderRejectedError("Out of stock: H-1");
          },
        ];
        const sender: SupplierOrderSender = {
          sendSupplierOrder: () => outcomes.shift()!(),
        };

        // The test app maps the "api-supplier" handle to this key.
        container.register("testSupplierOrderSender", asValue(sender));

        const {
          data: { supplier },
        } = await api.post(
          "/admin/suppliers",
          { name: "API supplier", handle: "api-supplier" },
          admin,
        );

        const supplierOrders = await container
          .resolve("dropshipping")
          .createSupplierOrders(
            [1, 2, 3].map(() => ({
              order_id: "order_missing",
              currency_code: "eur",
              supplier_id: supplier.id,
            })),
          );

        const send = async (id: string) => {
          await sendSupplierOrderWorkflow(container).run({ input: { id } });

          return container.resolve("dropshipping").retrieveSupplierOrder(id);
        };

        expect(await send(supplierOrders[0].id)).toMatchObject({
          status: "sent",
          external_id: "API-1",
          attempts: 1,
        });

        const transient = await send(supplierOrders[1].id);

        expect(transient).toMatchObject({
          status: "failed",
          error: "socket hang up",
        });
        expect(transient.next_attempt_at).toBeInstanceOf(Date);

        expect(await send(supplierOrders[2].id)).toMatchObject({
          status: "failed",
          error: "Out of stock: H-1",
          next_attempt_at: null,
        });
      });
    });
  },
});
