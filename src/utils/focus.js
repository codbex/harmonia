export default function (Alpine) {
  Alpine.directive('h-focus', (el, { expression }, { effect, evaluateLater, cleanup }) => {
    const getValue = evaluateLater(expression);
    // One frame waits at a time, and none once the element is removed, since a background tab runs no frames and a waiting one keeps the element in memory.
    let frame = 0;
    // A microtask cannot be cancelled, so the one that is waiting reads this and `wanted`.
    let removed = false;
    // The value as it is now. One that is `false` again before the frame asks for nothing, as when a page starts with `true` and sets it back while it initializes.
    let wanted = false;
    effect(() => {
      getValue((val) => {
        wanted = !!val;
        if (!wanted) {
          cancelAnimationFrame(frame);
          return;
        }
        // Alpine shows an element in a frame that the effect showing it asks for, and frames run in the order they were asked for.
        // The microtask comes after every effect of the change, so this frame follows that one, whichever effect ran first.
        queueMicrotask(() => {
          if (removed || !wanted) return;
          cancelAnimationFrame(frame);
          // An element that is already shown waits for the frame too. It comes after the key that asked for the change, so that key is not typed into the element and submits no form around it.
          frame = requestAnimationFrame(() => el.focus());
        });
      });
    });
    cleanup(() => {
      removed = true;
      cancelAnimationFrame(frame);
    });
  });
}
