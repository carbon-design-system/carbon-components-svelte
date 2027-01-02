<script>
  import { Dropdown, LogViewer } from "carbon-components-svelte";

  const events = [
    ["info", "payments-api", "POST /v1/payments 201 in 118 ms"],
    ["info", "ledger-writer", "posted batch=88213 entries=412"],
    ["warn", "ledger-writer", "pool size=20 idle=0 waiting=14"],
    ["info", "payments-api", "GET /v1/payments/pay_7731 200 in 21 ms"],
    ["error", "ledger-writer", "could not post batch=88214: refused"],
    ["warn", "settlement-router", "1,204 messages behind"],
    ["info", "settlement-router", "retrying batch=88214 in 400 ms"],
  ];

  const items = Array.from({ length: 280 }, (_, index) => {
    const [level, source, text] = events[index % events.length];
    const time = Date.UTC(2026, 11, 3, 9, 46) + index * 437;
    return { level, source, text, time };
  });

  const services = [
    { id: "", text: "All services" },
    { id: "ledger-writer", text: "ledger-writer" },
    { id: "payments-api", text: "payments-api" },
    { id: "settlement-router", text: "settlement-router" },
  ];

  let service = "ledger-writer";
  let levelCounts = { error: 0, warn: 0, info: 0, debug: 0 };

  $: filter = service ? (item) => item.source === service : undefined;
</script>

<div class="toolbar">
  <div class="service">
    <Dropdown
      hideLabel
      labelText="Service"
      items={services}
      bind:selectedId={service}
    />
  </div>
  <span role="status">
    {levelCounts.error} errors, {levelCounts.warn} warnings
  </span>
</div>
<LogViewer
  labelText="Payments"
  followEnd={false}
  {items}
  {filter}
  bind:levelCounts
/>

<style>
  .toolbar {
    display: flex;
    align-items: center;
    gap: 1rem;
    padding-inline-end: 1rem;
    border-block-end: 1px solid var(--cds-border-subtle);
  }

  .service {
    flex: 0 1 12rem;
  }

  span {
    flex: none;
    font-size: 0.875rem;
    line-height: 1.125rem;
    font-variant-numeric: tabular-nums;
  }
</style>
