import { useState, useEffect } from "react";
import { Link } from "react-router-dom";

const STORAGE_KEY_DISMISSED = "onboarding_tour_dismissed";
const STORAGE_KEY_STEP = "onboarding_tour_step";

const STEPS = [
  {
    title: "1 · Complete your business info",
    body: "Address, delivery charge, return policy, payment methods. This is what the bot reads when a customer asks about your shop.",
    cta: "Open Business Info",
    to: "/page/business-info/edit",
  },
  {
    title: "2 · Upload your first product",
    body: "Drop a CSV or add a single product. Admin reviews it before it goes live in the catalog.",
    cta: "Upload a product",
    to: "/page/upload",
  },
  {
    title: "3 · Wait for admin approval",
    body: "Admin will approve and enrich your submission (LLM adds synonyms + embeddings). Progress shows in Products.",
    cta: "View my products",
    to: "/page/products",
  },
  {
    title: "4 · You're live!",
    body: "When you have at least one live product, the bot starts answering customer messages. You can toggle LLM off any time from your account.",
    cta: "Dismiss tour",
    to: null,
  },
];

/**
 * S3.M6 — page-owner onboarding tour.
 *
 * Minimal inline React component (no Shepherd.js dependency). Shows a
 * dismissible top banner with 4 numbered steps + a "next / dismiss" flow.
 * State is persisted to localStorage so refresh doesn't reset the tour.
 */
export default function OnboardingTour() {
  const [dismissed, setDismissed] = useState(true);
  const [step, setStep] = useState(0);

  useEffect(() => {
    setDismissed(localStorage.getItem(STORAGE_KEY_DISMISSED) === "1");
    const s = parseInt(localStorage.getItem(STORAGE_KEY_STEP) || "0", 10);
    if (!Number.isNaN(s) && s >= 0 && s < STEPS.length) setStep(s);
  }, []);

  function dismiss() {
    localStorage.setItem(STORAGE_KEY_DISMISSED, "1");
    setDismissed(true);
  }

  function nextStep() {
    if (step >= STEPS.length - 1) {
      dismiss();
      return;
    }
    const next = step + 1;
    localStorage.setItem(STORAGE_KEY_STEP, String(next));
    setStep(next);
  }

  if (dismissed) return null;
  const s = STEPS[step];

  return (
    <div className="mb-4 rounded-2xl border border-brand-200 bg-brand-50 p-4 dark:border-brand-800 dark:bg-brand-500/10">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-brand-700 dark:text-brand-300">{s.title}</p>
          <p className="mt-1 text-sm text-gray-700 dark:text-gray-300">{s.body}</p>
        </div>
        <button onClick={dismiss} aria-label="Dismiss"
                className="text-xs text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200">
          ✕
        </button>
      </div>
      <div className="mt-3 flex items-center gap-2">
        {s.to ? (
          <Link to={s.to} className="rounded-lg bg-brand-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-brand-700">
            {s.cta}
          </Link>
        ) : (
          <button onClick={nextStep} className="rounded-lg bg-brand-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-brand-700">
            {s.cta}
          </button>
        )}
        {step < STEPS.length - 1 && s.to && (
          <button onClick={nextStep}
                  className="rounded-lg border border-brand-300 bg-white px-3 py-1.5 text-xs text-brand-700 hover:bg-brand-50 dark:border-brand-700 dark:bg-gray-900 dark:text-brand-300">
            Next step
          </button>
        )}
        <span className="ml-auto text-xs text-gray-500 dark:text-gray-400">
          Step {step + 1} of {STEPS.length}
        </span>
      </div>
    </div>
  );
}
