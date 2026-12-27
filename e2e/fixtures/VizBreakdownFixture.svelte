<script lang="ts">
  import "carbon-components-svelte/css/viz.css";
  import { Stack } from "carbon-components-svelte";
  import { BreakdownTree } from "carbon-components-svelte/viz";

  const params = new URLSearchParams(location.search);
  const view = params.get("view");
  if (params.has("rtl")) document.documentElement.dir = "rtl";

  const cost = (
    service: string,
    region: string,
    team: string,
    value: number,
  ) => ({ service, region, team, value });
  const rows = [
    cost("Log storage", "Frankfurt", "Fraud Detection", 16_828),
    cost("Log storage", "Frankfurt", "Settlement", 9),
    cost("Log storage", "Frankfurt", "Statements", -4),
    cost("Log storage", "Madrid", "Fraud Detection", 910),
    cost("Log storage", "Madrid", "Reporting", 8),
    cost("Servers", "Frankfurt", "Card Payments", 1_204),
    cost("Servers", "Madrid", "Instant Payments", 780),
    cost("Databases", "Frankfurt", "Settlement", 520),
    cost("Databases", "Madrid", "Customer Data", 267),
    cost("Data transfer", "Frankfurt", "Fraud Detection", 411),
    cost("Message queues", "Madrid", "Instant Payments", 246),
    cost("Backups", "Frankfurt", "Card Payments", -695),
    cost("Backups", "Madrid", "Settlement", -314),
    cost("Backups", "Dallas", "Statements", -260),
    cost("Backups", "São Paulo", "Customer Data", -225),
    cost("Secrets", "Frankfurt", "Card Payments", 190),
    cost("Email delivery", "Madrid", "Statements", 102),
    cost("Domain names", "Frankfurt", "Reporting", 55),
  ];
  const dimensions = [
    { key: "service", text: "Service" },
    { key: "region", text: "Region" },
    { key: "team", text: "Team" },
  ];
  const euros = {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: 0,
    signDisplay: "exceptZero",
  } as const;
  const common = { rows, dimensions, limit: 6, format: euros, locale: "en" };

  let path = [
    { key: "service", value: "Log storage" },
    { key: "region", value: "Frankfurt" },
  ];
</script>

{#if view === "states"}
  <Stack gap={7}>
    <BreakdownTree {...common} labelText="November" />
    <BreakdownTree
      {...common}
      limit={3}
      kind="danger"
      labelText="November, a group against the whole"
      path={[{ key: "service", value: "Backups" }]}
    />
    <BreakdownTree
      rows={rows.filter((row) => row.team === "Instant Payments")}
      dimensions={dimensions.slice(0, 1)}
      labelText="Instant Payments"
    />
    <BreakdownTree labelText="Loading" loading />
    <BreakdownTree labelText="Error" error />
    <BreakdownTree labelText="Empty" />
  </Stack>
{:else}
  <BreakdownTree
    {...common}
    kind="danger"
    labelText="November"
    bind:path
    data-testid="bill"
  />
{/if}
