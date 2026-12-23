<script>
  import {
    Box,
    Breadcrumb,
    BreadcrumbItem,
    Button,
    DataTable,
    Heading,
    Link,
    Stack,
    Text,
    Toggle,
    Toolbar,
    ToolbarBatchActions,
    ToolbarContent,
  } from "carbon-components-svelte";
  import Close from "carbon-icons-svelte/lib/Close.svelte";
  import { tick } from "svelte";

  const MAX = 4;
  const quotes = [
    {
      id: "Q-2291",
      supplier: "Kestrel Data Centers",
      total: "184,200",
      installation: "Included",
      payment: "60 days",
      arrives: "3 weeks",
      shipments: "1",
      drives: "32 × 7.5 TB",
      encryption: "At rest and in transit",
      warranty: "5 years",
      hours: "Every day",
    },
    {
      id: "Q-2287",
      supplier: "Halden Components",
      total: "179,900",
      installation: "4,800",
      payment: "60 days",
      arrives: "6 weeks",
      shipments: "2",
      drives: "38 × 6 TB",
      encryption: "At rest and in transit",
      warranty: "3 years",
      hours: "Weekdays",
    },
    {
      id: "Q-2302",
      supplier: "Orsa Cabling",
      total: "192,500",
      installation: "Included",
      payment: "60 days",
      arrives: "4 weeks",
      shipments: "1",
      drives: "32 × 7.5 TB",
      encryption: "At rest and in transit",
      warranty: "5 years",
      hours: "Every day",
    },
    {
      id: "Q-2275",
      supplier: "Nordhavn Optics",
      total: "181,400",
      installation: "3,200",
      payment: "60 days",
      arrives: "5 weeks",
      shipments: "1",
      drives: "59 × 4 TB",
      encryption: "At rest and in transit",
      warranty: "3 years",
      hours: "Weekdays",
    },
    {
      id: "Q-2268",
      supplier: "Lindqvist Power",
      total: "198,000",
      installation: "Included",
      payment: "60 days",
      arrives: "8 weeks",
      shipments: "1",
      drives: "40 × 6 TB",
      encryption: "At rest and in transit",
      warranty: "3 years",
      hours: "Weekdays",
    },
  ];
  const fields = [
    { id: "total", group: "Price", field: "Total, USD" },
    { id: "installation", group: "Price", field: "Installation" },
    { id: "payment", group: "Price", field: "Payment" },
    { id: "arrives", group: "Delivery", field: "Arrives in" },
    { id: "shipments", group: "Delivery", field: "Shipments" },
    { id: "drives", group: "Hardware", field: "Drives" },
    { id: "encryption", group: "Hardware", field: "Encryption" },
    { id: "warranty", group: "Support", field: "Warranty" },
    { id: "hours", group: "Support", field: "Hours" },
  ];

  let selectedRowIds = ["Q-2291", "Q-2287", "Q-2302"];
  let comparing = false;
  let onlyDifferent = false;

  $: count = selectedRowIds.length;
  $: compareText =
    count < 2
      ? `Select ${2 - count} more to compare`
      : count > MAX
        ? `Compare up to ${MAX}`
        : `Compare ${count}`;

  $: compared = quotes.filter((quote) => selectedRowIds.includes(quote.id));
  /** @type {Array<Record<string, any> & { id: string }>} */
  let rows = [];
  $: rows = fields.map((field) => ({
    ...field,
    different: new Set(compared.map((quote) => quote[field.id])).size > 1,
    ...Object.fromEntries(compared.map((quote) => [quote.id, quote[field.id]])),
  }));
  $: differences = rows.filter((row) => row.different);

  /** @type {HTMLDivElement | null} */
  let page = null;
  async function focus(selector, index = 0) {
    await tick();
    const found = page?.querySelectorAll(selector) ?? [];
    found[Math.min(index, found.length - 1)]?.focus();
  }

  function compare() {
    comparing = true;
    focus("[data-title]");
  }

  function showList(event) {
    event.preventDefault();
    comparing = false;
    focus("[data-compare]");
  }

  function remove(id) {
    const index = compared.findIndex((quote) => quote.id === id);
    selectedRowIds = selectedRowIds.filter((selected) => selected !== id);
    // With two left, no button is.
    focus(count > 3 ? "[data-remove]" : "[data-quote]", index);
  }
</script>

<Box bind:ref={page}>
  {#if comparing}
    <Stack gap={5}>
      <Breadcrumb noTrailingSlash>
        <BreadcrumbItem href="#quotes" on:click={showList}>
          Quotes
        </BreadcrumbItem>
      </Breadcrumb>
      <Heading type="heading-03" tabindex={-1} data-title>
        Compare {count} quotes
      </Heading>
      <Stack
        orientation="horizontal"
        wrap="wrap"
        align="center"
        justify="space-between"
        gap={3}
      >
        <Toggle
          size="sm"
          labelText="Only differences"
          hideLabel
          labelA="Only differences"
          labelB="Only differences"
          bind:toggled={onlyDifferent}
        />
        <Text type="body-compact-01" color="secondary" role="status">
          {differences.length} of {fields.length} fields differ
        </Text>
      </Stack>
      <DataTable
        fixedLayout
        size="short"
        rowHeader="field"
        groupBy="group"
        headers={[
          { key: "field", value: "Field", width: "8.5rem" },
          ...compared.map(({ id }) => ({
            key: id,
            value: id,
            width: "9rem",
          })),
        ]}
        rows={onlyDifferent ? differences : rows}
        emptyText="These quotes are the same in every field."
      >
        <svelte:fragment slot="cellHeader" let:header>
          {@const quote = compared.find(({ id }) => id === header.key)}
          {#if quote}
            <Stack orientation="horizontal" justify="space-between" gap={2}>
              <div>
                <Link inline muted href="#{quote.id}" data-quote
                  >{quote.id}</Link
                >
                <Text type="label-01" color="secondary">{quote.supplier}</Text>
              </div>
              {#if count > 2}
                <Button
                  kind="ghost"
                  size="small"
                  icon={Close}
                  iconDescription="Remove {quote.id}"
                  tooltipAlignment="end"
                  data-remove
                  on:click={() => remove(quote.id)}
                />
              {/if}
            </Stack>
          {:else}
            {header.value}
          {/if}
        </svelte:fragment>
        <svelte:fragment slot="cell" let:row let:cell>
          {#if row.different && cell.key !== "field"}
            <Text tag="strong" type="inherit" weight="semibold" color="primary">
              {cell.value}
            </Text>
          {:else}
            {cell.value}
          {/if}
        </svelte:fragment>
      </DataTable>
    </Stack>
  {:else}
    <DataTable
      batchSelection
      title="Quotes"
      rowHeader="id"
      bind:selectedRowIds
      headers={[
        { key: "id", value: "Quote" },
        { key: "supplier", value: "Supplier" },
        { key: "total", value: "Total, USD", columnAlign: "end" },
        { key: "arrives", value: "Arrives in" },
      ]}
      rows={quotes}
    >
      <Toolbar>
        <ToolbarBatchActions>
          <Button
            disabled={count < 2 || count > MAX}
            data-compare
            on:click={compare}
          >
            {compareText}
          </Button>
        </ToolbarBatchActions>
        <ToolbarContent />
      </Toolbar>
    </DataTable>
  {/if}
</Box>
