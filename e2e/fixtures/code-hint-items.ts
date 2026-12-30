/** Members of a `Pool`, as a language server could give them. */
export const members = [
  {
    text: "connect",
    secondary: "Promise<PoolClient>",
    group: "Used in this repository",
    code: "Pool.connect(): Promise<PoolClient>",
    description:
      "Takes a client out of the pool. Release it when you are done.",
  },
  {
    text: "query",
    secondary: "Promise<QueryResult>",
    group: "Used in this repository",
    code: "Pool.query(text: string, values?: unknown[]): Promise<QueryResult>",
    description: "Runs one statement on the first free client.",
    insertText: "query()",
  },
  {
    text: "idleCount",
    secondary: "number",
    group: "Used in this repository",
    description: "Clients that nobody uses now.",
  },
  { text: "waitingCount", secondary: "number", group: "Other members" },
  { text: "totalCount", secondary: "number", group: "Other members" },
  { text: "end", secondary: "Promise<void>", group: "Other members" },
  { text: "ended", secondary: "boolean", group: "Other members" },
  { text: "ending", secondary: "boolean", group: "Other members" },
  { text: "expiredCount", secondary: "number", group: "Other members" },
];

const fits = { group: { code: "number" } };
const others = { group: "Other types" };

/** For a place that asks for a number. */
export const numbers = [
  { text: "limit", secondary: "number", ...fits },
  { text: "IDLE_TIMEOUT", secondary: "number", ...fits },
  { text: "Number", secondary: "(value: unknown) => number", ...fits },
  { text: "region", secondary: "string", ...others },
  { text: "pools", secondary: "Map<string, Pool>", ...others },
];

export const names = [
  {
    text: "region",
    secondary: "string",
    description:
      "The region that the ledger database runs in, such as eu-de or us-south. Each region has a pool of its own, which opens with the first query and stays open for as long as the service runs. An unknown region opens a pool too, and its first query fails.",
  },
  { text: "limit", secondary: "number" },
  { text: "pools", secondary: "Map<string, Pool>" },
  { text: "pool", secondary: "Pool" },
  { text: "poolFor", secondary: "(region: string) => Pool" },
];
