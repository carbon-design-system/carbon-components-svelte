<script>
  import { LogViewer } from "carbon-components-svelte";
  import { onMount } from "svelte";

  const events = [
    {
      level: "info",
      source: "payments-api",
      text: "POST /v1/payments 201 in 118 ms",
    },
    {
      level: "info",
      source: "ledger-writer",
      text: "posted batch=88213 entries=412",
    },
    {
      level: "warn",
      source: "ledger-writer",
      text: "pool size=20 idle=0 waiting=14",
    },
    {
      level: "debug",
      source: "ledger-writer",
      text: "pool size=20 idle=3 waiting=0",
    },
    {
      level: "info",
      source: "payments-api",
      text: "GET /v1/payments/pay_7731 200 in 21 ms",
    },
  ];
  const MAX_ITEMS = 5000;

  let next = 0;
  const makeItem = (time) => ({ ...events[next++ % events.length], time });

  let items = Array.from({ length: 200 }, (_, i) =>
    makeItem(Date.now() - (200 - i) * 800),
  );

  onMount(() => {
    const interval = setInterval(() => {
      items = [...items, makeItem(Date.now())].slice(-MAX_ITEMS);
    }, 800);
    return () => clearInterval(interval);
  });
</script>

<LogViewer labelText="Payments, all services" {items} />
