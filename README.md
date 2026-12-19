# @topo-js/medusa-plugin-dropshipping

Dropshipping from several suppliers for [Medusa](https://medusajs.com) 2.23+. You choose which supplier products you sell; the plugin keeps each supplier's stock and cost, splits every order into one **supplier order** per supplier, sends it to the supplier and, once the supplier ships, creates the Medusa fulfillment and shipment so the customer gets the shipping email.

It is not a marketplace: suppliers don't sign in or manage products; the store owner does.

## How it works

- **Supplier = stock location.** Creating a supplier creates a stock location for it (linked to your sales channels). The supplier's stock is synced into Medusa's inventory at that location, so Medusa's own availability and reservations work unchanged: an order line is reserved at the supplier location when your own warehouse has no stock.
- **Offers** (`supplier_variant`) link a product variant to a supplier reference (`external_id`) with its cost and availability. A variant can have offers from several suppliers.
- **Supplier orders.** On `order.placed`, lines reserved at a supplier's location go to that supplier; lines with no reservation go to the cheapest available offer of an active supplier; lines from your own stock are left out. Each supplier order is emailed to the supplier through the Notification Module (or sent your way from a hook, see below).
- **Shipping.** You mark a supplier order as shipped (with tracking) from the admin or the API; the plugin fulfills those lines from the supplier's location and creates the shipment.
- **Category mapping** (`supplier_category`): which supplier categories go into which of your product categories, for your imports.

## Install

```bash
npm install @topo-js/medusa-plugin-dropshipping
```

```ts
// medusa-config.ts
module.exports = defineConfig({
  // ...
  plugins: [
    {
      resolve: "@topo-js/medusa-plugin-dropshipping",
      options: {
        template: "supplier-order-created", // Notification template
        channel: "email",
        notifySuppliers: true,
        createFulfillment: true,
      },
    },
  ],
});
```

```bash
npx medusa db:migrate
```

| Option                   | Default                    | What                                                                                                                      |
| ------------------------ | -------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| `template`               | `"supplier-order-created"` | Notification Module template of the email to the supplier                                                                 |
| `channel`                | `"email"`                  | Notification channel; you need a provider for it (Resend, SendGrid...)                                                    |
| `notifySuppliers`        | `true`                     | Send each new supplier order to its supplier by itself (by email, or through its sender). Off: only from the admin        |
| `createFulfillment`      | `true`                     | Create the Medusa fulfillment and shipment when a supplier order is marked as shipped                                     |
| `senders`                | `{}`                       | Supplier handle → container key of a `SupplierOrderSender` that sends its orders through its API instead of email (below) |
| `maxSendAttempts`        | `5`                        | Sends tried before a failed supplier order waits for the admin; transient failures are retried after 5, 10, 20... minutes |
| `cancelOrderOnRejection` | `false`                    | Cancel the customer order (Medusa cancels or refunds its payment) when a supplier rejects its supplier order for good     |

The email's `data` is `{ supplier_order: { id, currency_code, items: [{ title, sku, external_id, quantity, unit_cost }] }, supplier: { id, name }, order: { id, display_id, shipping_address } }`.

## Data model

Tables are prefixed with `topojs_`; entity names are not.

| Entity                | What                                                                                                                                                                                                                                                                                                                                       |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `supplier`            | `name` (searchable), `handle` (unique), `email`, `is_active`, `metadata`. Linked to one `stock_location`                                                                                                                                                                                                                                   |
| `supplier_variant`    | an offer: `external_id` (unique per supplier), `cost_amount`, `currency_code`, `is_available`, `synced_at`, `metadata`. Linked to one `product_variant` (`product_variant.supplier_variants`)                                                                                                                                              |
| `supplier_order`      | `order_id`, `status` (`pending`, `sent`, `confirmed`, `shipped`, `failed`, `canceled`), `external_id` (the supplier's reference), `location_id`, tracking, `fulfillment_id`, `sent_at`, `shipped_at`, `attempts`, `error`, `next_attempt_at` (when a failed send is retried by itself). Read-only link to `order` (`supplier_order.order`) |
| `supplier_order_item` | `line_item_id`, `variant_id`, `external_id`, `title`, `sku`, `quantity`, `unit_cost`                                                                                                                                                                                                                                                       |
| `supplier_category`   | `external_id` (unique per supplier), `name`. Linked to one `product_category`                                                                                                                                                                                                                                                              |

## API

| Route                                                                          | Description                                                                                                                                    |
| ------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /admin/suppliers`                                                         | List. `q`, `id`, `handle`, `is_active`, `limit`, `offset`, `order`, `fields`                                                                   |
| `POST /admin/suppliers`                                                        | Create `{ name, handle?, email?, is_active?, metadata?, stock_location_id?, sales_channel_ids? }`, with `additional_data`                      |
| `GET /admin/suppliers/:id`                                                     | Retrieve (`stock_location` included)                                                                                                           |
| `POST /admin/suppliers/:id`                                                    | Update                                                                                                                                         |
| `DELETE /admin/suppliers/:id`                                                  | Soft delete with its offers and category mappings; its stock location is kept                                                                  |
| `GET /admin/suppliers/:id/variants`                                            | Offers, `q` on the reference                                                                                                                   |
| `POST /admin/suppliers/:id/variants`                                           | Upsert up to 500 offers by `external_id`: `{ supplier_variants: [{ external_id, variant_id?, cost_amount?, currency_code?, is_available? }] }` |
| `DELETE /admin/suppliers/:id/variants/:supplierVariantId`                      | Remove an offer                                                                                                                                |
| `GET /admin/supplier-orders`                                                   | List. `order_id`, `supplier_id`, `status`, `limit`, `offset`, `order`                                                                          |
| `GET /admin/supplier-orders/:id`                                               | Retrieve with items, supplier and order                                                                                                        |
| `POST /admin/supplier-orders/:id`                                              | Update `{ status?, external_id?, tracking_number?, tracking_url?, metadata? }` (not `shipped`: use `/ship`)                                    |
| `POST /admin/supplier-orders/:id/send`                                         | Send (or send again) to the supplier                                                                                                           |
| `POST /admin/supplier-orders/:id/ship`                                         | `{ tracking_number?, tracking_url?, no_notification? }`: mark as shipped, fulfill and ship                                                     |
| `GET /admin/products/:id/supplier-variants`                                    | The product's variants with their offers, base prices and stock at each supplier                                                               |
| `GET/POST /admin/product-categories/:id/supplier-categories`                   | Category mappings; `POST { supplier_id, external_id, name? }`                                                                                  |
| `DELETE /admin/product-categories/:id/supplier-categories/:supplierCategoryId` | Remove a mapping                                                                                                                               |

## Admin

- **Suppliers** (`/app/suppliers`): list, create, and a detail page with the supplier's products (offers), its supplier orders, metadata and JSON.
- **Supplier orders** (`/app/supplier-orders`): list filtered by status; detail page with send / send again, mark as confirmed, **mark as shipped** (tracking and whether to notify the customer) and cancel.
- **Order page** widget: the order's supplier orders and their status.
- **Product page** widget: each variant's suppliers, reference, cost, margin over the base price, stock at the supplier; add or remove an offer.
- **Category page** widget: supplier categories mapped to the category.
- English and Spanish, keys under `topojsDropshipping.*`.

## Workflows, hooks and events

Exported from `@topo-js/medusa-plugin-dropshipping/workflows`:

| Workflow                           | Hook                         | Hook input                                 |
| ---------------------------------- | ---------------------------- | ------------------------------------------ |
| `createSuppliersWorkflow`          | `suppliersCreated`           | `{ suppliers, additional_data }`           |
| `updateSuppliersWorkflow`          | `suppliersUpdated`           | `{ suppliers, additional_data }`           |
| `deleteSuppliersWorkflow`          |                              |                                            |
| `upsertSupplierVariantsWorkflow`   | `supplierVariantsUpserted`   | `{ supplier_variants, additional_data }`   |
| `deleteSupplierVariantsWorkflow`   |                              |                                            |
| `syncSupplierInventoryWorkflow`    | `supplierInventorySynced`    | `{ result, additional_data }`              |
| `createSupplierOrdersWorkflow`     | `supplierOrdersCreated`      | `{ supplier_orders, additional_data }`     |
| `sendSupplierOrderWorkflow`        |                              |                                            |
| `updateSupplierOrdersWorkflow`     | `supplierOrdersUpdated`      | `{ supplier_orders, additional_data }`     |
| `shipSupplierOrderWorkflow`        | `supplierOrderShipped`       | `{ supplier_order, additional_data }`      |
| `upsertSupplierCategoriesWorkflow` | `supplierCategoriesUpserted` | `{ supplier_categories, additional_data }` |
| `deleteSupplierCategoriesWorkflow` |                              |                                            |

Events: `supplier_order.created`, `supplier_order.sent`, `supplier_order.failed` (`{ id, rejected }`), `supplier_order.shipped` (data `{ id }`).

Also: a job every 5 minutes sends again the failed supplier orders whose `next_attempt_at` has come, and a canceled order cancels its supplier orders that were never sent (those already sent are logged, to cancel with the supplier).

## Connect a supplier

The supplier's own integration (its catalog, stock feed or order API) stays in your app and calls the plugin's workflows. For example, with a supplier that has a REST API:

```ts
// src/jobs/sync-acme-stock.ts: every hour, stock and cost into Medusa
import { MedusaContainer } from "@medusajs/framework/types";
import { syncSupplierInventoryWorkflow } from "@topo-js/medusa-plugin-dropshipping/workflows";
import { fetchAcmeStock } from "../lib/acme";

export default async function syncAcmeStock(container: MedusaContainer) {
  for await (const page of fetchAcmeStock({ pageSize: 200 })) {
    await syncSupplierInventoryWorkflow(container).run({
      input: {
        supplier_id: process.env.ACME_SUPPLIER_ID!,
        items: page.map((p) => ({
          external_id: p.ref,
          stocked_quantity: p.stock,
          cost_amount: p.price,
          currency_code: "eur",
          is_available: p.active,
        })),
      },
    });
  }
}

export const config = { name: "sync-acme-stock", schedule: "0 * * * *" };
```

Your catalog import creates the products and then calls `upsertSupplierVariantsWorkflow` with `{ supplier_id, supplier_variants: [{ external_id, variant_id, cost_amount }] }`.

To send a supplier's orders through its API instead of email, register a service that implements `SupplierOrderSender` (a module of yours is the simplest way) and map the supplier's handle to it:

```ts
// src/modules/acme/service.ts, registered as { resolve: "./src/modules/acme" } (key "acme")
import {
  SupplierOrderRejectedError,
  type SupplierOrderSender,
  type SupplierOrderSenderInput,
} from "@topo-js/medusa-plugin-dropshipping/modules/dropshipping";

export default class AcmeModuleService implements SupplierOrderSender {
  async sendSupplierOrder({ supplier_order, order }: SupplierOrderSenderInput) {
    // attempts > 0: the last try may have reached ACME; look the order up first.
    const res = await acme.createOrder(/* supplier_order.items, order.shipping_address */);
    if (res.outOfStock) {
      // For good: not retried (and, with cancelOrderOnRejection, the order is canceled).
      throw new SupplierOrderRejectedError("Out of stock");
    }
    return { external_id: res.id };
  }
}

// medusa-config.ts
{ resolve: "@topo-js/medusa-plugin-dropshipping", options: { senders: { acme: "acme" } } }
```

Any other error marks the supplier order `failed` and it is retried by itself; the admin's "send again" uses the same sender. Sends are locked per supplier order, so the retry job and the admin never send one twice at once.

## Extend

Every create and update route accepts `additional_data`, and the hooks above receive it, as with Medusa's products: add an `additionalDataValidator` for `/admin/suppliers` in your `src/api/middlewares.ts`, link your own model to `supplier` with `defineLink`, and save it in `createSuppliersWorkflow.hooks.suppliersCreated`.

## Limits

- Inventory kits (a variant made of several inventory items) are not supported for supplier stock.
- Deleting a supplier keeps its stock location, so past fulfillments stay valid; delete the location yourself if you want it gone.

## Development

```bash
npm install
npm run build                    # medusa plugin:build, into .medusa/server
npm run lint
npm run typecheck
npm run test:unit
npm run test:integration:http    # needs Postgres, runs in CI
npx medusa plugin:db:generate    # after changing a model
```

The integration tests boot a bare Medusa app (`integration-tests/app/medusa-config.ts`) that loads the plugin from its build, so run `npm run build` first. They create their own database with `DB_HOST`, `DB_PORT`, `DB_USERNAME` and `DB_PASSWORD`.

## Release

```bash
npm version minor        # or patch / major
git push --follow-tags   # the Release workflow publishes the tag to npm
```

## License

MIT
