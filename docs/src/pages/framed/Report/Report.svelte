<script>
  import {
    Box,
    Breadcrumb,
    BreadcrumbItem,
    DataTable,
    Dropdown,
    Heading,
    Link,
    queryParam,
    Section,
    Stack,
    TableFilters,
    Text,
    Toggletip,
  } from "carbon-components-svelte";
  import {
    BarChart,
    ColumnProfile,
    HeatCell,
    HeatLegend,
    KpiCard,
    Sparkline,
    TimelineAxis,
    TimelineBar,
    timelineSpan,
  } from "carbon-components-svelte/viz";
  import CircleDash from "carbon-icons-svelte/lib/CircleDash.svelte";
  import Incomplete from "carbon-icons-svelte/lib/Incomplete.svelte";
  import WarningAlt from "carbon-icons-svelte/lib/WarningAlt.svelte";
  import { tick } from "svelte";
  import {
    AS_OF,
    CHARGES,
    COMMITMENTS,
    MARKS,
    MONTHLY_BUDGET,
    MONTHS,
    REGIONS,
    SERVICES,
    TODAY,
  } from "../../../report-samples";

  /** @typedef {{ service?: string; region?: string }} Scope */
  /** @typedef {[first: number, last: number]} Range */
  /** @typedef {"cost" | "share" | "change"} Mode */

  const end = /** @type {const} */ ("end");
  const marks = {
    missing: { label: "Missing", icon: CircleDash },
    unusual: { label: "Unusual", icon: WarningAlt },
    estimated: { label: "Estimated", icon: Incomplete },
  };
  const number = (value) => value.toLocaleString("en-US");
  const percent = (value, options = {}) =>
    value.toLocaleString("en-US", {
      style: "percent",
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
      ...options,
    });
  const signed = (value) =>
    percent(value, { signDisplay: "exceptZero" }).replace("-", "−");
  const day = (date) =>
    new Date(date).toLocaleDateString("en-US", {
      dateStyle: "medium",
      timeZone: "UTC",
    });

  const nameOf = (list, id) => list.find((item) => item.id === id)?.name;

  // The months, the amounts shown and the open amount are in the address, so
  // that a link to the report opens what its sender saw.
  const months = queryParam("months", {
    defaultValue: /** @type {Range} */ ([9, 11]),
    /** @type {(raw: string) => Range | undefined} */
    parse(raw) {
      const [first, last] = raw.split("-").map((month) => Number(month) - 1);
      const isRange = first >= 0 && first <= last && last < MONTHS.length;
      return isRange ? [first, last] : undefined;
    },
    serialize: ([first, last]) => `${first + 1}-${last + 1}`,
  });
  const show = queryParam("show", {
    defaultValue: /** @type {Mode} */ ("cost"),
    parse: (raw) =>
      raw === "share" || raw === "change" || raw === "cost" ? raw : undefined,
  });
  const open = queryParam("open", {
    defaultValue: "",
    parse: (raw) => (isScope(raw) ? raw : undefined),
    replace: (href) => {
      let state = history.state;
      // docs-only:start
      // Opt out of this docs site's router, which intercepts history calls.
      state = { ...state, useRoutify: false };
      // docs-only:end
      history.pushState(state, "", href);
    },
  });

  // "iks.fra" is Kubernetes Service in Frankfurt, and ".fra" all of Frankfurt.
  const write = ({ service = "", region = "" }) => `${service}.${region}`;
  function isScope(text) {
    const [service, region] = text.split(".");
    return (
      (!service || nameOf(SERVICES, service)) &&
      (!region || nameOf(REGIONS, region))
    );
  }

  /** @type {(scope: Scope, range: Range) => (item: { service: string; region: string; month: number }) => boolean} */
  const isIn =
    ({ service, region }, [first, last]) =>
    (item) =>
      (!service || item.service === service) &&
      (!region || item.region === region) &&
      item.month >= first &&
      item.month <= last;
  /** @type {(scope: Scope, range: Range) => typeof MARKS} */
  const marksIn = (scope, range) => MARKS.filter(isIn(scope, range));

  /**
   * Every amount on the page comes from here. `null` without any charge.
   * @type {(scope: Scope, range: Range) => number | null}
   */
  function costOf(scope, range) {
    const charges = CHARGES.filter(isIn(scope, range));
    if (charges.length === 0) return null;
    return charges.reduce((sum, charge) => sum + charge.amount, 0);
  }

  /**
   * From as many months before. A service and region with a missing month
   * doesn't count, or it would look like a drop.
   * @type {(scope: Scope, range: Range) => number | null}
   */
  function changeOf(scope, [first, last]) {
    const from = first - (last - first + 1);
    if (from < 0) return null;
    const gaps = marksIn(scope, [from, last]).filter(
      (mark) => mark.kind === "missing",
    );
    /** @type {(range: Range) => number} */
    const sum = (range) =>
      gaps.reduce(
        (sum, gap) => sum - (costOf(gap, range) ?? 0),
        costOf(scope, range) ?? 0,
      );
    const before = sum([from, first - 1]);
    return before > 0 ? sum([first, last]) / before - 1 : null;
  }

  /** Without the months that miss something, which would look like a drop. */
  const trendOf = (scope) =>
    MONTHS.flatMap((month, i) =>
      marksIn(scope, [i, i]).some((mark) => mark.kind === "missing")
        ? []
        : [{ month, cost: costOf(scope, [i, i]) ?? 0 }],
    );

  /** Such as "1 missing, 2 estimated". */
  const notesOf = (scope, range) =>
    ["missing", "estimated"]
      .map((kind) => [
        marksIn(scope, range).filter((mark) => mark.kind === kind).length,
        kind,
      ])
      .filter(([count]) => count)
      .map((note) => note.join(" "))
      .join(", ");

  $: range = $months;
  $: count = range[1] - range[0] + 1;
  $: period =
    count === 1
      ? `${MONTHS[range[0]]} 2026`
      : `${MONTHS[range[0]]} to ${MONTHS[range[1]]} 2026`;
  $: before = count === 1 ? "month before" : `${count} months before`;
  $: hasBefore = range[0] >= count;
  $: mode = $show === "change" && !hasBefore ? "cost" : $show;
  $: total = costOf({}, range) ?? 0;
  $: budget = count * MONTHLY_BUDGET;

  // Round edges that follow the choice, never the rows: a color keeps its
  // meaning when the table changes.
  $: heat = {
    cost: {
      name: "US dollars",
      scale: /** @type {const} */ ("teal"),
      edges: [2000, 5000, 10_000, 20_000].map((edge) => edge * count),
      format: (edge) => `${number(edge / 1000)}K`,
    },
    share: {
      name: "Share of all cost",
      scale: /** @type {const} */ ("teal"),
      edges: [0.005, 0.01, 0.02, 0.04],
      format: (edge) => `${edge * 100}%`,
    },
    change: {
      name: `Change from the ${before}`,
      scale: /** @type {const} */ ("change"),
      edges: [0.02, 0.1],
      format: (edge) => `${edge * 100}%`,
    },
  }[mode];
  $: steps =
    mode === "change"
      ? [
          "Down 10% or more",
          "Down 2 to 10%",
          "Within 2%",
          "Up 2 to 10%",
          "Up 10% or more",
        ]
      : [
          `Under ${heat.format(heat.edges[0])}`,
          ...heat.edges.slice(0, 3).map(heat.format),
          `${heat.format(heat.edges[3])} and over`,
        ];

  /** @type {(scope: Scope, mode: Mode, range: Range, total: number) => number | null} */
  function valueOf(scope, mode, range, total) {
    if (mode === "change") return changeOf(scope, range);
    const cost = costOf(scope, range);
    return mode === "share" && cost !== null ? cost / total : cost;
  }
  const text = { cost: number, share: percent, change: signed };
  /** A color follows the number that is shown: 3.97% reads 4.0%. */
  const asRead = (value, mode) =>
    mode === "cost" ? value : Number(value.toFixed(3));

  /** @type {Array<{ id: string; [key: string]: any }>} */
  let rows;
  $: rows = SERVICES.map(({ id, name }) => ({
    id,
    name,
    trend: trendOf({ service: id }),
    all: valueOf({ service: id }, mode, range, total),
    ...Object.fromEntries(
      REGIONS.map((region) => [
        region.id,
        valueOf({ service: id, region: region.id }, mode, range, total),
      ]),
    ),
  }));

  $: opened = $open ? toScope($open) : null;
  function toScope(text) {
    const [service, region] = text.split(".");
    return { service, region };
  }
  $: charges = opened ? CHARGES.filter(isIn(opened, range)) : [];
  $: title = opened
    ? `${nameOf(SERVICES, opened.service) ?? "All services"} in ${
        nameOf(REGIONS, opened.region) ?? "all regions"
      }, ${period}`
    : `Cost by service and region, ${period}`;
  let filters = [];
  let displayedRowIds = [];
  $: found = filters.length
    ? charges.filter((charge) => displayedRowIds.includes(charge.id))
    : charges;
  $: sum = found.reduce((sum, charge) => sum + charge.amount, 0);
  // A new function for each sum, so that the text follows it.
  $: countText = toCountText(sum);
  const toCountText =
    (sum) =>
    (id, { shown, total }) => {
      if (id !== "allRows" && id !== "filteredRows") return;
      const count = id === "allRows" ? total : `${shown} of ${total}`;
      return `${count} charges, $${number(sum)}`;
    };

  /** @type {HTMLDivElement | null} */
  let section = null;
  let shown = $open;
  $: moveFocus($open);

  // Going in, focus the title, which says what opened. Going back, focus the
  // amount that was opened.
  async function moveFocus(next) {
    const last = shown;
    shown = next;
    if (next === last) return;
    filters = [];
    await tick();
    const target = next ? "[data-title]" : `[data-open="${last}"]`;
    section?.querySelector(target)?.focus();
  }

  function go(event, next) {
    // Leave a new tab or window to the browser.
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
      return;
    }
    event.preventDefault();
    $open = next;
  }
  const hrefOf = (next, range, mode) =>
    `?months=${range[0] + 1}-${range[1] + 1}&show=${mode}&open=${next}`;

  const span = timelineSpan(
    COMMITMENTS.flatMap(({ start, end }) => [start, end]),
    { zoom: "quarters", today: TODAY },
  );
</script>

<Section>
  <Stack gap={5}>
    <div>
      <Heading type="heading-04">Cloud cost</Heading>
      <Text type="body-compact-01" color="secondary">
        All accounts, US dollars, as of {AS_OF}
      </Text>
    </div>

    <div class="facts">
      <KpiCard
        label={period}
        value={total}
        format={{
          style: "currency",
          currency: "USD",
          maximumFractionDigits: 0,
        }}
        subtitle={notesOf({}, range) || "Final"}
      />
      <KpiCard
        label="Budget used"
        value={total / budget}
        format={{ style: "percent" }}
        subtitle="of ${number(budget)}"
      />
      <KpiCard
        label="Change"
        value={changeOf({}, range)}
        format={{
          style: "percent",
          minimumFractionDigits: 1,
          signDisplay: "exceptZero",
        }}
        emptyText="–"
        subtitle={hasBefore ? `from the ${before}` : "Nothing to compare with"}
      />
    </div>

    <Box fill="layer-01" padding={5}>
      <BarChart
        data={MONTHS.map((month, i) => ({ month, cost: costOf({}, [i, i]) }))}
        x="month"
        y="cost"
        title="Cost by month"
        description="Pick the months of this page."
        yFormat={{ style: "currency", currency: "USD", notation: "compact" }}
        legend={false}
        height={200}
        brushable={{ startLabel: "First month", endLabel: "Last month" }}
        brush={range}
        on:brush={({ detail }) =>
          ($months = detail.range ?? [0, MONTHS.length - 1])}
      />
    </Box>

    <Section>
      <Box bind:ref={section}>
        <Box fill="layer-01" padding={5}>
          <Stack gap={4}>
            {#if opened}
              <Breadcrumb noTrailingSlash aria-label="Path to these charges">
                <BreadcrumbItem
                  href={hrefOf("", range, mode)}
                  on:click={(event) => go(event, "")}
                >
                  Cost by service and region
                </BreadcrumbItem>
              </Breadcrumb>
            {/if}
            <Stack
              orientation="horizontal"
              wrap="wrap"
              align="center"
              justify="space-between"
              gap={3}
            >
              <Heading type="heading-03" tabindex={-1} data-title>
                {title}
              </Heading>
              {#if !opened}
                <Dropdown
                  type="inline"
                  labelText="Show"
                  items={[
                    { id: "cost", text: "Cost" },
                    { id: "share", text: "Share" },
                    {
                      id: "change",
                      text: "Change",
                      disabled: !hasBefore,
                      disabledReason: "Needs as many months before",
                    },
                  ]}
                  selectedId={mode}
                  on:select={({ detail }) => ($show = detail.selectedId)}
                />
              {/if}
            </Stack>
          </Stack>
        </Box>

        {#if opened}
          <DataTable
            size="short"
            fixedLayout
            stickyHeader
            stickyHeaderMaxHeight="26rem"
            headers={[
              { key: "id", value: "Charge", width: "8rem" },
              { key: "date", value: "Date", width: "11rem", display: day },
              { key: "account", value: "Account", width: "11rem" },
              { key: "use", value: "For", width: "11rem" },
              {
                key: "amount",
                value: "Amount, USD",
                width: "11rem",
                kind: "number",
              },
            ]}
            rows={charges}
            bind:filters
            bind:displayedRowIds
          >
            <TableFilters persistent translateWithId={countText} />
            <ColumnProfile slot="headerBelow" let:header {header} />
          </DataTable>
        {:else}
          <HeatLegend labelText={heat.name} scale={heat.scale} {steps} />
          <DataTable
            class="cost"
            size="short"
            headers={[
              {
                key: "name",
                value: "Service",
                width: "12rem",
                columnPinned: "start",
              },
              { key: "all", value: "All regions", columnAlign: end },
              { key: "trend", value: "Jan to Dec", priority: 1 },
              ...REGIONS.map(({ id, name }) => ({
                key: id,
                value: name,
                columnAlign: end,
              })),
            ]}
            {rows}
          >
            <svelte:fragment slot="cell" let:row let:cell>
              {#if cell.key === "name"}
                {cell.value}
              {:else if cell.key === "trend"}
                <Sparkline
                  values={cell.value.map(({ cost }) => cost)}
                  endPoint
                  label="From {number(cell.value[0].cost)} in {cell.value[0]
                    .month} to {number(
                    cell.value[cell.value.length - 1].cost,
                  )} in {cell.value[cell.value.length - 1].month}"
                />
              {:else}
                {@const scope =
                  cell.key === "all"
                    ? { service: row.id }
                    : { service: row.id, region: cell.key }}
                {@const place = `${row.name}, ${nameOf(REGIONS, cell.key) ?? "all regions"}`}
                {@const mark =
                  cell.key === "all" ? undefined : marksIn(scope, range)[0]}
                {@const plain = cell.key === "all" || cell.value === null}
                <svelte:component
                  this={plain ? Text : HeatCell}
                  {...plain
                    ? { tag: "span", type: "inherit" }
                    : {
                        scale: heat.scale,
                        edges: heat.edges,
                        value: asRead(cell.value, mode),
                      }}
                >
                  <span class="amount">
                    {#if mark}
                      <Toggletip
                        icon={marks[mark.kind].icon}
                        iconDescription="{marks[mark.kind].label}: {place}"
                        align="end"
                      >
                        <Text type="heading-compact-01">
                          {marks[mark.kind].label}
                        </Text>
                        <Text type="body-01">{mark.text}</Text>
                      </Toggletip>
                    {/if}
                    {#if cell.value === null}
                      –
                    {:else}
                      <Link
                        inline
                        muted
                        href={hrefOf(write(scope), range, mode)}
                        data-open={write(scope)}
                        aria-label="{place}: {text[mode](cell.value)}"
                        on:click={(event) => go(event, write(scope))}
                      >
                        <Text
                          tag="span"
                          type="inherit"
                          italic={mark?.kind === "estimated"}
                        >
                          {text[mode](cell.value)}
                        </Text>
                      </Link>
                    {/if}
                  </span>
                </svelte:component>
              {/if}
            </svelte:fragment>
            <svelte:fragment slot="footerCell" let:header>
              {#if header.key === "name"}
                Total
              {:else if header.key !== "trend"}
                {@const scope =
                  header.key === "all" ? {} : { region: header.key }}
                {@const value = valueOf(scope, mode, range, total)}
                {#if value === null}
                  –
                {:else if header.key === "all"}
                  {text[mode](value)}
                {:else}
                  <Link
                    inline
                    muted
                    href={hrefOf(write(scope), range, mode)}
                    data-open={write(scope)}
                    aria-label="All services, {header.value}: {text[mode](
                      value,
                    )}"
                    on:click={(event) => go(event, write(scope))}
                  >
                    <Text tag="strong" type="inherit" weight="semibold">
                      {text[mode](value)}
                    </Text>
                  </Link>
                  <Text type="helper-text-01" color="secondary">
                    {notesOf(scope, range)}
                  </Text>
                {/if}
              {/if}
            </svelte:fragment>
          </DataTable>
        {/if}
      </Box>
    </Section>

    <DataTable
      title="Commitments"
      size="short"
      fixedLayout
      headers={[
        {
          key: "name",
          value: "Commitment",
          width: "12rem",
          columnPinned: "start",
        },
        { key: "start", value: "Term", width: `${span.width}px` },
      ]}
      rows={COMMITMENTS}
    >
      <svelte:fragment slot="headerBelow" let:header>
        {#if header.key === "start"}<TimelineAxis {span} />{/if}
      </svelte:fragment>
      <svelte:fragment slot="cell" let:row let:cell>
        {#if cell.key === "start"}
          <TimelineBar
            {span}
            start={row.start}
            end={row.end}
            done={row.end < TODAY}
          />
        {:else}
          {cell.value}
        {/if}
      </svelte:fragment>
    </DataTable>
  </Stack>
</Section>

<style>
  .facts {
    display: grid;
    gap: 1rem;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 12rem), 1fr));
  }

  .amount {
    display: flex;
    align-items: center;
    justify-content: end;
    gap: 0.25rem;

    /* A mark takes the text color of the step that it is on. */
    --cds-icon-secondary: currentcolor;
  }

  /* Keep the sums in one line when notes make one cell taller. */
  :global(.cost tfoot td) {
    vertical-align: top;
    white-space: nowrap;
  }
</style>
