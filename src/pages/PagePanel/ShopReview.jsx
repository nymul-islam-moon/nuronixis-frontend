import { useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import Layout from "../../components/Layout";
import PageAvatar from "../../components/PageAvatar";
import { ErrorAlert, SuccessAlert } from "../../components/Alert";
import { usePageAuthGuard } from "../../hooks/useAuthGuard";
import { fetchMyReview, removeMyReviewPhoto, saveMyReview, uploadMyReviewPhoto } from "../../api";
import { card } from "../../lib/uiClasses";

// Shop panel → Review Nuronixis: the owner writes one review (stars, a few words, an optional photo).
// It stays off the home page until the Nuronixis team publishes it; every change waits again.

const STATUS = {
  waiting: { label: "Waiting for approval", cls: "bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300" },
  published: { label: "Published on the home page", cls: "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300" },
  hidden: { label: "Not shown", cls: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300" },
};
const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];

function Stars({ value, onChange }) {
  const [hover, setHover] = useState(0);
  return (
    <div className="flex gap-1" role="radiogroup" aria-label="Stars" onMouseLeave={() => setHover(0)}>
      {[1, 2, 3, 4, 5].map((n) => (
        <button key={n} type="button" role="radio" aria-checked={value === n} aria-label={`${n} star${n > 1 ? "s" : ""}`}
          onMouseEnter={() => setHover(n)} onClick={() => onChange(n)} data-testid={`review-star-${n}`}
          className={`text-3xl leading-none transition-transform hover:scale-110 ${(hover || value) >= n ? "text-amber-400" : "text-slate-300 dark:text-slate-600"}`}>
          ★
        </button>
      ))}
    </div>
  );
}

export default function ShopReview() {
  usePageAuthGuard();
  const qc = useQueryClient();
  const { data, isLoading, error: loadError } = useQuery({ queryKey: ["my-review"], queryFn: fetchMyReview });
  const review = data?.review || null;
  const limits = data?.limits || { text_min: 20, text_max: 600, photo_max_mb: 5 };
  const [stars, setStars] = useState(0);
  const [text, setText] = useState("");
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);

  useEffect(() => {
    if (review) { setStars(review.stars); setText(review.text); }
  }, [review?.id, review?.updated_at]); // eslint-disable-line react-hooks/exhaustive-deps

  const preview = useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);
  useEffect(() => () => preview && URL.revokeObjectURL(preview), [preview]);
  const shownPhoto = preview || review?.photo_url || data?.page_picture || null;
  const length = text.trim().replace(/\s+/g, " ").length;

  const pickFile = (e) => {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    if (!PHOTO_TYPES.includes(f.type)) return setError("Choose a JPG, PNG or WEBP photo.");
    if (f.size > limits.photo_max_mb * 1024 * 1024) return setError(`The photo is too large: at most ${limits.photo_max_mb} MB.`);
    setError(null);
    setFile(f);
  };

  const run = async (fn, done) => {
    setBusy(true); setError(null); setNotice(null);
    try {
      const fresh = await fn();
      if (fresh) qc.setQueryData(["my-review"], fresh);
      setNotice(done);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  const save = () => {
    if (!stars) return setError("Choose how many stars you give.");
    if (length < limits.text_min) return setError(`Write a little more: at least ${limits.text_min} characters.`);
    return run(async () => {
      let fresh = await saveMyReview({ stars, text });
      if (file) { fresh = await uploadMyReviewPhoto(file); setFile(null); }
      return fresh;
    }, "Thank you! Your review is saved. It appears on the home page after a quick check.");
  };
  const removePhoto = () => run(removeMyReviewPhoto, "Photo removed. Your Page picture is shown instead.");

  const status = review ? STATUS[review.status] || STATUS.waiting : null;

  return (
    <Layout>
      <div className="mx-auto max-w-3xl space-y-6 pb-12">
        <div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white">Review Nuronixis</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Tell other shop owners how Nuronixis AI helps your shop. Your review may be shown on our home page with your shop name.
          </p>
        </div>

        {notice && <SuccessAlert message={notice} />}
        <ErrorAlert message={error || loadError?.message} />

        <div className={`${card} space-y-6 p-5 sm:p-6`} data-testid="shop-review">
          {isLoading ? (
            <p className="text-sm text-slate-400">Loading…</p>
          ) : (
            <>
              {status && (
                <span className={`inline-flex rounded-full px-3 py-1 text-xs font-bold ${status.cls}`} data-testid="review-status">{status.label}</span>
              )}

              <div className="space-y-2">
                <p className="text-sm font-bold text-slate-800 dark:text-slate-100">Your rating</p>
                <Stars value={stars} onChange={setStars} />
              </div>

              <label className="block space-y-2">
                <span className="text-sm font-bold text-slate-800 dark:text-slate-100">Your review</span>
                <textarea value={text} onChange={(e) => setText(e.target.value)} maxLength={limits.text_max} data-testid="review-text"
                  placeholder="What changed for your shop since you started?"
                  className="min-h-[140px] w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-white" />
                <span className={`block text-right text-[11px] ${length < limits.text_min ? "text-slate-400" : "text-emerald-600 dark:text-emerald-400"}`}>
                  {length} / {limits.text_max}
                </span>
              </label>

              <div className="space-y-2">
                <p className="text-sm font-bold text-slate-800 dark:text-slate-100">Photo <span className="font-normal text-slate-400">(optional)</span></p>
                <div className="flex flex-wrap items-center gap-4">
                  <PageAvatar name={review?.shop_name} url={shownPhoto} className="h-20 w-20 rounded-2xl" textClass="text-2xl" />
                  <div className="space-y-2">
                    <div className="flex flex-wrap gap-2">
                      <label className="cursor-pointer rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800">
                        {review?.photo_url || file ? "Change photo" : "Upload photo"}
                        <input type="file" accept={PHOTO_TYPES.join(",")} onChange={pickFile} className="hidden" data-testid="review-photo" />
                      </label>
                      {file && (
                        <button type="button" onClick={() => setFile(null)} className="rounded-xl px-3 py-1.5 text-xs font-bold text-slate-500 hover:text-slate-800 dark:hover:text-white">Cancel</button>
                      )}
                      {!file && review?.photo_url && (
                        <button type="button" onClick={removePhoto} disabled={busy} data-testid="review-photo-remove"
                          className="rounded-xl border border-rose-200 px-3 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-50 disabled:opacity-40 dark:border-rose-500/30 dark:text-rose-300 dark:hover:bg-rose-500/10">Remove</button>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-400">
                      {file ? "The new photo is saved with your review." : `Without a photo, your Facebook Page picture is shown. JPG, PNG or WEBP, up to ${limits.photo_max_mb} MB.`}
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5 dark:border-slate-800">
                <p className="text-[11px] text-slate-400">
                  {review ? "Saving a change sends your review for a quick check again." : "Our team may fix small spelling mistakes before publishing."}
                </p>
                <button type="button" onClick={save} disabled={busy} data-testid="review-save"
                  className="rounded-xl bg-brand-600 px-5 py-2 text-sm font-bold text-white hover:bg-brand-500 disabled:opacity-50">
                  {busy ? "Saving…" : review ? "Save changes" : "Send review"}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </Layout>
  );
}
