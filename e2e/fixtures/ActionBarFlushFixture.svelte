<script lang="ts">
  import {
    ActionBar,
    ActionBarButton,
    ActionBarGroup,
    ActionBarItem,
    ActionBarText,
    defineFacets,
    Dropdown,
    Search,
    TimeRangePicker,
    TokenSearch,
    Truncate,
  } from "carbon-components-svelte";
  import ChevronDown from "carbon-icons-svelte/lib/ChevronDown.svelte";
  import Download from "carbon-icons-svelte/lib/Download.svelte";
  import Play from "carbon-icons-svelte/lib/Play.svelte";
  import RowExpand from "carbon-icons-svelte/lib/RowExpand.svelte";
  import Settings from "carbon-icons-svelte/lib/Settings.svelte";
  import SidePanelOpen from "carbon-icons-svelte/lib/SidePanelOpen.svelte";
  import SplitScreen from "carbon-icons-svelte/lib/SplitScreen.svelte";

  let view = "one";
  let query = "level:error service:ledger-writer";

  const facets = defineFacets([
    {
      key: "level",
      label: "Level",
      type: "list",
      options: [
        { value: "error", label: "error" },
        { value: "warn", label: "warn" },
      ],
    },
    {
      key: "service",
      label: "Service",
      type: "list",
      options: [
        { value: "ledger-writer", label: "ledger-writer" },
        { value: "pgpool", label: "pgpool" },
      ],
    },
  ]);
</script>

<div id="logs" style="margin-block-end: 1rem">
  <ActionBar flush labelText="Logs">
    <ActionBarButton labelText="Fields" icon={SidePanelOpen} pressed />
    <ActionBarButton
      labelText="eu-de, production"
      icon={ChevronDown}
      iconOnly={false}
    />
    <ActionBarItem grow>
      <TokenSearch
        size="lg"
        hideLabel
        labelText="Query"
        {facets}
        bind:value={query}
      />
    </ActionBarItem>
    <ActionBarItem>
      <TimeRangePicker
        labelText="Time"
        now="2026-11-06T09:30:00Z"
        timeZone="UTC"
      />
    </ActionBarItem>
    <ActionBarButton
      labelText="Live"
      icon={Play}
      iconOnly={false}
      iconPosition="start"
    />
  </ActionBar>
</div>

<div id="change" style="margin-block-end: 1rem">
  <ActionBar flush labelText="Change">
    <ActionBarText grow
      ><strong>4 files</strong> <bdi>+91 −3</bdi></ActionBarText
    >
    <ActionBarText>2 of 4 viewed</ActionBarText>
    <ActionBarGroup labelText="View" selection="single" bind:value={view}>
      <ActionBarButton labelText="One column" icon={RowExpand} value="one" />
      <ActionBarButton labelText="Two columns" icon={SplitScreen} value="two" />
    </ActionBarGroup>
    <ActionBarButton labelText="Settings" icon={Settings} />
    <ActionBarButton labelText="Request changes" />
    <ActionBarButton labelText="Approve" kind="primary" pinned />
  </ActionBar>
</div>

<div id="path" style="margin-block-end: 1rem">
  <ActionBar flush labelText="File">
    <ActionBarText grow>
      <Truncate clamp="front">
        platform / services / ledger / internal / pgpool /
        <strong>pgpool.go</strong>
      </Truncate>
    </ActionBarText>
    <ActionBarButton labelText="Download" icon={Download} />
    <ActionBarButton labelText="Edit" />
  </ActionBar>
</div>

<div id="query">
  {#each ["xs", "sm", "md", "lg"] as const as size (size)}
    <ActionBar flush {size} labelText="Query {size}">
      <ActionBarItem>
        <Dropdown
          size="sm"
          hideLabel
          labelText="Source"
          selectedId="ledger"
          items={[
            { id: "ledger", text: "ledger, replica" },
            { id: "orders", text: "orders" },
          ]}
        />
      </ActionBarItem>
      <ActionBarItem grow minWidth="8rem">
        <Search size="lg" labelText="Find {size}" placeholder="Find" />
      </ActionBarItem>
      <ActionBarText><strong>6 rows</strong> 84 ms</ActionBarText>
      <ActionBarButton labelText="Download" icon={Download} />
      <ActionBarButton labelText="Explain" />
      <ActionBarButton
        labelText="Run"
        icon={Play}
        iconOnly={false}
        iconPosition="start"
        kind="primary"
        pinned
      />
    </ActionBar>
  {/each}
</div>
