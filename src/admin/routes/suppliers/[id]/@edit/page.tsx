import { RouteDrawer } from "@medusajs/dashboard/components";
import { Heading } from "@medusajs/ui";
import { useTranslation } from "react-i18next";
import { useParams } from "react-router-dom";
import { EditSupplierForm } from "../../../../components/edit-supplier-form";
import { useSupplier } from "../../../../lib/queries";

// /suppliers/:id/edit, opened over the detail page like the dashboard's drawers.
const SupplierEditPage = () => {
  const { t } = useTranslation();
  const { id } = useParams();
  const { data, isError, error } = useSupplier(id!);

  if (isError) {
    throw error;
  }

  return (
    <RouteDrawer>
      <RouteDrawer.Header>
        <RouteDrawer.Title asChild>
          <Heading>{t("topojsDropshipping.suppliers.edit")}</Heading>
        </RouteDrawer.Title>
      </RouteDrawer.Header>
      {data && <EditSupplierForm supplier={data.supplier} />}
    </RouteDrawer>
  );
};

export default SupplierEditPage;
