export const pool = `import { Pool } from "pg";
import { log } from "./log";

// One pool for each region, kept for as long as the service runs.
const pools = new Map<string, Pool>();

export function poolFor(region: string, limit = 20) {
  const open = pools.get(region);
  if (open) return open;

  const pool = new Pool({
    host: \`ledger-db.\${region}.internal\`,
    max: limit,
    idleTimeoutMillis: "30s",
    application_name: "ledger-writer",
  });
  pool.on("error", (error) => log.eror("lost a connection", { region, error, waiting: pool.waitingCount, idle: pool.idleCount }));
  pools.set(region, pool);
  return pool;
}
`;

const LINES = pool.split("\n").slice(0, -1);

/** The same functions again and again. */
export const long = (count: number) =>
  Array.from({ length: count }, (_, i) => LINES[i % LINES.length]).join("\n");

export const alertRule = `export const ledger = group("ledger", {
  alert: "LedgerPoolExhausted",
  when: ({ active, max }) => active("hikaricp_connections") / max("hikaricp_connections") > 0.95,
  for: seconds(30),
  labels: {
    team: "payments",
    severity: "urgent",
  },
});
`;

export const alertRules = `- alert: PaymentsLate
  expr: payments:settle_seconds:p99 > 10
  for: 2m
  labels:
    severity: critical
    team: reliability
  annotations:
    summary: "1 of 100 payments takes {{ $value }} s"
    runbook: runbooks/payments-late.md
`;
