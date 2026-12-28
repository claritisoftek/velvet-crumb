// SPDX-License-Identifier: GPL-3.0-or-later
import { db } from "hatchable";
import {
  check,
  current,
  respond,
  updated,
  receipt,
  validData,
  statuses,
} from "lib/store.js";
export const access = "admin";
export const methods = ["GET"];
export default async function (req, res) {
  return respond(req, res, async (b) => {
    const offset = Math.max(0, parseInt(req.query.skip, 10) || 0);
    return (
      await db.query(
        "SELECT id,status,created,body FROM store_orders ORDER BY created DESC LIMIT 100 OFFSET $1",
        [offset],
      )
    ).rows.map(({ id, status, created, body }) => ({
      id,
      status,
      created,
      ...JSON.parse(body),
    }));
  });
}
