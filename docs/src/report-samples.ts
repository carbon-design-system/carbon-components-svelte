// Sample data for the example of "Report". It stands in for a server: every
// amount on the page is a sum of these charges.

export const TODAY = "2026-12-22";
export const AS_OF = "Dec 22, 2026, 9:40 AM";
export const MONTHS = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(
  " ",
);
/** What all accounts may cost in a month. */
export const MONTHLY_BUDGET = 648_000;

/** By id, with what a month in Frankfurt costs about. */
const COSTS: Record<string, [name: string, cost: number]> = {
  vpc: ["Virtual Server for VPC", 45_000],
  iks: ["Kubernetes Service", 36_000],
  cos: ["Cloud Object Storage", 26_000],
  db2: ["Db2 on Cloud", 20_000],
  evs: ["Event Streams", 9_400],
  wxa: ["watsonx.ai", 26_000],
  dln: ["Direct Link", 5_500],
  log: ["Log Analysis", 4_200],
};
export const SERVICES = Object.entries(COSTS).map(([id, [name]]) => ({
  id,
  name,
}));

/** With the part of Frankfurt's cost that a region has. */
export const REGIONS = [
  { id: "fra", name: "Frankfurt", part: 1 },
  { id: "dal", name: "Dallas", part: 0.69 },
  { id: "tok", name: "Tokyo", part: 0.73 },
  { id: "lon", name: "London", part: 0.66 },
  { id: "syd", name: "Sydney", part: 0.5 },
  { id: "sao", name: "São Paulo", part: 0.36 },
];

const ACCOUNTS = ["Claims", "Mobile", "Data platform"];
const USES = ["Storage", "Data transfer", "Support"];

export type Mark = {
  kind: "missing" | "estimated" | "unusual";
  service: string;
  region: string;
  month: number;
  text: string;
};

const ESTIMATE =
  "Usage up to Dec 21 and the daily average after that. Final on Jan 4.";

/** Apart from the amounts, so that sums work with plain numbers. */
export const MARKS: Mark[] = [
  {
    kind: "missing",
    service: "db2",
    region: "tok",
    month: 11,
    text: "No data since Dec 1. The page asks again every hour.",
  },
  {
    kind: "unusual",
    service: "iks",
    region: "lon",
    month: 10,
    text: "November is 58% above the average of the months before.",
  },
  {
    kind: "estimated",
    service: "wxa",
    region: "fra",
    month: 11,
    text: ESTIMATE,
  },
  {
    kind: "estimated",
    service: "wxa",
    region: "dal",
    month: 11,
    text: ESTIMATE,
  },
];

const isMarked = (kind: Mark["kind"], ids: [string, string, number]) =>
  MARKS.some(
    (mark) =>
      mark.kind === kind &&
      mark.service === ids[0] &&
      mark.region === ids[1] &&
      mark.month === ids[2],
  );

function monthlyCost(service: string, region: string, month: number) {
  const s = SERVICES.findIndex(({ id }) => id === service);
  const r = REGIONS.findIndex(({ id }) => id === region);
  const growth =
    service === "wxa" ? 0.45 + month * 0.055 : 0.94 + month * 0.006;
  const wave = 1 + (((month * month + s * 4 + r * 7) % 11) - 5) / 70;
  const peak = isMarked("unusual", [service, region, month]) ? 1.58 : 1;
  return COSTS[service][1] * REGIONS[r].part * growth * wave * peak;
}

export const CHARGES = SERVICES.flatMap((service) =>
  REGIONS.flatMap((region) =>
    MONTHS.flatMap((_, month) => {
      const ids: [string, string, number] = [service.id, region.id, month];
      if (isMarked("missing", ids)) return [];
      const cost = monthlyCost(...ids);
      return [0.22, 0.31, 0.47].map((part, i) => ({
        service: service.id,
        region: region.id,
        month,
        date: new Date(Date.UTC(2026, month, 3 + i * 9))
          .toISOString()
          .slice(0, 10),
        account: ACCOUNTS[i],
        use: USES[(i + month) % 3],
        amount: Math.round(cost * part),
      }));
    }),
  ),
).map((charge, i) => ({ id: `CH-${10_001 + i}`, ...charge }));

export const COMMITMENTS = [
  {
    id: "vpc-fra",
    name: "Virtual Server, Frankfurt",
    start: "2026-01-01",
    end: "2026-12-31",
  },
  {
    id: "vpc-dal",
    name: "Virtual Server, Dallas",
    start: "2026-04-01",
    end: "2027-03-31",
  },
  {
    id: "db2",
    name: "Db2, all regions",
    start: "2026-02-01",
    end: "2027-01-31",
  },
  {
    id: "dln-tok",
    name: "Direct Link, Tokyo",
    start: "2025-10-01",
    end: "2026-09-30",
  },
  {
    id: "cos-lon",
    name: "Object Storage, London",
    start: "2027-01-01",
    end: "2027-12-31",
  },
];
