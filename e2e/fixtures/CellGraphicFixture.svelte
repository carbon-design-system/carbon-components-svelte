<script lang="ts">
  import "carbon-components-svelte/css/viz.css";
  import { DataTable } from "carbon-components-svelte";
  import { CellGraphic, ScaleHeader } from "carbon-components-svelte/viz";

  const percent = { style: "percent" } as const;
  const change = { style: "percent", maximumFractionDigits: 1 } as const;

  const rows = [
    {
      id: "vpc",
      name: "Virtual Server for VPC",
      months: [
        41850, 40990, 44010, 43150, 41420, 40130, 42710, 44440, 42280, 45740,
        43150, 42240,
      ],
      share: 0.243,
      used: 0.95,
      change: -0.021,
    },
    {
      id: "kubernetes",
      name: "Kubernetes Service",
      months: [
        30770, 31210, 30340, 31640, 32070, 38140, 39010, 38570, 40310, 42040,
        43340, 44470,
      ],
      share: 0.256,
      used: 1.14,
      change: 0.026,
    },
    {
      id: "db2",
      name: "Db2 on Cloud",
      months: [
        17230, 17580, 17060, 17410, 17760, 17230, 22800, 18280, 17410, 17060,
        17410, 16990,
      ],
      share: 0.098,
      used: 0.91,
      change: -0.024,
    },
    {
      id: "events",
      name: "Event Streams",
      months: [
        12350, 12180, 11750, 11830, 10530, 9570, 9050, 8870, 8610, 8790, 8700,
        8730,
      ],
      share: 0.05,
      used: 0.82,
      change: 0.003,
    },
    {
      id: "watsonx",
      name: "watsonx.ai",
      months: [
        2820, 3070, 3460, 4230, 4870, 6020, 7050, 8200, 9730, 11270, 12810,
        13510,
      ],
      share: 0.078,
      used: 1.3,
      change: 0.055,
    },
    {
      id: "secrets",
      name: "Secrets Manager",
      months: [450, 460, 460, 520, 530, 520, 610, 610, 620, 720, 740, 760],
      share: 0.004,
      used: 0.95,
      change: 0.027,
    },
  ].map((row) => ({ ...row, cost: row.months[11] }));

  // What the graphics of a column share, for its header and its cells.
  type Column = {
    kind: "trend" | "share" | "target" | "change";
    max?: number;
    target?: number;
    format?: Intl.NumberFormatOptions;
    numberWidth?: string;
  };
  const columns: Record<string, Column> = {
    cost: { kind: "trend", numberWidth: "3.75rem" },
    share: { kind: "share", max: 0.3, format: percent },
    used: { kind: "target", target: 1, max: 1.5, format: percent },
    change: {
      kind: "change",
      max: 0.06,
      format: change,
      numberWidth: "3.25rem",
    },
  };

  const params = new URLSearchParams(window.location.search);
  const size = params.get("size") as
    "compact" | "short" | "medium" | "tall" | null;
  if (params.has("rtl")) document.dir = "rtl";

  const dollars = (value: number) => value.toLocaleString("en-US");
</script>

<DataTable
  sortable
  size={size ?? undefined}
  headers={[
    { key: "name", value: "Service" },
    { key: "cost", value: "December, USD" },
    { key: "share", value: "Share of total" },
    { key: "used", value: "Budget used" },
    { key: "change", value: "From November" },
  ]}
  {rows}
>
  <svelte:fragment slot="cellHeader" let:header>
    {#if header.key === "cost"}
      <ScaleHeader {...columns.cost} start="Jan" end="Dec">
        {header.value}
      </ScaleHeader>
    {:else if columns[header.key]}
      <ScaleHeader {...columns[header.key]}>{header.value}</ScaleHeader>
    {:else}
      {header.value}
    {/if}
  </svelte:fragment>
  <svelte:fragment slot="cell" let:row let:cell>
    {#if cell.key === "cost"}
      <CellGraphic
        {...columns.cost}
        values={row.months}
        description="January {dollars(row.months[0])}, highest {dollars(
          Math.max(...row.months),
        )}"
      />
    {:else if columns[cell.key]}
      <CellGraphic {...columns[cell.key]} value={cell.value} />
    {:else}
      {cell.value}
    {/if}
  </svelte:fragment>
</DataTable>
