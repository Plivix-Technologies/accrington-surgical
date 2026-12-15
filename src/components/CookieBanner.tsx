interface CookieBannerProps {
  visible: boolean;
  analyticsAllowed: boolean;
  onSave: (analyticsAllowed: boolean) => void;
  onViewPolicy: () => void;
}

export function CookieBanner({
  visible,
  analyticsAllowed,
  onSave,
  onViewPolicy,
}: CookieBannerProps) {
  if (!visible) return null;

  return (
    <aside
      aria-label="Cookie preferences"
      className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-6 sm:max-w-lg z-50 bg-white border border-[#CBD6E5] rounded-lg shadow-lg p-5"
    >
      <div className="space-y-2.5">
        <h2 className="font-display text-sm font-semibold text-[#0B2A52]">
          Cookie &amp; Privacy Preferences
        </h2>
        <p className="text-xs leading-relaxed text-[#45566C]">
          Essential storage is used for your basket, destination country, and security preferences.
          Optional analytics cookies remain off unless you explicitly allow them.{' '}
          <button
            type="button"
            onClick={onViewPolicy}
            className="text-[#0E3B75] underline underline-offset-2 hover:text-[#0B2A52]"
          >
            Read Cookie Policy
          </button>
          .
        </p>
        <div className="pt-1 flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => onSave(false)}
            className="px-3.5 py-2 rounded-md border border-[#C6D2E2] bg-white text-xs font-medium text-[#182433] hover:bg-[#F5F7FA] whitespace-nowrap"
          >
            Essential Only
          </button>
          <button
            type="button"
            onClick={() => onSave(true)}
            className="px-3.5 py-2 rounded-md bg-[#0E3B75] text-white text-xs font-medium hover:bg-[#0B2A52] whitespace-nowrap"
          >
            Accept Optional Analytics
          </button>
          {analyticsAllowed && (
            <span className="text-xs text-[#556478]">Currently: Optional analytics enabled</span>
          )}
        </div>
      </div>
    </aside>
  );
}
