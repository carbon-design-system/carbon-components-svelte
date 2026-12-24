/**
 * The banners from worst to best. Two of the same kind keep their order.
 * `key` is unique in the list, and the same item has the same one in the next
 * list.
 */
export function orderBanners<
  Item extends {
    id?: string;
    kind?: string;
    title?: string;
    dismissId?: string;
  },
>(items: ReadonlyArray<Item>): Array<{ key: string; item: Item }>;
