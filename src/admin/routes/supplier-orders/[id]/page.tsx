import {
  JsonViewSection,
  LayoutComposer,
} from "@medusajs/dashboard/components";
import {
  type LoaderFunctionArgs,
  type UIMatch,
  useLoaderData,
  useParams,
} from "react-router-dom";
import { SupplierOrderGeneralSection } from "../../../components/supplier-order-general-section";
import { SupplierOrderItemSection } from "../../../components/supplier-order-item-section";
import {
  supplierOrderDetailQuery,
  useSupplierOrder,
} from "../../../lib/queries";
import type { SupplierOrderResponse } from "../../../lib/types";

const SupplierOrderDetailPage = () => {
  const { id } = useParams();
  const initialData = useLoaderData() as SupplierOrderResponse | undefined;
  const { data, isError, error } = useSupplierOrder(id!, initialData);

  if (isError) {
    throw error;
  }

  if (!data) {
    return null;
  }

  const { supplier_order: supplierOrder } = data;

  return (
    <LayoutComposer
      widgetsZonePrefix="supplier_order.details"
      preferredLayoutId="core:single-column"
      data={supplierOrder}
      sections={{
        main: (
          <>
            <LayoutComposer.Entry id="SupplierOrderGeneralSection">
              <SupplierOrderGeneralSection supplierOrder={supplierOrder} />
            </LayoutComposer.Entry>
            <LayoutComposer.Entry id="SupplierOrderItemSection">
              <SupplierOrderItemSection supplierOrder={supplierOrder} />
            </LayoutComposer.Entry>
            <LayoutComposer.Entry id="JsonViewSection">
              <JsonViewSection data={supplierOrder} />
            </LayoutComposer.Entry>
          </>
        ),
      }}
    />
  );
};

export const loader = async ({ params }: LoaderFunctionArgs) =>
  supplierOrderDetailQuery(params.id!).queryFn();

export const handle = {
  breadcrumb: (match: UIMatch<SupplierOrderResponse>) => {
    const order = match.data?.supplier_order;

    return order
      ? `${order.supplier?.name ?? ""} #${order.order?.display_id ?? ""}`.trim()
      : match.params.id;
  },
};

export default SupplierOrderDetailPage;
