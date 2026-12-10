/**
 * Gives `el` an id without replacing the user's.
 * `el` keeps the id the user wrote or bound, and gets `fallback` when it has none.
 * Watches only the `id` attribute of `el`, so a bound id that changes later is followed too.
 * `onChange` gets the id in use now and after each change, so the part that points at `el` can follow it.
 * Returns a function that stops watching.
 */
export function followId(el, fallback, onChange) {
  let current;
  const sync = () => {
    if (!el.id) el.id = fallback;
    if (el.id === current) return;
    current = el.id;
    onChange(current);
  };
  sync();
  const observer = new MutationObserver(sync);
  observer.observe(el, { attributeFilter: ['id'] });
  return () => observer.disconnect();
}
