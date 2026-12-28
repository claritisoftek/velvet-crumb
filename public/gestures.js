const editors =
  'input, textarea, select, [contenteditable], [role="textbox"], [role="slider"]';
const controls =
  editors + ', button, a, label, summary, [role="button"], [role="link"]';

/** Bind to the carousel wrapper, including both navigation buttons. */
export function bindGestures(element, step) {
  let start;
  const controller = new AbortController();
  const options = { signal: controller.signal };

  // A second finger anywhere on the page cancels the pending swipe.
  element.ownerDocument.addEventListener(
    "pointerdown",
    () => {
      start = null;
    },
    { ...options, capture: true },
  );

  element.addEventListener(
    "pointerdown",
    (event) => {
      if (
        !event.isPrimary ||
        event.button !== 0 ||
        event.target.closest(controls)
      )
        return;
      element.setPointerCapture(event.pointerId);
      start = { id: event.pointerId, x: event.clientX, y: event.clientY };
    },
    options,
  );

  function cancel(event) {
    if (start?.id === event.pointerId) start = null;
  }
  element.addEventListener("pointercancel", cancel, options);
  element.addEventListener("lostpointercapture", cancel, options);
  element.addEventListener(
    "pointerup",
    (event) => {
      if (start?.id !== event.pointerId) return;
      const dx = event.clientX - start.x;
      const dy = event.clientY - start.y;
      start = null;
      if (Math.abs(dx) >= 48 && Math.abs(dx) > 1.5 * Math.abs(dy))
        step(dx < 0 ? 1 : -1);
    },
    options,
  );

  element.addEventListener(
    "keydown",
    (event) => {
      if (
        event.defaultPrevented ||
        event.repeat ||
        event.isComposing ||
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey ||
        event.target.closest(editors)
      )
        return;
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      event.preventDefault();
      step(event.key === "ArrowLeft" ? -1 : 1);
    },
    options,
  );

  return () => controller.abort();
}
