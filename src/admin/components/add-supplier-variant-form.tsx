import { zodResolver } from "@hookform/resolvers/zod";
import { Form } from "@medusajs/dashboard/components";
import {
  Button,
  Drawer,
  Heading,
  Input,
  Select,
  Switch,
  toast,
} from "@medusajs/ui";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { getI18n, useTranslation } from "react-i18next";
import * as zod from "zod";
import { useSuppliers, useUpsertSupplierVariant } from "../lib/queries";

const message = (key: string) => () => getI18n().t(key);

const schema = zod.object({
  supplier_id: zod
    .string()
    .min(1, { error: message("topojsDropshipping.errors.supplierRequired") }),
  variant_id: zod
    .string()
    .min(1, { error: message("topojsDropshipping.errors.variantRequired") }),
  external_id: zod
    .string()
    .trim()
    .min(1, { error: message("topojsDropshipping.errors.externalIdRequired") }),
  cost_amount: zod.union([
    zod.literal(""),
    zod.coerce
      .number({ error: message("topojsDropshipping.errors.amount") })
      .min(0, { error: message("topojsDropshipping.errors.amount") }),
  ]),
  currency_code: zod.string().trim().max(3),
  is_available: zod.boolean(),
});

type AddSupplierVariantValues = zod.input<typeof schema>;

type Props = {
  variants: { id: string; title: string | null; sku: string | null }[];
  defaultCurrencyCode?: string;
};

// Links a product variant to a supplier's product reference, from the
// product page. Imports usually do this in bulk.
export const AddSupplierVariantForm = ({
  variants,
  defaultCurrencyCode = "",
}: Props) => {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [supplierId, setSupplierId] = useState("");
  const { data: suppliers } = useSuppliers({
    limit: 100,
    offset: 0,
    order: "name",
  });

  const { mutateAsync, isPending } = useUpsertSupplierVariant(supplierId);

  const defaultValues: AddSupplierVariantValues = {
    supplier_id: "",
    variant_id: variants.length === 1 ? variants[0].id : "",
    external_id: "",
    cost_amount: "",
    currency_code: defaultCurrencyCode,
    is_available: true,
  };

  const form = useForm<AddSupplierVariantValues>({
    defaultValues,
    resolver: zodResolver(schema),
  });

  const handleOpenChange = (value: boolean) => {
    setOpen(value);

    if (!value) {
      form.reset(defaultValues);
    }
  };

  const handleSubmit = form.handleSubmit(async (values) => {
    const cost = values.cost_amount === "" ? null : Number(values.cost_amount);

    await mutateAsync(
      {
        external_id: values.external_id.trim(),
        variant_id: values.variant_id,
        cost_amount: cost,
        currency_code: values.currency_code.trim().toLowerCase() || null,
        is_available: values.is_available,
      },
      {
        onSuccess: () => {
          toast.success(t("topojsDropshipping.toast.saved"));
          handleOpenChange(false);
        },
        onError: (err) =>
          toast.error(
            t("topojsDropshipping.toast.saveFailed", { message: err.message }),
          ),
      },
    );
  });

  return (
    <Drawer open={open} onOpenChange={handleOpenChange}>
      <Drawer.Trigger asChild>
        <Button size="small" variant="secondary">
          {t("topojsDropshipping.offers.add")}
        </Button>
      </Drawer.Trigger>
      <Drawer.Content>
        <Form {...form}>
          <form
            onSubmit={handleSubmit}
            className="flex flex-1 flex-col overflow-hidden"
          >
            <Drawer.Header>
              <Drawer.Title asChild>
                <Heading>{t("topojsDropshipping.offers.add")}</Heading>
              </Drawer.Title>
            </Drawer.Header>
            <Drawer.Body className="flex flex-1 flex-col gap-y-6 overflow-y-auto">
              <Form.Field
                control={form.control}
                name="supplier_id"
                render={({ field: { onChange, ref, ...field } }) => (
                  <Form.Item>
                    <Form.Label>
                      {t("topojsDropshipping.fields.supplier")}
                    </Form.Label>
                    <Form.Control>
                      <Select
                        {...field}
                        onValueChange={(value) => {
                          onChange(value);
                          setSupplierId(value);
                        }}
                      >
                        <Select.Trigger ref={ref}>
                          <Select.Value />
                        </Select.Trigger>
                        <Select.Content>
                          {(suppliers?.suppliers ?? []).map((supplier) => (
                            <Select.Item key={supplier.id} value={supplier.id}>
                              {supplier.name}
                            </Select.Item>
                          ))}
                        </Select.Content>
                      </Select>
                    </Form.Control>
                    <Form.ErrorMessage />
                  </Form.Item>
                )}
              />
              <Form.Field
                control={form.control}
                name="variant_id"
                render={({ field: { onChange, ref, ...field } }) => (
                  <Form.Item>
                    <Form.Label>
                      {t("topojsDropshipping.fields.variant")}
                    </Form.Label>
                    <Form.Control>
                      <Select {...field} onValueChange={onChange}>
                        <Select.Trigger ref={ref}>
                          <Select.Value />
                        </Select.Trigger>
                        <Select.Content>
                          {variants.map((variant) => (
                            <Select.Item key={variant.id} value={variant.id}>
                              {[variant.title, variant.sku]
                                .filter(Boolean)
                                .join(" · ") || variant.id}
                            </Select.Item>
                          ))}
                        </Select.Content>
                      </Select>
                    </Form.Control>
                    <Form.ErrorMessage />
                  </Form.Item>
                )}
              />
              <Form.Field
                control={form.control}
                name="external_id"
                render={({ field }) => (
                  <Form.Item>
                    <Form.Label
                      tooltip={t("topojsDropshipping.fields.externalIdHint")}
                    >
                      {t("topojsDropshipping.fields.externalId")}
                    </Form.Label>
                    <Form.Control>
                      <Input {...field} />
                    </Form.Control>
                    <Form.ErrorMessage />
                  </Form.Item>
                )}
              />
              <div className="grid grid-cols-2 gap-4">
                <Form.Field
                  control={form.control}
                  name="cost_amount"
                  render={({ field }) => (
                    <Form.Item>
                      <Form.Label optional>
                        {t("topojsDropshipping.fields.costAmount")}
                      </Form.Label>
                      <Form.Control>
                        <Input
                          {...field}
                          value={field.value as string | number}
                          type="number"
                          min={0}
                          step="0.01"
                        />
                      </Form.Control>
                      <Form.ErrorMessage />
                    </Form.Item>
                  )}
                />
                <Form.Field
                  control={form.control}
                  name="currency_code"
                  render={({ field }) => (
                    <Form.Item>
                      <Form.Label optional>
                        {t("topojsDropshipping.fields.currency")}
                      </Form.Label>
                      <Form.Control>
                        <Input {...field} maxLength={3} placeholder="eur" />
                      </Form.Control>
                      <Form.ErrorMessage />
                    </Form.Item>
                  )}
                />
              </div>
              <Form.Field
                control={form.control}
                name="is_available"
                render={({ field: { value, onChange, ...field } }) => (
                  <Form.Item>
                    <div className="flex items-center justify-between">
                      <Form.Label>
                        {t("topojsDropshipping.fields.available")}
                      </Form.Label>
                      <Form.Control>
                        <Switch
                          {...field}
                          checked={value}
                          onCheckedChange={onChange}
                        />
                      </Form.Control>
                    </div>
                  </Form.Item>
                )}
              />
            </Drawer.Body>
            <Drawer.Footer>
              <Drawer.Close asChild>
                <Button size="small" variant="secondary">
                  {t("topojsDropshipping.actions.cancel")}
                </Button>
              </Drawer.Close>
              <Button size="small" type="submit" isLoading={isPending}>
                {t("topojsDropshipping.actions.save")}
              </Button>
            </Drawer.Footer>
          </form>
        </Form>
      </Drawer.Content>
    </Drawer>
  );
};
