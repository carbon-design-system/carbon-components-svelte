<script lang="ts">
  import {
    Accordion,
    AccordionItem,
    Button,
    Checkbox,
    Content,
    ContentSwitcher,
    DataTable,
    DateCalendar,
    DatePicker,
    DatePickerInput,
    Dropdown,
    Form,
    Header,
    HeaderGlobalAction,
    HeaderNav,
    HeaderNavItem,
    HeaderUtilities,
    InlineNotification,
    Link,
    Menu,
    MenuDivider,
    MenuItem,
    NumberInput,
    ProgressBar,
    ProgressIndicator,
    ProgressStep,
    RadioButton,
    RadioButtonGroup,
    RadioTile,
    Slider,
    SubHeader,
    Switch,
    Tab,
    Tabs,
    Tag,
    TextInput,
    Theme,
    Tile,
    TileGroup,
    Toggle,
    Toolbar,
    ToolbarContent,
    ToolbarSearch,
    UserAvatar,
    UserAvatarGroup,
  } from "carbon-components-svelte";
  import type { CarbonTheme } from "carbon-components-svelte/src/Theme/Theme.svelte";
  import type { ThemeTokens } from "carbon-components-svelte/src/Theme/create-theme.js";
  import {
    BarChart,
    LineChart,
    SpanWaterfall,
    TargetIndicator,
  } from "carbon-components-svelte/viz";
  import Add from "carbon-icons-svelte/lib/Add.svelte";
  import ArrowRight from "carbon-icons-svelte/lib/ArrowRight.svelte";
  import Copy from "carbon-icons-svelte/lib/Copy.svelte";
  import Edit from "carbon-icons-svelte/lib/Edit.svelte";
  import Export from "carbon-icons-svelte/lib/Export.svelte";
  import Filter from "carbon-icons-svelte/lib/Filter.svelte";
  import Launch from "carbon-icons-svelte/lib/Launch.svelte";
  import NotificationIcon from "carbon-icons-svelte/lib/Notification.svelte";
  import SearchIcon from "carbon-icons-svelte/lib/Search.svelte";
  import TrashCan from "carbon-icons-svelte/lib/TrashCan.svelte";
  import UserIcon from "carbon-icons-svelte/lib/UserAvatar.svelte";
  import { onMount } from "svelte";
  import { addFonts } from "../../../theme-looks";
  import {
    BUDGET,
    CENTERS,
    DOMAIN,
    INVOICES,
    JUNE,
    LIMIT,
    money,
    months,
    RUN,
    TO_DATE,
    WAYS,
  } from "./_budget";

  let theme: CarbonTheme = "white";
  let tokens: ThemeTokens = {};

  // The theme builder sends each change.
  onMount(() => {
    function receive({ origin, source, data }: MessageEvent) {
      if (origin !== location.origin || source !== parent) return;
      if (data?.type !== "theme-preview") return;
      ({ theme, tokens } = data);
    }
    addFonts();
    addEventListener("message", receive);
    parent.postMessage({ type: "theme-preview-ready" }, location.origin);
    return () => removeEventListener("message", receive);
  });

  let way = "move";
  let menuOpen = false;
  let menuAnchor: HTMLElement | null = null;
  $: picked = WAYS.find(({ id }) => id === way) ?? WAYS[0];

  const COLORS: Record<string, "red" | "green" | "blue" | "gray"> = {
    "Over budget": "red",
    "On track": "green",
    "In review": "blue",
    "On hold": "gray",
  };

  const headers = [
    { key: "name", value: "Cost center" },
    { key: "owner", value: "Owner" },
    { key: "state", value: "Status" },
    { key: "spent", value: "Spent this year", sort: false },
  ] as const;
</script>

<Theme {theme} {tokens} />

<Header companyName="Corsby" platformName="Finance" href="#top">
  <HeaderNav aria-label="Pages">
    <HeaderNavItem href="#b" text="Budgets" isSelected />
    <HeaderNavItem href="#i" text="Invoices" />
    <HeaderNavItem href="#s" text="Suppliers" />
    <HeaderNavItem href="#r" text="Reports" />
  </HeaderNav>
  <HeaderUtilities>
    <HeaderGlobalAction iconDescription="Search" icon={SearchIcon} />
    <HeaderGlobalAction
      iconDescription="Notifications"
      icon={NotificationIcon}
    />
    <HeaderGlobalAction
      iconDescription="Profile"
      icon={UserIcon}
      tooltipAlignment="end"
    />
  </HeaderUtilities>
</Header>

<Content class="budget">
  <SubHeader title="Operations" detail="2026">
    <Link slot="parent" href="#b">Budgets</Link>
    <Tag slot="status" size="sm" type="blue">Open</Tag>
    <HeaderNav aria-label="Operations">
      <HeaderNavItem href="#1" text="Overview" isSelected />
      <HeaderNavItem href="#2" text="Invoices" count={528} />
      <HeaderNavItem href="#3" text="Suppliers" count={38} />
      <HeaderNavItem href="#4" text="History" />
    </HeaderNav>
    <Button slot="actions" kind="ghost" icon={Export}>Export</Button>
  </SubHeader>
  <div class="page">
    <Tile class="main">
      <div class="top">
        <div>
          <h2>Spend a month</h2>
          <p>In thousands of dollars</p>
        </div>
        <dl>
          <div>
            <dt>Spent</dt>
            <dd>{money(TO_DATE)}</dd>
          </div>
          <div>
            <dt>Budget</dt>
            <dd>{money(BUDGET)}</dd>
          </div>
          <div class:over={picked.over}>
            <dt>Year end</dt>
            <dd>{money(picked.total)}</dd>
          </div>
        </dl>
      </div>
      <LineChart
        data={months(picked).flatMap((m) => [
          { ...m, of: "Spent" },
          { month: m.month, spend: LIMIT, of: "Budget" },
        ])}
        x="month"
        y="spend"
        series="of"
        height={208}
        points="hover"
        yDomain={[300, 400]}
        colors={{
          Spent: "var(--cds-viz-interactive)",
          Budget: "var(--cds-viz-neutral)",
        }}
        forecastFrom={JUNE}
        forecastLabel="Forecast"
        labels="end"
        legend={false}
        locale="en-US"
        xFormat={(d) => d.toLocaleString("en-US", { month: "short" })}
        description="Spend a month against the budget of 350"
      />
    </Tile>
    <div class="ways">
      <TileGroup
        hideLegend
        legendText="Second half of the year"
        bind:selected={way}
      >
        {#each WAYS as w (w.id)}
          <RadioTile value={w.id}>
            <span class="way">
              <b>{money(w.total)}</b>
              <span>
                <strong>{w.name}</strong>
                <span>{w.note}</span>
              </span>
            </span>
          </RadioTile>
        {/each}
      </TileGroup>
      <Button size="xl" icon={ArrowRight}>Use this plan</Button>
    </div>

    <div class="wide">
      <DataTable
        title="Cost centers"
        headingLevel={2}
        size="medium"
        sortable
        radio
        selectedRowIds={["a"]}
        {headers}
        rows={CENTERS}
      >
        <Toolbar>
          <ToolbarContent>
            <ToolbarSearch persistent placeholder="Name or owner" />
            <Button kind="ghost" icon={Filter} iconDescription="Filter" />
            <Button icon={Add}>Add cost center</Button>
          </ToolbarContent>
        </Toolbar>
        <svelte:fragment slot="cell" let:row let:cell>
          {#if cell.key === "state"}
            <Tag size="sm" type={COLORS[row.state]}>{cell.value}</Tag>
          {:else if cell.key === "spent"}
            <span class="fill">
              <span>{money(row.spent)}</span>
              <TargetIndicator
                value={row.spent}
                target={row.budget}
                max={720}
                positive="down"
              />
            </span>
          {:else}
            {cell.value}
          {/if}
        </svelte:fragment>
      </DataTable>
    </div>
    <Tile class="form">
      <h2>New invoice</h2>
      <Form on:submit={(e) => e.preventDefault()}>
        <div class="fields">
          <TextInput labelText="Supplier" value="Harlow Office Supply" />
          <div class="two">
            <DatePicker
              datePickerType="single"
              value="07/17/2026"
              dateFormat="m/d/Y"
            >
              <DatePickerInput labelText="Due" />
            </DatePicker>
            <Dropdown
              labelText="Cost center"
              selectedId="b"
              items={CENTERS.map((c) => ({ id: c.id, text: c.name }))}
            />
          </div>
          <div class="two">
            <NumberInput labelText="Amount" value={1240} min={0} step={10} />
            <TextInput
              labelText="Purchase order"
              value="PO-4022"
              invalid
              invalidText="Needs 5 digits"
            />
          </div>
        </div>
        <div class="pair">
          <Checkbox labelText="Notify the owner" checked />
          <Button size="field" kind="secondary">Cancel</Button>
          <Button size="field">Save</Button>
        </div>
      </Form>
    </Tile>

    <Tile class="run">
      <h2>Payment run</h2>
      <SpanWaterfall
        data={RUN}
        id="id"
        start="start"
        end="end"
        parent={() => null}
        label="name"
        group="group"
        absolute
        utc
        locale="en-GB"
        size="lg"
        domain={DOMAIN}
        groups={{
          Done: "var(--cds-viz-neutral)",
          Now: "var(--cds-viz-interactive)",
          Next: "var(--cds-viz-muted)",
        }}
        criticalPath={false}
        legend={false}
      />
      <ProgressBar labelText="Paid" value={78} valueText="412 of 528" />
      <div class="people">
        <UserAvatarGroup max={4}>
          <UserAvatar name="Dana Whitfield" />
          <UserAvatar name="Marcus Cole" />
          <UserAvatar name="Priya Raman" />
          <UserAvatar name="Elena Sorel" />
        </UserAvatarGroup>
        <span>Approved at 09:51</span>
      </div>
    </Tile>
    <Tile>
      <BarChart
        title="Invoices a month"
        data={INVOICES}
        x="month"
        y="count"
        series="year"
        height={262}
        colors={{
          2025: "var(--cds-viz-muted)",
          2026: "var(--cds-viz-interactive)",
        }}
      />
    </Tile>
    <Tile class="cal">
      <DateCalendar
        value={new Date(2026, 6, 17)}
        today={new Date(2026, 6, 15)}
      />
      <dl class="day">
        <div>
          <dt>Due</dt>
          <dd>14</dd>
        </div>
        <div>
          <dt>Amount</dt>
          <dd>$68K</dd>
        </div>
        <div>
          <dt>Approved</dt>
          <dd>9</dd>
        </div>
        <div>
          <dt>Waiting</dt>
          <dd>5</dd>
        </div>
      </dl>
    </Tile>

    <Tile class="stack">
      <h2>Actions</h2>
      <div class="row">
        <Button size="field">Submit</Button>
        <Button size="field" kind="secondary">Hold</Button>
        <Button size="field" kind="danger">Delete</Button>
      </div>
      <div class="row">
        <Button size="small">Approve</Button>
        <Button size="small" kind="ghost">Skip</Button>
        <Button size="small" disabled>Locked</Button>
        <Button size="small" kind="ghost" icon={Edit} iconDescription="Edit" />
        <Button
          size="small"
          kind="ghost"
          icon={TrashCan}
          iconDescription="Delete"
        />
      </div>
      <div class="menu">
        <div bind:this={menuAnchor}>
          <Button
            size="field"
            kind="tertiary"
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            on:click={() => (menuOpen = !menuOpen)}>Invoice</Button
          >
        </div>
        {#if menuAnchor}
          <Menu
            anchor={menuAnchor}
            bind:open={menuOpen}
            labelText="Invoice"
            intrinsicWidth
            intrinsicAlign="start"
          >
            <MenuItem icon={Edit} labelText="Rename" shortcutText="R" />
            <MenuItem icon={Copy} labelText="Duplicate" shortcutText="D" />
            <MenuItem icon={Launch} labelText="Open supplier" />
            <MenuDivider />
            <MenuItem
              kind="danger"
              icon={TrashCan}
              labelText="Delete invoice"
            />
          </Menu>
        {/if}
      </div>
    </Tile>
    <Tile class="stack">
      <ContentSwitcher size="sm" selectedIndex={1}>
        <Switch text="Day" />
        <Switch text="Week" />
        <Switch text="Month" />
      </ContentSwitcher>
      <Tabs>
        <Tab label="Details" />
        <Tab label="Files" />
        <Tab label="History" />
      </Tabs>
      <div class="two">
        <div class="stack">
          <Toggle labelText="Reminders" toggled labelA="Off" labelB="On" />
          <RadioButtonGroup
            legendText="Pay by"
            selected="transfer"
            orientation="vertical"
          >
            <RadioButton labelText="Transfer" value="transfer" />
            <RadioButton labelText="Card" value="card" />
          </RadioButtonGroup>
        </div>
        <ProgressIndicator currentIndex={1} vertical>
          <ProgressStep complete label="Submitted" />
          <ProgressStep label="In review" />
          <ProgressStep label="Paid" />
        </ProgressIndicator>
      </div>
      <Slider
        labelText="Approval limit, thousands of dollars"
        value={12}
        max={40}
        fullWidth
      />
    </Tile>
    <Tile class="stack">
      <InlineNotification
        kind="warning"
        lowContrast
        hideCloseButton
        title="Over budget"
        subtitle="Cloud services, Travel"
      />
      <InlineNotification
        kind="success"
        lowContrast
        hideCloseButton
        title="June is closed"
        subtitle="July 3, Elena Sorel"
      />
      <div class="row">
        <Tag>Recurring</Tag>
        <Tag type="green">Paid</Tag>
        <Tag type="red">Overdue</Tag>
        <Tag type="blue">New</Tag>
        <Tag type="outline">Draft</Tag>
      </div>
      <Accordion size="sm">
        <AccordionItem open title="Payment terms">
          Net 30, with 2% off within 10 days.
        </AccordionItem>
        <AccordionItem title="Tax" />
        <AccordionItem title="Contacts" />
      </Accordion>
    </Tile>
  </div>
</Content>

<style>
  /* An app, not an example: it fills its frame. */
  :global(body.framed:has(.budget)) {
    padding: 0;
  }

  .page {
    display: grid;
    align-items: stretch;
    padding: max(var(--ccs-panel-gap, 0px), 12px);
    gap: max(var(--ccs-panel-gap, 0px), 12px);
    grid-template-columns: repeat(3, minmax(0, 1fr));
    grid-auto-flow: dense;
  }

  .page :global(.main),
  .wide {
    grid-column: span 2;
  }

  h2 {
    font-family: var(--ccs-font-heading, inherit);
    font-size: var(--cds-heading-01-font-size, 0.875rem);
    font-weight: 600;
    line-height: 1.375;
  }

  p,
  dt {
    color: var(--cds-text-secondary);
    font-size: 0.875rem;
    line-height: 1.25rem;
  }

  .top {
    display: flex;
    justify-content: space-between;
    margin-block-end: 1rem;
  }

  dl {
    display: flex;
    gap: 2rem;
  }

  dd {
    margin: 0;
    font-family: var(--ccs-font-heading, inherit);
    font-size: 1.75rem;
    font-variant-numeric: tabular-nums;
    line-height: 2rem;
    white-space: nowrap;
  }

  .over dd {
    color: var(--cds-text-error);
  }

  .ways {
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    gap: 0.75rem;
  }

  .ways > :global(.bx--btn) {
    inline-size: 100%;
    max-inline-size: none;
  }

  .way {
    display: grid;
    align-items: center;
    gap: 1rem;
    grid-template-columns: auto 1fr;
  }

  .way b {
    font-family: var(--ccs-font-heading, inherit);
    font-size: 1.75rem;
    font-variant-numeric: tabular-nums;
    font-weight: 400;
    line-height: 2rem;
  }

  .way > span {
    display: grid;
  }

  .way strong {
    font-weight: 600;
  }

  .page :global(.run) {
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    gap: 0.75rem;
  }

  .page :global(.cal) {
    display: grid;
    align-items: start;
    gap: 0.75rem;
    grid-template-columns: auto 1fr;
  }

  .day {
    flex-direction: column;
    gap: 1.25rem;
    padding-block-start: 0.5rem;
  }

  .fill {
    display: grid;
    align-items: center;
    gap: 0.75rem;
    grid-template-columns: 3rem minmax(4rem, 1fr);
  }

  .fields {
    display: grid;
    gap: 1rem;
    margin-block: 1rem;
  }

  .two {
    display: grid;
    gap: 1rem;
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .pair {
    display: flex;
    align-items: center;
    gap: 0.5rem;
  }

  .pair > :global(:first-child) {
    flex: 1;
  }

  .page :global(.stack) {
    display: grid;
    align-content: start;
    grid-template-columns: minmax(0, 1fr);
    gap: 1.25rem;
  }

  .row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.5rem;
  }

  .people {
    display: flex;
    align-items: center;
    color: var(--cds-text-secondary);
    font-size: 0.875rem;
    gap: 0.75rem;
  }

  @media (max-width: 74.98rem) {
    .page {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }

  @media (max-width: 41.98rem) {
    .page {
      grid-template-columns: minmax(0, 1fr);
    }

    .page :global(.main),
    .wide {
      grid-column: auto;
    }

    .wide {
      min-inline-size: 0;
    }

    .top {
      flex-direction: column;
      gap: 0.75rem;
    }

    .top dl {
      gap: 1.25rem;
    }

    .top dd {
      font-size: 1.5rem;
    }

    .page :global(.cal) {
      grid-template-columns: minmax(0, 1fr);
    }

    .day {
      flex-flow: wrap;
      gap: 1rem 2rem;
    }

    .pair {
      flex-wrap: wrap;
    }

    .pair > :global(:first-child) {
      flex-basis: 100%;
    }
  }

  :global(.budget.bx--content) {
    --ccs-content-padding: 0px;

    padding: 0;
  }
</style>
