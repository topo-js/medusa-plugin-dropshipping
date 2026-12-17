import { zodResolver } from "@hookform/resolvers/zod";
import {
  KeyboundForm,
  RouteDrawer,
  useRouteModal,
} from "@medusajs/dashboard/components";
import { Button, toast } from "@medusajs/ui";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { useUpdateSupplier } from "../lib/queries";
import type { Supplier } from "../lib/types";
import {
  schema,
  SupplierFormFields,
  type SupplierFormValues,
  toFormValues,
  toSupplierInput,
} from "./supplier-form-fields";

type Props = {
  supplier: Supplier;
};

// Edit forms open in a RouteDrawer (/suppliers/:id/edit), like the
// dashboard's own edit forms.
export const EditSupplierForm = ({ supplier }: Props) => {
  const { t } = useTranslation();
  const { handleSuccess } = useRouteModal();
  const { mutateAsync, isPending } = useUpdateSupplier(supplier.id);

  const form = useForm<SupplierFormValues>({
    defaultValues: toFormValues(supplier),
    resolver: zodResolver(schema),
  });

  const handleSubmit = form.handleSubmit(async (values) => {
    await mutateAsync(toSupplierInput(values), {
      onSuccess: () => {
        toast.success(t("topojsDropshipping.toast.saved"));
        handleSuccess();
      },
      onError: (err) =>
        toast.error(
          t("topojsDropshipping.toast.saveFailed", { message: err.message }),
        ),
    });
  });

  return (
    <RouteDrawer.Form form={form}>
      <KeyboundForm
        onSubmit={handleSubmit}
        className="flex flex-1 flex-col overflow-hidden"
      >
        <RouteDrawer.Body className="flex max-w-full flex-1 flex-col gap-y-8 overflow-y-auto">
          <SupplierFormFields form={form} />
        </RouteDrawer.Body>
        <RouteDrawer.Footer>
          <div className="flex items-center justify-end gap-x-2">
            <RouteDrawer.Close asChild>
              <Button size="small" variant="secondary">
                {t("topojsDropshipping.actions.cancel")}
              </Button>
            </RouteDrawer.Close>
            <Button size="small" type="submit" isLoading={isPending}>
              {t("topojsDropshipping.actions.save")}
            </Button>
          </div>
        </RouteDrawer.Footer>
      </KeyboundForm>
    </RouteDrawer.Form>
  );
};
