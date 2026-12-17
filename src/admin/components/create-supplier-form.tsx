import { zodResolver } from "@hookform/resolvers/zod";
import { Form } from "@medusajs/dashboard/components";
import { Button, FocusModal, Heading, Text, toast } from "@medusajs/ui";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { useCreateSupplier } from "../lib/queries";
import {
  schema,
  SupplierFormFields,
  type SupplierFormValues,
  toFormValues,
  toSupplierInput,
} from "./supplier-form-fields";

// Create forms use a FocusModal, as in the Medusa admin forms guide.
export const CreateSupplierForm = () => {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const { mutateAsync, isPending } = useCreateSupplier();

  const form = useForm<SupplierFormValues>({
    defaultValues: toFormValues(),
    resolver: zodResolver(schema),
  });

  const handleSubmit = form.handleSubmit(async (values) => {
    await mutateAsync(toSupplierInput(values), {
      onSuccess: () => {
        toast.success(t("topojsDropshipping.toast.saved"));
        form.reset(toFormValues());
        setOpen(false);
      },
      onError: (err) =>
        toast.error(
          t("topojsDropshipping.toast.saveFailed", { message: err.message }),
        ),
    });
  });

  return (
    <FocusModal open={open} onOpenChange={setOpen}>
      <FocusModal.Trigger asChild>
        <Button size="small" variant="secondary">
          {t("actions.create")}
        </Button>
      </FocusModal.Trigger>
      <FocusModal.Content>
        <Form {...form}>
          <form
            onSubmit={handleSubmit}
            className="flex h-full flex-col overflow-hidden"
          >
            <FocusModal.Header>
              <div className="flex items-center justify-end gap-x-2">
                <FocusModal.Close asChild>
                  <Button size="small" variant="secondary">
                    {t("topojsDropshipping.actions.cancel")}
                  </Button>
                </FocusModal.Close>
                <Button type="submit" size="small" isLoading={isPending}>
                  {t("topojsDropshipping.actions.save")}
                </Button>
              </div>
            </FocusModal.Header>
            <FocusModal.Body className="flex flex-1 flex-col items-center overflow-y-auto">
              <div className="flex w-full max-w-[720px] flex-col gap-y-8 px-2 py-16">
                <div>
                  <Heading>{t("topojsDropshipping.suppliers.create")}</Heading>
                  <Text size="small" className="text-ui-fg-subtle">
                    {t("topojsDropshipping.suppliers.createHint")}
                  </Text>
                </div>
                <SupplierFormFields form={form} />
              </div>
            </FocusModal.Body>
          </form>
        </Form>
      </FocusModal.Content>
    </FocusModal>
  );
};
