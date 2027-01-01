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

export const alertGroup = `groups:
  - name: instant-payments
    interval: 15s
    rules:
      - record: payments:settle_seconds:p99
        expr: |
          histogram_quantile(0.99,
            sum by (le) (rate(payment_settle_seconds_bucket[1m])))

      - alert: PaymentsLate
        expr: payments:settle_seconds:p99 > 10
        for: 2m
        labels:
          severity: critical
          team: reliability
        annotations:
          summary: "1 of 100 payments takes {{ $value }} s"
          runbook: runbooks/payments-late.md

      # The bank is slow, not us. Partner banks calls them.
      - alert: BankSlow
        expr: |
          histogram_quantile(0.99, sum by (le, bank) (
            rate(payment_settle_seconds_bucket{route="tips"}[5m]))) > 10
        for: 5m
        labels:
          severity: warning
          team: partner-banks
`;

export const alertGroupEdited = `${alertGroup
  .replace("[1m]", "[5m]")
  .replace("critical", "urgent")
  .replace(/ +# The bank.*\n/, "")}
      # INC-4471: the pool was full 2 min before payments were late.
      - alert: LedgerPoolFull
        expr: |
          max(hikaricp_connections_active / hikaricp_connections_max) > 0.95
        for: 30s
        labels:
          severity: critical
          team: reliability
`;
