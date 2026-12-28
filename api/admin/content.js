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
    check(Number.isSafeInteger(b.version));
    validData(b.data);
    check(
      b.data.products.length >= (await current()).data.products.length,
      "Archive items using the availability switch.",
    );
    return updated(
      await db.query(
        "UPDATE store_catalog SET body=$1,version=version+1 WHERE id=1 AND version=$2 RETURNING version",
        [JSON.stringify(b.data), b.version],
      ),
    );
  });
}
