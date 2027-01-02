<script>
  import {
    Accordion,
    AccordionItem,
    Button,
    CodeSnippet,
    CopyButton,
    DataTable,
    DescriptionList,
    DescriptionListItem,
    downloadFile,
    EmptyState,
    Heading,
    InlineNotification,
    Link,
    ListDetail,
    MultiSelect,
    NotificationActionButton,
    Pagination,
    queryParam,
    resolveRange,
    Section,
    SkeletonText,
    Stack,
    Tag,
    Text,
    timeRangeFromSearchParams,
    TimeRangePicker,
    timeRangeToSearchParams,
    toCsv,
    Toolbar,
    ToolbarContent,
    ToolbarExport,
    ToolbarSearch,
    validateRange,
    ValueChange,
  } from "carbon-components-svelte";
  import { onMount, tick } from "svelte";
  import { createAddress } from "../../../app-frame-address";
  import {
    countEvents,
    fetchEvent,
    fetchEvents,
    sentence,
    serverNow,
  } from "../../../audit-log-samples";

  const ranges = [
    { id: "today", text: "Today", from: "now/d", to: "now" },
    { id: "7", text: "Last 7 days", from: "now-7d", to: "now" },
    { id: "30", text: "Last 30 days", from: "now-30d", to: "now" },
    { id: "180", text: "All 180 days", from: "now-180d", to: "now" },
  ];
  const allDays = ranges[3];
  const kindItems = [
    { id: "access", text: "Access and roles" },
    { id: "keys", text: "Keys" },
    { id: "data", text: "Data" },
    { id: "refused", text: "Refused only" },
  ];
  const pageSizes = [25, 50, 100];
  const number = new Intl.NumberFormat("en-US");
  const count = (n) => `${number.format(n)} ${n === 1 ? "event" : "events"}`;

  const address = createAddress();
  const eventId = queryParam("event", { defaultValue: "", addHistory: true });

  // Times are the reader's own.
  let timeZone = "UTC";
  /** New events wait until this moves on. */
  let now = serverNow();
  let isMounted = false;

  // Somebody can have edited the address, so each value is checked.
  $: q = $address.get("q") ?? "";
  $: kinds = ($address.get("kind") ?? "")
    .split(",")
    .filter((kind) => kindItems.some(({ id }) => id === kind));
  $: kindLabel =
    kinds.length > 1
      ? "Kinds"
      : (kindItems.find(({ id }) => id === kinds[0])?.text ?? "All kinds");
  $: range = rangeOf($address, now);
  $: oldestFirst = $address.get("sort") === "oldest";
  $: page = Math.max(1, Math.trunc(Number($address.get("page"))) || 1);
  $: pageSize =
    pageSizes.find((size) => String(size) === $address.get("size")) ?? 25;
  $: hasFilters = q !== "" || kinds.length > 0;

  function rangeOf(address, now) {
    const value = timeRangeFromSearchParams(address)?.value;
    const limits = { now, min: "now-180d", max: "now" };
    return value && validateRange(value, limits).valid
      ? value
      : { from: ranges[1].from, to: ranges[1].to };
  }

  $: resolved = resolveRange(range, { now, timeZone });
  $: filter = {
    q,
    kinds,
    from: resolved.start.getTime(),
    to: resolved.end.getTime(),
  };
  // As text, so that only another query loads the list, not an open event.
  $: query = JSON.stringify({ ...filter, oldestFirst, page, pageSize });

  /** @type {import("../../../audit-log-samples").AuditEvent[]} */
  let events = [];
  let total = 0;
  let loading = true;
  /** Whether a first answer is there, whose rows stay until the next one. */
  let isLoaded = false;
  /** @type {"" | "load" | "export"} */
  let failed = "";
  /** Other filters that find something, when these don't. */
  let ways = [];
  let latest = 0;

  $: if (isMounted) load(query);

  /** @param {string} text */
  async function load(text) {
    const request = ++latest;
    loading = true;
    fresh = 0;
    try {
      const query = JSON.parse(text);
      const answer = await fetchEvents(query);
      const others = answer.total === 0 ? await findWays(query) : [];
      // A newer request is on its way.
      if (request !== latest) return;
      ({ events, total } = answer);
      ways = others;
      failed = "";
      isLoaded = true;
    } catch {
      if (request !== latest) return;
      failed = "load";
    }
    loading = false;
    // The filters leave fewer pages.
    if (total > 0 && events.length === 0 && page > 1) {
      address.replace(address.with({ page: "" }));
    }
  }

  async function findWays(query) {
    const all = resolveRange(allDays, { now, timeZone });
    const from = all.start.getTime();
    const to = all.end.getTime();
    const options = [
      { id: "range", label: "In", value: "all 180 days", change: { from, to } },
      { id: "kind", label: "Of", value: "all kinds", change: { kinds: [] } },
      { id: "q", label: "Without", value: `“${query.q}”`, change: { q: "" } },
    ];
    const counted = await Promise.all(
      options.map(async ({ change, ...option }) => ({
        ...option,
        count: await countEvents({ ...query, ...change }),
      })),
    );
    const found = counted.filter(({ count }) => count > 0);
    if (found.length > 0) return found;
    // No single filter helps.
    const count = await countEvents({ q: "", kinds: [], from, to });
    return [{ id: "all", label: "In", value: "the whole log", count }];
  }

  /** @type {ReturnType<typeof setTimeout> | undefined} */
  let typing;

  /** A step in the browser's history. Other filters start at page 1. */
  function go(changes) {
    clearTimeout(typing);
    address.go(address.with({ page: "", ...changes }));
  }

  /** In place: Back would otherwise undo it letter by letter. */
  function search(text, wait = 250) {
    clearTimeout(typing);
    typing = setTimeout(() => {
      address.replace(address.with({ q: text, page: "" }));
    }, wait);
  }

  const rangeParams = (value) =>
    Object.fromEntries(timeRangeToSearchParams(value));

  /** @param {{ id: string | number }} way */
  async function take({ id }) {
    if (id === "all") go({ ...rangeParams(allDays), q: "", kind: "" });
    else go(id === "range" ? rangeParams(allDays) : { [id]: "" });
    await tick();
    countRef?.focus();
  }

  async function retry() {
    await load(query);
    // The button that was pressed is gone.
    if (!failed) countRef?.focus();
  }

  /** How many events are newer than the list. */
  let fresh = 0;
  /** @type {HTMLElement | null} */
  let countRef = null;
  $: canGrow = page === 1 && !oldestFirst && range.to === "now";

  async function lookForNew() {
    if (!canGrow || loading || document.hidden) return;
    const request = latest;
    const found = await countEvents({
      ...filter,
      from: filter.to + 1,
      to: serverNow(),
    }).catch(() => 0);
    if (request === latest) fresh = found;
  }

  function showNew() {
    now = serverNow();
    // The button that was pressed is gone.
    countRef?.focus();
  }

  onMount(() => {
    ({ timeZone } = Intl.DateTimeFormat().resolvedOptions());
    isMounted = true;
    const timer = setInterval(lookForNew, 5000);
    return () => clearInterval(timer);
  });

  /** @type {import("../../../audit-log-samples").AuditEvent | undefined} */
  let event;
  /** @type {"" | "missing" | "failed"} */
  let noEvent = "";
  $: if (isMounted) openEvent($eventId);

  /** @param {string} id */
  async function openEvent(id) {
    noEvent = "";
    event = events.find((event) => event.id === id);
    if (event || !id) return;
    // A link can lead to an event that isn't in the list.
    try {
      const answer = await fetchEvent(id);
      if (id !== $eventId) return;
      event = answer;
      if (!answer) noEvent = "missing";
    } catch {
      if (id === $eventId) noEvent = "failed";
    }
  }

  /** Keeps the pressed row in its place while the rows above get higher. */
  function hold(id) {
    const row = document.querySelector(`[data-list-detail-id="${id}"]`);
    if (!row) return;
    const { top } = row.getBoundingClientRect();
    let frames = 0;
    const correct = () => {
      if (row.isConnected && row.getClientRects().length > 0) {
        window.scrollBy(0, row.getBoundingClientRect().top - top);
      }
      frames += 1;
      if (frames < 4) requestAnimationFrame(correct);
    };
    requestAnimationFrame(correct);
  }

  /** The view with this event open. */
  const linkTo = (address, id) =>
    `?${new URLSearchParams([
      ...[...address].filter(([key]) => key !== "event"),
      ["event", id],
    ])}`;

  async function showAllAbout(who) {
    // One step in the history, so that one Back returns to the event.
    go({ q: who, kind: "", event: "" });
    $eventId = "";
    await tick();
    countRef?.focus();
  }

  let width = 0;
  $: isNarrow = width > 0 && width < 480;
  $: city = timeZone.split("/").pop()?.replaceAll("_", " ");
  $: headers = [
    { key: "text", value: "What happened", sort: /** @type {false} */ (false) },
    ...(isNarrow ? [] : [{ key: "at", value: "When", width: "9rem" }]),
    ...(width > 0 && width < 720
      ? []
      : [
          {
            key: "from",
            value: "From",
            width: "11rem",
            sort: /** @type {false} */ (false),
          },
        ]),
  ];
  $: timeFormat = new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZone,
  });
  const fullFormat = (timeZone) =>
    new Intl.DateTimeFormat("en-US", {
      dateStyle: "long",
      timeStyle: "medium",
      hourCycle: "h23",
      timeZone,
    });
  $: rows = events.map((event) => ({ ...event, text: sentence(event) }));

  const exportHeaders = [
    { key: "at", value: "Time (UTC)" },
    { key: "who", value: "Who" },
    { key: "verb", value: "Did" },
    { key: "what", value: "What" },
    { key: "rest", value: "More" },
    { key: "refused", value: "Refused" },
    { key: "changed", value: "Changed" },
    { key: "from", value: "From" },
    { key: "code", value: "Type" },
  ];

  async function exportRows() {
    try {
      const { events } = await fetchEvents({ ...filter, oldestFirst });
      failed = "";
      return events.map((event) => ({ ...event, text: sentence(event) }));
    } catch {
      failed = "export";
    }
  }

  function exportFile(event) {
    const { format, filename, rows } = event.detail;
    event.preventDefault();
    if (format === "csv") {
      const lines = rows.map((row) => ({
        ...row,
        changed: row.changes
          .map(([term, before, after]) => `${term}: ${before} to ${after}`)
          .join("; "),
      }));
      downloadFile(toCsv(exportHeaders, lines), filename, "text/csv");
    } else {
      const text = JSON.stringify(rows, null, 2);
      downloadFile(text, filename, "application/json");
    }
  }
</script>

<Section>
  <Stack gap={6}>
    <Stack gap={2}>
      <Heading type="heading-04">Audit log</Heading>
      <Text color="secondary">Lanternfield Energy. Kept for 180 days.</Text>
    </Stack>
    <ListDetail
      ids={events.map(({ id }) => id)}
      bind:selectedId={$eventId}
      listText="Audit log"
      detailText={event && sentence(event)}
      translateWithId={(id, { list, index = 0 } = {}) =>
        ({
          backToList: `Back to ${list}`,
          previousItem: "Previous",
          nextItem: "Next",
          closeDetails: "Close",
          itemPosition: `${number.format((page - 1) * pageSize + index)} of ${number.format(total)}`,
          itemNotInList: "Not in this list",
          itemDetails: "Details",
        })[id]}
      on:open={({ detail }) => hold(detail.id)}
    >
      <svelte:fragment slot="list" let:open>
        <div bind:clientWidth={width}>
          <Stack gap={3}>
            <Stack orientation="horizontal" gap={3} wrap="wrap">
              <TimeRangePicker
                {ranges}
                bind:timeZone
                {now}
                min="now-180d"
                max="now"
                locale="en-US"
                hourCycle="h23"
                value={range}
                on:change={({ detail }) => go(rangeParams(detail.value))}
              />
              <div class="kinds">
                <MultiSelect
                  hideLabel
                  labelText="Kind"
                  label={kindLabel}
                  items={kindItems}
                  selectedIds={kinds}
                  on:select={({ detail }) => {
                    const next = detail.selectedIds.join(",");
                    if (next !== kinds.join(",")) go({ kind: next });
                  }}
                />
              </div>
            </Stack>
            <div class="count">
              <span bind:this={countRef} role="status" tabindex="-1">
                {isLoaded ? count(total) : ""}
              </span>
              {#if isLoaded}
                <Text type="body-compact-01" color="secondary">
                  Times in {city}
                </Text>
              {/if}
              {#if fresh > 0 && canGrow}
                <Button size="small" kind="ghost" on:click={showNew}>
                  Show {fresh} new
                </Button>
              {/if}
              {#if hasFilters}
                <Button
                  size="small"
                  kind="ghost"
                  on:click={() => {
                    go({ q: "", kind: "" });
                    countRef?.focus();
                  }}
                >
                  Clear filters
                </Button>
              {/if}
            </div>
            {#if failed && isLoaded}
              <InlineNotification
                lowContrast
                hideCloseButton
                title={failed === "load"
                  ? "The events weren't loaded"
                  : "Nothing was exported"}
              >
                <svelte:fragment slot="actions">
                  {#if failed === "load"}
                    <NotificationActionButton on:click={retry}>
                      Try again
                    </NotificationActionButton>
                  {/if}
                </svelte:fragment>
              </InlineNotification>
            {/if}
            <div>
              {#if failed === "load" && !isLoaded}
                <EmptyState
                  kind="error"
                  size="sm"
                  align="start"
                  titleText="The events weren't loaded"
                  subtitleText="Try again, or come back later."
                  retryText="Try again"
                  on:retry={retry}
                />
              {:else}
                <DataTable
                  size="medium"
                  sortable
                  externalSort
                  {loading}
                  skeletonCount={pageSize}
                  sortKey="at"
                  sortDirection={oldestFirst ? "ascending" : "descending"}
                  {headers}
                  {rows}
                  highlightedRowIds={[$eventId]}
                  on:sort={(event) => {
                    event.preventDefault();
                    go({ sort: oldestFirst ? "" : "oldest" });
                  }}
                >
                  <Toolbar>
                    <ToolbarContent>
                      <ToolbarSearch
                        persistent
                        labelText="Find a person or a thing"
                        placeholder="Find a person or a thing"
                        value={q}
                        on:input={({ currentTarget }) =>
                          search(currentTarget.value)}
                        on:clear={() => search("", 0)}
                      />
                      <ToolbarExport
                        filename="audit-log"
                        disabled={total === 0}
                        formatText={(format) =>
                          `Export ${count(total)} as ${format.toUpperCase()}`}
                        rows={exportRows}
                        on:export={exportFile}
                      />
                    </ToolbarContent>
                  </Toolbar>
                  <svelte:fragment slot="cell" let:row let:cell>
                    {#if cell.key === "text"}
                      <Link
                        muted
                        href={linkTo($address, row.id)}
                        data-list-detail-id={row.id}
                        aria-current={row.id === $eventId ? "true" : undefined}
                        on:click={(event) => {
                          // Leave a click that opens a new tab to the browser.
                          if (event.metaKey || event.ctrlKey || event.shiftKey)
                            return;
                          event.preventDefault();
                          open(row.id);
                        }}
                      >
                        {row.text}
                      </Link>
                      {#if row.refused}
                        <Tag size="sm" type="red">Refused</Tag>
                      {/if}
                      {#if isNarrow}
                        <div>{timeFormat.format(new Date(row.at))}</div>
                      {/if}
                    {:else if cell.key === "at"}
                      {timeFormat.format(new Date(row.at))}
                    {:else}
                      {cell.value}
                    {/if}
                  </svelte:fragment>
                  <EmptyState
                    slot="empty"
                    size="sm"
                    titleText="No events"
                    resultsText={count}
                    suggestions={ways}
                    on:select={({ detail }) => take(detail)}
                  />
                </DataTable>
              {/if}
              {#if total > 0}
                <Pagination
                  totalItems={total}
                  {pageSizes}
                  {page}
                  {pageSize}
                  on:change={({ detail }) => {
                    const size = detail.pageSize ?? pageSize;
                    go({
                      size: size === 25 ? "" : String(size),
                      page:
                        size === pageSize && detail.page > 1
                          ? String(detail.page)
                          : "",
                    });
                  }}
                />
              {/if}
            </div>
          </Stack>
        </div>
      </svelte:fragment>
      <svelte:fragment slot="detail">
        {#if event}
          {@const { at, who, from, code, changes } = event}
          <Stack gap={6}>
            <Stack gap={3}>
              <Heading type="heading-03">{sentence(event)}</Heading>
              {#if event.refused}
                <div><Tag type="red">Refused</Tag></div>
              {/if}
            </Stack>
            {#if changes.length > 0}
              <DescriptionList>
                {#each changes as [term, before, after] (term)}
                  <DescriptionListItem {term}>
                    <ValueChange from={before} to={after} />
                  </DescriptionListItem>
                {/each}
              </DescriptionList>
            {/if}
            <DescriptionList>
              <DescriptionListItem term="When, {city} time">
                {fullFormat(timeZone).format(new Date(at))}
              </DescriptionListItem>
              <DescriptionListItem term="When, UTC">
                {fullFormat("UTC").format(new Date(at))}
              </DescriptionListItem>
              <DescriptionListItem term="From">{from}</DescriptionListItem>
              <DescriptionListItem term="Type">{code}</DescriptionListItem>
            </DescriptionList>
            <Stack orientation="horizontal" gap={3} wrap="wrap">
              <Button
                size="small"
                kind="tertiary"
                on:click={() => showAllAbout(who)}
              >
                All about {who}
              </Button>
              <CopyButton
                size="sm"
                text={new URL(linkTo($address, event.id), window.location.href)
                  .href}
                iconDescription="Copy link"
              />
            </Stack>
            <Accordion>
              <AccordionItem title="All data">
                <CodeSnippet
                  type="multi"
                  code={JSON.stringify(event, null, 2)}
                />
              </AccordionItem>
            </Accordion>
          </Stack>
        {:else if noEvent === "failed"}
          <EmptyState
            kind="error"
            size="sm"
            align="start"
            titleText="The event wasn't loaded"
            subtitleText="Try again, or come back later."
            retryText="Try again"
            on:retry={() => openEvent($eventId)}
          />
        {:else if noEvent === "missing"}
          <EmptyState
            size="sm"
            align="start"
            titleText="This event isn't in the log"
            subtitleText="Events are kept for 180 days."
          />
        {:else}
          <SkeletonText heading />
          <SkeletonText paragraph />
        {/if}
      </svelte:fragment>
    </ListDetail>
  </Stack>
</Section>

<style>
  .kinds {
    inline-size: 14rem;
  }

  .count {
    display: flex;
    align-items: center;
    font-size: 0.875rem;
    gap: 0.5rem;
    line-height: 1.125rem;
    min-block-size: 2rem;
  }
</style>
