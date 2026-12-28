// SPDX-License-Identifier: GPL-3.0-or-later
import { storage } from "hatchable";
import { respond, check } from "lib/store.js";
export const access = "admin";
export const methods = ["POST"];
export default async function (req, res) {
  return respond(req, res, async () => {
    let f = (req.files || []).find((f) => f.field === "file");
    check(f && f.buffer.length <= 5000000, "Upload an image under 5 MB.");
    let sig = Array.from(f.buffer.slice(0, 12))
        .map((n) => n.toString(16).padStart(2, "0"))
        .join(""),
      type = f.contentType;
    check(
      (type === "image/jpeg" && sig.startsWith("ffd8ff")) ||
        (type === "image/png" && sig.startsWith("89504e470d0a1a0a")) ||
        (type === "image/webp" && /^52494646.{8}57454250/.test(sig)),
      "Choose a JPEG, WebP or PNG photo.",
    );
    let key = crypto.randomUUID().replaceAll("-", "");
    await storage.put("pictures/" + key, f.buffer, type);
    return { path: "/api/media/" + key };
  });
}
