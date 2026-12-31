import { AnimatePresence, motion } from 'motion/react';
import { EXPO_EASE } from './MotionPrimitives.tsx';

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
  return (
    <AnimatePresence>
      {visible && (
        <motion.aside
          key="cookie-banner"
          initial={{ opacity: 0, y: 18, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 14, scale: 0.98 }}
          transition={{ duration: 0.28, ease: EXPO_EASE }}
          aria-label="Cookie preferences"
          className="fixed bottom-4 left-4 right-4 sm:right-auto sm:left-5 sm:max-w-md z-40 bg-white/97 backdrop-blur-xl border border-[#D4DEEA] rounded-2xl shadow-[0_22px_50px_-20px_rgba(7,27,48,0.32)] p-5"
        >
          <div className="space-y-2.5">
            <h2 className="font-display text-lg font-medium text-[#0A1E33]">
              Cookie &amp; Privacy Preferences
            </h2>
            <p className="text-xs leading-relaxed text-[#485E75]">
              Essential storage is used for your cart, destination country, and security preferences.
              Optional analytics cookies remain off unless you explicitly allow them.{' '}
              <button
                type="button"
                onClick={onViewPolicy}
                className="text-[#0A6AB8] underline underline-offset-2 hover:text-[#08396E] cursor-pointer"
              >
                Read Cookie Policy
              </button>
              .
            </p>
            <div className="pt-1 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onSave(false)}
                className="px-4 py-2 rounded-full border border-[#D4DEEA] bg-white text-xs font-medium text-[#0A1E33] hover:border-[#0A6AB8] transition-colors whitespace-nowrap cursor-pointer"
              >
                Essential Only
              </button>
              <button
                type="button"
                onClick={() => onSave(true)}
                className="btn-curtain px-4 py-2 rounded-full bg-[#0B4C8C] text-white text-xs font-semibold whitespace-nowrap cursor-pointer"
              >
                Accept Analytics
              </button>
              {analyticsAllowed && (
                <span className="text-[11px] text-[#485E75]">Optional analytics enabled</span>
              )}
            </div>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
