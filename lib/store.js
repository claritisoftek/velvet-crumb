// SPDX-License-Identifier: GPL-3.0-or-later
import { db } from "hatchable";
import { quote } from "lib/pricing.js";
const seed = {
  shop: {
    name: "Velvet Crumb",
    logo: "",
    whatsapp: "",
    acceptOrders: true,
    fee: 250,
    free: 3500,
    code: "VELVET10",
    percent: 10,
    boxDiscount: 10,
    delivery:
      "Cash on delivery in Pakistan. We confirm delivery availability and timing with you by phone before baking.",
    allergy:
      "Our kitchen handles wheat, eggs, dairy, peanuts, tree nuts and soy. Please ask about ingredients before ordering if you have an allergy.",
  },
  home: {
    eyebrow: "Signature cookies",
    featureTitle: "Bakery favourites",
    featured: "1,4,13,22",
    boxTitle: "Six little choices.",
    boxText:
      "Pick any six cookies, repeat your favourites and watch your gift box fill up.",
    storyTitle: "It started with the middle.",
    storyImage: "",
    storyText:
      "We kept breaking cookies in half to get to the soft bit. So we made our dough taller, gave it a night in the fridge and let the edges crisp up around a thick, chewy centre. Then we traded tiny chips for rough-cut chocolate. The little pieces melt into the dough. The big ones make those pockets you find on the second bite.",
    signup: "Fresh from the oven",
    signupText: "Get first pick of new flavours and seasonal boxes.",
  },
  design: {
    ink: "#421c13",
    cream: "#fffaf1",
    accent: "#f5a6b6",
    ribbon: "#973641",
    motion: true,
    spinSpeed: 55,
    showStory: true,
    showNewsletter: true,
    showFAQ: true,
  },
  signatures: [
    {
      title: "Classic Choc Chip",
      note: "Gooey centre!",
      color: "#ffe0a9",
      product: 1,
    },
  ],
  products: [
    {
      title: "Classic Choc Chip",
      group: "Cookies",
      price: 390,
      stock: 30,
      details:
        "Brown butter, pools of dark chocolate and a pinch of flaky sea salt. Crisp at the edges, soft in the middle.",
      available: true,
      boxEligible: true,
      sale: 0,
      image: "",
      tile: 0,
    },
  ],
  categories: [{ title: "Cookies" }],
  faq: [
    {
      title: "Can I mix different flavours in a box?",
      text: "Yes. Choose any six eligible cookies, including repeats. You can download a keepsake card with your mix before adding the box to your bag.",
    },
  ],
};
export function check(ok, msg = "Invalid data", status = 400) {
  if (!ok) throw Object.assign(new Error(msg), { status });
}
export async function current() {
  const {
    rows: [r],
  } = await db.query("SELECT version,body FROM store_catalog WHERE id=1");
  return { version: Number(r.version), data: JSON.parse(r.body) };
}
export async function respond(req, res, action) {
  res.setHeader("Cache-Control", "private, no-store");
  try {
    if (req.method === "POST")
      check(
        req.headers["x-velvet"] === "1",
        "Refresh the page before trying again.",
        403,
      );
    const result = await action(req.body || {});
    res.json(result);
  } catch (e) {
    if (!e.status) throw e;
    res.status(e.status).json({ error: e.message });
  }
}
export const statuses = [
  "Received",
  "Packing",
  "Dispatched",
  "Delivered",
  "Cancelled",
];
function validate(v, t, k = "") {
  if (Array.isArray(t)) {
    check(
      Array.isArray(v) &&
        v.length >= 1 &&
        v.length <= (k === "products" ? 300 : 40),
      "Check " + k,
    );
    if (k === "signatures")
      check(v.length === 4, "Keep four signature slides.");
    for (let a of v) validate(a, t[0]);
    return;
  }
  if (typeof t === "object") {
    check(
      v &&
        typeof v === "object" &&
        !Array.isArray(v) &&
        Object.keys(v).length === Object.keys(t).length,
    );
    for (let key of Object.keys(t)) validate(v[key], t[key], key);
    return;
  }
  check(typeof v === typeof t, "Check " + k);
  if (typeof t === "string") {
    if (["image", "hero", "logo", "bundleImage", "storyImage"].includes(k))
      check(!v || /^\/api\/media\/[a-f0-9]{32}$/.test(v), "Invalid upload");
    else if (k === "whatsapp")
      check(
        !v || /^\+?[1-9]\d{7,14}$/.test(v),
        "Use an international WhatsApp number including country code, or leave blank.",
      );
    else check(v.trim() && v.length <= 1600, "Check " + k);
    if (t.startsWith("#")) check(/^#[a-f0-9]{6}$/i.test(v), "Check " + k);
    if (k === "code")
      check(
        /^[A-Z0-9_-]{1,30}$/.test(v),
        "Use letters, digits, dash or underscore for the code",
      );
  }
  if (typeof t === "number")
    check(
      Number.isSafeInteger(v) &&
        v >= (["price", "product"].includes(k) ? 1 : 0) &&
        v <=
          ({
            sale: 90,
            percent: 75,
            rating: 5,
            age: 18,
            minimum: 18,
            startModel: 3,
            spinSpeed: 200,
            tile: 35,
            boxDiscount: 75,
            bundleMin: 20,
            serves: 40,
            weight: 100000,
          }[k] ?? 999999),
      "Check " + k,
    );
}
export function validData(v) {
  validate(v, seed);
  check(
    new Set(v.categories.map((c) => c.title)).size === v.categories.length,
    "Category names must be unique.",
  );
  check(
    v.products.every((p) => v.categories.some((c) => c.title === p.group)),
    "Assign every product to a category.",
  );
  check(
    v.signatures.every((r) => v.products[r.product - 1]),
    "Select an existing product number for each slide.",
  );
  check(
    v.home.featured
      .split(",")
      .every((n) => Number.isInteger(+n) && v.products[+n - 1]),
    "Check featured product numbers.",
  );
  check(JSON.stringify(v).length < 500000, "Catalog too large");
}
export function receipt(b, data, used) {
  let cfg = data.shop;
  check(cfg.acceptOrders, "Checkout is paused.", 409);
  let customer = {};
  for (let k of ["name", "email", "address", "city", "phone"]) {
    check(
      typeof b[k] === "string" && b[k].trim() && b[k].length <= 220,
      "Check " + k,
    );
    customer[k] = b[k].trim();
  }
  customer.email = customer.email.toLowerCase();
  check(
    /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(customer.email) &&
      /^[0-9+() .-]{7,30}$/.test(customer.phone) &&
      /^(?:92|0)[1-9]\d{8,9}$/.test(customer.phone.replace(/\D/g, "")),
    "Check email and phone",
  );
  check(
    !b.note || (typeof b.note === "string" && b.note.length <= 240),
    "Keep the gift note to 240 characters.",
  );
  let bill;
  try {
    bill = quote(data, b.cart, b.boxes, b.code);
  } catch (e) {
    check(false, e.message, 409);
  }
  check(bill.lines.length, "Your bag is empty.");
  check(
    b.total === bill.total,
    "Your total changed. Refresh and review your bag.",
    409,
  );
  return { currency: "PKR", customer, note: b.note || "", ...bill };
}

export function updated(result) {
  check(result.rows.length, "The catalog changed. Refresh and try again.", 409);
  return result.rows[0];
}
