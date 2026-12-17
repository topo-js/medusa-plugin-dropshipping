import type { MedusaContainer } from "@medusajs/framework/types";
import {
  ContainerRegistrationKeys,
  MedusaError,
} from "@medusajs/framework/utils";

// Reads a supplier back with the fields the request asked for (?fields=).
export const refetchSupplier = async (
  id: string,
  scope: MedusaContainer,
  fields: string[],
) => {
  const query = scope.resolve(ContainerRegistrationKeys.QUERY);
  const { data } = await query.graph({
    entity: "supplier",
    fields,
    filters: { id },
  });

  if (!data[0]) {
    throw new MedusaError(
      MedusaError.Types.NOT_FOUND,
      `Supplier with id: ${id} was not found`,
    );
  }

  return data[0];
};
