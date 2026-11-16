import { usePageOwnerAuth } from "../../hooks/usePageOwnerAuth";
import Layout from "../../components/Layout";
import CsvImportCard from "./CsvImportCard";
import { ConfirmModal } from "../../components/Modal";
import SlotBar from "./ProductManagement/SlotBar";
import UploadForm from "./ProductManagement/UploadForm";
import UploadQueue from "./ProductManagement/UploadQueue";
import ProductGroupEditModal from "./ProductManagement/ProductGroupEditModal";
import { useProductManagement } from "../../hooks/useProductManagement";

export default function ProductManagement() {
  usePageOwnerAuth();
  const d = useProductManagement();
  const { attributes, refetchUploads, slotsRemaining, noPlan, listFull, productDelete, editGroup, setEditGroup, groupDelete, setFormMsg } = d;

  return (
    <Layout>
      <div className="max-w-5xl mx-auto sm:px-4 sm:py-8 space-y-6 sm:space-y-8">

        <SlotBar d={d} />

        <UploadForm d={d} />

        <CsvImportCard attributes={attributes} noPlan={noPlan} listFull={listFull}
          slotsRemaining={slotsRemaining} onImported={refetchUploads} />

        <UploadQueue d={d} />
      </div>

      {editGroup && (
        <ProductGroupEditModal
          group={editGroup.group}
          suggestedName={editGroup.suggestedName}
          attributes={attributes}
          onClose={() => setEditGroup(null)}
          onSaved={async () => {
            setEditGroup(null);
            setFormMsg({ type: "success", text: "✅ Product saved." });
            await refetchUploads();
          }}
        />
      )}

      <ConfirmModal
        {...groupDelete.modalProps}
        title="Delete Product"
        confirmText="Delete Product"
        message={groupDelete.target && (
          <>Delete <strong className="text-slate-900 dark:text-white font-bold">{groupDelete.target.name}</strong> and all its variants? Variants that are already live stay.</>
        )}
      />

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

