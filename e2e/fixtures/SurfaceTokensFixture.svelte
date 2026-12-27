<script lang="ts">
  import {
    Button,
    ButtonSet,
    Card,
    CardBody,
    Checkbox,
    ClickableTile,
    Content,
    DataTable,
    ExpandableTile,
    Header,
    HeaderGlobalAction,
    HeaderUtilities,
    Pagination,
    RadioTile,
    SelectableTile,
    TileGroup,
    Toggle,
    Toolbar,
    ToolbarContent,
    ToolbarSearch,
  } from "carbon-components-svelte";
  import Help from "carbon-icons-svelte/lib/Help.svelte";

  // `?plain` leaves the tokens out.
  const isPlain = new URLSearchParams(location.search).has("plain");
  if (!isPlain) document.documentElement.classList.add("surface-tokens");

  const headers = [
    { key: "step", value: "Step" },
    { key: "minutes", value: "Minutes" },
  ] as const;
  const rows = [
    { id: "interest", step: "Interest", minutes: 41 },
    { id: "statements", step: "Statements", minutes: 96 },
    { id: "archive", step: "Archive", minutes: 12 },
  ];
</script>

<Header companyName="Nordhavn" platformName="Night batch">
  <HeaderUtilities>
    <HeaderGlobalAction iconDescription="Help" icon={Help} />
  </HeaderUtilities>
</Header>
<Content>
  <div class="page">
    <TileGroup legendText="Restart from" selected="statements">
      <RadioTile value="statements">Statements, done at 04:10</RadioTile>
      <RadioTile value="interest">Interest, done at 04:51</RadioTile>
      <RadioTile value="start" disabled>The start, too late today</RadioTile>
    </TileGroup>
    <div class="column">
      <ClickableTile href="#log">Open the log of last night</ClickableTile>
      <SelectableTile selected>Tell the branches</SelectableTile>
      <ExpandableTile>
        <div slot="above">Why it stopped</div>
        <div slot="below">The disk of node 4 was full at 03:22.</div>
      </ExpandableTile>
      <Card>
        <CardBody>Statements must be out by 06:00.</CardBody>
      </Card>
    </div>
    <div>
      <DataTable
        selectable
        selectedRowIds={["interest"]}
        size="short"
        title="Steps left"
        {headers}
        {rows}
      >
        <Toolbar size="sm">
          <ToolbarContent>
            <ToolbarSearch persistent />
          </ToolbarContent>
        </Toolbar>
      </DataTable>
      <Pagination totalItems={3} pageSizeInputDisabled />
    </div>
    <div class="column">
      <ButtonSet>
        <Button kind="secondary">Hold</Button>
        <Button>Restart</Button>
      </ButtonSet>
      <Button disabled>Restart</Button>
      <Checkbox checked labelText="Tell me when it's done" />
      <Toggle toggled labelText="Retry" />
    </div>
  </div>
</Content>

<style>
  :global(.surface-tokens) {
    --cds-button-secondary-text: var(--cds-text-primary);
    --ccs-page-fill: linear-gradient(
      var(--cds-background),
      var(--cds-layer-accent-01)
    );
    --ccs-bar-fill: linear-gradient(
      90deg,
      var(--cds-background),
      var(--cds-layer-accent-01)
    );
    --ccs-bar-edge: 1px solid #4589ff;
    --ccs-bar-shadow: 0 0.25rem 1rem rgb(0 0 0 / 0.3);
    --ccs-panel-fill: linear-gradient(
      var(--cds-layer-01),
      var(--cds-background)
    );
    --ccs-panel-color: var(--cds-background);
    --ccs-panel-edge: 1px solid var(--cds-border-subtle);
    --ccs-panel-shadow: 0 0.25rem 0.75rem -0.25rem rgb(0 0 0 / 0.35);
    --ccs-panel-gap: 0.5rem;
    --ccs-panel-lift: rgb(69 137 255 / 0.12);
    --ccs-selected-fill: linear-gradient(#ffd8b5, #ff9a4a);
    --ccs-selected-color: #ffb784;
    --ccs-selected-text: #210d02;
    --ccs-choice-color: #005d5d;
    --ccs-choice-mark: #d9fbfb;
    --ccs-selected-edge: 1px solid var(--cds-focus);
    --ccs-selected-shadow: 0 0 0.75rem rgb(69 137 255 / 0.6);
    --ccs-button-primary-fill: linear-gradient(#4589ff, #0043ce);
    --ccs-button-primary-shadow: 0 0.25rem 0.75rem rgb(15 98 254 / 0.45);
    --ccs-button-primary-shadow-active: inset 0 0.125rem 0.25rem #001141;
    --ccs-button-secondary-fill: linear-gradient(
      var(--cds-layer-01),
      var(--cds-layer-accent-01)
    );
    --ccs-button-secondary-edge: 1px solid var(--cds-border-strong);
    --ccs-button-secondary-shadow: 0 0.125rem 0.25rem rgb(0 0 0 / 0.25);
    --ccs-button-secondary-shadow-active: inset 0 0.125rem 0.25rem
      rgb(0 0 0 / 0.4);
    --ccs-button-lift: rgb(255 255 255 / 0.15);
    --ccs-button-set-gap: 0.5rem;
    --ccs-radius-container: 0.5rem;
    --ccs-radius-control: 0.375rem;
    --ccs-corner-shape: bevel;
  }

  .page {
    display: grid;
    align-items: start;
    gap: 1.5rem;
    grid-template-columns: repeat(auto-fit, minmax(min(18rem, 100%), 1fr));
  }

  .column {
    display: grid;
    min-width: 0;
    gap: 0.5rem;
  }
</style>
