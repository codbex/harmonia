// Shared pointer plumbing for drag interactions (calendar events, slot picker slots).

// Pointer travel in px before a press becomes a drag.
export const DRAG_THRESHOLD = 4;

export function capturePointer(target, e) {
  if (target.setPointerCapture) {
    try {
      target.setPointerCapture(e.pointerId);
    } catch {
      // Pointer capture is best-effort. Ignore environments that lack it.
    }
  }
}

export function releasePointer(target, e) {
  if (target.releasePointerCapture) {
    try {
      target.releasePointerCapture(e.pointerId);
    } catch {
      // Pointer capture is best-effort. Ignore environments that lack it.
    }
  }
}

// Day-target drag: the source element stays in place (dimmed) while the cell or
// column under the pointer is highlighted as the drop target. The caller maps
// pointer coordinates to targets via resolveTarget(x, y) -> { el, ... } | null
// and receives the final target (or null when the drop landed on none) in
// onDrop, which fires only after a real drag (past the threshold) ends with a
// pointerup, never on pointercancel. canStart(e) can veto a press (e.g. one
// that begins on a nested interactive element), and onPointerDown(resume) runs
// for every accepted press. A render that rebuilds the source while the press
// lasts calls resume with the rebuilt element's { source, resolveTarget, onDrop },
// and the gesture carries on there, or calls it with nothing to end the gesture
// without a drop. onEnd runs when the gesture ends, before any onDrop.
// Listeners live on the element the gesture moves (pointer capture routes moves
// there), so nothing outlives the directive.
export function attachDayDrag(source, { canStart, onPointerDown, onEnd, resolveTarget, onDrop }) {
  source.addEventListener('pointerdown', (e) => {
    if (e.button > 0) return;
    if (canStart && !canStart(e)) return;
    const startX = e.clientX;
    const startY = e.clientY;
    let lastX = startX;
    let lastY = startY;
    // The element the gesture moves and where it drops, handed over by resume.
    let node = source;
    let resolve = resolveTarget;
    let drop = onDrop;
    let dragging = false;
    let target = null;

    const setTarget = (next) => {
      if (next?.el === target?.el) return;
      if (target) {
        target.el.removeAttribute('data-drop-target');
        target.el.classList.remove('bg-muted/50');
      }
      target = next;
      if (target) {
        target.el.setAttribute('data-drop-target', 'true');
        target.el.classList.add('bg-muted/50');
      }
    };

    const lift = () => {
      node.setAttribute('data-dragging', 'true');
      node.classList.add('opacity-50');
    };

    const move = (me) => {
      if (!node.isConnected) return finish(false);
      if (!dragging) {
        if (Math.abs(me.clientX - startX) < DRAG_THRESHOLD && Math.abs(me.clientY - startY) < DRAG_THRESHOLD) return;
        dragging = true;
        lift();
      }
      lastX = me.clientX;
      lastY = me.clientY;
      setTarget(resolve(lastX, lastY));
    };

    const finish = (commit) => {
      unlisten(node);
      releasePointer(node, e);
      onEnd?.();
      if (!dragging) return;
      const dropTarget = target;
      setTarget(null);
      node.removeAttribute('data-dragging');
      node.classList.remove('opacity-50');
      if (commit) drop(dropTarget);
    };
    const up = () => finish(true);
    const cancel = () => finish(false);

    const listen = (n) => {
      n.addEventListener('pointermove', move);
      n.addEventListener('pointerup', up);
      n.addEventListener('pointercancel', cancel);
    };
    const unlisten = (n) => {
      n.removeEventListener('pointermove', move);
      n.removeEventListener('pointerup', up);
      n.removeEventListener('pointercancel', cancel);
    };

    const resume = (next) => {
      if (!next) return finish(false);
      unlisten(node);
      ({ source: node, resolveTarget: resolve, onDrop: drop } = next);
      listen(node);
      capturePointer(node, e);
      if (!dragging) return;
      lift();
      setTarget(resolve(lastX, lastY));
    };

    onPointerDown?.(resume);
    capturePointer(source, e);
    listen(source);
  });
}
