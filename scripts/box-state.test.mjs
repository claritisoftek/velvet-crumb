import test from "node:test";
import assert from "node:assert/strict";
import { createBox } from "../public/box-state.js";

const ids = ["classic", "cocoa", "berry", "pistachio"];
const empty = { classic: 0, cocoa: 0, berry: 0, pistachio: 0 };

test("catalog IDs must be unique and valid", () => {
  for (const invalid of [null, [], [" "], [1], ["berry", "berry"]]) {
    assert.throws(() => createBox(invalid), TypeError);
  }
});

test("unknown flavors and empty slots cannot affect counts", () => {
  const box = createBox(ids);
  for (const id of [null, 1, "constructor", "__proto__", "oat"]) {
    assert.equal(box.add(id), false);
    assert.equal(box.count(id), 0);
    assert.equal(box.remove(id), false);
  }
  assert.equal(box.remove("classic"), false);
  assert.deepEqual(box.summary(), empty);
});

test("six slots are shared across flavors and snapshots are independent", () => {
  const box = createBox(ids);
  for (const id of [...ids, "classic", "classic"]) assert.ok(box.add(id));
  assert.equal(box.total(), 6);
  assert.equal(box.add("cocoa"), false);
  assert.ok(box.remove("classic"));
  assert.ok(box.add("pistachio"));
  const snapshot = box.summary();
  assert.deepEqual(snapshot, { classic: 2, cocoa: 1, berry: 1, pistachio: 2 });
  snapshot.cocoa = 12;
  assert.equal(box.count("cocoa"), 1);
  box.clear();
  assert.deepEqual(box.summary(), empty);
});

test("reload restores a mix and clear removes only this selection", () => {
  const store = new Map([["unrelated", "retained"]]);
  const storage = {
    getItem: (key) => store.get(key) ?? null,
    setItem: (key, value) => store.set(key, value),
    removeItem: (key) => store.delete(key),
  };
  const original = createBox(ids, storage);
  original.add("classic");
  original.add("berry");
  const restored = createBox(ids, storage);
  assert.deepEqual(restored.summary(), original.summary());
  restored.remove("classic");
  assert.equal(createBox(ids, storage).total(), 1);
  restored.clear();
  assert.deepEqual(createBox(ids, storage).summary(), empty);
  assert.deepEqual([...store], [["unrelated", "retained"]]);
});

test("invalid stored data cannot partially fill the box", () => {
  for (const value of [
    "oops",
    "null",
    "[]",
    '{"classic":2,"cocoa":5}',
    '{"cocoa":1.4}',
    '{"berry":"3"}',
    '{"classic":2,"berry":-1}',
    '{"__proto__":1,"berry":2}',
  ]) {
    assert.deepEqual(createBox(ids, { getItem: () => value }).summary(), empty);
  }
});

test("blocked storage leaves all edits usable", () => {
  const fail = () => {
    throw new Error("Storage denied");
  };
  const box = createBox(ids, {
    getItem: fail,
    setItem: fail,
    removeItem: fail,
  });
  assert.ok(box.add("berry"));
  assert.equal(box.total(), 1);
  assert.ok(box.remove("berry"));
  box.clear();
  assert.equal(box.total(), 0);
});
