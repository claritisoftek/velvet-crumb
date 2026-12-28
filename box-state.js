const STORAGE_KEY = "velvet.box.v1";
const CAPACITY = 6;

/** Create an independent box. Pass localStorage if selections should survive reloads. */
export function createBox(ids, storage) {
  if (
    !Array.isArray(ids) ||
    !ids.length ||
    new Set(ids).size !== ids.length ||
    [...ids].some((id) => typeof id !== "string" || !id.trim())
  ) {
    throw new TypeError("Supply unique, nonempty flavor IDs.");
  }

  const counts = new Map(ids.map((id) => [id, 0]));
  const total = () => [...counts.values()].reduce((sum, n) => sum + n, 0);
  const summary = () => Object.fromEntries(counts);

  try {
    const data = JSON.parse(storage?.getItem(STORAGE_KEY) ?? "null");
    if (data && typeof data === "object" && !Array.isArray(data)) {
      const saved = Object.entries(data);
      if (
        saved.every(
          ([id, n]) => counts.has(id) && Number.isInteger(n) && n >= 0,
        ) &&
        saved.reduce((sum, [, n]) => sum + n, 0) <= CAPACITY
      ) {
        for (const [id, n] of saved) counts.set(id, n);
      }
    }
  } catch {
    // An unreadable selection starts with an empty box.
  }

  function persist() {
    try {
      if (total()) storage?.setItem(STORAGE_KEY, JSON.stringify(summary()));
      else storage?.removeItem(STORAGE_KEY);
    } catch {
      // A blocked or full store still allows editing the in-memory box.
    }
  }

  return {
    count: (id) => counts.get(id) ?? 0,
    total,
    summary,
    add(id) {
      if (!counts.has(id) || total() >= CAPACITY) return false;
      counts.set(id, counts.get(id) + 1);
      persist();
      return true;
    },
    remove(id) {
      if (!counts.get(id)) return false;
      counts.set(id, counts.get(id) - 1);
      persist();
      return true;
    },
    clear() {
      for (const id of counts.keys()) counts.set(id, 0);
      persist();
    },
  };
}
