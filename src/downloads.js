// SPDX-License-Identifier: GPL-3.0-or-later
import { zipSync, unzipSync, strFromU8 } from "fflate";
const $ = (s) => document.querySelector(s),
  status = (t) => ($("#status").textContent = t);
const bytes = async (path) => {
  const response = await fetch(path, { cache: "no-store" });
  if (!response.ok) throw Error("Unavailable file");
  return new Uint8Array(await response.arrayBuffer());
};
async function load() {
  const extra = unzipSync(await bytes("/release/extras.bin"));
  const repo = {},
    pages = {};
  for (const [file, body] of Object.entries(extra)) {
    if (file.startsWith("repo/")) repo[file.slice(5)] = body;
    if (file.startsWith("pages/")) pages[file.slice(6)] = body;
  }
  await Promise.all(
    SOURCE_FILES.map(async (path) => {
      const body = await bytes("/" + path.slice(7));
      repo[path] = body;
      if (path !== "public/manager.js" && path !== "public/index.html")
        pages[path.slice(7)] = body;
    }),
  );
  await Promise.all(
    SCREENSHOTS.map(async (path) => {
      repo[path] = await bytes("/release/" + path.slice(5));
    }),
  );
  pages["admin/preview.jpg"] = repo["docs/admin.jpg"];
  function save(file, body, type = "application/zip") {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([body], { type }));
    link.download = file;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 20000);
    status("Prepared " + file);
  }
  function html() {
    const assets = {};
    const types = {
      jpg: "image/jpeg",
      webp: "image/webp",
      svg: "image/svg+xml",
      woff2: "font/woff2",
    };
    for (const [file, body] of Object.entries(pages)) {
      const type = types[file.split(".").pop()];
      if (!type) continue;
      let code = "";
      for (let i = 0; i < body.length; i += 8192)
        code += String.fromCharCode(...body.subarray(i, i + 8192));
      assets["./" + file] = "data:" + type + ";base64," + btoa(code);
    }
    const css = strFromU8(pages["style.css"]).replace(
      /url\((\.\/[^)]+)\)/g,
      (m, path) => "url(" + assets[path] + ")",
    );
    const script = strFromU8(extra["offline.js"]).replace(
      /<\/script/gi,
      "<\\/script",
    );
    const licenses = [
      "three-license.txt",
      ...Object.keys(pages).filter((key) => key.endsWith("-OFL.txt")),
    ]
      .map((path) => strFromU8(pages[path]))
      .join("\n");
    return strFromU8(pages["index.html"])
      .replace(/<link\s+rel="preload"[^>]+>/g, "")
      .replaceAll("./mark.svg", () => assets["./mark.svg"])
      .replace(
        '<link rel="stylesheet" href="./style.css" />',
        () => "<style>" + css + "</style>",
      )
      .replace(
        '<script type="module" src="./demo.js"></script>',
        () =>
          "<script>window.velvetFiles=" +
          JSON.stringify(assets) +
          ";" +
          script +
          "</script><!--\n" +
          licenses.replaceAll("--", "—") +
          "\n-->",
      );
  }
  $("#offline").onclick = () => save("Velvet-Crumb.html", html(), "text/html");
  $("#pages").onclick = () =>
    save("velvet-crumb-pages.zip", zipSync(pages, { level: 2 }));
  $("#source").onclick = () =>
    save("velvet-crumb-source.zip", zipSync(repo, { level: 2 }));
  document.querySelectorAll("button").forEach((b) => (b.disabled = false));
  status("All three downloads are ready.");
}
load().catch(() =>
  status("Could not load the files. Check your connection and refresh."),
);
