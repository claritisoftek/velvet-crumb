// SPDX-License-Identifier: GPL-3.0-or-later
import { storage } from "hatchable";
export const access = "public";
export const methods = ["GET"];
export default async function (req, res) {
  let key = req.params.key;
  if (!/^[a-f0-9]{32}$/.test(key)) return res.status(404).send("Unknown image");
  try {
    const data = await storage.get("pictures/" + key);
    res.setHeader("Content-Type", data.contentType);
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Cache-Control", "public, max-age=86400");
    res.send(data.buffer);
  } catch {
    return res.status(404).send("Unknown image");
  }
}
