import { defineWidgetConfig } from "@medusajs/admin-sdk";
import type {
  AdminProduct,
  DetailWidgetProps,
} from "@medusajs/framework/types";
import { Trash } from "@medusajs/icons";
import {
  Container,
  Heading,
  IconButton,
  StatusBadge,
  Table,
  Text,
  toast,
  usePrompt,
} from "@medusajs/ui";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { AddSupplierVariantForm } from "../components/add-supplier-variant-form";
import {
  useDeleteSupplierVariant,
  useProductSupplierVariants,
} from "../lib/queries";
import type { ProductSupplierVariant } from "../lib/types";
import { formatAmount } from "../lib/utils";

// Margin over the variant's base price in the offer's currency, if there is one.
const getMargin = (
  offer: ProductSupplierVariant,
  prices: { amount: number; currency_code: string }[],
) => {
  const price = prices.find(
    (p) => p.currency_code.toLowerCase() === offer.currency_code?.toLowerCase(),
  );

  if (!price || !price.amount || offer.cost_amount === null) {
    return null;
  }

  return (price.amount - offer.cost_amount) / price.amount;
};

// On the product page: every supplier that sells each variant, what it costs,
// the selling price, the margin and the stock at the supplier.
const ProductSupplierVariantsWidget = ({
  data: product,
}: DetailWidgetProps<AdminProduct>) => {
  const { t, i18n } = useTranslation();
  const prompt = usePrompt();
  const remove = useDeleteSupplierVariant();
  const { data, isLoading } = useProductSupplierVariants(product.id);
  const variants = data?.variants ?? [];
  const rows = variants.flatMap((variant) =>
    variant.supplier_variants.map((offer) => ({ variant, offer })),
  );

  const percent = new Intl.NumberFormat(i18n.language, {
    style: "percent",
    maximumFractionDigits: 1,
  });

  const handleRemove = async (offer: ProductSupplierVariant) => {
    const ok = await prompt({
      title: t("topojsDropshipping.offers.removePrompt.title"),
      description: t("topojsDropshipping.offers.removePrompt.description", {
        ref: offer.external_id,
      }),
      confirmText: t("topojsDropshipping.actions.remove"),
      cancelText: t("topojsDropshipping.actions.cancel"),
    });

    if (!ok) {
      return;
    }

    remove.mutate(
      { supplierId: offer.supplier.id, id: offer.id },
      {
        onSuccess: () => toast.success(t("topojsDropshipping.toast.deleted")),
        onError: (err) =>
          toast.error(
            t("topojsDropshipping.toast.deleteFailed", {
              message: err.message,
            }),
          ),
      },
    );
  };

  return (
    <Container className="divide-y p-0">
      <div className="flex items-center justify-between px-6 py-4">
        <div>
          <Heading level="h2">
            {t("topojsDropshipping.offers.productTitle")}
          </Heading>
          <Text size="small" className="text-ui-fg-subtle">
            {t("topojsDropshipping.offers.productSubtitle")}
          </Text>
        </div>
        <AddSupplierVariantForm
          variants={variants}
          defaultCurrencyCode={variants[0]?.prices[0]?.currency_code}
        />
      </div>
      {!isLoading && !rows.length ? (
        <div className="px-6 py-4">
          <Text size="small" className="text-ui-fg-subtle">
            {t("topojsDropshipping.offers.productEmpty")}
          </Text>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <Table>
            <Table.Header>
              <Table.Row>
                <Table.HeaderCell>
                  {t("topojsDropshipping.fields.variant")}
                </Table.HeaderCell>
                <Table.HeaderCell>
                  {t("topojsDropshipping.fields.supplier")}
                </Table.HeaderCell>
                <Table.HeaderCell>
                  {t("topojsDropshipping.fields.externalId")}
                </Table.HeaderCell>
                <Table.HeaderCell>
                  {t("topojsDropshipping.fields.costAmount")}
                </Table.HeaderCell>
                <Table.HeaderCell>
                  {t("topojsDropshipping.fields.margin")}
                </Table.HeaderCell>
                <Table.HeaderCell>
                  {t("topojsDropshipping.fields.stock")}
                </Table.HeaderCell>
                <Table.HeaderCell>
                  {t("topojsDropshipping.fields.available")}
                </Table.HeaderCell>
                <Table.HeaderCell />
              </Table.Row>
            </Table.Header>
            <Table.Body>
              {rows.map(({ variant, offer }) => {
                const margin = getMargin(offer, variant.prices);

                return (
                  <Table.Row key={offer.id}>
                    <Table.Cell>
                      {[variant.title, variant.sku]
                        .filter(Boolean)
                        .join(" · ") || "-"}
                    </Table.Cell>
                    <Table.Cell>
                      <Link
                        to={`/suppliers/${offer.supplier.id}`}
                        className="text-ui-fg-interactive hover:text-ui-fg-interactive-hover"
                      >
                        {offer.supplier.name}
                      </Link>
                    </Table.Cell>
                    <Table.Cell>{offer.external_id}</Table.Cell>
                    <Table.Cell>
                      {formatAmount(
                        offer.cost_amount,
                        offer.currency_code,
                        i18n.language,
                      )}
                    </Table.Cell>
                    <Table.Cell>
                      {margin === null ? (
                        "-"
                      ) : (
                        <Text
                          size="small"
                          className={
                            margin < 0 ? "text-ui-fg-error" : undefined
                          }
                        >
                          {percent.format(margin)}
                        </Text>
                      )}
                    </Table.Cell>
                    <Table.Cell>
                      {offer.stocked_quantity === null
                        ? "-"
                        : offer.stocked_quantity -
                          (offer.reserved_quantity ?? 0)}
                    </Table.Cell>
                    <Table.Cell>
                      <StatusBadge color={offer.is_available ? "green" : "red"}>
                        {t(
                          offer.is_available
                            ? "topojsDropshipping.yes"
                            : "topojsDropshipping.no",
                        )}
                      </StatusBadge>
                    </Table.Cell>
                    <Table.Cell className="text-right">
                      <IconButton
                        size="small"
                        variant="transparent"
                        aria-label={t("topojsDropshipping.actions.remove")}
                        onClick={() => handleRemove(offer)}
                      >
                        <Trash />
                      </IconButton>
                    </Table.Cell>
                  </Table.Row>
                );
              })}
            </Table.Body>
          </Table>
        </div>
      )}
    </Container>
  );
};

export const config = defineWidgetConfig({
  zone: "product.details.after",
});

export default ProductSupplierVariantsWidget;
