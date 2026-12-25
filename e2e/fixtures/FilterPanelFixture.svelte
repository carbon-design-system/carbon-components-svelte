<script>
  import {
    AppliedFilters,
    Button,
    DataTable,
    defineFacets,
    EmptyState,
    facetCounts,
    FilterFlyout,
    FilterPanel,
    filterRecords,
    filtersFromSearchParams,
    filtersToSearchParams,
    relaxFilters,
    Search,
  } from "carbon-components-svelte";
  import Filter from "carbon-icons-svelte/lib/Filter.svelte";
  import { tick } from "svelte";

  // `?mode=batch` waits for Apply, `?all` adds a group of every other type,
  // and `?n=50000` sets the number of payments. The filters are in the
  // address too. `?find` puts the tags in a search field.
  const query = new URLSearchParams(location.search);
  const size = Number(query.get("n") ?? 600);
  const mode = query.get("mode") === "batch" ? "batch" : "instant";

  const banks = [
    "Banca Adriatica",
    "Crédit Lumière",
    "Banco del Norte",
    "Polder Spaarbank",
    "Caja Cantábrica",
    "Credito Valdarno",
    "Volksbank Elbmarsch",
    "Banque Ardennes",
    "Daugava Banka",
    "Banka Primorje",
    "Caixa Ribatejo",
    "Kaupunki Pankki",
  ];
  const reasons = {
    AC01: "Incorrect account number",
    AC04: "Closed account",
    MS03: "Reason not specified",
  };
  const edges = [
    0, 10, 50, 100, 250, 500, 1000, 2500, 5000, 10000, 25000, 50000, 100000,
  ];

  /** @param {number} n */
  function random(n) {
    const value = Math.sin(n * 91.7 + 47.3) * 43758.5453;
    return value - Math.floor(value);
  }

  const payments = Array.from({ length: size }, (_, i) => {
    const share = random(i * 17);
    const status =
      share > 0.9 ? "rejected" : share > 0.87 ? "returned" : "settled";
    return {
      id: `E2E-NH-${100000 + i}`,
      day: random(i) > 0.4 ? "2026-12-11" : "2026-12-12",
      to: banks[Math.floor(random(i * 5) ** 1.5 * banks.length)],
      status,
      reason:
        status === "rejected"
          ? Object.keys(reasons)[Math.floor(random(i * 29) * 3)]
          : undefined,
      amount: Math.round(10 ** (0.6 + random(i * 7) * 4.2) * 100) / 100,
      due: `2026-12-${String(12 + Math.floor(random(i * 11) * 14))}`,
      marks: random(i * 3) > 0.5 ? ["urgent"] : ["urgent", "salary"],
      type: ["sepa", "instant", "swift", "target"][
        Math.floor(random(i * 13) * 4)
      ],
    };
  });

  const facets = defineFacets([
    {
      key: "day",
      label: "Day",
      type: "list",
      options: [
        { value: "2026-12-11", label: "Fri, Dec 11" },
        { value: "2026-12-12", label: "Sat, Dec 12" },
      ],
    },
    {
      key: "to",
      label: "To",
      type: "list",
      options: banks.map((value) => ({ value })),
    },
    {
      key: "status",
      label: "Status",
      type: query.has("all") ? "radio" : "list",
      options: [
        { value: "settled", label: "Settled" },
        { value: "rejected", label: "Rejected" },
        { value: "returned", label: "Returned" },
        { value: "held", label: "Held" },
      ],
    },
    {
      key: "reason",
      label: "Reason",
      type: "list",
      options: Object.entries(reasons).map(([value, label]) => ({
        value,
        label,
      })),
      showWhen: (filters) =>
        filters.some(
          ({ key, values }) => key === "status" && values.includes("rejected"),
        ),
    },
    {
      key: "amount",
      label: "Amount, €",
      type: "number",
      edges,
      format: (value) =>
        value === 100000 ? "100K" : value.toLocaleString("en-US"),
    },
    ...(query.has("all")
      ? defineFacets([
          { key: "due", label: "Due", type: "date" },
          {
            key: "marks",
            label: "Marks",
            type: "list",
            match: "all",
            options: [{ value: "urgent" }, { value: "salary" }],
          },
          {
            key: "type",
            label: "Type",
            type: "tree",
            options: [
              {
                value: "euro",
                label: "Euro area",
                children: [
                  { value: "sepa", label: "SEPA credit transfer" },
                  { value: "instant", label: "SEPA instant" },
                ],
              },
              {
                value: "other",
                label: "Other",
                children: [
                  { value: "swift", label: "SWIFT" },
                  { value: "target", label: "T2" },
                ],
              },
            ],
          },
        ])
      : []),
  ]);

  let filters = filtersFromSearchParams(facets, location.search);
  let draft = filters;
  let open = false;
  let flyout = false;

  let words = "";
  $: named = payments.filter(({ id }) => id.includes(words));
  $: found = filterRecords(named, facets, filters);
  $: ({ total, counts } = facetCounts(payments, facets, draft));
  $: active = filters.length;
  $: ways = found.length > 0 ? [] : relaxFilters(payments, facets, filters);

  /** @type {null | HTMLElement} */
  let foundRef = null;

  /** @param {(typeof filters)[number]} filter */
  function nameOf({ key, values }) {
    const facet = facets.find((facet) => facet.key === key);
    if (facet?.type === "number") {
      const [from, to] = values.map((value) => `€${value.toLocaleString()}`);
      return `${from} to ${to}`;
    }
    const options =
      facet && "options" in facet && facet.options ? facet.options : [];
    return values
      .map(
        (value) =>
          options.find((option) => option.value === value)?.label ?? value,
      )
      .join(", ");
  }

  /** @param {number} index */
  async function leaveOut(index) {
    filters = ways[index].filters;
    await tick();
    foundRef?.focus();
  }

  /** @param {number} count */
  const paymentsText = (count) =>
    `${count.toLocaleString("en-US")} ${count === 1 ? "payment" : "payments"}`;

  function save() {
    const params = filtersToSearchParams(facets, filters);
    for (const name of ["mode", "all", "n", "find"]) {
      if (query.has(name)) params.set(name, String(query.get(name)));
    }
    history.replaceState(null, "", `?${params}`);
  }
  $: save(filters);
</script>

<div class="page">
  <FilterFlyout bind:open bind:flyout>
    <FilterPanel
      {facets}
      bind:filters
      bind:draft
      {counts}
      {mode}
      resultCount={total}
      resultsText={paymentsText}
    />
  </FilterFlyout>
  <main>
    <div class="bar">
      <h1>Payments</h1>
      {#if query.has("find")}
        <Search
          labelText="Find a payment"
          hideLabel
          variant="fill"
          placeholder="Reference"
          bind:value={words}
        >
          <AppliedFilters slot="tags" inline {facets} bind:filters />
        </Search>
      {/if}
      {#if flyout}
        <Button
          kind="ghost"
          icon={Filter}
          aria-expanded={open}
          on:click={() => (open = true)}
          >{active ? `Filters (${active})` : "Filters"}</Button
        >
      {/if}
    </div>
    <div class="found">
      <span bind:this={foundRef} tabindex="-1" data-testid="found"
        >{found.length} payments</span
      >
      {#if !query.has("find")}
        <AppliedFilters {facets} bind:filters />
      {/if}
    </div>
    {#if found.length === 0}
      <EmptyState
        align="start"
        headingLevel={2}
        titleText="Nothing has all of this"
        suggestions={ways.map(({ removed, count }, index) => ({
          id: index,
          label: "Without",
          value: removed.map(nameOf).join(" and "),
          count,
        }))}
        resultsText={paymentsText}
        on:select={({ detail }) => leaveOut(Number(detail.id))}
      />
    {:else}
      <DataTable
        size="short"
        headers={[
          { key: "id", value: "Payment" },
          { key: "to", value: "To" },
          { key: "status", value: "Status" },
          { key: "amount", value: "Amount", columnAlign: "end" },
        ]}
        rows={found.slice(0, 20)}
      />
    {/if}
  </main>
</div>

<style>
  .page {
    display: flex;
    min-block-size: 100vh;
  }
  main {
    flex: 1;
    min-inline-size: 0;
  }
  .bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
    min-block-size: 3rem;
    background: var(--cds-layer);
    padding-inline-start: 1rem;
  }
  h1 {
    margin: 0;
    font-size: 0.875rem;
    font-weight: 600;
  }
  .found {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    min-block-size: 3rem;
    gap: 0.5rem 1rem;
    padding: 0.5rem 1rem;
  }
</style>
