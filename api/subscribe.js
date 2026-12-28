// SPDX-License-Identifier: GPL-3.0-or-later
import { db } from "hatchable";
import { check, respond } from "lib/store.js";
export const access = "public";
export const methods = ["POST"];
export default async function (req, res) {
  return respond(req, res, async (b) => {
    let email = String(b.email).trim().toLowerCase();
    check(
      /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) && email.length <= 180,
      "Enter a valid email.",
    );
    await db.query(
      "INSERT INTO subscribers (email) VALUES ($1) ON CONFLICT DO NOTHING",
      [email],
    );
    return { ok: true };
  });
}
