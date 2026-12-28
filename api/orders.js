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
    let { version, data } = await current();
    check(
      b.version === version,
      "Your cart has changed. Refresh to review the latest prices and availability.",
      409,
    );
    let o = receipt(b, data, false);
    for (let line of o.lines) data.products[line.sku].stock -= line.qty;
    let id =
      "VC-" +
      crypto.randomUUID().replaceAll("-", "").slice(0, 16).toUpperCase();
    updated(
      await db.query(
        "WITH changed AS (UPDATE store_catalog SET body=$1,version=version+1 WHERE id=1 AND version=$2 RETURNING id) INSERT INTO store_orders (id,status,email,body) SELECT $3,'Received',$4,$5 FROM changed RETURNING id",
        [
          JSON.stringify(data),
          version,
          id,
          o.customer.email,
          JSON.stringify(o),
        ],
      ),
    );
    return {
      id,
      total: o.total,
      version: version + 1,
      count: o.lines.reduce((s, i) => s + i.qty, 0),
    };
  });
}
