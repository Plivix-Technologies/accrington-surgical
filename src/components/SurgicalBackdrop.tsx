/**
 * Clean, understated top hairline accent for the hero photograph.
 * Intentionally minimal so the real Accrington Surgical instrument photography
 * carries the hero without decorative sci-fi rings or pulse graphics.
 */
export function SurgicalHeroBackdrop() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="absolute top-0 left-0 right-0 h-px bg-white/18" />
    </div>
  );
}
