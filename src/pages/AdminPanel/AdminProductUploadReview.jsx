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
      <div className="page-wrap">

        {/* ── Header ── */}
        <div>
          <h1 className="page-title">Product Review</h1>
          <p className="page-sub">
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

