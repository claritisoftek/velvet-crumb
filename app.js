// SPDX-License-Identifier: GPL-3.0-or-later
import { bindGestures } from "./gestures.js";
import { createBox } from "./box-state.js";
import { price, quote } from "./pricing.js";
import { mixCard } from "./card.js";
const $ = (s) => document.querySelector(s),
  all = (s) => [...document.querySelectorAll(s)];
const esc = (v) =>
  String(v ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const PKR = (n) => "PKR " + n.toLocaleString("en-US");
const iconPaths = {
  bag: "M4.5 8h15l1.5 13H3zM8 10V7a4 4 0 0 1 8 0v3",
  arrow: "M3 12h17m-7-7 7 7-7 7",
  back: "M21 12H4m7-7-7 7 7 7",
  down: "m6 9 6 6 6-6",
  search: "M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0ZM16 16l5 5",
  box: "m3 7 9-5 9 5v10l-9 5-9-5zM3 7l9 5 9-5m-9 5v10M7.5 4.5l9 5V14",
  menu: "M3 6h18M3 12h18M3 18h18",
  close: "M6 6l12 12M6 18 18 6",
  plus: "M4 12h16M12 4v16",
  minus: "M4 12h16",
  gift: "M3 8h18v4H3zm2 4v9h14v-9m-7-4v13m0-13c-1-8-9-7-7-2q1 2 7 2c1-8 9-7 7-2q-1 2-7 2",
  star: "M12 1Q13 11 23 12Q13 13 12 23Q11 13 1 12Q11 11 12 1Z",
  check: "m4 12 5 5L20 6",
  wa: "M21 11.5a9 9 0 0 1-13.3 8L3 21l1.4-4.8A9 9 0 1 1 21 11.5ZM8 8q-1 5 7 8l2-2-3-1-1 1q-3-1-3-4l1-1-2-3z",
  truck:
    "M2 17V5h12v12H8m6-9h4l4 5v4h-2m-6 0h2M8 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0m12 0a2 2 0 1 1-4 0 2 2 0 1 1 4 0",
  download: "M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5",
};
const I = (k, size = 22) =>
  '<svg width="' +
  size +
  '" height="' +
  size +
  '" viewBox="0 0 24 24" fill="' +
  (k === "star" ? "currentColor" : "none") +
  '" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="' +
  iconPaths[k] +
  '"/></svg>';
const B = (key, label, cls = "", name = "", off = false) =>
  '<button type="button" data-do="' +
  key +
  '" class="' +
  cls +
  '" ' +
  (name ? 'aria-label="' + esc(name) + '"' : "") +
  (off ? " disabled" : "") +
  ">" +
  label +
  "</button>";
const num = (t) => String(t).padStart(2, "0"),
  demo = !!window.bakeryDemo;
const load = (k, f) => {
    try {
      return JSON.parse(localStorage.getItem("vc." + k)) ?? f;
    } catch {
      return f;
    }
  },
  save = (k, v) => {
    try {
      localStorage.setItem("vc." + k, JSON.stringify(v));
    } catch {}
  };
const sheet = $("#sheet"),
  flavours = ["classic", "cocoa", "berry", "pistachio"];
let D,
  P,
  S,
  H,
  T,
  version,
  eligible,
  mix,
  available,
  slides,
  pos = 0,
  group = -1,
  query = "",
  sort = "featured",
  view = "home",
  timer,
  scene,
  dismiss = () => {},
  busy = false;
let cart = load("bag", {}),
  boxes = load("boxes", []),
  code = load("code", "");
async function api(path, body) {
  if (demo) return window.bakeryDemo(path, body);
  let r = await fetch(
    "./api/" + path,
    body
      ? {
          method: "POST",
          headers: { "content-type": "application/json", "x-velvet": "1" },
          body: JSON.stringify(body),
        }
      : { cache: "no-store" },
  );
  let v = await r.json();
  if (!r.ok) throw Error(v.error || "Please try again.");
  return v;
}
function notify(s) {
  let t = $("#notice") || document.createElement("div");
  t.id = "notice";
  t.setAttribute("role", "status");
  (sheet.open ? sheet : document.body).append(t);
  t.textContent = s;
  t.className = "on";
  clearTimeout(timer);
  timer = setTimeout(() => (t.className = ""), 2500);
}
const asset = (url) => window.velvetFiles?.[url] || url;
const pic = (i) => {
  let p = P[i],
    n = p.tile;
  if (p.image || n < 4)
    return (
      '<img class="pic" alt="' +
      esc(p.title) +
      '" src="' +
      asset(p.image || "./art/" + flavours[n] + "-whole.webp") +
      '">'
    );
  let k = n - 4;
  return (
    '<span aria-label="' +
    esc(p.title) +
    '" role="img" class="pic tile" style="background-image:url(' +
    asset("./art/menu" + Math.floor(k / 16) + ".webp") +
    ");background-position:" +
    ((k % 4) * 100) / 3 +
    "% " +
    (Math.floor((k % 16) / 4) * 100) / 3 +
    '%"></span>'
  );
};
const brand = () =>
  '<a class="brand" href="#top"><img src="' +
  asset(S.logo || "./mark.svg") +
  '" alt="">' +
  esc(S.name) +
  "</a>";
const count = () =>
  Object.values(cart).reduce((a, b) => a + b, 0) + boxes.length;
const muted = () =>
  !T.motion || matchMedia("(prefers-reduced-motion: reduce)").matches;
function render() {
  const nav =
    B("shop", "Shop " + I("down", 14)) +
    B("build", "Build a Box") +
    B("cat:2", "Gifts") +
    (T.showStory ? '<a href="#story">Our Story</a>' : "") +
    (T.showFAQ ? '<a href="#faq">FAQs</a>' : "");
  $("#app").innerHTML = `
 <div id="top" class="bar">${I("star", 14)} <span>Free delivery on orders from ${PKR(S.free)}</span> ${I("star", 14)}</div>
 <header class="nav wrap">${B("menu", I("menu"), "mobile", "Open navigation")}${brand()}<nav>${nav}</nav>
 <div class="tools">${B("search", I("search", 23), "", "Search the menu")}${B("track", I("box", 24), "tracking", "Track an order")}${B("bag", I("bag", 21) + '<span>Bag</span><b id="badge">' + count() + "</b>", "bag", "View shopping bag")}</div></header>
 <main><section id="hero" aria-label="Signature flavours"><div class="stage wrap">
 <div id="copy" aria-live="polite"></div>
 <div id="stack" class="stack"></div>
 <div id="chooser"></div>
 <div class="arrows">${B("prev", I("back"), "circle", "Previous flavour")}<span class="index"></span>${B("next", I("arrow"), "circle", "Next flavour")}</div></div></section>
 <section class="wrap shelf" id="bakes"><div class="titleline"><h2>${esc(H.featureTitle)}<i class="rays"></i></h2>${B("shop", "Shop all " + I("arrow", 21), "link")}</div><div class="grid">${featured().map(card).join("")}</div></section>
 <section class="wrap gift" id="gift"><div id="display"><div class="standby">${pic(22)}</div></div>
 <div><small>${I("gift", 19)} Build a box</small><h2>${esc(H.boxTitle)}</h2><p>${esc(H.boxText)} ${S.boxDiscount ? "Save " + S.boxDiscount + "% on every full box." : ""}</p>${B("build", "Pick my six " + I("arrow"), "btn")}</div></section>
 ${T.showStory ? `<section class="story wrap" id="story"><div><small>${I("star", 16)} Our story</small><h2>${esc(H.storyTitle)}</h2><p>${esc(H.storyText)}</p>${B("shop", "See the menu " + I("arrow"), "link")}</div><img loading="lazy" src="${asset(H.storyImage || "./art/story.webp")}" alt="A chocolate cookie pulled apart to reveal a soft centre"></section>` : ""}
 ${T.showFAQ ? `<section class="faq wrap" id="faq"><h2>Cookie FAQs</h2><div>${D.faq.map((f) => "<details><summary>" + esc(f.title) + I("plus") + "</summary><p>" + esc(f.text) + "</p></details>").join("")}</div></section>` : ""}
 </main>
 ${T.showNewsletter ? `<section class="signup"><div class="wrap"><div><h3>${esc(H.signup)}</h3><p>${esc(H.signupText)}</p></div><form id="newsletter"><input name="email" type="email" aria-label="Email address" placeholder="Your email address" maxlength="175" ${demo ? 'readonly value="demo@example.com"' : ""} required><button class="btn">${demo ? "Try signup" : "Subscribe"} ${I("arrow", 18)}</button></form></div></section>` : ""}
 <footer><div class="wrap">${brand()}<div>${B("shop", "Shop")}${B("build", "Build a Box")}${B("track", "Track order")}${B("help", "Delivery & allergens")}<a href="./admin${demo ? "/" : ""}">${demo ? "Admin preview" : "Store admin"}</a></div><p>© ${new Date().getFullYear()} ${esc(S.name)} · Pakistan</p></div></footer>`;
  hero();
  const mount = $("#display");
  const watch = new IntersectionObserver(
    (entries) => {
      if (entries[0].isIntersecting) {
        watch.disconnect();
        displayBox(mount, [0, 1, 2, 3, 4, 5], true);
      }
    },
    { rootMargin: "200px" },
  );
  watch.observe(mount);
  if (window.velvetFiles) {
    const link = $('footer a[href^="./admin"]');
    link.href = "#manager";
    link.onclick = (e) => {
      e.preventDefault();
      show(
        "preview",
        "Manager preview",
        '<img style="width:100%" alt="Bakery admin panel" src="' +
          asset("./admin/preview.jpg") +
          '">',
        "large",
      );
    };
  }
  if ($("#newsletter"))
    $("#newsletter").onsubmit = async (e) => {
      e.preventDefault();
      let f = e.target;
      try {
        await api("subscribe", { email: f.email.value });
        f.textContent = demo
          ? "Signup preview complete. No email was saved."
          : "You’re on the list!";
      } catch (err) {
        notify(err.message);
      }
    };
  bindGestures($("#hero"), move);
}
function featured() {
  let f = H.featured
    .split(",")
    .map((n) => +n - 1)
    .filter((i) => P[i]?.available);
  return [...new Set([...f, ...available])].slice(0, 4);
}
function move(step) {
  pos = (pos + step + slides.length) % slides.length;
  hero();
}
function hero() {
  const h = slides[pos],
    i = h.product - 1,
    p = P[i],
    n = p.tile;
  const [first, ...last] = p.title.trim().split(/\s+/);
  $("#hero").style.setProperty("--tone", h.color);
  $("#copy").innerHTML =
    `<div class="intro"><small>${I("star", 17)}${esc(H.eyebrow)}</small><h1 class="${p.title.length > 20 ? "long" : ""}">${esc(first)}<span>${esc(last.join(" "))}</span></h1><p>${esc(p.details)}</p><div class="row">${B("add:" + i, I("bag", 20) + (p.stock ? 'Add to bag <span class="dot">·</span> ' + PKR(price(p)) : "Sold out"), "btn", "", !p.stock)}${B("build", I("gift", 20) + "Build a Box", "btn outline")}</div></div>`;
  const stack =
    n < 4 && !p.image
      ? ["bottom", "middle", "top"]
          .map(
            (part, k) =>
              '<div class="layer layer' +
              k +
              '"><img draggable="false" src="' +
              asset("./art/" + flavours[n] + "-" + part + ".webp") +
              '" alt=""></div>',
          )
          .join("")
      : '<div class="whole">' + pic(i) + "</div>";
  $("#stack").innerHTML =
    `<div class="floor"></div><div class="food" role="img" aria-label="${esc(p.title)}">${stack}</div>${Array.from({ length: 9 }, (_, k) => '<img draggable="false" alt="" src="' + asset("./art/bit-" + k + ".webp") + '" class="bit b' + k + '">').join("")}<span class="note">${esc(h.note)}<svg viewBox="0 0 95 58" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M89 4C84 39 49 48 43 29C39 16 59 19 53 33Q47 48 7 45M17 36 5 45 18 54"/></svg></span><span class="spark">${I("star", 36)}${I("star", 18)}</span>`;
  $("#chooser").innerHTML = slides
    .map(({ product }, j) =>
      B(
        "slide:" + j,
        pic(product - 1),
        "thumb" + (j === pos ? " active" : ""),
        "Show " + P[product - 1].title,
      ),
    )
    .join("");
  $(".index").innerHTML =
    "<b>" +
    num(pos + 1) +
    '</b><i style="--progress:' +
    ((pos + 1) * 100) / slides.length +
    '%"></i>' +
    num(slides.length);
}
function card(i) {
  const p = P[i];
  return `<article class="card"><button type="button" data-do="product:${i}" class="item"><span class="photo c${p.tile % 6}">${p.sale ? "<em>−" + p.sale + "%</em>" : ""}${pic(i)}</span><b>${esc(p.title)}</b></button><div class="row">${PKR(price(p))} ${p.sale ? "<del>" + PKR(p.price) + "</del>" : ""}${B("add:" + i, p.stock ? I("plus", 18) : "Sold out", p.stock ? "quick" : "sold", "Add " + p.title + " to bag", !p.stock)}</div></article>`;
}
function setup(x) {
  D = x.data;
  version = x.version;
  ({ products: P, shop: S, home: H, design: T } = D);
  document.title = S.name + " — Cookies, brownies & gifts";
  for (let k of ["ink", "cream", "accent", "ribbon"])
    document.documentElement.style.setProperty("--" + k, T[k]);
  document.documentElement.style.setProperty(
    "--speed",
    Math.max(2, 7 - T.spinSpeed / 40) + "s",
  );
  document.body.classList.toggle("quiet", muted());
  available = P.map((_, i) => i).filter((i) => P[i].available);
  slides = D.signatures.filter((h) => P[h.product - 1]?.available);
  if (!slides.length && available.length)
    slides = [
      { product: available[0] + 1, note: "Freshly baked!", color: "#ffe0a9" },
    ];
  if (!slides.length) {
    $("#app").innerHTML =
      '<div class="loading">The bakery is restocking. Please check back soon.</div>';
    return;
  }
  eligible = available.filter((i) => P[i].boxEligible);
  let store;
  try {
    store = localStorage;
  } catch {}
  if (eligible.length) mix = createBox(eligible.map(String), store);
  if (code !== S.code) code = "";
  for (const [id, q] of Object.entries(cart)) {
    if (!P[id]?.available || !Number.isInteger(q) || q < 1 || !P[id].stock)
      delete cart[id];
    else cart[id] = Math.min(P[id].stock, q, 99);
  }
  boxes = boxes.filter(
    (b) =>
      Array.isArray(b) &&
      b.length === 6 &&
      b.every((id) => eligible.includes(id)),
  );
  try {
    quote(D, cart, boxes, code);
  } catch {
    boxes = [];
  }
  render();
}
function drift() {
  if (muted() || !$("#stack")) return;
  const h = $("#hero").getBoundingClientRect();
  if (h.bottom < 0) return;
  $("#stack").style.setProperty(
    "--scroll",
    Math.min(1, Math.max(0, -h.top / h.height)),
  );
}
window.addEventListener("scroll", drift, { passive: true });
document.addEventListener("pointermove", (e) => {
  if (muted() || sheet.open || !$("#stack") || e.pointerType !== "mouse")
    return;
  $("#stack").style.setProperty(
    "--turn",
    (e.clientX / innerWidth - 0.5) * 12 + "deg",
  );
});
function show(key, title, html, cls = "", back = "") {
  dismiss();
  dismiss = () => {};
  view = key;
  sheet.className = cls;
  sheet.innerHTML =
    "<header>" +
    (back ? B(back, I("back"), "circle", "Back") : "") +
    '<h2 id="heading">' +
    esc(title) +
    "</h2>" +
    B("close", I("close"), "circle", "Close") +
    '</header><div class="inside">' +
    html +
    "</div>";
  if (!sheet.open) sheet.showModal();
  sheet.scrollTop = 0;
}
function close() {
  sheet.close();
}
sheet.onclose = () => {
  if (!sheet.open) {
    dismiss();
    dismiss = () => {};
    view = "home";
  }
};
sheet.addEventListener("cancel", (e) => {
  if (busy) e.preventDefault();
});
sheet.addEventListener("click", (e) => {
  if (e.target === sheet && !busy) {
    let r = sheet.getBoundingClientRect();
    if (
      e.clientX < r.left ||
      e.clientX > r.right ||
      e.clientY < r.top ||
      e.clientY > r.bottom
    )
      close();
  }
});
function shop(reset = false, search = false) {
  if (reset) {
    query = "";
    sort = "featured";
  }
  show(
    "shop",
    "The bakery",
    `<div class="filters"><label>${I("search", 19)}<input type="search" id="find" value="${esc(query)}" placeholder="Find a bake…" aria-label="Search bakery"></label><select id="sort" aria-label="Sort products">${[
      ["featured", "Featured"],
      ["low", "Price · low first"],
      ["high", "Price · high first"],
      ["name", "Name · A to Z"],
    ]
      .map(
        ([v, t]) =>
          '<option value="' +
          v +
          '" ' +
          (v === sort ? "selected" : "") +
          ">" +
          t +
          "</option>",
      )
      .join("")}</select></div>
 <div id="tabs"></div><div class="grid" id="results"></div><div class="tray"><span id="found"></span>${B("bag", I("bag", 18) + 'View bag <b id="bagN">' + count() + "</b>", "btn")}</div>`,
    "large",
  );
  $("#find").oninput = (e) => {
    query = e.target.value;
    results();
  };
  $("#sort").onchange = (e) => {
    sort = e.target.value;
    results();
  };
  results();
  if (search) $("#find").focus();
}
function results() {
  $("#tabs").innerHTML = ["All bakes", ...D.categories.map((c) => c.title)]
    .map((t, i) =>
      B("filter:" + (i - 1), esc(t), group === i - 1 ? "pill current" : "pill"),
    )
    .join("");
  let list = available.filter(
    (i) =>
      (group === -1 || P[i].group === D.categories[group]?.title) &&
      query
        .trim()
        .toLowerCase()
        .split(/\s+/)
        .every((t) =>
          (P[i].title + " " + P[i].group + " " + P[i].details)
            .toLowerCase()
            .includes(t),
        ),
  );
  if (sort !== "featured")
    list.sort((a, b) =>
      sort === "name"
        ? P[a].title.localeCompare(P[b].title)
        : (price(P[a]) - price(P[b])) * (sort === "low" ? 1 : -1),
    );
  $("#found").textContent = list.length + " bakes";
  $("#results").innerHTML =
    list.map(card).join("") || "<p>No matches. Try another flavour.</p>";
}
function product(i) {
  let p = P[i];
  show(
    "product",
    p.title,
    `<div class="detail"><div class="photo c${p.tile % 6}">${pic(i)}</div><div><small>${esc(p.group)}</small><h3>${PKR(price(p))} ${p.sale ? "<del>" + PKR(p.price) + "</del>" : ""}</h3><p>${esc(p.details)}</p><p class="muted">${esc(S.allergy)}</p>${B("buy:" + i, I("bag", 19) + (p.stock ? "Add to bag" : "Sold out"), "btn", "", !p.stock)} ${p.boxEligible ? B("build", I("gift", 19) + "Build a Box", "btn outline") : ""}</div></div>`,
    "medium",
    view === "shop" ? "return" : "",
  );
}
function update() {
  save("bag", cart);
  save("boxes", boxes);
  save("code", code);
  for (let node of all("#badge,#bagN")) node.textContent = count();
}
function add(i) {
  const next = { ...cart, [i]: (cart[i] || 0) + 1 };
  quote(D, next, boxes, code);
  cart = next;
  update();
}
function qty(i, num, key = "") {
  return (
    '<div class="qty">' +
    B(
      key + "minus:" + i,
      I("minus", 16),
      "",
      "Remove one " + P[i].title,
      !num,
    ) +
    "<b>" +
    num +
    "</b>" +
    B(
      key + "plus:" + i,
      I("plus", 16),
      "",
      "Add one " + P[i].title,
      num >= P[i].stock || (!!key && mix.total() >= 6),
    ) +
    "</div>"
  );
}
function whatsapp(q) {
  const lines = [
    "Hello " + S.name + "! I’d like to order:",
    ...q.lines.map(
      (l) => l.qty + " × " + l.title + " — " + PKR(l.qty * l.price),
    ),
  ];
  if (q.code) lines.push("Code " + q.code);
  if (q.saving) lines.push("Savings " + PKR(q.saving));
  lines.push(
    "Delivery " + PKR(q.shipping),
    "Total " + PKR(q.total),
    "Please confirm availability and delivery.",
  );
  return (
    "https://wa.me/" +
    (demo ? "" : S.whatsapp.replace(/\D/g, "")) +
    "?text=" +
    encodeURIComponent(lines.join("\n"))
  );
}
function bag(pay = false) {
  if (!count())
    return show(
      "bag",
      "Your bag",
      '<div class="empty">' +
        I("bag", 52) +
        "<h3>Your bag is empty</h3>" +
        B("shop", "Explore the bakery " + I("arrow"), "btn") +
        "</div>",
    );
  const q = quote(D, cart, boxes, code);
  const line = (i, n, desc, subtotal, controls) =>
    '<div class="line">' +
    pic(i) +
    "<div><b>" +
    desc +
    "</b><br>" +
    PKR(subtotal) +
    "</div>" +
    (pay ? "" : controls) +
    "</div>";
  let items = Object.entries(cart)
    .map(([i, n]) =>
      line(
        i,
        n,
        esc(P[i].title) + (pay ? " × " + n : ""),
        price(P[i]) * n,
        qty(i, n) +
          B("remove:" + i, I("close", 17), "", "Remove " + P[i].title),
      ),
    )
    .join("");
  items += boxes
    .map((b, j) =>
      line(
        b[0],
        1,
        "Box of six · " +
          (j + 1) +
          "<span>" +
          q.lines
            .filter((l) => l.box === j + 1)
            .map((l) => l.qty + " × " + esc(P[l.sku].title))
            .join(", ") +
          "</span>",
        b.reduce((a, i) => a + price(P[i]), 0),
        B("unbox:" + j, I("close"), "circle", "Remove this box"),
      ),
    )
    .join("");
  const total = (t, v) => "<div>" + t + "<b>" + v + "</b></div>";
  let promo = pay
    ? ""
    : code
      ? B("clearcode", esc(code) + " applied " + I("close", 16), "pill")
      : '<form id="discount"><input placeholder="Promo code" name="promo" aria-label="Promotion code" maxlength="30" required><button class="pill">Apply</button></form>';
  let sums =
    '<div class="totals">' +
    total("Subtotal", PKR(q.sub)) +
    (q.boxSaving ? total("Box savings", "− " + PKR(q.boxSaving)) : "") +
    (q.discount ? total("Promo savings", "− " + PKR(q.discount)) : "") +
    total("Delivery", q.shipping ? PKR(q.shipping) : "Free") +
    total("Total", PKR(q.total)) +
    "</div>";
  const fields = [
    ["name", "Full name", "text", "Sample Customer"],
    ["email", "Email for tracking", "email", "demo@example.com"],
    ["phone", "Pakistani phone number", "tel", "03000000000"],
    ["city", "City", "text", "Lahore"],
    ["address", "Delivery address", "text", "1 Example Road"],
  ];
  const form =
    '<form id="order">' +
    (demo
      ? "<p>Demo checkout with sample details. No order will be sent.</p>"
      : "") +
    fields
      .map(
        ([k, t, type, v]) =>
          "<label>" +
          t +
          '<input name="' +
          k +
          '" type="' +
          type +
          '" ' +
          (demo ? 'readonly value="' + v + '"' : "") +
          ' required maxlength="210"></label>',
      )
      .join("") +
    '<label>Gift note (optional)<textarea name="note" maxlength="240"></textarea></label><p class="muted">' +
    esc(S.delivery) +
    '</p><p role="alert"></p><button class="btn">' +
    (demo ? "Simulate order" : "Place order") +
    " · " +
    PKR(q.total) +
    "</button></form>";
  const actions =
    '<div class="bagActions">' +
    B(
      "checkout",
      S.acceptOrders ? "Cash on delivery " + I("arrow", 18) : "Checkout paused",
      "btn",
      "",
      !S.acceptOrders,
    ) +
    (S.acceptOrders
      ? '<a class="btn outline" target="_blank" rel="noopener noreferrer" href="' +
        esc(whatsapp(q)) +
        '">' +
        I("wa", 22) +
        'Order via WhatsApp</a><p class="muted">' +
        (S.whatsapp && !demo
          ? "Message the bakery to confirm this selection."
          : "Opens a draft in WhatsApp. Choose the bakery as the recipient.") +
        "</p>"
      : "") +
    B("shop", "Continue shopping", "link") +
    "</div>";
  show(
    pay ? "checkout" : "bag",
    pay ? "Delivery details" : "Your bag",
    items + promo + sums + (pay ? form : actions),
    "",
    pay ? "bag" : "",
  );
  if ($("#discount"))
    $("#discount").onsubmit = (e) => {
      e.preventDefault();
      let c = e.target.promo.value.trim().toUpperCase();
      if (c !== S.code) return notify("That promotion code is not valid.");
      code = c;
      update();
      bag();
    };
  if (pay)
    $("#order").onsubmit = async (e) => {
      e.preventDefault();
      if (busy) return;
      busy = true;
      const f = e.target,
        submit = f.querySelector("button");
      submit.disabled = true;
      try {
        let order = {
          ...Object.fromEntries(new FormData(f)),
          cart,
          boxes,
          code,
          version,
          total: q.total,
        };
        let r = await api("orders", order);
        version = r.version;
        save("latest", r.id);
        if (!demo) for (let line of q.lines) P[line.sku].stock -= line.qty;
        cart = {};
        boxes = [];
        code = "";
        update();
        show(
          "done",
          demo ? "Demo complete" : "Order received",
          "<h3>" +
            esc(r.id) +
            "</h3><p>" +
            (demo
              ? "No order was sent. Track this sample order in this tab."
              : "Please keep this number. Pay " +
                PKR(q.total) +
                " on delivery. Track your order with this number and your checkout email.") +
            "</p>" +
            B("track", "Track order", "btn"),
        );
      } catch (error) {
        f.querySelector("[role=alert]").textContent = error.message;
      } finally {
        busy = false;
        submit.disabled = false;
      }
    };
}
function tracking() {
  show(
    "track",
    "Track your order",
    '<form id="track"><label>Order number<input name="id" value="' +
      esc(load("latest", "")) +
      '" placeholder="VC-…" required></label><label>Checkout email<input type="email" name="email" ' +
      (demo ? 'value="demo@example.com" readonly' : "") +
      ' required></label><button class="btn">Check status</button></form><div role="status" id="status"></div>',
  );
  $("#track").onsubmit = async (e) => {
    e.preventDefault();
    let out = $("#status");
    try {
      let r = await api("track", Object.fromEntries(new FormData(e.target)));
      out.innerHTML =
        "<h3>" +
        esc(r.status) +
        "</h3>" +
        r.lines
          .map((l) => "<p>" + l.qty + " × " + esc(l.title) + "</p>")
          .join("") +
        "<b>" +
        PKR(r.total) +
        "</b>";
    } catch (err) {
      out.textContent = err.message;
    }
  };
}
function selected() {
  return eligible.flatMap((i) => Array(mix.count(String(i))).fill(i));
}
async function displayBox(host, ids, home = false) {
  try {
    const mod = await import("./box.js");
    if (!host.isConnected || (!home && !sheet.open)) return;
    const model = mod.mount(host, P, ids, T, S.name, home, muted());
    if (!home) {
      scene = model;
      scene.change(selected());
      dismiss = () => {
        model.dispose();
        scene = null;
      };
    }
  } catch (e) {
    console.warn("3D preview unavailable", e.message);
  }
}
function builder() {
  if (!mix) return notify("The box builder is currently unavailable.");
  show(
    "build",
    "Build a Box",
    `<div class="builder"><section><div id="model"><div class="standby">${pic(22)}</div></div><div class="hints">${B("rotate", "Turn box", "link")} · ${B("lid", "Open / close lid", "link")}</div><div id="mix"></div></section>
 <section><p>Choose any six cookies. ${S.boxDiscount ? "Save " + S.boxDiscount + "% with a full box." : ""}</p><div class="choices"></div></section><div id="boxMobile"></div></div>`,
    "large",
  );
  boxView();
  displayBox($("#model"), selected());
}
function boxView() {
  let ids = selected(),
    sum = ids.reduce((s, i) => s + price(P[i]), 0);
  $(".choices").innerHTML = eligible
    .map(
      (i) =>
        '<div class="line">' +
        pic(i) +
        "<div><b>" +
        esc(P[i].title) +
        "</b><br>" +
        PKR(price(P[i])) +
        "</div>" +
        qty(i, mix.count(String(i)), "mix") +
        "</div>",
    )
    .join("");
  $("#mix").innerHTML =
    '<div class="slots">' +
    Array.from({ length: 6 }, (_, k) =>
      ids[k] === undefined
        ? "<span>" + (k + 1) + "</span>"
        : B("mixminus:" + ids[k], pic(ids[k]), "", "Remove " + P[ids[k]].title),
    ).join("") +
    '</div><div class="between"><b>' +
    ids.length +
    " of 6</b>" +
    B("clear", "Clear box", "link", "", !ids.length) +
    "</div>" +
    B(
      "addbox",
      ids.length < 6
        ? "Choose " + (6 - ids.length) + " more"
        : "Add box · " + PKR(sum - Math.round((sum * S.boxDiscount) / 100)),
      "btn",
      "",
      ids.length !== 6,
    ) +
    (ids.length === 6
      ? B("card", I("download", 18) + "Download my mix", "link")
      : "");
  $("#boxMobile").innerHTML =
    "<b>" +
    ids.length +
    " of 6</b>" +
    B("topbox", "View box", "link") +
    (ids.length === 6
      ? B(
          "addbox",
          "Add · " + PKR(sum - Math.round((sum * S.boxDiscount) / 100)),
          "btn",
        )
      : "");
  if (scene) scene.change(ids);
}
function download() {
  const rows = P.map((p) => ({
    name: p.title,
    color: ["#d99654", "#83412e", "#f1a2ad", "#afbb6b"][p.tile % 4],
  }));
  const text = mixCard(
    selected().map((i) => rows[i]),
    S.name,
  );
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type: "image/svg+xml" }));
  a.download = "my-cookie-mix.svg";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-do]");
  if (!b || busy) return;
  const [key, v] = b.dataset.do.split(":"),
    i = +v;
  try {
    switch (key) {
      case "next":
        move(1);
        break;
      case "prev":
        move(-1);
        break;
      case "slide":
        pos = i;
        hero();
        break;
      case "close":
        close();
        break;
      case "menu":
        show(
          "menu",
          S.name,
          '<div class="menu">' +
            $("nav").innerHTML +
            B("track", "Track order") +
            "</div>",
        );
        all(".menu a").forEach((a) => (a.onclick = close));
        break;
      case "shop":
      case "cat":
      case "search":
        group = key === "cat" && D.categories[i] ? i : -1;
        shop(true, key === "search");
        break;
      case "filter":
        group = i;
        results();
        break;
      case "return":
        shop();
        break;
      case "product":
        product(i);
        break;
      case "add":
        add(i);
        notify(P[i].title + " added to your bag");
        break;
      case "buy":
      case "plus":
        add(i);
        bag();
        break;
      case "minus":
      case "remove":
        if (key === "remove" || --cart[i] <= 0) delete cart[i];
        update();
        bag();
        break;
      case "bag":
        bag();
        break;
      case "checkout":
        bag(true);
        break;
      case "clearcode":
        code = "";
        update();
        bag();
        break;
      case "track":
        tracking();
        break;
      case "build":
        builder();
        break;
      case "lid":
        scene?.lid();
        break;
      case "rotate":
        scene?.turn();
        break;
      case "mixplus":
        mix.add(v);
        boxView();
        break;
      case "mixminus":
        mix.remove(v);
        boxView();
        break;
      case "topbox":
        sheet.scrollTop = 0;
        break;
      case "clear":
        mix.clear();
        boxView();
        break;
      case "card":
        download();
        break;
      case "addbox": {
        let next = boxes.concat([selected()]);
        quote(D, cart, next, code);
        boxes = next;
        mix.clear();
        update();
        bag();
        break;
      }
      case "unbox":
        boxes.splice(i, 1);
        update();
        bag();
        break;
      case "help":
        show(
          "help",
          "Delivery & allergens",
          "<p>" +
            esc(S.delivery) +
            "</p><p>Delivery is " +
            PKR(S.fee) +
            " and free from " +
            PKR(S.free) +
            " before discounts.</p><h3>Allergens</h3><p>" +
            esc(S.allergy) +
            "</p>" +
            B("track", "Track order", "btn"),
        );
        break;
    }
  } catch (err) {
    notify(err.message);
  }
});
api("content")
  .then(setup)
  .catch((err) => {
    console.error(err);
    $("#app").innerHTML =
      '<div class="loading">We couldn’t load the bakery. <a href="./">Retry</a></div>';
  });
