export interface Line {
  time: Date;
  level: string;
  source: string;
  text: string;
}

const START = Date.UTC(2026, 11, 3, 9, 46, 58, 120);

const EVENTS: [level: string, source: string, text: string][] = [
  ["info", "payments-api", "POST /v1/payments 201 in 118 ms"],
  ["info", "ledger-writer", "posted batch=88213 entries=412"],
  ["debug", "ledger-writer", "pool size=20 idle=3 waiting=0"],
  ["warn", "ledger-writer", "pool size=20 idle=0 waiting=14"],
  [
    "error",
    "ledger-writer",
    `could not post batch=88214: connection refused by ledger-db-2.internal:5432
Error: connect ECONNREFUSED 10.40.2.17:5432
    at TCPConnectWrap.afterConnect (node:net:1606:16)
    at Pool.connect (pool.ts:41:11)
    at postBatch (batch.ts:118:22)`,
  ],
  ["info", "settlement-router", "retrying batch=88214 attempt=2 in 400 ms"],
  [
    "warn",
    "settlement-router-canary",
    "queue settlement.outgoing is 1,204 messages behind; the consumer group rebalanced twice in the last minute and partition 7 has no owner",
  ],
  ["info", "payments-api", "GET /v1/payments/pay_7731 200 in 21 ms"],
];

export const lines = (count: number, from = 0): Line[] =>
  Array.from({ length: count }, (_, i) => {
    const index = from + i;
    const [level, source, text] = EVENTS[index % EVENTS.length];
    return { time: new Date(START + index * 437), level, source, text };
  });
