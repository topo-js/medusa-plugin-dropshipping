import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261219143436 extends Migration {
  override async up(): Promise<void> {
    this.addSql(
      `alter table if exists "topojs_supplier_order" add column if not exists "next_attempt_at" timestamptz null;`,
    );
  }

  override async down(): Promise<void> {
    this.addSql(
      `alter table if exists "topojs_supplier_order" drop column if exists "next_attempt_at";`,
    );
  }
}
