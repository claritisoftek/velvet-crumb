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
export const methods = ["GET"];
export default async function (req, res) {
  return respond(req, res, async (b) => {
    return current();
  });
}
