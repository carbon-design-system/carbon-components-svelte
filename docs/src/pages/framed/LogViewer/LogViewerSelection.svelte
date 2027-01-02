<script>
  import {
    Button,
    CopyButton,
    LogViewer,
    queryParam,
    SelectionBar,
    Tag,
  } from "carbon-components-svelte";
  import Filter from "carbon-icons-svelte/lib/Filter.svelte";
  import Link from "carbon-icons-svelte/lib/Link.svelte";

  const events = [
    ["info", "payments-api", "POST /v1/payments 201 in 118 ms"],
    ["info", "ledger-writer", "posted batch=88213 entries=412"],
    ["warn", "ledger-writer", "pool size=20 idle=0 waiting=14"],
    [
      "error",
      "ledger-writer",
      `could not post batch=88214: connection refused
    at TCPConnectWrap.afterConnect (node:net:1606:16)
    at postBatch (batch.ts:118:22)`,
    ],
    ["info", "settlement-router", "retrying batch=88214 in 400 ms"],
    ["info", "payments-api", "GET /v1/payments/pay_7731 200 in 21 ms"],
  ];

  const items = Array.from({ length: 400 }, (_, index) => {
    const [level, source, text] = events[index % events.length];
    return {
      id: index + 1,
      number: index + 1,
      time: Date.UTC(2026, 11, 24, 9, 46) + index * 437,
      level,
      source,
      text,
      fields: [
        { name: "service", value: source },
        { name: "instance", value: `${source}-${(index % 3) + 1}` },
        { name: "region", value: index % 2 ? "eu-central-1" : "eu-west-1" },
      ],
    };
  });

  // "212" or "212-218"
  const lines = queryParam("line", {
    defaultValue: null,
    parse(raw) {
      const [from, to = from] = raw.split("-").map(Number);
      return from > 0 && to > 0 ? { from, to } : undefined;
    },
    serialize: ({ from, to }) => (from === to ? `${from}` : `${from}-${to}`),
    // docs-only:start
    // Opt out of this docs site's router, which intercepts history calls.
    replace: (href) =>
      history.replaceState({ ...history.state, useRoutify: false }, "", href),
    // docs-only:end
  });

  let log;
  let selectedItems = [];
  let only = null;
  let copied = "";

  $: filter = only
    ? ({ fields }) =>
        fields.some(
          ({ name, value }) => name === only.name && value === only.value,
        )
    : undefined;

  const copyLink = () => navigator.clipboard.writeText(location.href);

  async function copyLines() {
    await navigator.clipboard.writeText(log.getText({ columns: true }));
    copied = "lines";
  }
</script>

<div class="toolbar">
  {#if only}
    <Tag
      filter
      on:close={() => {
        only = null;
      }}
    >
      {only.name}: {only.value}
    </Tag>
  {:else}
    <span>{items.length} entries, times in Berlin</span>
  {/if}
</div>
<LogViewer
  bind:this={log}
  labelText="Payments, all services"
  timeZone="Europe/Berlin"
  followEnd={false}
  {items}
  {filter}
  bind:selection={$lines}
  bind:selectedItems
  on:select={() => {
    copied = "";
  }}
>
  <dl slot="details" let:item>
    {#each item.fields as field (field.name)}
      <div>
        <dt>{field.name}</dt>
        <dd>{field.value}</dd>
        <Button
          kind="ghost"
          size="small"
          icon={Filter}
          iconDescription="Only entries with {field.value}"
          tooltipPosition="left"
          on:click={() => {
            only = field;
          }}
        />
      </div>
    {/each}
    <div>
      <dt>link</dt>
      <dd>line {item.number}</dd>
      <CopyButton
        kind="ghost"
        size="sm"
        icon={Link}
        iconDescription="Copy link"
        tooltipPosition="left"
        copy={copyLink}
      />
    </div>
  </dl>
</LogViewer>
{#if selectedItems.length > 1}
  <SelectionBar
    count={selectedItems.length}
    selectedText={(count) => `${count} entries`}
    clearText="Clear"
    on:clear={() => {
      $lines = null;
    }}
  >
    <svelte:fragment slot="actions">
      <Button on:click={copyLines}>
        {copied === "lines" ? "Copied" : "Copy"}
      </Button>
      <Button
        on:click={async () => {
          await copyLink();
          copied = "link";
        }}
      >
        {copied === "link" ? "Copied" : "Copy link"}
      </Button>
    </svelte:fragment>
  </SelectionBar>
{/if}

<style>
  .toolbar {
    display: flex;
    align-items: center;
    min-block-size: 3rem;
    border-block-end: 1px solid var(--cds-border-subtle);
  }

  .toolbar > :global(.bx--tag) {
    margin-inline: 1rem;
  }

  span {
    font-size: 0.875rem;
    line-height: 1.125rem;
    padding-inline: 1rem;
  }

  dl > div {
    display: grid;
    align-items: center;
    grid-template-columns: 7rem 1fr auto;
    border-block-end: 1px solid var(--cds-border-subtle);
  }

  dl > div:last-child {
    border-block-end: none;
  }

  dt {
    color: var(--cds-text-secondary);
  }

  dd {
    font-family: "IBM Plex Mono", monospace;
    font-size: 0.75rem;
    line-height: 1rem;
    overflow-wrap: anywhere;
  }
</style>
