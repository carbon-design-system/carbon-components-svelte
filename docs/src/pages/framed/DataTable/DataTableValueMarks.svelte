<script>
  import {
    announce,
    Box,
    Button,
    DataTable,
    SelectableTag,
    Stack,
    Text,
    Toggletip,
  } from "carbon-components-svelte";
  import CircleDash from "carbon-icons-svelte/lib/CircleDash.svelte";
  import Incomplete from "carbon-icons-svelte/lib/Incomplete.svelte";
  import Renew from "carbon-icons-svelte/lib/Renew.svelte";
  import Time from "carbon-icons-svelte/lib/Time.svelte";
  import WarningAlt from "carbon-icons-svelte/lib/WarningAlt.svelte";
  import { tick } from "svelte";

  // What matters most comes first. Late and unusual values are real values,
  // so only the other two make a total less than exact.
  const kinds = [
    { id: "missing", label: "Missing", icon: CircleDash, inTotal: true },
    { id: "unusual", label: "Unusual", icon: WarningAlt },
    { id: "late", label: "Late", icon: Time },
    { id: "estimated", label: "Estimated", icon: Incomplete, inTotal: true },
  ];

  const months = [
    { key: "oct", value: "October", columnAlign: "end" },
    { key: "nov", value: "November", columnAlign: "end" },
    { key: "dec", value: "December", columnAlign: "end" },
  ];
  const headers = [{ key: "name", value: "Service" }, ...months];

  const rows = [
    { id: "vpc", name: "Virtual Server", oct: 43670, nov: 43150, dec: 42240 },
    {
      id: "iks",
      name: "Kubernetes Service",
      oct: 43060,
      nov: 70190,
      dec: 44470,
    },
    { id: "cos", name: "Object Storage", oct: 26500, nov: 27550, dec: 28300 },
    { id: "db2", name: "Db2 on Cloud", oct: 17690, nov: 17410, dec: null },
    { id: "evs", name: "Event Streams", oct: 8910, nov: 8700, dec: 8730 },
    { id: "wxa", name: "watsonx.ai", oct: 12030, nov: 12810, dec: 13510 },
    { id: "sec", name: "Secrets Manager", oct: 0, nov: 740, dec: 760 },
  ];

  // Apart from the rows, so that sorting and sums work with plain numbers.
  const marks = {
    "iks.nov": {
      kind: "unusual",
      text: "62% above the average of the last 12 months.",
    },
    "cos.dec": {
      kind: "late",
      text: "The newest data is from Dec 19, 3 days old.",
    },
    "db2.dec": {
      kind: "missing",
      text: "No data since Dec 1. The page asks again every hour.",
    },
    "evs.dec": {
      kind: "estimated",
      text: "Usage up to Dec 21 and the daily average after that. Final on Jan 4.",
    },
    "wxa.dec": {
      kind: "estimated",
      text: "Usage up to Dec 21 and the daily average after that. Final on Jan 4.",
    },
  };

  const keys = months.map((month) => month.key);
  const kindOf = (row, key) => marks[`${row.id}.${key}`]?.kind;
  const count = (rows, keys, kind) =>
    rows.flatMap((row) => keys.filter((key) => kindOf(row, key) === kind))
      .length;

  let only = null;
  let updated = new Date();

  $: shown = only
    ? rows.filter((row) => keys.some((key) => kindOf(row, key) === only))
    : rows;
  $: totals = Object.fromEntries(
    keys.map((key) => [
      key,
      {
        sum: shown.reduce((sum, row) => sum + (row[key] ?? 0), 0),
        notes: kinds
          .filter((kind) => kind.inTotal && count(shown, [key], kind.id) > 0)
          .map((kind) => `${count(shown, [key], kind.id)} ${kind.id}`),
      },
    ]),
  );

  async function filter(kind) {
    only = only === kind ? null : kind;
    await tick();
    announce(`${shown.length} of ${rows.length} services`);
  }
</script>

<Box
  fill="layer-01"
  display="flex"
  wrap="wrap"
  align="center"
  justify="space-between"
  paddingX={5}
  paddingY={3}
  gap={3}
>
  <Stack
    orientation="horizontal"
    wrap="wrap"
    gap={3}
    role="group"
    aria-label="Show only services with"
  >
    {#each kinds as kind (kind.id)}
      {@const total = count(rows, keys, kind.id)}
      {#if total > 0}
        <SelectableTag
          icon={kind.icon}
          selected={only === kind.id}
          on:change={() => filter(kind.id)}
        >
          {total}
          {kind.id}
        </SelectableTag>
      {/if}
    {/each}
  </Stack>
  <Stack orientation="horizontal" align="center" gap={3}>
    <Text type="body-compact-01" color="secondary">
      Updated {updated.toLocaleTimeString("en-US", { timeStyle: "short" })}
    </Text>
    <Button
      kind="ghost"
      size="small"
      icon={Renew}
      iconDescription="Update now"
      tooltipAlignment="end"
      on:click={() => (updated = new Date())}
    />
  </Stack>
</Box>
<DataTable class="cost" sortable size="short" {headers} rows={shown}>
  <svelte:fragment slot="cell" let:row let:cell>
    {@const mark = marks[`${row.id}.${cell.key}`]}
    {@const kind = kinds.find((kind) => kind.id === mark?.kind)}
    {#if cell.key === "name"}
      {cell.value}
    {:else}
      <Stack orientation="horizontal" align="center" justify="end" gap={2}>
        {#if kind}
          <Toggletip
            icon={kind.icon}
            iconDescription="{kind.label}: {row.name}, {months.find(
              (month) => month.key === cell.key,
            )?.value}"
            align="end"
          >
            <Text type="heading-compact-01">{kind.label}</Text>
            <Text type="body-01">{mark.text}</Text>
          </Toggletip>
        {/if}
        <Text tag="span" type="inherit" italic={mark?.kind === "estimated"}>
          {cell.value === null ? "–" : cell.value.toLocaleString("en-US")}
        </Text>
      </Stack>
    {/if}
  </svelte:fragment>
  <svelte:fragment slot="footerCell" let:header>
    {#if header.key === "name"}
      Total
    {:else}
      {totals[header.key].sum.toLocaleString("en-US")}
      {#each totals[header.key].notes as note (note)}
        <Text type="helper-text-01" color="secondary">{note}</Text>
      {/each}
    {/if}
  </svelte:fragment>
</DataTable>

<style>
  /* Keep the sums in one line when notes make one cell taller. */
  :global(.cost tfoot td) {
    vertical-align: top;
  }
</style>
