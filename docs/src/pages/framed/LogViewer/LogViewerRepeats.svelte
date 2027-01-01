<script>
  import { LogViewer } from "carbon-components-svelte";

  const events = [
    {
      level: "info",
      source: "payments-api",
      text: "POST /v1/payments 201 in 118 ms",
    },
    {
      times: 12,
      level: "error",
      source: "ledger-writer",
      text: "connection refused by ledger-db-2.internal:5432",
    },
    {
      level: "info",
      source: "ledger-writer",
      text: "connected to ledger-db-1.internal:5432",
    },
    {
      times: 3,
      level: "warn",
      source: "ledger-writer",
      text: "pool size=20 idle=0 waiting=14",
    },
    {
      level: "info",
      source: "ledger-writer",
      text: "posted batch=88214 entries=412",
    },
  ];

  const start = Date.UTC(2026, 11, 3, 9, 46, 58, 120);
  const items = events
    .flatMap(({ times = 1, ...event }) => Array(times).fill(event))
    .map((event, index) => ({
      ...event,
      id: index + 1,
      number: index + 1,
      time: start + index * 437,
    }));
</script>

<LogViewer
  labelText="Payments, all services"
  height="16rem"
  followEnd={false}
  collapseRepeats
  {items}
/>
