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
import { MetadataSection } from "../../../components/metadata-section";
import { SupplierGeneralSection } from "../../../components/supplier-general-section";
import { SupplierOrderSection } from "../../../components/supplier-order-section";
import { SupplierVariantSection } from "../../../components/supplier-variant-section";
import { supplierDetailQuery, useSupplier } from "../../../lib/queries";
import type { SupplierResponse } from "../../../lib/types";

// Same layout as the dashboard's detail pages.
const SupplierDetailPage = () => {
  const { id } = useParams();
  const initialData = useLoaderData() as SupplierResponse | undefined;
  const { data, isError, error } = useSupplier(id!, initialData);

  if (isError) {
    throw error;
  }

  if (!data) {
    return null;
  }

  const { supplier } = data;

  return (
    <LayoutComposer
      widgetsZonePrefix="supplier.details"
      preferredLayoutId="core:single-column"
      data={supplier}
      sections={{
        main: (
          <>
            <LayoutComposer.Entry id="SupplierGeneralSection">
              <SupplierGeneralSection supplier={supplier} />
            </LayoutComposer.Entry>
            <LayoutComposer.Entry id="SupplierVariantSection">
              <SupplierVariantSection supplier={supplier} />
            </LayoutComposer.Entry>
            <LayoutComposer.Entry id="SupplierOrderSection">
              <SupplierOrderSection supplier={supplier} />
            </LayoutComposer.Entry>
            <LayoutComposer.Entry id="MetadataSection">
              <MetadataSection metadata={supplier.metadata} />
            </LayoutComposer.Entry>
            <LayoutComposer.Entry id="JsonViewSection">
              <JsonViewSection data={supplier} />
            </LayoutComposer.Entry>
          </>
        ),
      }}
    />
  );
};

export const loader = async ({ params }: LoaderFunctionArgs) =>
  supplierDetailQuery(params.id!).queryFn();

export const handle = {
  breadcrumb: (match: UIMatch<SupplierResponse>) =>
    match.data?.supplier.name ?? match.params.id,
};

export default SupplierDetailPage;
