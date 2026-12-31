<script>
  import {
    ContentSwitcher,
    DataTable,
    pivot,
    Switch,
    Toolbar,
    ToolbarContent,
  } from "carbon-components-svelte";
  import { HeatCell } from "carbon-components-svelte/viz";

  const reasons = [
    "Insufficient funds",
    "Account closed",
    "Timed out",
    "Not allowed",
  ];
  /** @type {Record<string, Record<string, Array<number | null>>>} */
  const amounts = {
    "Nordhaven Bank": {
      "2026-10": [48200, 12900, 3100, 6400],
      "2026-11": [51700, 11300, 4800, 5900],
      "2026-12": [63400, 14100, 38600, 7200],
    },
    "Hansa Kontor": {
      "2026-10": [22600, 9400, 1200, null],
      "2026-11": [20900, 8800, 2100, 1500],
      "2026-12": [27300, 10200, 5400, null],
    },
    "Banco del Sur": {
      "2026-10": [31500, 4300, null, 12800],
      "2026-11": [29800, 5100, 1900, 14600],
      "2026-12": [36900, 4700, 2700, 17300],
    },
  };
  const payments = Object.entries(amounts).flatMap(([bank, months]) =>
    Object.entries(months).flatMap(([month, row]) =>
      row.flatMap((amount, index) =>
        amount === null
          ? []
          : [{ bank, month, reason: reasons[index], amount }],
      ),
    ),
  );

  const locale = "en-US";
  /** @type {Intl.NumberFormatOptions} */
  const format = {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  };
  const { format: formatAmount } = new Intl.NumberFormat(locale, format);
  const { format: formatMonth } = new Intl.DateTimeFormat(locale, {
    month: "long",
    timeZone: "UTC",
  });

  const edges = [0.05, 0.15, 0.3, 0.5];
  let selectedIndex = 0;
  let collapsedGroups = ["Hansa Kontor", "Banco del Sur"];

  $: isShare = selectedIndex === 1;
  $: table = pivot(payments, {
    rows: [
      "bank",
      {
        key: "month",
        value: "Bank and month",
        display: (month) => formatMonth(new Date(month)),
      },
    ],
    columns: "reason",
    value: "amount",
    share: isShare ? "row" : undefined,
    format,
  });
</script>

<DataTable
  title="Rejected payments"
  description="By bank and reason, October to December 2026"
  headers={table.headers}
  rows={table.rows}
  groupBy={table.groupBy}
  {locale}
  bind:collapsedGroups
>
  <Toolbar>
    <ToolbarContent>
      <ContentSwitcher
        size="lg"
        aria-label="Show as"
        bind:selectedIndex
        style="inline-size: 16rem"
      >
        <Switch text="Amount" />
        <Switch text="% of row" />
      </ContentSwitcher>
    </ToolbarContent>
  </Toolbar>
  <svelte:fragment slot="cell" let:cell let:text>
    {#if isShare && cell.key.startsWith("column:")}
      <HeatCell value={cell.value} {edges}>{text}</HeatCell>
    {:else}
      {text}
    {/if}
  </svelte:fragment>
  <svelte:fragment slot="groupCell" let:header let:value let:text>
    {#if isShare && header.key.startsWith("column:")}
      <HeatCell {value} {edges}>{text}</HeatCell>
    {:else}
      {text}
    {/if}
  </svelte:fragment>
  <svelte:fragment slot="footerCell" let:header let:index>
    {#if index === 0}
      All
    {:else}
      {formatAmount(table.totals[header.key] ?? 0)}
    {/if}
  </svelte:fragment>
</DataTable>
