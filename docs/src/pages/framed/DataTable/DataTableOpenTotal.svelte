<script>
  import {
    Box,
    Breadcrumb,
    BreadcrumbItem,
    DataTable,
    Heading,
    Link,
    queryParam,
    Stack,
    Text,
  } from "carbon-components-svelte";
  import { tick } from "svelte";

  const regions = { fra: "Frankfurt", dal: "Dallas", tok: "Tokyo" };
  const services = {
    vpc: "Virtual Server",
    iks: "Kubernetes Service",
    cos: "Object Storage",
    db2: "Db2 on Cloud",
  };
  const months = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ");
  const accounts = ["Payments", "Risk", "Claims"];

  // Simulate a server. Every total is a sum of these charges, read at one
  // time, so a total and its rows always add up.
  const asOf = "Dec 22, 2026, 9:40 AM";
  const charges = Object.keys(regions).flatMap((region, r) =>
    Object.keys(services).flatMap((service, s) =>
      months.flatMap((_, month) =>
        accounts.map((account, a) => ({
          id: `CH-${10000 + ((r * 4 + s) * 12 + month) * 3 + a}`,
          region,
          service,
          month,
          account,
          date: `${months[month]} ${3 + a * 9}, 2026`,
          amount: 2400 + ((r * 7 + s * 13 + month * 5 + a * 11) % 17) * 310,
        })),
      ),
    ),
  );

  // A scope is what a total covers: "fra.iks.m11" is Kubernetes Service in
  // Frankfurt in November, and "fra..q4" is all of Frankfurt in Q4.
  const write = ({ region = "", service = "", period }) =>
    [region, service, period].join(".");
  function read(text) {
    const [region, service, period] = text.split(".");
    return { region, service, period };
  }

  function isScope(text) {
    const { region, service, period } = read(text);
    return (
      (!region || region in regions) &&
      (!service || service in services) &&
      /^(y|q[1-4]|m([1-9]|1[0-2]))$/.test(period)
    );
  }

  function monthsOf(period) {
    if (period === "y") return months.map((_, month) => month);
    const n = Number(period.slice(1));
    return period[0] === "q" ? [n * 3 - 3, n * 3 - 2, n * 3 - 1] : [n - 1];
  }
  function partsOf(period) {
    if (period === "y") return ["q1", "q2", "q3", "q4"];
    if (period[0] === "q") return monthsOf(period).map((m) => `m${m + 1}`);
    return [];
  }
  function periodName(period) {
    if (period === "y") return "2026";
    return period[0] === "q"
      ? period.toUpperCase()
      : months[monthsOf(period)[0]];
  }

  function nameOf({ region, service, period }) {
    const place = regions[region] ?? "All regions";
    const year = period === "y" ? "" : " 2026";
    return `${service ? `${services[service]} in ` : ""}${place}, ${periodName(period)}${year}`;
  }
  const chargesIn = ({ region, service, period }) =>
    charges.filter(
      (charge) =>
        (!region || charge.region === region) &&
        (!service || charge.service === service) &&
        monthsOf(period).includes(charge.month),
    );
  const totalOf = (scope) =>
    chargesIn(scope).reduce((sum, charge) => sum + charge.amount, 0);
  const format = (amount) => amount.toLocaleString("en-US");

  // The path is in the address, so that Back, Forward and a copied link
  // work. An entry in the history for each step needs `pushState`.
  const path = queryParam("open", {
    defaultValue: "",
    parse: (raw) => (raw.split(",").every(isScope) ? raw : undefined),
    replace: (href) => {
      let state = history.state;
      // docs-only:start
      // Opt out of this docs site's router, which intercepts history calls.
      state = { ...state, useRoutify: false };
      // docs-only:end
      history.pushState(state, "", href);
    },
  });
  const stepsOf = (path) => ["..y", ...path.split(",").filter(Boolean)];
  const pathOf = (steps) => steps.slice(1).join(",");
  const hrefOf = (steps) => `?open=${pathOf(steps)}`;

  $: steps = stepsOf($path);
  $: scope = read(steps[steps.length - 1]);
  $: by = scope.service ? null : scope.region ? "service" : "region";
  $: names = by === "region" ? regions : services;
  $: periods = [...partsOf(scope.period), scope.period];
  $: headers = by
    ? [
        { key: "name", value: by === "region" ? "Region" : "Service" },
        ...periods.map((period) => ({
          key: period,
          value: period === scope.period ? "Total" : periodName(period),
          columnAlign: /** @type {const} */ ("end"),
        })),
      ]
    : [
        { key: "id", value: "Charge" },
        { key: "date", value: "Date", sort: /** @type {const} */ (false) },
        { key: "account", value: "Account" },
        {
          key: "amount",
          value: "Amount",
          columnAlign: /** @type {const} */ ("end"),
          display: format,
        },
      ];
  $: rows = by
    ? Object.keys(names).map((id) => ({
        id,
        name: names[id],
        ...Object.fromEntries(
          periods.map((period) => [
            period,
            totalOf({ ...scope, [by]: id, period }),
          ]),
        ),
      }))
    : chargesIn(scope);

  /** @type {HTMLDivElement | null} */
  let page = null;
  let shown = stepsOf($path);
  $: moveFocus(steps);

  // Going in, focus the title, which says what opened. Going back, focus the
  // total that led to the rows we just left.
  async function moveFocus(next) {
    const before = shown;
    shown = next;
    if (pathOf(next) === pathOf(before)) return;
    await tick();
    const back =
      next.length < before.length &&
      next.every((step, i) => step === before[i]);
    const opened = pathOf(before.slice(0, next.length + 1));
    page
      ?.querySelector(
        back ? `[data-open="${CSS.escape(opened)}"]` : "[data-title]",
      )
      ?.focus();
  }

  function open(event, steps) {
    // Leave a new tab or window to the browser.
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
      return;
    }
    event.preventDefault();
    $path = pathOf(steps);
  }
</script>

<Box bind:ref={page}>
  <Box fill="layer-01" padding={5}>
    {#if steps.length > 1}
      <Breadcrumb noTrailingSlash aria-label="Path to these rows">
        {#each steps.slice(0, -1) as step, i (step)}
          {@const target = steps.slice(0, i + 1)}
          <BreadcrumbItem
            href={hrefOf(target)}
            on:click={(event) => open(event, target)}
          >
            {nameOf(read(step))}
          </BreadcrumbItem>
        {/each}
      </Breadcrumb>
    {:else}
      <Text type="body-compact-01" color="secondary">
        Select an amount to see what it is made of.
      </Text>
    {/if}
    <Stack
      orientation="horizontal"
      wrap="wrap"
      align="baseline"
      justify="space-between"
      gap={3}
    >
      <Heading type="heading-compact-02" tabindex={-1} data-title>
        {nameOf(scope)}
      </Heading>
      <Text type="body-compact-01" color="secondary">
        {rows.length}
        {by ? `${by}s` : "charges"}, ${format(totalOf(scope))}, as of {asOf}
      </Text>
    </Stack>
  </Box>
  {#key $path}
    <DataTable sortable size="short" {headers} {rows}>
      <svelte:fragment slot="cell" let:row let:cell>
        {#if by && cell.key !== "name"}
          {@const target = { ...scope, [by]: row.id, period: cell.key }}
          {@const next = [...steps, write(target)]}
          <Link
            inline
            muted
            href={hrefOf(next)}
            data-open={pathOf(next)}
            aria-label="{nameOf(target)}: {format(cell.value)} US dollars"
            on:click={(event) => open(event, next)}
          >
            {format(cell.value)}
          </Link>
        {:else}
          {cell.display ? cell.display(cell.value, row) : cell.value}
        {/if}
      </svelte:fragment>
      <svelte:fragment slot="footerCell" let:header let:index>
        {#if index === 0}
          Total
        {:else if header.key === scope.period || header.key === "amount"}
          {format(totalOf(scope))}
        {:else if by}
          {@const target = { ...scope, period: header.key }}
          {@const next = [...steps, write(target)]}
          <Link
            inline
            muted
            href={hrefOf(next)}
            data-open={pathOf(next)}
            aria-label="{nameOf(target)}: {format(totalOf(target))} US dollars"
            on:click={(event) => open(event, next)}
          >
            <Text tag="strong" type="inherit" weight="semibold">
              {format(totalOf(target))}
            </Text>
          </Link>
        {/if}
      </svelte:fragment>
    </DataTable>
  {/key}
</Box>
