/**
 * Marks whatever button, link or option is being pressed with `data-pressed`.
 * A quick tap would flash by unseen with `:active` alone (and iPhones often skip
 * it), so the mark stays for a moment. The look itself is in index.css.
 */
const PRESSABLE = 'button, a[href], summary, [role="button"], [role="option"], label:has(input)';
const SHOWN_FOR = 150;

export function startPressFeedback() {
  let pressed: HTMLElement | null = null;
  let since = 0;

  const release = () => {
    const el = pressed;
    if (!el) return;
    pressed = null;
    window.setTimeout(
      () => {
        if (pressed !== el) el.removeAttribute('data-pressed');
      },
      Math.max(0, SHOWN_FOR - (performance.now() - since))
    );
  };
  const press = (target: EventTarget | null) => {
    release();
    const el = target instanceof Element ? target.closest<HTMLElement>(PRESSABLE) : null;
    if (!el || el.matches(':disabled')) return;
    pressed = el;
    since = performance.now();
    el.setAttribute('data-pressed', '');
  };

  const options = { passive: true, capture: true };
  document.addEventListener('pointerdown', (e) => e.button === 0 && press(e.target), options);
  document.addEventListener('pointerup', release, options);
  // Fires when a touch turns into a scroll
  document.addEventListener('pointercancel', release, options);
  document.addEventListener('dragstart', release, options);
  document.addEventListener('keydown', (e) => {
    if (!e.repeat && (e.key === 'Enter' || e.key === ' ')) press(document.activeElement);
  }, options);
  document.addEventListener('keyup', release, options);
}
