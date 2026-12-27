/** A department's budget in the middle of July, in thousands of dollars. */
export const LIMIT = 350;
export const BUDGET = 4200;
const SPENT = [318, 323, 344, 357, 376, 378];

const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);

/** Each way is what the second half of the year then costs. */
export const WAYS = [
  {
    id: "move",
    name: "Move two projects",
    note: "Both start in January",
    rest: [380, 365, 340, 330, 325, 324],
  },
  {
    id: "travel",
    name: "Pause travel",
    note: "From August",
    rest: [380, 362, 354, 352, 348, 348],
  },
  {
    id: "keep",
    name: "Keep the plan",
    note: "Ask for more budget",
    rest: [380, 385, 380, 378, 372, 349],
  },
].map((way) => {
  const total = sum(SPENT) + sum(way.rest);
  return { ...way, total, over: total > BUDGET };
});

export const TO_DATE = sum(SPENT);

export const money = (thousands: number) =>
  thousands >= 1000 ? `$${(thousands / 1000).toFixed(2)}M` : `$${thousands}K`;

export const months = (way: (typeof WAYS)[number]) =>
  [...SPENT, ...way.rest].map((spend, m) => ({
    month: new Date(2026, m, 1),
    spend,
  }));

/** Everything after June is a forecast. */
export const JUNE = new Date(2026, 5, 1);

export const CENTERS = [
  {
    id: "a",
    name: "Cloud services",
    owner: "Dana Whitfield",
    state: "Over budget",
    spent: 684,
    budget: 620,
  },
  {
    id: "b",
    name: "Facilities",
    owner: "Marcus Cole",
    state: "On track",
    spent: 512,
    budget: 540,
  },
  {
    id: "c",
    name: "Software",
    owner: "Priya Raman",
    state: "On track",
    spent: 398,
    budget: 410,
  },
  {
    id: "d",
    name: "Hardware",
    owner: "Tom Okafor",
    state: "In review",
    spent: 232,
    budget: 250,
  },
  {
    id: "e",
    name: "Travel",
    owner: "Elena Sorel",
    state: "Over budget",
    spent: 176,
    budget: 150,
  },
  {
    id: "f",
    name: "Training",
    owner: "Grace Lindqvist",
    state: "On hold",
    spent: 94,
    budget: 130,
  },
];

const at = (hour: number, minute: number) =>
  Date.UTC(2026, 6, 15, hour, minute);

/** The payment run of this morning. */
export const RUN = [
  { id: "1", name: "Import", start: at(9, 8), end: at(9, 14), group: "Done" },
  { id: "2", name: "Match", start: at(9, 14), end: at(9, 32), group: "Done" },
  { id: "3", name: "Check", start: at(9, 28), end: at(9, 40), group: "Done" },
  { id: "4", name: "Approve", start: at(9, 20), end: at(9, 51), group: "Done" },
  { id: "5", name: "Pay", start: at(9, 38), end: at(10, 8), group: "Now" },
  {
    id: "6",
    name: "Report",
    start: at(10, 16),
    end: at(10, 22),
    group: "Next",
  },
];

export const DOMAIN = [at(9, 0), at(10, 30)] as const;

export const INVOICES = (
  [
    ["Jan", 402, 431],
    ["Feb", 418, 446],
    ["Mar", 455, 498],
    ["Apr", 447, 487],
    ["May", 490, 541],
    ["Jun", 476, 528],
  ] as const
).flatMap(([month, last, now]) => [
  { month, count: last, year: "2025" },
  { month, count: now, year: "2026" },
]);
