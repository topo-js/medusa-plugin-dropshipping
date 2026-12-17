import {
  type ActionGroup,
  ActionMenu,
  SectionRow,
} from "@medusajs/dashboard/components";
import { PencilSquare, Trash } from "@medusajs/icons";
import {
  Container,
  Heading,
  StatusBadge,
  toast,
  usePrompt,
} from "@medusajs/ui";
import { useTranslation } from "react-i18next";
import { Link, useNavigate } from "react-router-dom";
import { useDeleteSupplier } from "../lib/queries";
import type { Supplier } from "../lib/types";

type Props = {
  supplier: Supplier;
};

// Header and fields of the supplier page, like the dashboard's *GeneralSection.
export const SupplierGeneralSection = ({ supplier }: Props) => {
  const { t } = useTranslation();
  const prompt = usePrompt();
  const navigate = useNavigate();
  const { mutateAsync } = useDeleteSupplier();

  const handleDelete = async () => {
    const ok = await prompt({
      title: t("topojsDropshipping.deletePrompt.title", {
        name: supplier.name,
      }),
      description: t("topojsDropshipping.deletePrompt.description"),
      confirmText: t("topojsDropshipping.deletePrompt.confirm"),
      cancelText: t("topojsDropshipping.actions.cancel"),
    });

    if (!ok) {
      return;
    }

    await mutateAsync(supplier.id, {
      onSuccess: () => {
        toast.success(t("topojsDropshipping.toast.deleted"));
        navigate("/suppliers", { replace: true });
      },
      onError: (err) =>
        toast.error(
          t("topojsDropshipping.toast.deleteFailed", { message: err.message }),
        ),
    });
  };

  const groups: ActionGroup[] = [
    {
      actions: [
        { label: t("actions.edit"), icon: <PencilSquare />, to: "edit" },
      ],
    },
    {
      actions: [
        { label: t("actions.delete"), icon: <Trash />, onClick: handleDelete },
      ],
    },
  ];

  return (
    <Container className="divide-y p-0">
      <div className="flex items-center justify-between px-6 py-4">
        <Heading>{supplier.name}</Heading>
        <div className="flex items-center gap-x-2">
          <StatusBadge color={supplier.is_active ? "green" : "grey"}>
            {t(
              supplier.is_active
                ? "topojsDropshipping.active"
                : "topojsDropshipping.inactive",
            )}
          </StatusBadge>
          <ActionMenu groups={groups} />
        </div>
      </div>
      <SectionRow
        title={t("topojsDropshipping.fields.handle")}
        value={`/${supplier.handle}`}
      />
      <SectionRow
        title={t("topojsDropshipping.fields.email")}
        value={supplier.email}
      />
      <SectionRow
        title={t("topojsDropshipping.fields.stockLocation")}
        value={
          supplier.stock_location ? (
            <Link
              to={`/settings/locations/${supplier.stock_location.id}`}
              className="text-ui-fg-interactive hover:text-ui-fg-interactive-hover"
            >
              {supplier.stock_location.name}
            </Link>
          ) : (
            "-"
          )
        }
      />
    </Container>
  );
};
