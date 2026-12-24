// @ts-check

/** @type {Record<string, number>} */
const RANK = {
  error: 0,
  warning: 1,
  "warning-alt": 1,
  info: 2,
  "info-square": 2,
  success: 3,
};

/**
 * The banners from worst to best. Two of the same kind keep their order.
 *
 * @template {{ id?: string, kind?: string, title?: string, dismissId?: string }} Item
 * @param {ReadonlyArray<Item>} items
 * @returns {Array<{ key: string, item: Item }>} `key` is unique in the list, and the same item has the same one in the next list.
 */
export function orderBanners(items) {
  /** @type {Map<string, number>} */
  const seen = new Map();
  const rows = items.map((item) => {
    const name = item.id ?? item.dismissId ?? item.title ?? "";
    const count = seen.get(name) ?? 0;
    seen.set(name, count + 1);
    return { key: count === 0 ? name : `${name}:${count}`, item };
  });
  /** @param {Item} item */
  const rank = (item) => RANK[item.kind ?? "info"] ?? RANK.info;
  return rows.sort((a, b) => rank(a.item) - rank(b.item));
}
