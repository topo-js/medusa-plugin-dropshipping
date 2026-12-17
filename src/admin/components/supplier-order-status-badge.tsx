import { StatusBadge } from "@medusajs/ui";
import { useTranslation } from "react-i18next";
import type { SupplierOrderStatus } from "../lib/types";
import { supplierOrderStatusColor } from "../lib/utils";

export const SupplierOrderStatusBadge = ({
  status,
}: {
  status: SupplierOrderStatus;
}) => {
  const { t } = useTranslation();

  return (
    <StatusBadge color={supplierOrderStatusColor[status]}>
      {t(`topojsDropshipping.status.${status}`)}
    </StatusBadge>
  );
};
