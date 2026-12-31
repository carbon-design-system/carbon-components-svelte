<script lang="ts">
  import {
    Accordion,
    AccordionItem,
    CopyInput,
    DateRangePicker,
    FileDownloadItem,
    FileUploaderItem,
    MultiSelect,
    OverflowMenu,
    OverflowMenuItem,
    PeoplePicker,
    TimePicker,
    TimeRangePicker,
    ToolbarMenu,
    TooltipIcon,
  } from "carbon-components-svelte";
  import CheckmarkIcon from "./CheckmarkIcon.svelte";
</script>

<!-- Disabled icons that a theme color fills. Each can be read in forced colors. -->
<div class="grid">
  <Accordion disabled>
    <AccordionItem title="Backups" />
  </Accordion>
  <CopyInput
    disabled
    type="password"
    revealMode="toggle"
    labelText="Token"
    value="abc"
  />
  <DateRangePicker disabled labelText="Dates" />
  <TimePicker parse disabled labelText="Start" />
  <TimeRangePicker
    disabled
    labelText="Hours"
    now="2026-11-06T09:30:00Z"
    timeZone="UTC"
    hourCycle="h23"
    value={{ from: "now/d", to: "now" }}
  />
  <PeoplePicker disabled labelText="Reviewers" />
  <FileUploaderItem disabled status="edit" name="report.pdf" />
  <FileDownloadItem disabled name="invoice.pdf" />
  <MultiSelect
    readonly
    labelText="Regions"
    items={[{ id: "us-east", text: "US East" }]}
    selectedIds={["us-east"]}
  />
  <div class="row">
    <TooltipIcon disabled icon={CheckmarkIcon} tooltipText="Checked" />
    <OverflowMenu disabled iconDescription="Actions" />
    <ToolbarMenu disabled />
  </div>
  <div data-testid="menu">
    <OverflowMenu open iconDescription="More actions">
      <OverflowMenuItem disabled icon={CheckmarkIcon} text="Approve" />
    </OverflowMenu>
  </div>
</div>

<style>
  .grid {
    display: grid;
    gap: 1rem;
    max-inline-size: 20rem;
    padding: 1rem 1rem 6rem;
  }

  .row {
    display: flex;
  }
</style>
