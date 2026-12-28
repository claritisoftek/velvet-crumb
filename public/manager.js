// SPDX-License-Identifier: GPL-3.0-or-later
(async () => {
  async function api(path, data) {
    let body,
      headers = { "x-velvet": "1" };
    if (data instanceof File) {
      body = new FormData();
      body.append("file", data);
    } else if (data) {
      body = JSON.stringify(data);
      headers["Content-Type"] = "application/json";
    }
    let res = await fetch(
      path.startsWith("/admin/") ? "/api" + path : path,
      data ? { method: "POST", headers, body } : { cache: "no-store" },
    );
    let obj = await res.json();
    if (!res.ok) throw Error(obj.error || "Please try again");
    return obj;
  }

  const $ = (s) => document.querySelector(s),
    el = $("#work"),
    tip = (t) => ($("#tip").textContent = t),
    esc = (s) =>
      String(s)
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;");
  let state,
    dirty = false,
    active = "products",
    busy = 0,
    skip = 0;
  const tabs = {
    products: "Products",
    categories: "Categories",
    shop: "Store & delivery",
    home: "Homepage",
    design: "Colors & 3D",
    signatures: "Signature slides",
    faq: "FAQs",
    orders: "Orders",
    subscribers: "Subscribers",
  };
  const names = {
    fee: "Delivery fee (PKR)",
    free: "Free shipping from (PKR)",
    price: "Price (PKR)",
    whatsapp: "Bakery WhatsApp number (+92… without spaces)",
    percent: "Promo code discount (%)",
    code: "Promo code",
    boxDiscount: "Box of six discount (%)",
    boxEligible: "Available in box builder",
    tile: "Product photo (0–35)",
    featured: "Featured product numbers in order",
    product: "Product number",
    sale: "Sale discount (%)",
    motion: "Animate cookies and 3D box",
    spinSpeed: "Animation speed (0–200)",
    image: "Custom product image",
    available: "Visible in store",
    note: "Handwritten caption",
    color: "Slide background",
    cream: "Page background",
    ink: "Text and buttons",
    accent: "Highlights",
    ribbon: "Ribbon and box",
    title: "Title",
    details: "Product description",
  };
  const hints = {
    products:
      "Use product numbers on the homepage and signature slides. Switch visibility off to archive an item. An uploaded photo takes priority over the numbered image.",
    shop: "Choose prices in PKR and set your discount. Leave WhatsApp empty for a recipient picker. Adding a business number makes it available to shoppers.",
    home: "Choose the featured items by product number. Separate numbers with commas.",
    signatures:
      "Set the product number, background and note for each of the four slides. The product name is the headline. Follow the original photos 0–3 for the layered cookie effect.",
    faq: "Add and edit customer questions and answers.",
    orders:
      "Cancelling an order restores stock once. WhatsApp drafts are confirmed separately.",
    design:
      "Motion respects the reduced-motion preference on the visitor’s device.",
    categories:
      "Renaming a category will update its products. Reassign products before removing a category.",
  };
  async function reload() {
    state = await api("/api/content");
    dirty = false;
  }
  function change() {
    dirty = true;
    tip("Unpublished changes");
  }
  const options = (values, v) =>
    values
      .map(
        ([key, title]) =>
          '<option value="' +
          esc(key) +
          '" ' +
          (String(v) === String(key) ? "selected" : "") +
          ">" +
          esc(title) +
          "</option>",
      )
      .join("");
  function control(k, v) {
    let label =
      active === "shop" && k === "title"
        ? "Homepage introduction"
        : names[k] || k[0].toUpperCase() + k.slice(1).replace(/[A-Z]/g, " $&");
    let extra = ' data-key="' + k + '" ',
      input = "",
      attr = ' value="' + esc(v) + '"';
    if (["image", "logo", "hero", "bundleImage", "storyImage"].includes(k))
      input =
        (v
          ? '<img src="' +
            v +
            '" alt=""><button type="button" data-clear="' +
            k +
            '">Use default</button>'
          : "") +
        '<input type="file" ' +
        extra +
        ' accept="image/jpeg,image/webp,image/png">';
    else if (k === "group") {
      let entries = state.data.categories.map((c) => [c.title, c.title]);
      input =
        "<select " +
        extra +
        ">" +
        (!entries.some(([key]) => key === v)
          ? '<option value="">Select a category</option>'
          : "") +
        options(entries, v) +
        "</select>";
    } else if (typeof v === "boolean")
      input = '<input type="checkbox" ' + extra + (v ? "checked" : "") + ">";
    else if (typeof v === "number")
      input = '<input type="number" min="0" step="1" ' + extra + attr + ">";
    else if (/^#[a-f0-9]{6}$/i.test(v))
      input = '<input type="color" ' + extra + attr + ">";
    else if (
      v.length > 55 ||
      [
        "headline",
        "steps",
        "ingredients",
        "details",
        "safety",
        "text",
        "shipping",
        "help",
        "one",
        "two",
        "three",
      ].includes(k)
    )
      input =
        '<textarea maxlength="1600" ' + extra + ">" + esc(v) + "</textarea>";
    else input = '<input maxlength="220" ' + extra + attr + ">";
    return "<label>" + esc(label) + input + "</label>";
  }
  function fields(parent, obj) {
    parent.innerHTML =
      '<div class="fields">' +
      Object.entries(obj)
        .map(([k, v]) => control(k, v))
        .join("") +
      "</div>";
    parent.querySelectorAll("[data-clear]").forEach(
      (b) =>
        (b.onclick = (e) => {
          e.preventDefault();
          obj[b.dataset.clear] = "";
          change();
          fields(parent, obj);
        }),
    );
    parent.querySelectorAll("[data-key]").forEach(
      (f) =>
        (f.oninput = async () => {
          let k = f.dataset.key;
          if (f.type === "file") {
            let file = f.files[0];
            if (!file) return;
            busy++;
            tip("Uploading…");
            try {
              if (file.size > 5000000)
                throw Error("Choose an image smaller than 5 MB");
              obj[k] = (await api("/admin/upload", file)).path;
              change();
              fields(parent, obj);
            } catch (e) {
              tip(e.message);
            } finally {
              busy--;
            }
            return;
          }
          if (active === "categories" && k === "title")
            for (let p of state.data.products)
              if (p.group === obj[k]) p.group = f.value;
          obj[k] =
            f.type === "checkbox"
              ? f.checked
              : typeof obj[k] === "number"
                ? Number(f.value)
                : k === "code"
                  ? f.value.trim().toUpperCase()
                  : f.value;
          change();
        }),
    );
  }
  function draw(open = -1) {
    $("nav").innerHTML = Object.entries(tabs)
      .map(
        ([k, v]) =>
          '<button data-tab="' +
          k +
          '" class="' +
          (active === k ? "active" : "") +
          '">' +
          v +
          "</button>",
      )
      .join("");
    $("nav")
      .querySelectorAll("button")
      .forEach(
        (b) =>
          (b.onclick = () => {
            if (busy) return;
            skip = 0;
            active = b.dataset.tab;
            draw();
          }),
      );
    el.innerHTML =
      "<h1>" + tabs[active] + "</h1><p>" + (hints[active] || "") + "</p>";
    if (active === "orders" || active === "subscribers") {
      orders();
      return;
    }
    if (active === "products") {
      let search = document.createElement("input");
      search.type = "search";
      search.placeholder = "Find a product…";
      search.style = "margin:0 10px 12px 0;width:min(100%,420px)";
      el.append(search);
      search.oninput = () => {
        el.querySelectorAll("details").forEach((d, i) => {
          d.hidden = !(
            i +
            1 +
            " " +
            Object.values(state.data.products[i]).join(" ")
          )
            .toLowerCase()
            .includes(search.value.toLowerCase());
        });
      };
    }
    let list = state.data[active];
    if (!Array.isArray(list)) {
      let section = document.createElement("section");
      el.append(section);
      fields(section, list);
      return;
    }
    let flexible = ["products", "categories", "faq"].includes(active);
    if (flexible) {
      let add = document.createElement("button");
      el.append(add);
      add.textContent = "Add entry";
      add.onclick = () => {
        let row = { ...list[0] };
        if (active === "products")
          Object.assign(row, {
            title: "New product",
            price: 390,
            boxEligible: false,
            tile: 0,
            stock: 0,
            sale: 0,
            available: false,
            image: "",
            details: "New bake",
          });
        else row.title = "New entry";
        list.push(row);
        change();
        draw(list.length - 1);
        el.lastElementChild.scrollIntoView();
      };
    }
    list.forEach((row, i) => {
      let d = document.createElement("details");
      d.innerHTML =
        "<summary>" +
        (i + 1) +
        " · " +
        esc(row.title || row.name || row.label) +
        (active === "products"
          ? " · PKR " +
            Math.round((row.price * (100 - row.sale)) / 100).toLocaleString(
              "en-US",
            ) +
            " · " +
            (row.available ? row.stock + " left" : "Archived")
          : "") +
        "</summary><div></div>";
      el.append(d);
      let holder = d.querySelector("div");
      d.ontoggle = () => {
        if (d.open && !holder.children.length) fields(holder, row);
      };
      d.open = i === open;
      if (flexible && active !== "products" && list.length > 1) {
        let del = document.createElement("button");
        del.className = "warn";
        del.textContent = "Remove entry";
        del.onclick = () => {
          list.splice(i, 1);
          change();
          draw();
        };
        d.append(del);
      }
    });
  }
  async function orders() {
    let section = active;
    try {
      let rows = await api("/admin/" + section + "?skip=" + skip);
      if (active !== section) return;
      if (!rows.length)
        el.insertAdjacentHTML(
          "beforeend",
          "<p>No records on this page yet.</p>",
        );
      rows.forEach((o) => {
        let a = document.createElement("article"),
          c = o.customer;
        if (active === "subscribers") {
          a.textContent =
            o.email + " · " + new Date(o.created).toLocaleString();
          el.append(a);
          return;
        }
        a.innerHTML =
          "<b>" +
          esc(o.id) +
          " · " +
          new Date(o.created).toLocaleString() +
          "</b><p>" +
          [c.name, c.email, c.phone, c.address, c.city].map(esc).join(" · ") +
          "</p>" +
          o.lines
            .map(
              (i) =>
                "<div>" +
                i.qty +
                " × " +
                esc(i.title) +
                " · PKR " +
                i.qty * i.price +
                "</div>",
            )
            .join("") +
          (o.note ? "<p>Gift note · " + esc(o.note) + "</p>" : "") +
          "<p>Shipping PKR " +
          o.shipping +
          " · Discount PKR " +
          o.saving +
          "</p><b>Cash on delivery · PKR " +
          o.total +
          '</b><p><select aria-label="Order status" ' +
          (o.status === "Cancelled" ? "disabled" : "") +
          ">" +
          options(
            ["Received", "Packing", "Dispatched", "Delivered", "Cancelled"].map(
              (s) => [s, s],
            ),
            o.status,
          ) +
          "</select></p>";
        el.append(a);
        a.querySelector("select").onchange = async (e) => {
          let status = e.target.value;
          if (
            status === "Cancelled" &&
            (dirty || !confirm("Cancel this order and restore stock?"))
          ) {
            e.target.value = o.status;
            tip(dirty ? "Save changes before cancelling orders." : "");
            return;
          }
          try {
            await api("/admin/status", { id: o.id, status });
            if (status === "Cancelled") await reload();
            tip("Order updated");
            draw();
          } catch (err) {
            tip(err.message);
            e.target.value = o.status;
          }
        };
      });
      for (let step of [-100, 100])
        if (step > 0 ? rows.length === 100 : skip > 0) {
          let b = document.createElement("button");
          b.textContent = step > 0 ? "Next" : "Previous";
          b.onclick = () => {
            skip += step;
            draw();
          };
          el.append(b);
        }
    } catch (e) {
      tip(e.message);
    }
  }
  $("#save").onclick = async () => {
    if (busy) return;
    busy++;
    $("#save").disabled = true;
    el.inert = true;
    try {
      let r = await api("/admin/content", state);
      state.version = r.version;
      dirty = false;
      tip("Saved to the storefront");
      draw();
    } catch (e) {
      tip(e.message);
    } finally {
      busy--;
      el.inert = false;
      $("#save").disabled = false;
    }
  };
  window.onbeforeunload = (e) => {
    if (dirty) {
      e.preventDefault();
      e.returnValue = "";
    }
  };
  try {
    await reload();
    draw();
  } catch (e) {
    tip(e.message);
  }
})();
