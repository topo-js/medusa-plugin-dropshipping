import { zodResolver } from "@hookform/resolvers/zod";
import {
  Form,
  KeyboundForm,
  RouteDrawer,
  useRouteModal,
} from "@medusajs/dashboard/components";
import { Button, Heading, Input, Switch, Text, toast } from "@medusajs/ui";
import { useForm } from "react-hook-form";
import { getI18n, useTranslation } from "react-i18next";
import { useParams } from "react-router-dom";
import * as zod from "zod";
import { useShipSupplierOrder } from "../../../../lib/queries";

const message = (key: string) => () => getI18n().t(key);

const schema = zod.object({
  tracking_number: zod.string().trim().max(200),
  tracking_url: zod.union([
    zod.literal(""),
    zod.url({ error: message("topojsDropshipping.errors.url") }),
  ]),
  notify_customer: zod.boolean(),
});

type ShipFormValues = zod.infer<typeof schema>;

// The supplier has shipped: record the tracking and create the Medusa
// fulfillment and shipment from the supplier's location.
const ShipForm = ({ id }: { id: string }) => {
  const { t } = useTranslation();
  const { handleSuccess } = useRouteModal();
  const { mutateAsync, isPending } = useShipSupplierOrder(id);

  const form = useForm<ShipFormValues>({
    defaultValues: {
      tracking_number: "",
      tracking_url: "",
      notify_customer: true,
    },
    resolver: zodResolver(schema),
  });

  const handleSubmit = form.handleSubmit(async (values) => {
    await mutateAsync(
      {
        tracking_number: values.tracking_number || null,
        tracking_url: values.tracking_url || null,
        no_notification: !values.notify_customer,
      },
      {
        onSuccess: () => {
          toast.success(t("topojsDropshipping.toast.shipped"));
          handleSuccess();
        },
        onError: (err) =>
          toast.error(
            t("topojsDropshipping.toast.saveFailed", { message: err.message }),
          ),
      },
    );
  });

  return (
    <RouteDrawer.Form form={form}>
      <KeyboundForm
        onSubmit={handleSubmit}
        className="flex flex-1 flex-col overflow-hidden"
      >
        <RouteDrawer.Body className="flex max-w-full flex-1 flex-col gap-y-8 overflow-y-auto">
          <Text size="small" className="text-ui-fg-subtle">
            {t("topojsDropshipping.ship.hint")}
          </Text>
          <Form.Field
            control={form.control}
            name="tracking_number"
            render={({ field }) => (
              <Form.Item>
                <Form.Label optional>
                  {t("topojsDropshipping.fields.trackingNumber")}
                </Form.Label>
                <Form.Control>
                  <Input {...field} autoFocus />
                </Form.Control>
                <Form.ErrorMessage />
              </Form.Item>
            )}
          />
          <Form.Field
            control={form.control}
            name="tracking_url"
            render={({ field }) => (
              <Form.Item>
                <Form.Label optional>
                  {t("topojsDropshipping.fields.trackingUrl")}
                </Form.Label>
                <Form.Control>
                  <Input {...field} type="url" />
                </Form.Control>
                <Form.ErrorMessage />
              </Form.Item>
            )}
          />
          <Form.Field
            control={form.control}
            name="notify_customer"
            render={({ field: { value, onChange, ...field } }) => (
              <Form.Item>
                <div className="flex items-center justify-between">
                  <Form.Label>
                    {t("topojsDropshipping.fields.notifyCustomer")}
                  </Form.Label>
                  <Form.Control>
                    <Switch
                      {...field}
                      checked={value}
                      onCheckedChange={onChange}
                    />
                  </Form.Control>
                </div>
                <Form.Hint>
                  {t("topojsDropshipping.fields.notifyCustomerHint")}
                </Form.Hint>
              </Form.Item>
            )}
          />
        </RouteDrawer.Body>
        <RouteDrawer.Footer>
          <div className="flex items-center justify-end gap-x-2">
            <RouteDrawer.Close asChild>
              <Button size="small" variant="secondary">
                {t("topojsDropshipping.actions.cancel")}
              </Button>
            </RouteDrawer.Close>
            <Button size="small" type="submit" isLoading={isPending}>
              {t("topojsDropshipping.actions.markShipped")}
            </Button>
          </div>
        </RouteDrawer.Footer>
      </KeyboundForm>
    </RouteDrawer.Form>
  );
};

// /supplier-orders/:id/ship
const SupplierOrderShipPage = () => {
  const { t } = useTranslation();
  const { id } = useParams();

  return (
    <RouteDrawer>
      <RouteDrawer.Header>
        <RouteDrawer.Title asChild>
          <Heading>{t("topojsDropshipping.ship.title")}</Heading>
        </RouteDrawer.Title>
      </RouteDrawer.Header>
      <ShipForm id={id!} />
    </RouteDrawer>
  );
};

export default SupplierOrderShipPage;
