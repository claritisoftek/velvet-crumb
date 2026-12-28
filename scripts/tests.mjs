// SPDX-License-Identifier: GPL-3.0-or-later
import "./box-state.test.mjs";
import "./gestures.test.mjs";
import test from "node:test";
import { once } from "node:events";
import assert from "node:assert/strict";
import { readFileSync as read } from "node:fs";
import { start } from "./dev.mjs";
import { db } from "./runtime.mjs";
import { quote } from "../public/pricing.js";
import { mixCard } from "../public/card.js";
test("Service and cart agree on the price, availability and lifecycle of a gift order", async (t) => {
  const app = start(0);
  await once(app, "listening");
  t.after(async () => {
    app.close();
    await db.close();
  });
  const origin = "http://127.0.0.1:" + app.address().port;
  async function request(path, body, status = 200) {
    let res = await fetch(
      origin + "/api/" + path,
      body
        ? {
            method: "POST",
            body: JSON.stringify(body),
            headers: {
              origin,
              "X-Velvet": "1",
              "Content-Type": "application/json",
            },
          }
        : {},
    );
    let json = await res.json();
    assert.equal(res.status, status, JSON.stringify(json.error || ""));
    return json;
  }
  assert.equal(
    read("lib/pricing.js", "utf8"),
    read("public/pricing.js", "utf8"),
  );
  let state = await request("content"),
    d = state.data;
  assert.equal(d.products.length, 36);
  assert.equal(new Set(d.products.map((p) => p.title)).size, 36);
  const boxes = [[0, 0, 0, 0, 0, 0]];
  assert.equal(quote(d, {}, boxes).total, 2356);
  assert.equal(quote(d, { 0: 9 }).shipping, 0);
  assert.throws(() => quote(d, { 0: 25 }, boxes));
  assert.throws(() => quote(d, {}, [[1, 1, 2, 3, 4, 12]]));
  assert.throws(() => quote(d, {}, [[0]]));
  assert.throws(() => quote(d, { 0: -1 }));
  assert.throws(() => quote(d, { 0: 4 }, [], "NO_CODE"));
  assert.ok(
    mixCard([{ color: "#fff", name: "Brown & <butter>" }], "Bakery").includes(
      "Brown &amp; &lt;butter&gt;",
    ),
  );
  let { version } = await request("admin/content", state);
  await request("admin/content", state, 409);
  const email = "qa@example.invalid",
    order = {
      version,
      name: "Sample",
      email,
      phone: "03000000000",
      address: "Example address",
      city: "Lahore",
      cart: {},
      boxes,
      code: d.shop.code,
      total: quote(d, {}, boxes, d.shop.code).total,
      note: "Gift order",
    };
  await request("orders", { ...order, phone: "123" }, 400);
  await request("orders", { ...order, total: 1 }, 409);
  let { id, total } = await request("orders", order);
  assert.equal(total, order.total);
  await request("orders", order, 409);
  await request("track", { id, email: "other@example.invalid" }, 404);
  assert.equal((await request("track", { id, email })).status, "Received");
  assert.equal((await request("content")).data.products[0].stock, 24);
  await request("admin/status", { id, status: "Dispatched" });
  await request("admin/status", { id, status: "Cancelled" });
  await request("admin/status", { id, status: "Cancelled" }, 409);
  assert.equal((await request("content")).data.products[0].stock, 30);
  await request("subscribe", { email });
  await request("subscribe", { email });
  assert.equal((await request("admin/subscribers")).length, 1);
});
