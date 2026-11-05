import Layout from "../../components/Layout";
import ReviewStats from "./AdminProductUploadReview/ReviewStats";
import PageSelectorBar from "./AdminProductUploadReview/PageSelectorBar";
import UploadsTable from "./AdminProductUploadReview/UploadsTable";
import UploadDetailModal from "./AdminProductUploadReview/UploadDetailModal";
import { useProductReview } from "../../hooks/useProductReview";

export default function AdminProductUploadReview() {
  const d = useProductReview();

  return (
    <Layout>
      <div className="mx-auto max-w-screen-2xl space-y-6">

        {/* ── Header ── */}
        <div>
          <h1 className="text-2xl font-bold text-gray-800 dark:text-white/90">Product Review</h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Review and approve submissions for enrichment and publishing.
          </p>
        </div>

        <ReviewStats d={d} />

        <PageSelectorBar d={d} />

        <UploadsTable d={d} />

        <UploadDetailModal d={d} />

      </div>
    </Layout>
  );
}

