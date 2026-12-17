import { Form, HandleInput } from "@medusajs/dashboard/components";
import { Input, Switch } from "@medusajs/ui";
import type { UseFormReturn } from "react-hook-form";
import { getI18n, useTranslation } from "react-i18next";
import * as zod from "zod";
import type { Supplier, SupplierInput } from "../lib/types";

// Messages resolve when validation runs, in the admin's current language.
const message = (key: string) => () => getI18n().t(key);

// Shared by CreateSupplierForm and EditSupplierForm.
export const schema = zod.object({
  name: zod
    .string()
    .trim()
    .min(1, { error: message("topojsDropshipping.errors.nameRequired") }),
  handle: zod.string().regex(/^[a-z0-9-]*$/, {
    error: message("topojsDropshipping.errors.handle"),
  }),
  email: zod.union([
    zod.literal(""),
    zod.email({ error: message("topojsDropshipping.errors.email") }),
  ]),
  is_active: zod.boolean(),
});

export type SupplierFormValues = zod.infer<typeof schema>;

export const toFormValues = (supplier?: Supplier): SupplierFormValues => ({
  name: supplier?.name ?? "",
  handle: supplier?.handle ?? "",
  email: supplier?.email ?? "",
  is_active: supplier?.is_active ?? true,
});

export const toSupplierInput = (values: SupplierFormValues): SupplierInput => ({
  name: values.name.trim(),
  // An empty handle on create: the backend derives it from the name.
  handle: values.handle.trim() || undefined,
  email: values.email.trim() || null,
  is_active: values.is_active,
});

type Props = {
  form: UseFormReturn<SupplierFormValues>;
};

export const SupplierFormFields = ({ form }: Props) => {
  const { t } = useTranslation();

  return (
    <>
      <Form.Field
        control={form.control}
        name="name"
        render={({ field }) => (
          <Form.Item>
            <Form.Label>{t("topojsDropshipping.fields.name")}</Form.Label>
            <Form.Control>
              <Input {...field} autoFocus />
            </Form.Control>
            <Form.ErrorMessage />
          </Form.Item>
        )}
      />
      <Form.Field
        control={form.control}
        name="handle"
        render={({ field }) => (
          <Form.Item>
            <Form.Label
              optional
              tooltip={t("topojsDropshipping.fields.handleHint")}
            >
              {t("topojsDropshipping.fields.handle")}
            </Form.Label>
            <Form.Control>
              <HandleInput
                {...field}
                onChange={(e) => field.onChange(e.target.value.toLowerCase())}
              />
            </Form.Control>
            <Form.ErrorMessage />
          </Form.Item>
        )}
      />
      <Form.Field
        control={form.control}
        name="email"
        render={({ field }) => (
          <Form.Item>
            <Form.Label optional>
              {t("topojsDropshipping.fields.email")}
            </Form.Label>
            <Form.Control>
              <Input {...field} type="email" />
            </Form.Control>
            <Form.Hint>{t("topojsDropshipping.fields.emailHint")}</Form.Hint>
            <Form.ErrorMessage />
          </Form.Item>
        )}
      />
      <Form.Field
        control={form.control}
        name="is_active"
        render={({ field: { value, onChange, ...field } }) => (
          <Form.Item>
            <div className="flex items-center justify-between">
              <Form.Label>{t("topojsDropshipping.fields.isActive")}</Form.Label>
              <Form.Control>
                <Switch {...field} checked={value} onCheckedChange={onChange} />
              </Form.Control>
            </div>
            <Form.Hint>{t("topojsDropshipping.fields.isActiveHint")}</Form.Hint>
          </Form.Item>
        )}
      />
    </>
  );
};
