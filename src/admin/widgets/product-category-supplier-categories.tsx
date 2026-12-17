import { zodResolver } from "@hookform/resolvers/zod";
import { defineWidgetConfig } from "@medusajs/admin-sdk";
import { Form } from "@medusajs/dashboard/components";
import type {
  AdminProductCategory,
  DetailWidgetProps,
} from "@medusajs/framework/types";
import { Trash } from "@medusajs/icons";
import {
  Button,
  Container,
  Heading,
  IconButton,
  Input,
  Select,
  Text,
  toast,
  usePrompt,
} from "@medusajs/ui";
import { useForm } from "react-hook-form";
import { getI18n, useTranslation } from "react-i18next";
import * as zod from "zod";
import {
  useAddCategorySupplierCategory,
  useCategorySupplierCategories,
  useRemoveCategorySupplierCategory,
  useSuppliers,
} from "../lib/queries";
import type { SupplierCategory } from "../lib/types";

const message = (key: string) => () => getI18n().t(key);

const schema = zod.object({
  supplier_id: zod
    .string()
    .min(1, { error: message("topojsDropshipping.errors.supplierRequired") }),
  external_id: zod
    .string()
    .trim()
    .min(1, { error: message("topojsDropshipping.errors.externalIdRequired") }),
  name: zod.string().trim().max(200),
});

type MappingValues = zod.infer<typeof schema>;

const defaultValues: MappingValues = {
  supplier_id: "",
  external_id: "",
  name: "",
};

// On the category page: which supplier categories land in this category, so
// imports know where to put the supplier's products.
const ProductCategorySupplierCategoriesWidget = ({
  data: category,
}: DetailWidgetProps<AdminProductCategory>) => {
  const { t } = useTranslation();
  const prompt = usePrompt();
  const { data } = useCategorySupplierCategories(category.id);
  const { data: suppliers } = useSuppliers({
    limit: 100,
    offset: 0,
    order: "name",
  });

  const add = useAddCategorySupplierCategory(category.id);
  const remove = useRemoveCategorySupplierCategory(category.id);
  const mappings = data?.supplier_categories ?? [];

  const form = useForm<MappingValues>({
    defaultValues,
    resolver: zodResolver(schema),
  });

  const handleSubmit = form.handleSubmit(async (values) => {
    await add.mutateAsync(
      {
        supplier_id: values.supplier_id,
        external_id: values.external_id,
        name: values.name || null,
      },
      {
        onSuccess: () => {
          toast.success(t("topojsDropshipping.toast.saved"));
          form.reset({ ...defaultValues, supplier_id: values.supplier_id });
        },
        onError: (err) =>
          toast.error(
            t("topojsDropshipping.toast.saveFailed", { message: err.message }),
          ),
      },
    );
  });

  const handleRemove = async (mapping: SupplierCategory) => {
    const ok = await prompt({
      title: t("topojsDropshipping.categories.removePrompt.title"),
      description: t("topojsDropshipping.categories.removePrompt.description", {
        name: mapping.name ?? mapping.external_id,
      }),
      confirmText: t("topojsDropshipping.actions.remove"),
      cancelText: t("topojsDropshipping.actions.cancel"),
    });

    if (ok) {
      remove.mutate(mapping.id, {
        onSuccess: () => toast.success(t("topojsDropshipping.toast.deleted")),
        onError: (err) =>
          toast.error(
            t("topojsDropshipping.toast.deleteFailed", {
              message: err.message,
            }),
          ),
      });
    }
  };

  return (
    <Container className="divide-y p-0">
      <div className="px-6 py-4">
        <Heading level="h2">{t("topojsDropshipping.categories.title")}</Heading>
        <Text size="small" className="text-ui-fg-subtle">
          {t("topojsDropshipping.categories.subtitle")}
        </Text>
      </div>
      {mappings.map((mapping) => (
        <div
          key={mapping.id}
          className="flex items-center justify-between gap-x-2 px-6 py-3"
        >
          <div className="flex flex-col">
            <Text size="small" leading="compact" weight="plus">
              {mapping.name ?? mapping.external_id}
            </Text>
            <Text size="small" leading="compact" className="text-ui-fg-subtle">
              {[mapping.supplier?.name, mapping.external_id]
                .filter(Boolean)
                .join(" · ")}
            </Text>
          </div>
          <IconButton
            size="small"
            variant="transparent"
            aria-label={t("topojsDropshipping.actions.remove")}
            onClick={() => handleRemove(mapping)}
          >
            <Trash />
          </IconButton>
        </div>
      ))}
      <Form {...form}>
        <form
          onSubmit={handleSubmit}
          className="flex flex-col gap-y-4 px-6 py-4"
        >
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <Form.Field
              control={form.control}
              name="supplier_id"
              render={({ field: { onChange, ref, ...field } }) => (
                <Form.Item>
                  <Form.Label>
                    {t("topojsDropshipping.fields.supplier")}
                  </Form.Label>
                  <Form.Control>
                    <Select {...field} onValueChange={onChange}>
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
              name="external_id"
              render={({ field }) => (
                <Form.Item>
                  <Form.Label>
                    {t("topojsDropshipping.fields.supplierCategoryId")}
                  </Form.Label>
                  <Form.Control>
                    <Input {...field} />
                  </Form.Control>
                  <Form.ErrorMessage />
                </Form.Item>
              )}
            />
            <Form.Field
              control={form.control}
              name="name"
              render={({ field }) => (
                <Form.Item>
                  <Form.Label optional>
                    {t("topojsDropshipping.fields.supplierCategoryName")}
                  </Form.Label>
                  <Form.Control>
                    <Input {...field} />
                  </Form.Control>
                  <Form.ErrorMessage />
                </Form.Item>
              )}
            />
          </div>
          <div className="flex justify-end">
            <Button
              size="small"
              variant="secondary"
              type="submit"
              isLoading={add.isPending}
            >
              {t("topojsDropshipping.categories.add")}
            </Button>
          </div>
        </form>
      </Form>
    </Container>
  );
};

export const config = defineWidgetConfig({
  zone: "product_category.details.after",
});

export default ProductCategorySupplierCategoriesWidget;
