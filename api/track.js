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
export const access = "public";
export const methods = ["POST"];
export default async function (req, res) {
  return respond(req, res, async (b) => {
    let {
      rows: [o],
    } = await db.query(
      "SELECT id,status,created,body FROM store_orders WHERE id=$1 AND email=$2",
      [String(b.id).trim().toUpperCase(), String(b.email).trim().toLowerCase()],
    );
    check(o, "No matching order.", 404);
    let { lines, total } = JSON.parse(o.body);
    return { id: o.id, status: o.status, created: o.created, lines, total };
  });
}
