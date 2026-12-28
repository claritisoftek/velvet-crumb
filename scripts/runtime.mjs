// SPDX-License-Identifier: GPL-3.0-or-later
// Local development only. Hatchable provides these two bindings in production.
import { PGlite } from "@electric-sql/pglite";
import { readdir, readFile } from "node:fs/promises";

export const db = new PGlite();
const migrations = new URL("../migrations/", import.meta.url);
for (const file of (await readdir(migrations))
  .filter((n) => n.endsWith(".sql"))
  .sort()) {
  await db.exec(await readFile(new URL(file, migrations), "utf8"));
}
await db.exec(await readFile(new URL("../seed.sql", import.meta.url), "utf8"));

const uploads = new Map();
export const storage = {
  async put(key, buffer, contentType) {
    uploads.set(key, { buffer, contentType });
  },
  async get(key) {
    if (!uploads.has(key)) throw new Error("Missing image");
    return uploads.get(key);
  },
};
