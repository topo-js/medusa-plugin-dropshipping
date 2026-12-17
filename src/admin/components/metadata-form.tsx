import { zodResolver } from "@hookform/resolvers/zod";
import {
  ConditionalTooltip,
  Form,
  KeyboundForm,
  RouteDrawer,
  useRouteModal,
} from "@medusajs/dashboard/components";
import { metadataFormSchema } from "@medusajs/dashboard/lib";
import {
  ArrowDownMini,
  ArrowUpMini,
  EllipsisVertical,
  Trash,
} from "@medusajs/icons";
import {
  Button,
  clx,
  DropdownMenu,
  Heading,
  IconButton,
  InlineTip,
  toast,
} from "@medusajs/ui";
import { type ComponentPropsWithoutRef, forwardRef } from "react";
import { useFieldArray, useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import * as zod from "zod";

type Metadata = Record<string, unknown> | null | undefined;

type Props = {
  metadata: Metadata;
  isMutating: boolean;
  onSubmit: (
    metadata: Record<string, unknown> | null,
    callbacks: { onSuccess: () => void; onError: (error: Error) => void },
  ) => Promise<unknown>;
};

const schema = zod.object({ metadata: metadataFormSchema });

type MetadataFormValues = zod.infer<typeof schema>;

type Row = MetadataFormValues["metadata"][number];

// Values the form can edit as text; objects and arrays are kept as they are.
const EDITABLE_TYPES = ["string", "number", "boolean"];

const KEY_LABEL_ID = "metadata-form-key-label";

const VALUE_LABEL_ID = "metadata-form-value-label";

const emptyRow = (): Row => ({ key: "", value: "" });

const toRows = (metadata: Metadata): Row[] => {
  const entries = Object.entries(metadata ?? {});

  if (!entries.length) {
    return [emptyRow()];
  }

  return entries.map(([key, value]) =>
    EDITABLE_TYPES.includes(typeof value)
      ? {
          key,
          value: typeof value === "string" ? value : JSON.stringify(value),
          isInitial: true,
        }
      : { key, value, isInitial: true, isIgnored: true },
  );
};

// Same casting as the dashboard: "true"/"false" become booleans, numeric strings numbers.
const castValue = (value: string) => {
  if (value === "true") {
    return true;
  }

  if (value === "false") {
    return false;
  }

  return /^-?\d*\.?\d+$/.test(value) ? parseFloat(value) : value;
};

const toMetadata = (rows: Row[]) => {
  const metadata: Record<string, unknown> = {};

  rows.forEach(({ key, value, isIgnored }) => {
    if (!key.trim()) {
      return;
    }

    metadata[key.trim()] = isIgnored
      ? value
      : castValue(String(value ?? "").trim());
  });

  return Object.keys(metadata).length ? metadata : null;
};

// The dashboard's metadata drawer (Products > Metadata), which @medusajs/dashboard
// does not export. Render it from a route so RouteDrawer can close back to the page.
export const MetadataForm = (props: Props) => {
  const { t } = useTranslation();

  return (
    <RouteDrawer>
      <RouteDrawer.Header>
        <RouteDrawer.Title asChild>
          <Heading>{t("metadata.edit.header")}</Heading>
        </RouteDrawer.Title>
        <RouteDrawer.Description className="sr-only">
          {t("metadata.edit.description")}
        </RouteDrawer.Description>
      </RouteDrawer.Header>
      <InnerForm {...props} />
    </RouteDrawer>
  );
};

// useRouteModal only works inside RouteDrawer, hence the inner component.
const InnerForm = ({ metadata, isMutating, onSubmit }: Props) => {
  const { t } = useTranslation();
  const { handleSuccess } = useRouteModal();

  const form = useForm<MetadataFormValues>({
    defaultValues: { metadata: toRows(metadata) },
    resolver: zodResolver(schema),
  });

  const { fields, insert, remove } = useFieldArray({
    control: form.control,
    name: "metadata",
  });

  const hasIgnoredRows = fields.some((field) => field.isIgnored);

  const deleteRow = (index: number) => {
    remove(index);

    if (fields.length === 1) {
      insert(0, emptyRow());
    }
  };

  const handleSubmit = form.handleSubmit(async (values) => {
    await onSubmit(toMetadata(values.metadata), {
      onSuccess: () => {
        toast.success(t("metadata.edit.successToast"));
        handleSuccess();
      },
      onError: (error) => toast.error(error.message),
    });
  });

  return (
    <RouteDrawer.Form form={form}>
      <KeyboundForm
        onSubmit={handleSubmit}
        className="flex flex-1 flex-col overflow-hidden"
      >
        <RouteDrawer.Body className="flex flex-1 flex-col gap-y-8 overflow-y-auto">
          <div className="bg-ui-bg-base shadow-elevation-card-rest grid grid-cols-1 divide-y rounded-lg">
            <div className="bg-ui-bg-subtle grid grid-cols-2 divide-x rounded-t-lg">
              <div className="txt-compact-small-plus text-ui-fg-subtle px-2 py-1.5">
                <label id={KEY_LABEL_ID}>{t("metadata.edit.labels.key")}</label>
              </div>
              <div className="txt-compact-small-plus text-ui-fg-subtle px-2 py-1.5">
                <label id={VALUE_LABEL_ID}>
                  {t("metadata.edit.labels.value")}
                </label>
              </div>
            </div>
            {fields.map((row, index) => {
              const disabled = !!row.isIgnored;
              const placeholder = Array.isArray(row.value)
                ? "[ ... ]"
                : "{ ... }";

              return (
                <ConditionalTooltip
                  key={row.id}
                  showTooltip={disabled}
                  content={t("metadata.edit.complexRow.tooltip")}
                >
                  <div className="group/table relative">
                    <div
                      className={clx("grid grid-cols-2 divide-x", {
                        "overflow-hidden rounded-b-lg":
                          index === fields.length - 1,
                      })}
                    >
                      <Form.Field
                        control={form.control}
                        name={`metadata.${index}.key`}
                        render={({ field }) => (
                          <Form.Item>
                            <Form.Control>
                              <GridInput
                                aria-labelledby={KEY_LABEL_ID}
                                {...field}
                                disabled={disabled}
                                placeholder="Key"
                              />
                            </Form.Control>
                          </Form.Item>
                        )}
                      />
                      <Form.Field
                        control={form.control}
                        name={`metadata.${index}.value`}
                        render={({ field: { value, ...field } }) => (
                          <Form.Item>
                            <Form.Control>
                              <GridInput
                                aria-labelledby={VALUE_LABEL_ID}
                                {...field}
                                value={disabled ? placeholder : String(value)}
                                disabled={disabled}
                                placeholder="Value"
                              />
                            </Form.Control>
                          </Form.Item>
                        )}
                      />
                    </div>
                    <DropdownMenu>
                      <DropdownMenu.Trigger
                        className={clx(
                          "invisible absolute inset-y-0 -right-2.5 my-auto group-hover/table:visible data-[state='open']:visible",
                          { hidden: disabled },
                        )}
                        disabled={disabled}
                        asChild
                      >
                        <IconButton size="2xsmall">
                          <EllipsisVertical />
                        </IconButton>
                      </DropdownMenu.Trigger>
                      <DropdownMenu.Content>
                        <DropdownMenu.Item
                          className="gap-x-2"
                          onClick={() => insert(index, emptyRow())}
                        >
                          <ArrowUpMini className="text-ui-fg-subtle" />
                          {t("metadata.edit.actions.insertRowAbove")}
                        </DropdownMenu.Item>
                        <DropdownMenu.Item
                          className="gap-x-2"
                          onClick={() => insert(index + 1, emptyRow())}
                        >
                          <ArrowDownMini className="text-ui-fg-subtle" />
                          {t("metadata.edit.actions.insertRowBelow")}
                        </DropdownMenu.Item>
                        <DropdownMenu.Separator />
                        <DropdownMenu.Item
                          className="gap-x-2"
                          onClick={() => deleteRow(index)}
                        >
                          <Trash className="text-ui-fg-subtle" />
                          {t("metadata.edit.actions.deleteRow")}
                        </DropdownMenu.Item>
                      </DropdownMenu.Content>
                    </DropdownMenu>
                  </div>
                </ConditionalTooltip>
              );
            })}
          </div>
          {hasIgnoredRows && (
            <InlineTip
              variant="warning"
              label={t("metadata.edit.complexRow.label")}
            >
              {t("metadata.edit.complexRow.description")}
            </InlineTip>
          )}
        </RouteDrawer.Body>
        <RouteDrawer.Footer>
          <div className="flex items-center justify-between">
            <Button
              size="small"
              variant="secondary"
              type="button"
              onClick={() => insert(fields.length, emptyRow())}
            >
              {t("metadata.edit.actions.addRow")}
            </Button>
            <div className="flex items-center gap-x-2">
              <RouteDrawer.Close asChild>
                <Button
                  size="small"
                  variant="secondary"
                  type="button"
                  disabled={isMutating}
                >
                  {t("actions.cancel")}
                </Button>
              </RouteDrawer.Close>
              <Button size="small" type="submit" isLoading={isMutating}>
                {t("actions.save")}
              </Button>
            </div>
          </div>
        </RouteDrawer.Footer>
      </KeyboundForm>
    </RouteDrawer.Form>
  );
};

const GridInput = forwardRef<
  HTMLInputElement,
  ComponentPropsWithoutRef<"input">
>(({ className, ...props }, ref) => (
  <input
    ref={ref}
    {...props}
    autoComplete="off"
    className={clx(
      "txt-compact-small text-ui-fg-base placeholder:text-ui-fg-muted disabled:bg-ui-bg-base disabled:text-ui-fg-disabled bg-transparent px-2 py-1.5 outline-none",
      className,
    )}
  />
));

GridInput.displayName = "MetadataForm.GridInput";
