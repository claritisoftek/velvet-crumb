// SPDX-License-Identifier: GPL-3.0-or-later
export const price = (p) => Math.round((p.price * (100 - p.sale)) / 100);
export function quote(data, cart = {}, boxes = [], code = "") {
  const { shop: s, products } = data;
  if (
    !cart ||
    Array.isArray(cart) ||
    typeof cart !== "object" ||
    !Array.isArray(boxes) ||
    boxes.length > 15 ||
    Object.keys(cart).length > 300
  )
    throw Error("Check your bag.");
  let lines = [],
    counts = new Map(),
    sub = 0,
    boxTotal = 0;
  function line(id, qty, box) {
    const p = products[id];
    if (
      !Number.isInteger(id) ||
      id < 0 ||
      !p?.available ||
      !Number.isInteger(qty) ||
      qty < 1 ||
      qty > 99 ||
      (box && !p.boxEligible)
    )
      throw Error("An item is no longer available. Check your bag.");
    const n = qty + (counts.get(id) || 0);
    if (n > p.stock)
      throw Error("Only " + p.stock + " available for " + p.title + ".");
    counts.set(id, n);
    const cost = price(p);
    sub += cost * qty;
    if (box) boxTotal += cost * qty;
    lines.push({
      sku: id,
      title: (box ? "Box " + box + " · " : "") + p.title,
      price: cost,
      qty,
      box,
    });
  }
  for (let [k, v] of Object.entries(cart)) {
    if (!/^(0|[1-9]\d{0,2})$/.test(k)) throw Error("Check cart items.");
    line(+k, v, 0);
  }
  boxes.forEach((box, i) => {
    if (!Array.isArray(box) || box.length !== 6)
      throw Error("Fill all six slots in each box.");
    for (let k of new Set(box))
      line(k, box.filter((v) => v === k).length, i + 1);
  });
  if (code && code !== s.code) throw Error("That promotion code is not valid.");
  const shipping = !lines.length || sub >= s.free ? 0 : s.fee;
  const boxSaving = Math.round((boxTotal * s.boxDiscount) / 100);
  const discount = code ? Math.round(((sub - boxSaving) * s.percent) / 100) : 0;
  const saving = boxSaving + discount;
  return {
    lines,
    sub,
    shipping,
    saving,
    boxSaving,
    discount,
    total: sub + shipping - saving,
    code,
  };
}
