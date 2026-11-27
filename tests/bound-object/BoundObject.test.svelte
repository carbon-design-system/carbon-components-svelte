<script lang="ts">
  import AILabel from "carbon-components-svelte/AILabel/AILabel.svelte";
  import Breakpoint from "carbon-components-svelte/Breakpoint/Breakpoint.svelte";
  import Checkbox from "carbon-components-svelte/Checkbox/Checkbox.svelte";
  import CidrInput from "carbon-components-svelte/CidrInput/CidrInput.svelte";
  import ComboBox from "carbon-components-svelte/ComboBox/ComboBox.svelte";
  import ContentSwitcher from "carbon-components-svelte/ContentSwitcher/ContentSwitcher.svelte";
  import Switch from "carbon-components-svelte/ContentSwitcher/Switch.svelte";
  import ContextMenu from "carbon-components-svelte/ContextMenu/ContextMenu.svelte";
  import ContextMenuGroup from "carbon-components-svelte/ContextMenu/ContextMenuGroup.svelte";
  import ContextMenuOption from "carbon-components-svelte/ContextMenu/ContextMenuOption.svelte";
  import DataTable from "carbon-components-svelte/DataTable/DataTable.svelte";
  import Toolbar from "carbon-components-svelte/DataTable/Toolbar.svelte";
  import ToolbarContent from "carbon-components-svelte/DataTable/ToolbarContent.svelte";
  import ToolbarSearch from "carbon-components-svelte/DataTable/ToolbarSearch.svelte";
  import DateRangePicker from "carbon-components-svelte/DateRangePicker/DateRangePicker.svelte";
  import DurationInput from "carbon-components-svelte/DurationInput/DurationInput.svelte";
  import FileUploaderButton from "carbon-components-svelte/FileUploader/FileUploaderButton.svelte";
  import ImageLoader from "carbon-components-svelte/ImageLoader/ImageLoader.svelte";
  import MultiSelect from "carbon-components-svelte/MultiSelect/MultiSelect.svelte";
  import PeoplePicker from "carbon-components-svelte/PeoplePicker/PeoplePicker.svelte";
  import PinCodeInput from "carbon-components-svelte/PinCodeInput/PinCodeInput.svelte";
  import ProgressIndicator from "carbon-components-svelte/ProgressIndicator/ProgressIndicator.svelte";
  import ProgressStep from "carbon-components-svelte/ProgressIndicator/ProgressStep.svelte";
  import RecurrencePicker from "carbon-components-svelte/RecurrencePicker/RecurrencePicker.svelte";
  import Search from "carbon-components-svelte/Search/Search.svelte";
  import RangeSlider from "carbon-components-svelte/Slider/RangeSlider.svelte";
  import Slider from "carbon-components-svelte/Slider/Slider.svelte";
  import Tab from "carbon-components-svelte/Tabs/Tab.svelte";
  import Tabs from "carbon-components-svelte/Tabs/Tabs.svelte";
  import TabsVertical from "carbon-components-svelte/Tabs/TabsVertical.svelte";
  import SelectableTile from "carbon-components-svelte/Tile/SelectableTile.svelte";
  import SelectableTileGroup from "carbon-components-svelte/Tile/SelectableTileGroup.svelte";
  import TimeRangePicker from "carbon-components-svelte/TimeRangePicker/TimeRangePicker.svelte";
  import TokenSearch from "carbon-components-svelte/TokenSearch/TokenSearch.svelte";
  import Tooltip from "carbon-components-svelte/Tooltip/Tooltip.svelte";
  import TreeSelect from "carbon-components-svelte/TreeSelect/TreeSelect.svelte";

  export let component: string;
  /** The one object that every prop is bound to. */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- bound to props of many types
  export let state: Record<string, any>;

  const items = [
    { id: "0", text: "Slack" },
    { id: "1", text: "Email" },
  ];
  const MAY: [Date, Date] = [new Date(2026, 4, 1), new Date(2026, 4, 31)];
  const headers = [{ key: "name", value: "Name" }] as const;
  const rows = [
    { id: "a", name: "Load balancer 1" },
    { id: "b", name: "Database 2" },
  ];
  const start = new Date(2026, 11, 8);
</script>

{#each ["a", "b"] as key (key)}
  {#if component === "Slider"}
    <Slider labelText={key} max={30} bind:value={state[key]} />
  {:else if component === "RangeSlider"}
    <RangeSlider
      labelText={key}
      max={30}
      bind:value={state[key]}
      bind:valueUpper={state[`${key}Upper`]}
    />
  {:else if component === "AILabel"}
    <AILabel bind:edited={state[`${key}Edited`]} bind:open={state[key]} />
  {:else if component === "Breakpoint"}
    <Breakpoint bind:size={state[key]} bind:sizes={state[`${key}Sizes`]} />
  {:else if component === "Checkbox"}
    <Checkbox
      labelText={key}
      value={key}
      bind:group={state.group}
      bind:checked={state[key]}
    />
  {:else if component === "CidrInput"}
    <CidrInput
      labelText={key}
      bind:value={state[key]}
      bind:valid={state[`${key}Valid`]}
    />
  {:else if component === "ComboBox"}
    <ComboBox labelText={key} {items} bind:value={state[key]} />
  {:else if component === "ContentSwitcher"}
    <ContentSwitcher bind:selectedId={state[key]}>
      <Switch id="{key}1" text="1" />
      <Switch id="{key}2" text="2" />
    </ContentSwitcher>
  {:else if component === "ContextMenuGroup"}
    <ContextMenu open>
      <ContextMenuGroup selectedIds={["a"]}>
        <ContextMenuOption
          id={key}
          labelText={key}
          bind:selected={state[key]}
        />
      </ContextMenuGroup>
    </ContextMenu>
  {:else if component === "DataTable"}
    <DataTable
      batchExpansion
      {headers}
      {rows}
      bind:expandable={state[key]}
      bind:expandedRowIds={state[`${key}Ids`]}
    />
  {:else if component === "DateRangePicker"}
    <DateRangePicker
      labelText={key}
      presets={[{ id: "may", label: state[key], value: () => MAY }]}
      bind:value={state[`${key}Value`]}
      bind:dates={state[`${key}Dates`]}
    />
  {:else if component === "DurationInput"}
    <DurationInput labelText={key} bind:value={state[key]} />
  {:else if component === "FileUploaderButton"}
    <FileUploaderButton
      bind:labelText={state[key]}
      bind:files={state[`${key}Files`]}
    />
  {:else if component === "ImageLoader"}
    <ImageLoader
      src="{key}.png"
      bind:loading={state[key]}
      bind:loaded={state[`${key}Loaded`]}
      bind:error={state[`${key}Error`]}
    />
  {:else if component === "MultiSelect"}
    <MultiSelect
      labelText={key}
      filterable
      {items}
      bind:value={state[key]}
      bind:highlightedId={state[`${key}Id`]}
    />
  {:else if component === "PeoplePicker"}
    <PeoplePicker
      labelText={key}
      bind:value={state[key]}
      bind:unresolved={state[`${key}Unresolved`]}
    />
  {:else if component === "MultiSelect sortedItems"}
    <MultiSelect labelText={key} {items} bind:sortedItems={state[key]} />
  {:else if component === "PinCodeInput"}
    <PinCodeInput
      labelText={key}
      bind:code={state[`${key}Code`]}
      bind:value={state[key]}
      bind:complete={state[`${key}Complete`]}
    />
  {:else if component === "ProgressIndicator"}
    <ProgressIndicator bind:selectedId={state[key]}>
      <ProgressStep id="{key}1" label="1" complete />
      <ProgressStep id="{key}2" label="2" complete />
    </ProgressIndicator>
  {:else if component === "ProgressStep"}
    <ProgressIndicator>
      {#each ["1", "2"] as step (step)}
        <ProgressStep
          label="{key}{step}"
          bind:complete={state[`${key}${step}Complete`]}
          bind:current={state[`${key}${step}`]}
        />
      {/each}
    </ProgressIndicator>
  {:else if component === "RecurrencePicker"}
    <RecurrencePicker
      labelText={key}
      startDate={start}
      bind:value={state[key]}
      bind:rule={state[`${key}Rule`]}
    />
  {:else if component === "Search"}
    <Search
      expandable
      labelText={key}
      bind:value={state[`${key}Value`]}
      bind:expanded={state[key]}
    />
  {:else if component === "SelectableTile"}
    <SelectableTileGroup legendText={key} selected={["a"]}>
      <SelectableTile value={key} bind:selected={state[key]}>
        {key}
      </SelectableTile>
    </SelectableTileGroup>
  {:else if component === "Tabs"}
    <Tabs bind:selectedId={state[key]}>
      <Tab id="{key}1" label="1" />
      <Tab id="{key}2" label="2" />
    </Tabs>
  {:else if component === "TabsVertical"}
    <TabsVertical bind:selectedId={state[key]}>
      <Tab id="{key}1" label="1" />
      <Tab id="{key}2" label="2" />
    </TabsVertical>
  {:else if component === "TimeRangePicker"}
    <TimeRangePicker
      labelText={key}
      now="2026-11-06T17:30:00Z"
      ranges={[{ id: "1h", text: state[key], from: "now-1h", to: "now" }]}
      refresh="auto"
      bind:value={state[`${key}Value`]}
      bind:timeZone={state[`${key}Zone`]}
      bind:refreshInterval={state[`${key}Every`]}
      bind:open={state[`${key}Open`]}
    />
  {:else if component === "TokenSearch"}
    <TokenSearch
      labelText={key}
      facets={[{ key: "name", label: "Name", type: "list", options: [] }]}
      bind:value={state[key]}
      bind:query={state[`${key}Query`]}
    />
  {:else if component === "ToolbarSearch"}
    <DataTable {headers} {rows}>
      <Toolbar>
        <ToolbarContent>
          <ToolbarSearch
            labelText={key}
            shouldFilterRows
            bind:value={state[key]}
            bind:expanded={state[`${key}Expanded`]}
            bind:filteredRowIds={state[`${key}Ids`]}
          />
        </ToolbarContent>
      </Toolbar>
    </DataTable>
  {:else if component === "Tooltip"}
    <Tooltip
      triggerText={key}
      bind:open={state[key]}
      bind:refTooltip={state[`${key}Ref`]}
    >
      {key}
    </Tooltip>
  {:else if component === "TreeSelect"}
    <TreeSelect
      labelText={key}
      selectionMode={key === "b" ? "checkbox" : "single"}
      nodes={[
        {
          id: "eu",
          text: state[`${key}Text`],
          nodes: [{ id: "fr", text: "France" }],
        },
      ]}
      bind:selectedId={state[key]}
      bind:path={state[`${key}Path`]}
      bind:checkedIds={state[`${key}Ids`]}
      bind:indeterminateIds={state[`${key}Partial`]}
      bind:expandedIds={state[`${key}Expanded`]}
    />
  {/if}
{/each}
