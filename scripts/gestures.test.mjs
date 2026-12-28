import test from "node:test";
import assert from "node:assert/strict";
import { bindGestures } from "../public/gestures.js";

function carousel(tag = "section") {
  const steps = [];
  const element = Object.assign(new EventTarget(), {
    ownerDocument: new EventTarget(),
    closest: (selector) => selector.split(", ").includes(tag),
    setPointerCapture() {},
  });
  const unbind = bindGestures(element, (delta) => steps.push(delta));
  function fire(type, props = {}) {
    const event = Object.assign(new Event(type, { cancelable: true }), {
      isPrimary: true,
      pointerId: 1,
      button: 0,
      clientX: 0,
      clientY: 0,
      ...props,
    });
    if (type === "pointerdown") element.ownerDocument.dispatchEvent(event);
    element.dispatchEvent(event);
    return event.defaultPrevented;
  }
  return { fire, steps, unbind };
}

test("a horizontal swipe steps once on release in the appropriate direction", () => {
  const { fire, steps } = carousel();
  for (const clientX of [-80, 100]) {
    fire("pointerdown");
    fire("pointerup", { clientX });
    fire("pointerup", { clientX });
  }
  assert.deepEqual(steps, [1, -1]);
});

test("short or diagonal drags, scrolling, cancellation and multitouch do not navigate", () => {
  const { fire, steps } = carousel();
  for (const [clientX, clientY] of [
    [20, 0],
    [60, 60],
    [10, 100],
  ]) {
    assert.equal(fire("pointerdown"), false);
    assert.equal(fire("pointerup", { clientX, clientY }), false);
  }
  for (const type of ["pointercancel", "lostpointercapture", "pointerdown"]) {
    fire("pointerdown");
    fire(
      type,
      type === "pointerdown" ? { pointerId: 2, isPrimary: false } : {},
    );
    fire("pointerup", { clientX: -100 });
  }
  assert.deepEqual(steps, []);
});

test("controls cannot start a swipe, and input arrows stay native", () => {
  for (const tag of ["input", "button", "a"]) {
    const { fire, steps } = carousel(tag);
    fire("pointerdown");
    fire("pointerup", { clientX: 100 });
    if (tag === "input")
      assert.equal(fire("keydown", { key: "ArrowRight" }), false);
    assert.deepEqual(steps, []);
  }
});

test("buttons support single left and right keypresses until unbound", () => {
  const { fire, steps, unbind } = carousel("button");
  for (const extra of [
    { repeat: true },
    { altKey: true },
    { key: "ArrowDown" },
  ]) {
    assert.equal(fire("keydown", { key: "ArrowRight", ...extra }), false);
  }
  for (const key of ["ArrowLeft", "ArrowRight"])
    assert.ok(fire("keydown", { key }));
  unbind();
  assert.equal(fire("keydown", { key: "ArrowRight" }), false);
  assert.deepEqual(steps, [-1, 1]);
});
