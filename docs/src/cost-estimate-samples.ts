// The prices and the server of the example in "Cost beside a form".

export type Region = "frankfurt" | "dublin";
export type Size = "small" | "medium" | "large";

export interface Database {
  name: string;
  region: Region;
  size: Size;
  /** In GB. `null` while the field can't be read. */
  storage: number | null;
  /** Copies in other zones. */
  copies: number;
  /** Days to keep a backup. */
  backups: number;
}

/** In euros, without VAT. */
interface PriceList {
  /** For an hour. */
  size: Record<Size, number>;
  /** For a GB a month. */
  storage: number;
  /** For a GB a month, by the days a backup is kept. */
  backups: Record<number, number>;
}

export type Prices = Record<Region, PriceList>;

/** In cents a month. */
export interface Budget {
  team: string;
  free: number;
  approver: string;
}

/** In cents a month. `null` for what can't be known yet. */
export type Costs = Record<
  "size" | "storage" | "copies" | "backups",
  number | null
>;

export const HOURS = 730;
export const STORAGE = { min: 20, max: 4000 };

export const sizes: { id: Size; text: string; detail: string }[] = [
  { id: "small", text: "Small", detail: "2 vCPU, 4 GiB" },
  { id: "medium", text: "Medium", detail: "4 vCPU, 8 GiB" },
  { id: "large", text: "Large", detail: "8 vCPU, 16 GiB" },
];

export const regions: { id: Region; text: string }[] = [
  { id: "frankfurt", text: "Frankfurt" },
  { id: "dublin", text: "Dublin" },
];

const prices: Prices = {
  frankfurt: {
    size: { small: 0.0712, medium: 0.1424, large: 0.2848 },
    storage: 0.115,
    backups: { 7: 0, 30: 0.045, 90: 0.11 },
  },
  dublin: {
    size: { small: 0.0684, medium: 0.1368, large: 0.2736 },
    storage: 0.11,
    backups: { 7: 0, 30: 0.045, 90: 0.11 },
  },
};

/** What Dublin costs from the moment somebody creates a database there. */
const dublinNow: PriceList = {
  ...prices.dublin,
  size: { small: 0.0731, medium: 0.1462, large: 0.2924 },
};

const budget: Budget = {
  team: "Tariffs",
  free: 221_40,
  approver: "Priya Raman",
};

const cents = (euros: number) => Math.round(euros * 100);

/**
 * Each line is rounded by itself, so that the lines add up to the total. The
 * page and the server both use this.
 */
export function costsOf(database: Database, prices: Prices): Costs {
  const { storage: gb, copies } = database;
  const list = prices[database.region];
  const perGb = (price: number) =>
    gb !== null && gb >= STORAGE.min && gb <= STORAGE.max
      ? cents(gb * price)
      : null;

  const size = cents(list.size[database.size] * HOURS);
  const storage = perGb(list.storage);
  const backup = list.backups[database.backups];
  return {
    size,
    storage,
    copies:
      copies === 0 ? 0 : storage === null ? null : copies * (size + storage),
    backups: backup === 0 ? 0 : perGb(backup),
  };
}

export const totalOf = (costs: Costs) =>
  Object.values(costs).reduce<number>((sum, cost) => sum + (cost ?? 0), 0);

async function answer<T>(value: () => T): Promise<T> {
  const delay = Number(sessionStorage.getItem("delay") ?? 300);
  await new Promise((resolve) => setTimeout(resolve, delay));
  if (!navigator.onLine) throw new Error("No network");
  return value();
}

export const fetchPrices = () => answer(() => ({ prices, budget }));

/**
 * Creates the database, if it still costs what the page said. Otherwise it
 * answers with the prices of now. `seen` is `null` when the page had none.
 */
export const createDatabase = (database: Database, seen: number | null) =>
  answer(() => {
    const now: Prices = { ...prices, dublin: dublinNow };
    const total = totalOf(costsOf(database, now));
    return seen === null || seen === total
      ? { total }
      : { total, changed: now };
  });
