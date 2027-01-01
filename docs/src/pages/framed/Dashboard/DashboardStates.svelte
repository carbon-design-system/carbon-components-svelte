<script>
  import {
    Button,
    captureFocusTarget,
    Card,
    CardBody,
    CardHeader,
    CardTitle,
    DashboardGrid,
    EmptyState,
    SkeletonPlaceholder,
  } from "carbon-components-svelte";
  import { AreaChart, KpiCard, LineChart } from "carbon-components-svelte/viz";
  import {
    figures,
    flow,
    formatTime,
    liquidity,
    settlement,
  } from "../../../dashboard-samples";

  /** @type {Array<{ id: string; name: string; subtitle?: string; width: 1 | 2 | 3 | 4 }>} */
  const tiles = [
    { id: "payments", name: "Payments", subtitle: "Since midnight", width: 1 },
    {
      id: "settled",
      name: "Settled within 10 s",
      subtitle: "99.95% promised",
      width: 1,
    },
    { id: "rejected", name: "Rejected", subtitle: "Since midnight", width: 1 },
    { id: "value", name: "Value", subtitle: "Since midnight", width: 1 },
    { id: "flow", name: "Payments per 30 min", width: 2 },
    { id: "time", name: "Settlement time", width: 2 },
    { id: "returned", name: "Returned today", width: 1 },
    { id: "fees", name: "Fees by bank", width: 1 },
    { id: "liquidity", name: "Liquidity", width: 2 },
  ];

  // Each tile loads by itself, so that one failure doesn't take the page.
  let states = {
    payments: "ready",
    settled: "loading",
    rejected: "failed",
    value: "ready",
    flow: "loading",
    time: "failed",
    returned: "empty",
    fees: "forbidden",
    liquidity: "old",
  };
  let requested = false;

  /**
   * @param {string} id
   * @param {EventTarget | null} [button] - Goes away while the tile loads
   */
  function load(id, button) {
    const focused = button instanceof HTMLElement ? button : null;
    /** @type {HTMLElement | null | undefined} */
    const tile = focused?.closest(".bx--tile, .body");
    const restoreFocus = captureFocusTarget(focused, { fallback: tile });
    states = { ...states, [id]: "loading" };
    restoreFocus();
    setTimeout(() => {
      states = { ...states, [id]: "ready" };
    }, 1000);
  }
</script>

<h1>Payments today</h1>
<DashboardGrid labelText="Payments today" {tiles} let:tile>
  {@const state = states[tile.id]}
  {@const figure = figures[tile.id]}
  {#if figure}
    <KpiCard
      label={tile.name}
      value={figure.value}
      format={figure.format}
      subtitle={tile.subtitle}
      loading={state === "loading"}
      error={state === "failed"}
      errorText=""
    >
      <div slot="error" class="failed">
        Couldn't load.
        <Button
          kind="ghost"
          size="small"
          on:click={({ currentTarget }) => load(tile.id, currentTarget)}
          >Retry</Button
        >
      </div>
    </KpiCard>
  {:else}
    <Card>
      <CardHeader><CardTitle>{tile.name}</CardTitle></CardHeader>
      <CardBody>
        <div class="body">
          {#if state === "loading"}
            <SkeletonPlaceholder style="inline-size: 100%; block-size: 100%;" />
          {:else if state === "failed"}
            <EmptyState size="sm" kind="error" on:retry={() => load(tile.id)} />
          {:else if state === "empty"}
            <EmptyState size="sm" titleText="Nothing returned today" />
          {:else if state === "forbidden"}
            <EmptyState size="sm" kind="permission">
              <Button
                kind="ghost"
                size="small"
                disabled={requested}
                on:click={() => (requested = true)}
              >
                {requested ? "Access requested" : "Request access"}
              </Button>
            </EmptyState>
          {:else if tile.id === "liquidity"}
            {#if state === "old"}
              <div class="old">
                From 10:40
                <Button
                  kind="ghost"
                  size="small"
                  on:click={({ currentTarget }) => load(tile.id, currentTarget)}
                  >Load again</Button
                >
              </div>
            {/if}
            <AreaChart
              data={liquidity}
              x="time"
              y="value"
              xFormat={formatTime}
              yFormat={(value) => (value ? `€${value}M` : "0")}
              yDomain={[0, 500]}
              height={184}
              legend={false}
              labels="none"
              description="Liquidity in million euro"
            />
          {:else}
            <LineChart
              data={tile.id === "flow" ? flow : settlement}
              x="time"
              y="value"
              series="series"
              highlight={[tile.id === "flow" ? "Today" : "Slowest 1%"]}
              zero
              xFormat={formatTime}
              yFormat={(value) =>
                tile.id === "flow" ? `${value / 1000}K` : `${value} s`}
              height={184}
              points="hover"
              labels="none"
              description={tile.name}
            />
          {/if}
        </div>
      </CardBody>
    </Card>
  {/if}
</DashboardGrid>

<style>
  h1 {
    margin-block-end: 1rem;
    font-size: 1.25rem;
    font-weight: 400;
    line-height: 1.4;
  }

  /* One height for every state, so that nothing jumps when a tile loads. */
  .body {
    min-block-size: 13.5rem;
  }

  .body > :global(.bx--skeleton__placeholder) {
    min-block-size: inherit;
  }

  .failed {
    display: flex;
    align-items: center;
  }

  .old {
    display: flex;
    align-items: center;
    color: var(--cds-text-secondary);
    font-size: 0.75rem;
    line-height: 1.34;
  }
</style>
