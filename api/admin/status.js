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
export const methods = ["POST"];
export default async function (req, res) {
  return respond(req, res, async (b) => {
    check(statuses.includes(b.status), "Invalid order status.");
    if (b.status !== "Cancelled") {
      updated(
        await db.query(
          "UPDATE store_orders SET status=$1 WHERE id=$2 AND status<>'Cancelled' RETURNING id",
          [b.status, b.id],
        ),
      );
      return { ok: true };
    }
    const { version, data } = await current();
    const {
      rows: [row],
    } = await db.query(
      "SELECT body FROM store_orders WHERE id=$1 AND status<>'Cancelled'",
      [b.id],
    );
    check(row, "Order missing or already cancelled.", 409);
    for (let i of JSON.parse(row.body).lines)
      data.products[i.sku].stock += i.qty;
    updated(
      await db.query(
        "WITH changed AS (UPDATE store_catalog SET body=$1,version=version+1 WHERE id=1 AND version=$2 RETURNING id) UPDATE store_orders SET status='Cancelled' WHERE id=$3 AND EXISTS (SELECT 1 FROM changed) RETURNING id",
        [JSON.stringify(data), version, b.id],
      ),
    );
    return { ok: true };
  });
}
