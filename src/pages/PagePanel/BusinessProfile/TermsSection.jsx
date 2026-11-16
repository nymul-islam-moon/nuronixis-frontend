export default function TermsSection({ form }) {
  const { formData, setFormData, termsAlreadyAccepted } = form;
  return (
    <>
    {/* Terms of Service + Privacy Policy — only shown on first-time
        setup. Once accepted, acceptance is permanent and the
        checkbox is hidden on later edits. */}
    {!termsAlreadyAccepted && (
    <div className="pt-2">
      <label className="flex items-start gap-3 cursor-pointer select-none">
        <input
          type="checkbox"
          checked={!!formData.terms_accepted}
          onChange={(e) =>
            setFormData({ ...formData, terms_accepted: e.target.checked })
          }
          className="mt-1 w-4 h-4 rounded border-gray-300 text-brand-500 focus:ring-brand-500 dark:border-gray-700 dark:bg-gray-800"
        />
        <span className="text-sm text-gray-700 dark:text-gray-300">
          I agree to the{" "}
          <a
            href="/terms-of-service"
            target="_blank"
            rel="noopener noreferrer"
            className="text-brand-500 hover:underline font-medium"
          >
            Terms of Service
          </a>{" "}
          and{" "}
          <a
            href="/privacy-policy"
            target="_blank"
            rel="noopener noreferrer"
            className="text-brand-500 hover:underline font-medium"
          >
            Privacy Policy
          </a>
          .
        </span>
      </label>
    </div>
    )}

    </>
  );
}
