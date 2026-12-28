// SPDX-License-Identifier: GPL-3.0-or-later
import { build } from "esbuild";
import {
  readFileSync as read,
  writeFileSync as write,
  readdirSync,
  statSync,
  mkdirSync,
  rmSync,
} from "node:fs";
import { zipSync } from "fflate";
const out = "public/release/";
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
function list(dir) {
  return readdirSync(dir, { recursive: true })
    .map((name) => dir + "/" + name)
    .filter((path) => statSync(path).isFile());
}
const files = list("public");
const shared = files.filter(
  (path) =>
    path.endsWith(".webp") ||
    path.endsWith(".woff2") ||
    path === "public/box.js",
);
const extras = {};
for (const path of [
  ".gitattributes",
  ".gitignore",
  "package.json",
  "package-lock.json",
  "README.md",
  "LICENSE",
  "seed.sql",
  ...files.filter((path) => !shared.includes(path)),
  ...["api", "lib", "migrations", "pages", "scripts", "src"].flatMap(list),
]) {
  extras["repo/" + path] = read(path);
}
for (const path of list("dist/pages")) {
  let rel = path.slice("dist/pages/".length);
  if (
    rel === "index.html" ||
    (!shared.includes("public/" + rel) && rel !== "admin/preview.jpg")
  )
    extras["pages/" + rel] = read(path);
}
const offline = await build({
  entryPoints: ["dist/pages/demo.js"],
  bundle: true,
  write: false,
  minify: true,
  format: "iife",
  platform: "browser",
  target: "es2022",
});
extras["offline.js"] = offline.outputFiles[0].contents;
write(out + "extras.bin", zipSync(extras));
for (const file of list("docs")) write(out + file.slice(5), read(file));
write(out + "fflate-license.txt", read("node_modules/fflate/LICENSE"));
await build({
  entryPoints: ["src/downloads.js"],
  outfile: out + "downloads.js",
  bundle: true,
  minify: true,
  format: "esm",
  define: {
    SOURCE_FILES: JSON.stringify(shared),
    SCREENSHOTS: JSON.stringify(list("docs")),
  },
  banner: { js: "/* Includes fflate, MIT License. See fflate-license.txt. */" },
});
console.log("Ready to publish downloads");
