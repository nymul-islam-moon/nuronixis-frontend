import { usePageOwnerAuth } from "../../hooks/usePageOwnerAuth";
import Layout from "../../components/Layout";
import CsvImportCard from "./CsvImportCard";
import { ConfirmModal } from "../../components/Modal";
import SlotBar from "./ProductManagement/SlotBar";
import UploadForm from "./ProductManagement/UploadForm";
import UploadQueue from "./ProductManagement/UploadQueue";
import { useProductManagement } from "../../hooks/useProductManagement";

export default function ProductManagement() {
  usePageOwnerAuth();
  const d = useProductManagement();
  const { attributes, refetchUploads, slotsRemaining, noPlan, capReached, productDelete } = d;

  return (
    <Layout>
      <div className="max-w-5xl mx-auto sm:px-4 sm:py-8 space-y-6 sm:space-y-8">

        <SlotBar d={d} />

        <UploadForm d={d} />

        <CsvImportCard attributes={attributes} noPlan={noPlan} capReached={capReached}
          slotsRemaining={slotsRemaining} onImported={refetchUploads} />

        <UploadQueue d={d} />
      </div>

      <ConfirmModal
        {...productDelete.modalProps}
        title="Delete Product"
        confirmText="Delete Product"
        message={productDelete.target && (
          <>Are you sure you want to delete <strong className="text-slate-900 dark:text-white font-bold">{productDelete.target.product_name}</strong>? It will be removed from your uploads.</>
        )}
      />
    </Layout>
  );
}

