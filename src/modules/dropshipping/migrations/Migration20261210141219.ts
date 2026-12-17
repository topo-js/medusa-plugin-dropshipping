import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261210141219 extends Migration {
  override async up(): Promise<void> {
    this.addSql(
      `alter table if exists "topojs_supplier_variant" drop constraint if exists "topojs_supplier_variant_supplier_id_external_id_unique";`,
    );
    this.addSql(
      `alter table if exists "topojs_supplier_category" drop constraint if exists "topojs_supplier_category_supplier_id_external_id_unique";`,
    );
    this.addSql(
      `alter table if exists "topojs_supplier" drop constraint if exists "topojs_supplier_handle_unique";`,
    );
    this.addSql(
      `create table if not exists "topojs_supplier" ("id" text not null, "name" text not null, "handle" text not null, "email" text null, "is_active" boolean not null default true, "metadata" jsonb null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "topojs_supplier_pkey" primary key ("id"));`,
    );
    this.addSql(
      `CREATE UNIQUE INDEX IF NOT EXISTS "IDX_topojs_supplier_handle_unique" ON "topojs_supplier" ("handle") WHERE deleted_at IS NULL;`,
    );
    this.addSql(
      `CREATE INDEX IF NOT EXISTS "IDX_topojs_supplier_deleted_at" ON "topojs_supplier" ("deleted_at") WHERE deleted_at IS NULL;`,
    );

    this.addSql(
      `create table if not exists "topojs_supplier_category" ("id" text not null, "external_id" text not null, "name" text null, "metadata" jsonb null, "supplier_id" text not null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "topojs_supplier_category_pkey" primary key ("id"));`,
    );
    this.addSql(
      `CREATE INDEX IF NOT EXISTS "IDX_topojs_supplier_category_supplier_id" ON "topojs_supplier_category" ("supplier_id") WHERE deleted_at IS NULL;`,
    );
    this.addSql(
      `CREATE INDEX IF NOT EXISTS "IDX_topojs_supplier_category_deleted_at" ON "topojs_supplier_category" ("deleted_at") WHERE deleted_at IS NULL;`,
    );
    this.addSql(
      `CREATE UNIQUE INDEX IF NOT EXISTS "IDX_topojs_supplier_category_supplier_id_external_id_unique" ON "topojs_supplier_category" ("supplier_id", "external_id") WHERE deleted_at IS NULL;`,
    );

    this.addSql(
      `create table if not exists "topojs_supplier_order" ("id" text not null, "order_id" text not null, "status" text check ("status" in ('pending', 'sent', 'confirmed', 'shipped', 'failed', 'canceled')) not null default 'pending', "external_id" text null, "location_id" text null, "currency_code" text not null, "tracking_number" text null, "tracking_url" text null, "fulfillment_id" text null, "sent_at" timestamptz null, "shipped_at" timestamptz null, "attempts" integer not null default 0, "error" text null, "metadata" jsonb null, "supplier_id" text not null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "topojs_supplier_order_pkey" primary key ("id"));`,
    );
    this.addSql(
      `CREATE INDEX IF NOT EXISTS "IDX_topojs_supplier_order_supplier_id" ON "topojs_supplier_order" ("supplier_id") WHERE deleted_at IS NULL;`,
    );
    this.addSql(
      `CREATE INDEX IF NOT EXISTS "IDX_topojs_supplier_order_deleted_at" ON "topojs_supplier_order" ("deleted_at") WHERE deleted_at IS NULL;`,
    );
    this.addSql(
      `CREATE INDEX IF NOT EXISTS "IDX_topojs_supplier_order_order_id" ON "topojs_supplier_order" ("order_id") WHERE deleted_at IS NULL;`,
    );
    this.addSql(
      `CREATE INDEX IF NOT EXISTS "IDX_topojs_supplier_order_status" ON "topojs_supplier_order" ("status") WHERE deleted_at IS NULL;`,
    );

    this.addSql(
      `create table if not exists "topojs_supplier_order_item" ("id" text not null, "line_item_id" text not null, "variant_id" text null, "supplier_variant_id" text null, "external_id" text null, "title" text not null, "sku" text null, "quantity" integer not null, "unit_cost" numeric null, "supplier_order_id" text not null, "raw_unit_cost" jsonb null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "topojs_supplier_order_item_pkey" primary key ("id"));`,
    );
    this.addSql(
      `CREATE INDEX IF NOT EXISTS "IDX_topojs_supplier_order_item_supplier_order_id" ON "topojs_supplier_order_item" ("supplier_order_id") WHERE deleted_at IS NULL;`,
    );
    this.addSql(
      `CREATE INDEX IF NOT EXISTS "IDX_topojs_supplier_order_item_deleted_at" ON "topojs_supplier_order_item" ("deleted_at") WHERE deleted_at IS NULL;`,
    );

    this.addSql(
      `create table if not exists "topojs_supplier_variant" ("id" text not null, "external_id" text not null, "cost_amount" numeric null, "currency_code" text null, "is_available" boolean not null default true, "synced_at" timestamptz null, "metadata" jsonb null, "supplier_id" text not null, "raw_cost_amount" jsonb null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "topojs_supplier_variant_pkey" primary key ("id"));`,
    );
    this.addSql(
      `CREATE INDEX IF NOT EXISTS "IDX_topojs_supplier_variant_supplier_id" ON "topojs_supplier_variant" ("supplier_id") WHERE deleted_at IS NULL;`,
    );
    this.addSql(
      `CREATE INDEX IF NOT EXISTS "IDX_topojs_supplier_variant_deleted_at" ON "topojs_supplier_variant" ("deleted_at") WHERE deleted_at IS NULL;`,
    );
    this.addSql(
      `CREATE UNIQUE INDEX IF NOT EXISTS "IDX_topojs_supplier_variant_supplier_id_external_id_unique" ON "topojs_supplier_variant" ("supplier_id", "external_id") WHERE deleted_at IS NULL;`,
    );

    this.addSql(
      `alter table if exists "topojs_supplier_category" add constraint "topojs_supplier_category_supplier_id_foreign" foreign key ("supplier_id") references "topojs_supplier" ("id") on update cascade on delete cascade;`,
    );

    this.addSql(
      `alter table if exists "topojs_supplier_order" add constraint "topojs_supplier_order_supplier_id_foreign" foreign key ("supplier_id") references "topojs_supplier" ("id") on update cascade;`,
    );

    this.addSql(
      `alter table if exists "topojs_supplier_order_item" add constraint "topojs_supplier_order_item_supplier_order_id_foreign" foreign key ("supplier_order_id") references "topojs_supplier_order" ("id") on update cascade on delete cascade;`,
    );

    this.addSql(
      `alter table if exists "topojs_supplier_variant" add constraint "topojs_supplier_variant_supplier_id_foreign" foreign key ("supplier_id") references "topojs_supplier" ("id") on update cascade on delete cascade;`,
    );
  }

  override async down(): Promise<void> {
    this.addSql(
      `alter table if exists "topojs_supplier_category" drop constraint if exists "topojs_supplier_category_supplier_id_foreign";`,
    );

    this.addSql(
      `alter table if exists "topojs_supplier_order" drop constraint if exists "topojs_supplier_order_supplier_id_foreign";`,
    );

    this.addSql(
      `alter table if exists "topojs_supplier_variant" drop constraint if exists "topojs_supplier_variant_supplier_id_foreign";`,
    );

    this.addSql(
      `alter table if exists "topojs_supplier_order_item" drop constraint if exists "topojs_supplier_order_item_supplier_order_id_foreign";`,
    );

    this.addSql(`drop table if exists "topojs_supplier" cascade;`);

    this.addSql(`drop table if exists "topojs_supplier_category" cascade;`);

    this.addSql(`drop table if exists "topojs_supplier_order" cascade;`);

    this.addSql(`drop table if exists "topojs_supplier_order_item" cascade;`);

    this.addSql(`drop table if exists "topojs_supplier_variant" cascade;`);
  }
}
