import { useDarkMode } from "../../context/DarkModeContext";
import Layout from "../../components/Layout";
import { useBusinessProfileForm } from "../../hooks/useBusinessProfileForm";
import BusinessTypeSection from "./BusinessProfile/BusinessTypeSection";
import DeliverySection from "./BusinessProfile/DeliverySection";
import AddressFieldsSection from "./BusinessProfile/AddressFieldsSection";
import PaymentSection from "./BusinessProfile/PaymentSection";
import OptionsSection from "./BusinessProfile/OptionsSection";
import TermsSection from "./BusinessProfile/TermsSection";
import ActionsSection from "./BusinessProfile/ActionsSection";

export default function BusinessProfileForm({ isRequired = false }) {
  const { dark, toggle: toggleDark } = useDarkMode();
  const form = useBusinessProfileForm(isRequired);
  const { error, success, isLoadingProfile, handleSubmit } = form;

  if (!isRequired) {
    return (
      <Layout>
        <div className="max-w-4xl mx-auto pb-12">
          {/* Header Banner */}
          <div className="relative overflow-hidden rounded-3xl border border-white/70 bg-gradient-to-br from-white/90 via-brand-50/70 to-indigo-100/60 backdrop-blur-xl shadow-xl shadow-slate-200/60 dark:border-white/10 dark:from-white/[0.07] dark:via-brand-500/[0.08] dark:to-indigo-500/[0.06] dark:shadow-black/30 p-5 sm:p-8 text-slate-900 dark:text-slate-900 dark:text-white mb-8">
            <div className="absolute -right-10 -top-10 h-64 w-64 rounded-full bg-brand-500/10 blur-3xl pointer-events-none" />
            <div className="relative z-10 max-w-2xl">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-500/10 dark:bg-brand-500/20 px-3 py-1 text-xs font-semibold text-brand-700 dark:text-brand-300 border border-brand-500/20 dark:border-brand-500/30 mb-3">
                Store Settings
              </span>
              <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">Business Information</h1>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                Update your business details, delivery options, and payment methods to ensure smooth store operations.
              </p>
            </div>
          </div>

          {renderForm()}
        </div>
      </Layout>
    );
  }

  function renderForm() {
    return (
      <div className="space-y-6">
        {/* What the Messenger bot answers from this page */}
        <div className="rounded-2xl border border-brand-200/80 bg-brand-50/70 p-4 text-sm text-slate-700 dark:border-brand-500/30 dark:bg-brand-500/10 dark:text-slate-200" data-testid="bot-answers-note">
          <p className="font-bold text-slate-900 dark:text-white">What the bot answers from here</p>
          <p className="mt-1 leading-relaxed">
            The bot helps customers find products and place orders. From this page it answers only what you sell,
            the delivery charge and the payment methods. When a customer asks anything else about the shop
            (address, opening hours, phone, policies), the bot sends your Facebook Page link, so keep your Page&apos;s
            About section up to date.
          </p>
        </div>
        {/* Status Alerts */}
        {isLoadingProfile && (
          <div className="rounded-2xl border border-blue-200/80 dark:border-blue-900/50 bg-blue-50/80 dark:bg-blue-950/30 p-4 text-sm text-blue-700 dark:text-blue-300 flex items-center gap-3 shadow-sm">
            <svg className="animate-spin h-5 w-5 text-blue-600 dark:text-blue-400 shrink-0" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
            <span className="font-medium">Loading profile data...</span>
          </div>
        )}

        {error && (
          <div className="rounded-2xl border border-rose-200 dark:border-rose-900/50 bg-rose-50/90 dark:bg-rose-950/40 p-4 text-sm text-rose-800 dark:text-rose-300 flex items-center gap-3 shadow-sm">
            <svg className="w-5 h-5 text-rose-500 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
            <span className="font-medium">{error}</span>
          </div>
        )}

        {success && (
          <div className="rounded-2xl border border-emerald-200 dark:border-emerald-900/50 bg-emerald-50/90 dark:bg-emerald-950/40 p-4 text-sm text-emerald-800 dark:text-emerald-300 flex items-center gap-3 shadow-sm">
            <svg className="w-5 h-5 text-emerald-500 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span className="font-medium">{success}</span>
          </div>
        )}


        <form onSubmit={handleSubmit} className="space-y-8">
          <BusinessTypeSection form={form} />
          <DeliverySection form={form} />
          <AddressFieldsSection form={form} />
          <PaymentSection form={form} />
          <OptionsSection form={form} />
          <TermsSection form={form} />
          <ActionsSection form={form} />
        </form>
      </div>
    );
  }

  // Required Onboarding Layout (Full page)
  return (
    <div className="relative min-h-screen bg-slate-50 dark:bg-slate-950 pb-12 transition-colors">
      {/* Dark mode toggle */}
      <button
        type="button"
        onClick={toggleDark}
        className="fixed top-6 right-6 z-50 h-10 w-10 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 backdrop-blur text-slate-600 dark:text-slate-300 shadow-lg flex items-center justify-center hover:scale-105 transition-all"
        aria-label="Toggle dark mode"
      >
        {dark ? "☀" : "☾"}
      </button>

      <div className="max-w-3xl mx-auto px-6 pt-12">
        <div className="mb-8 text-center sm:text-left">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-500/10 px-3.5 py-1 text-xs font-extrabold text-brand-600 dark:text-brand-400 border border-brand-500/20 mb-3">
            Setup Required
          </span>
          <h1 className="text-3xl font-black text-slate-900 dark:text-white tracking-tight">
            Complete Your Business Profile
          </h1>
          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
            Set up your store preferences before unlocking your AI dashboard and automated order management.
          </p>
        </div>

        {renderForm()}
      </div>
    </div>
  );
}