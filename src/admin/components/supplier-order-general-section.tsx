import {
  type ActionGroup,
  ActionMenu,
  SectionRow,
} from "@medusajs/dashboard/components";
import { CheckCircle, PaperPlane, TruckFast, XCircle } from "@medusajs/icons";
import { Container, Heading, Text, toast, usePrompt } from "@medusajs/ui";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { useSendSupplierOrder, useUpdateSupplierOrder } from "../lib/queries";
import type { SupplierOrder } from "../lib/types";
import { formatDate } from "../lib/utils";
import { SupplierOrderStatusBadge } from "./supplier-order-status-badge";

const linkClassName =
  "text-ui-fg-interactive hover:text-ui-fg-interactive-hover";

// Header, actions and fields of the supplier order page.
export const SupplierOrderGeneralSection = ({
  supplierOrder,
}: {
  supplierOrder: SupplierOrder;
}) => {
  const { t, i18n } = useTranslation();
  const prompt = usePrompt();
  const send = useSendSupplierOrder(supplierOrder.id);
  const update = useUpdateSupplierOrder(supplierOrder.id);
  const { status } = supplierOrder;
  const isClosed = status === "shipped" || status === "canceled";

  const onError = (err: Error) =>
    toast.error(
      t("topojsDropshipping.toast.saveFailed", { message: err.message }),
    );

  const handleSend = () =>
    send.mutate(undefined, {
      onSuccess: ({ supplier_order }) =>
        supplier_order.status === "failed"
          ? toast.error(
              t("topojsDropshipping.toast.sendFailed", {
                message: supplier_order.error ?? "",
              }),
            )
          : toast.success(t("topojsDropshipping.toast.sent")),
      onError,
    });

  const handleConfirm = () =>
    update.mutate(
      { status: "confirmed" },
      {
        onSuccess: () => toast.success(t("topojsDropshipping.toast.saved")),
        onError,
      },
    );

  const handleCancel = async () => {
    const ok = await prompt({
      title: t("topojsDropshipping.cancelPrompt.title"),
      description: t("topojsDropshipping.cancelPrompt.description"),
      confirmText: t("topojsDropshipping.cancelPrompt.confirm"),
      cancelText: t("topojsDropshipping.actions.back"),
    });

    if (ok) {
      update.mutate(
        { status: "canceled" },
        {
          onSuccess: () => toast.success(t("topojsDropshipping.toast.saved")),
          onError,
        },
      );
    }
  };

  const groups: ActionGroup[] = [
    {
      actions: [
        {
          label: t(
            status === "pending"
              ? "topojsDropshipping.actions.send"
              : "topojsDropshipping.actions.resend",
          ),
          icon: <PaperPlane />,
          onClick: handleSend,
          disabled: isClosed || send.isPending,
        },
        {
          label: t("topojsDropshipping.actions.markConfirmed"),
          icon: <CheckCircle />,
          onClick: handleConfirm,
          disabled: status !== "sent",
        },
        {
          label: t("topojsDropshipping.actions.markShipped"),
          icon: <TruckFast />,
          to: "ship",
          disabled: isClosed,
        },
      ],
    },
    {
      actions: [
        {
          label: t("topojsDropshipping.actions.cancelOrder"),
          icon: <XCircle />,
          onClick: handleCancel,
          disabled: isClosed,
        },
      ],
    },
  ];

  return (
    <Container className="divide-y p-0">
      <div className="flex items-center justify-between px-6 py-4">
        <div>
          <Heading>
            {t("topojsDropshipping.supplierOrders.detailTitle", {
              supplier: supplierOrder.supplier?.name ?? "-",
              order: supplierOrder.order?.display_id ?? "-",
            })}
          </Heading>
          <Text size="small" className="text-ui-fg-subtle">
            {formatDate(supplierOrder.created_at, i18n.language)}
          </Text>
        </div>
        <div className="flex items-center gap-x-2">
          <SupplierOrderStatusBadge status={status} />
          <ActionMenu groups={groups} />
        </div>
      </div>
      {supplierOrder.error && (
        <div className="px-6 py-4">
          <Text size="small" className="text-ui-fg-error">
            {supplierOrder.error}
          </Text>
        </div>
      )}
      <SectionRow
        title={t("topojsDropshipping.fields.supplier")}
        value={
          supplierOrder.supplier ? (
            <Link
              to={`/suppliers/${supplierOrder.supplier.id}`}
              className={linkClassName}
            >
              {supplierOrder.supplier.name}
            </Link>
          ) : (
            "-"
          )
        }
      />
      <SectionRow
        title={t("topojsDropshipping.fields.order")}
        value={
          <Link
            to={`/orders/${supplierOrder.order_id}`}
            className={linkClassName}
          >
            {supplierOrder.order ? `#${supplierOrder.order.display_id}` : "-"}
          </Link>
        }
      />
      <SectionRow
        title={t("topojsDropshipping.fields.supplierReference")}
        value={supplierOrder.external_id ?? "-"}
      />
      <SectionRow
        title={t("topojsDropshipping.fields.sentAt")}
        value={formatDate(supplierOrder.sent_at, i18n.language)}
      />
      <SectionRow
        title={t("topojsDropshipping.fields.attempts")}
        value={String(supplierOrder.attempts)}
      />
      {supplierOrder.next_attempt_at && (
        <SectionRow
          title={t("topojsDropshipping.fields.nextAttemptAt")}
          value={formatDate(supplierOrder.next_attempt_at, i18n.language)}
        />
      )}
      <SectionRow
        title={t("topojsDropshipping.fields.trackingNumber")}
        value={
          supplierOrder.tracking_url ? (
            <a
              href={supplierOrder.tracking_url}
              target="_blank"
              rel="noreferrer"
              className={linkClassName}
            >
              {supplierOrder.tracking_number ?? supplierOrder.tracking_url}
            </a>
          ) : (
            (supplierOrder.tracking_number ?? "-")
          )
        }
      />
      <SectionRow
        title={t("topojsDropshipping.fields.shippedAt")}
        value={formatDate(supplierOrder.shipped_at, i18n.language)}
      />
    </Container>
  );
};
