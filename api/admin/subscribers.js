// SPDX-License-Identifier: GPL-3.0-or-later
import { db } from "hatchable";
export const access = "admin";
export const methods = ["GET"];
export default async function (req, res) {
  res.setHeader("Cache-Control", "no-store");
  res.json(
    (
      await db.query(
        "SELECT email,created FROM subscribers ORDER BY created DESC LIMIT 100 OFFSET $1",
        [Math.max(0, parseInt(req.query.skip, 10) || 0)],
      )
    ).rows,
  );
}
