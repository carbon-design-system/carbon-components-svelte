<script lang="ts">
  import {
    announce,
    Button,
    Card,
    CardBody,
    CardHeader,
    CardTitle,
    ConfirmModal,
    ContainedList,
    ContainedListItem,
    Content,
    createHistory,
    DashboardGrid,
    DataTable,
    EmptyState,
    Header,
    historyKeys,
    Search,
    SidePanel,
    sticky,
  } from "carbon-components-svelte";
  import {
    AreaChart,
    ChartThreshold,
    KpiCard,
    LineChart,
    RankBars,
    Sparkline,
  } from "carbon-components-svelte/viz";
  import Add from "carbon-icons-svelte/lib/Add.svelte";
  import Edit from "carbon-icons-svelte/lib/Edit.svelte";
  import Redo from "carbon-icons-svelte/lib/Redo.svelte";
  import Undo from "carbon-icons-svelte/lib/Undo.svelte";
  import { tick } from "svelte";
  import {
    banks,
    catalog,
    figures,
    flow,
    formatTime,
    liquidity,
    reasons,
    type SampleTile,
    settlement,
  } from "../../../dashboard-samples";

  const people = 48;

  let saved: ReadonlyArray<SampleTile> = catalog.slice(0, 8);
  let tiles = saved;
  let editing = false;
  let adding = false;
  let asking = false;
  let query = "";

  let grid: DashboardGrid<SampleTile>;
  type ButtonRef = HTMLButtonElement | HTMLAnchorElement | null;
  let editButton: ButtonRef = null;
  let addButton: ButtonRef = null;
  let undoButton: ButtonRef = null;
  let redoButton: ButtonRef = null;

  const history = createHistory({ announce });
  const { canUndo, canRedo } = history;
  const layout = history.snapshots({
    initial: saved,
    apply: (next) => (tiles = next),
  });

  const print = (list: ReadonlyArray<SampleTile>) =>
    list.map(({ id, width }) => `${id} ${width}`).join();

  $: changed = print(tiles) !== print(saved);
  $: left = catalog.filter(({ id }) => !tiles.some((tile) => tile.id === id));
  $: found = left.filter(({ name }) =>
    name.toLowerCase().includes(query.trim().toLowerCase()),
  );

  async function set(next: ReadonlyArray<SampleTile>, label: string) {
    tiles = next;
    layout.record(next, { label });
    await tick();
    if (next.length === 0) addButton?.focus();
  }

  /** A button that turns off would lose the focus. */
  async function step(back: boolean) {
    if (back) history.undo();
    else history.redo();
    await tick();
    if (back && !$canUndo) redoButton?.focus();
    if (!back && !$canRedo) undoButton?.focus();
  }

  async function start() {
    editing = true;
    await tick();
    addButton?.focus();
  }

  async function stop() {
    history.clear();
    layout.reset(saved);
    tiles = saved;
    editing = false;
    await tick();
    editButton?.focus();
  }

  /** Stands in for the request that saves the page. */
  async function save() {
    await new Promise((resolve) => setTimeout(resolve, 600));
    saved = tiles;
  }

  function add(tile: SampleTile) {
    set([...tiles, tile], `add ${tile.name}`);
    adding = false;
    query = "";
    grid?.focusTile(tile.id);
  }
</script>

<Header companyName="Meridian" platformName="Payments" href="/" />

<Content style="padding: 0">
  <div
    class="bar"
    class:editing
    use:sticky={{ offset: "stack" }}
    use:historyKeys={{ history, scope: "document" }}
  >
    <h1>Payments today</h1>
    {#if editing}
      <span class="about">{people} people use this page</span>
      <div class="tools">
        <Button
          bind:ref={undoButton}
          kind="ghost"
          size="field"
          icon={Undo}
          iconDescription="Undo"
          disabled={!$canUndo}
          on:click={() => step(true)}
        />
        <Button
          bind:ref={redoButton}
          kind="ghost"
          size="field"
          icon={Redo}
          iconDescription="Redo"
          disabled={!$canRedo}
          on:click={() => step(false)}
        />
        <Button
          bind:ref={addButton}
          kind="ghost"
          size="field"
          icon={Add}
          on:click={() => (adding = true)}>Add tile</Button
        >
      </div>
      <div class="end">
        <Button kind="secondary" size="field" on:click={stop}>Cancel</Button>
        <Button
          size="field"
          disabled={!changed}
          on:click={() => (asking = true)}>Save</Button
        >
      </div>
    {:else}
      <span class="about">Updated 11:40</span>
      <Button
        bind:ref={editButton}
        kind="ghost"
        size="field"
        icon={Edit}
        on:click={start}>Edit</Button
      >
    {/if}
  </div>

  <div class="page">
    <DashboardGrid
      bind:this={grid}
      labelText="Payments today"
      {tiles}
      {editing}
      tileToString={(tile) => tile.name}
      on:change={({ detail }) => {
        const name = catalog.find(({ id }) => id === detail.id)?.name;
        set(detail.tiles, `${detail.action} ${name}`);
      }}
      let:tile
    >
      {@const { id, name } = tile}
      {@const figure = figures[id]}
      {#if figure}
        <KpiCard
          label={name}
          value={figure.value}
          format={figure.format}
          subtitle={figure.subtitle}
          delta={figure.delta}
          deltaLabel="on last Thursday"
        >
          <svelte:fragment slot="chart">
            {#if figure.trend}<Sparkline values={figure.trend} />{/if}
          </svelte:fragment>
        </KpiCard>
      {:else}
        <Card>
          <CardHeader><CardTitle>{name}</CardTitle></CardHeader>
          <CardBody>
            {#if id === "reasons"}
              <RankBars data={reasons} label={name} hideRank />
            {:else if id === "banks"}
              <DataTable
                size="short"
                headers={[
                  { key: "name", value: "Bank" },
                  { key: "state", value: "State" },
                  { key: "queued", value: "Queued" },
                ]}
                rows={banks}
              />
            {:else if id === "liquidity"}
              <AreaChart
                data={liquidity}
                x="time"
                y="value"
                xFormat={formatTime}
                yFormat={(value) => (value ? `€${value}M` : "0")}
                yDomain={[0, 500]}
                height={208}
                legend={false}
                labels="none"
                description="Liquidity in million euro"
              >
                <ChartThreshold y={150} label="" kind="warning" />
              </AreaChart>
            {:else}
              <LineChart
                data={id === "flow" ? flow : settlement}
                x="time"
                y="value"
                series="series"
                highlight={[id === "flow" ? "Today" : "Slowest 1%"]}
                zero
                xFormat={formatTime}
                yFormat={(value) =>
                  id === "flow" ? `${value / 1000}K` : `${value} s`}
                height={208}
                points="hover"
                labels="none"
                description={name}
              />
            {/if}
          </CardBody>
        </Card>
      {/if}
    </DashboardGrid>
    {#if tiles.length === 0}
      <EmptyState titleText="No tiles yet">
        <Button
          kind="tertiary"
          size="field"
          icon={Add}
          on:click={() => (adding = true)}>Add tile</Button
        >
      </EmptyState>
    {/if}
  </div>
</Content>

<SidePanel
  bind:open={adding}
  size="sm"
  titleText="Add tile"
  selectorPrimaryFocus="input"
>
  <Search
    size="lg"
    labelText="Find a tile"
    placeholder="Name"
    bind:value={query}
  />
  {#if found.length > 0}
    <ContainedList labelText="Tiles" hideLabel>
      {#each found as tile (tile.id)}
        <ContainedListItem interactive on:click={() => add(tile)}>
          {tile.name}
          <small>{tile.kind}</small>
        </ContainedListItem>
      {/each}
    </ContainedList>
  {:else}
    <p>
      {left.length > 0
        ? "No tile has this name."
        : "Every tile is on the page."}
    </p>
  {/if}
</SidePanel>

<ConfirmModal
  bind:open={asking}
  kind="info"
  title="Save for {people} people?"
  confirmText="Save"
  loadingDescription="Saving"
  confirm={save}
  on:close={() => {
    if (!changed) stop();
  }}
>
  <p>Everyone who uses "Payments today" sees the new page at once.</p>
</ConfirmModal>

<style>
  :global(html) {
    scroll-padding-block-start: var(--ccs-sticky-offset);
  }

  .bar {
    position: sticky;
    z-index: 2;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    background-color: var(--cds-background);
    border-block-end: 1px solid transparent;
    column-gap: 1rem;
    padding-inline-start: 1rem;
  }

  .editing {
    border-block-end-color: var(--cds-border-subtle);
  }

  h1 {
    font-size: 1.25rem;
    font-weight: 400;
    line-height: 1.4;
  }

  .about {
    flex: 1;
    color: var(--cds-text-secondary);
    font-size: 0.875rem;
    line-height: 1.28572;
  }

  .tools,
  .end {
    display: flex;
  }

  .page {
    padding: 1rem 1rem 2rem;
  }

  small {
    display: block;
    color: var(--cds-text-secondary);
    font-size: 0.75rem;
    line-height: 1.34;
  }

  p {
    font-size: 0.875rem;
    line-height: 1.42857;
  }

  /* On a phone, the name stands above the buttons. */
  @media (max-width: 41.98rem) {
    .editing {
      padding: 0;
    }

    .editing h1 {
      padding: 0.5rem 1rem 0;
    }

    .editing .about {
      flex: 1 0 100%;
      padding: 0 1rem 0.5rem;
    }

    .tools {
      flex: 1;
    }

    .end :global(.bx--btn) {
      min-inline-size: 0;
      padding-inline-end: 1rem;
    }
  }
</style>
