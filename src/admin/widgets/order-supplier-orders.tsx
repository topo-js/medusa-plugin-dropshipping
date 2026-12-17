import { defineWidgetConfig } from "@medusajs/admin-sdk";
import type { AdminOrder, DetailWidgetProps } from "@medusajs/framework/types";
import { Container, Heading, Text } from "@medusajs/ui";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { SupplierOrderStatusBadge } from "../components/supplier-order-status-badge";
import { useSupplierOrders } from "../lib/queries";

// On the order page: which suppliers ship this order and how far they got.
const OrderSupplierOrdersWidget = ({ data }: DetailWidgetProps<AdminOrder>) => {
  const { t } = useTranslation();
  const { data: result, isLoading } = useSupplierOrders({
    order_id: data.id,
    limit: 50,
    offset: 0,
  });

  const supplierOrders = result?.supplier_orders ?? [];

  if (isLoading || !supplierOrders.length) {
    return null;
  }

  return (
    <Container className="divide-y p-0">
      <div className="px-6 py-4">
        <Heading level="h2">
          {t("topojsDropshipping.supplierOrders.title")}
        </Heading>
      </div>
      {supplierOrders.map((supplierOrder) => (
        <Link
          key={supplierOrder.id}
          to={`/supplier-orders/${supplierOrder.id}`}
          className="hover:bg-ui-bg-base-hover flex items-center justify-between gap-x-2 px-6 py-3 outline-none"
        >
          <div className="flex flex-col">
            <Text size="small" leading="compact" weight="plus">
              {supplierOrder.supplier?.name ?? "-"}
            </Text>
            <Text size="small" leading="compact" className="text-ui-fg-subtle">
              {t("topojsDropshipping.supplierOrders.itemCount", {
                count: (supplierOrder.items ?? []).reduce(
                  (sum, item) => sum + item.quantity,
                  0,
                ),
              })}
            </Text>
          </div>
          <SupplierOrderStatusBadge status={supplierOrder.status} />
        </Link>
      ))}
    </Container>
  );
};

export const config = defineWidgetConfig({
  zone: "order.details.side.after",
});

export default OrderSupplierOrdersWidget;
