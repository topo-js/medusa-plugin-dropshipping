import { useParams } from "react-router-dom";
import { MetadataForm } from "../../../../../components/metadata-form";
import { useSupplier, useUpdateSupplier } from "../../../../../lib/queries";

// /suppliers/:id/metadata/edit, as Products > Metadata in the dashboard.
const SupplierMetadataPage = () => {
  const { id } = useParams();
  const { data, isError, error } = useSupplier(id!);
  const { mutateAsync, isPending } = useUpdateSupplier(id!);

  if (isError) {
    throw error;
  }

  if (!data) {
    return null;
  }

  return (
    <MetadataForm
      metadata={data.supplier.metadata}
      isMutating={isPending}
      onSubmit={(metadata, callbacks) => mutateAsync({ metadata }, callbacks)}
    />
  );
};

export default SupplierMetadataPage;
