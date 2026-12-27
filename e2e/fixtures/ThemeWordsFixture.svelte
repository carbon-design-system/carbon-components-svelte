<script lang="ts">
  import {
    Button,
    ButtonSet,
    Content,
    createTheme,
    DataTable,
    Dropdown,
    Header,
    HeaderNav,
    HeaderNavItem,
    Modal,
    Pagination,
    RadioTile,
    Tab,
    Tabs,
    Tag,
    TextInput,
    Theme,
    TileGroup,
    Toolbar,
    ToolbarContent,
    ToolbarSearch,
  } from "carbon-components-svelte";
  import Add from "carbon-icons-svelte/lib/Add.svelte";
  import type { ComponentProps } from "svelte";

  type Options = Parameters<typeof createTheme>[0];

  const PRESETS: Record<string, Options> = {
    carbon: { brand: "#0f62fe" },
    clinic: {
      theme: "g10",
      brand: "#0b6f7d",
      neutral: "#6b8a94",
      corners: "round",
      depth: "raised",
      buttons: "centered",
    },
    depot: {
      brand: "#ffc400",
      mark: "#161616",
      neutral: "#84806f",
      corners: "soft",
      size: "roomy",
      fields: "outlined",
      buttons: "icon-first",
      header: "dark",
      tabs: "fill",
      motion: "none",
    },
    office: {
      brand: "#14418b",
      neutral: "#6f7f98",
      size: "compact",
      fields: "underlined",
      depth: "lines",
      header: "brand",
    },
    night: {
      theme: "g100",
      brand: "#e6f53c",
      mark: "#4ff0ff",
      neutral: "#5d8a96",
      corners: { container: "0 14px 0 0", control: "0 14px", shape: "bevel" },
      surfaces: {
        page: "radial-gradient(120% 90% at 62% 0%, #0b1c24, #05090c 62%)",
        panel: {
          fill: "linear-gradient(#0b181e, #070f13)",
          edge: "#1f424d",
        },
        selected: {
          fill: "#12170c",
          edge: "#e6f53c",
          shadow: "0 0 18px #e6f53c33",
        },
      },
      tokens: {
        background: "#05090c",
        "layer-01": "#0a1419",
        "layer-accent-01": "#10212a",
        "field-01": "#0a1419",
        "border-subtle-00": "#1c3a44",
        "--ccs-table-row": "transparent",
      },
    },
  };

  const params = new URLSearchParams(location.search);
  const words = Object.fromEntries(
    [...params].filter(([key]) =>
      [
        "theme",
        "brand",
        "corners",
        "size",
        "fields",
        "buttons",
        "depth",
        "table",
        "tabs",
        "header",
        "motion",
      ].includes(key),
    ),
  );
  const { theme, tokens } = createTheme({
    ...PRESETS[params.get("preset") ?? "carbon"],
    ...words,
  } as Options);

  const headers: ComponentProps<DataTable>["headers"] = [
    { key: "tram", value: "Tram" },
    { key: "wheel", value: "Wheel set" },
    { key: "wear", value: "Wear", kind: "number" },
    { key: "due", value: "Turn by" },
  ];
  const rows = [
    { id: "a", tram: "2041", wheel: "Front bogie", wear: 4.2, due: "Jan 12" },
    { id: "b", tram: "2044", wheel: "Rear bogie", wear: 6.8, due: "Jan 3" },
    { id: "c", tram: "2052", wheel: "Front bogie", wear: 2.1, due: "Mar 30" },
  ];

  let modalOpen = params.has("modal");
</script>

<Theme {theme} {tokens} />

<Header companyName="Rheinau" platformName="Trams" href="#top">
  <HeaderNav aria-label="Depot">
    <HeaderNavItem isSelected href="#wheels" text="Wheels" />
    <HeaderNavItem href="#brakes" text="Brakes" />
  </HeaderNav>
</Header>

<Content>
  <Tabs aria-label="Period">
    <Tab label="This week" />
    <Tab label="Next week" />
    <Tab label="Later" />
  </Tabs>
  <div
    style="padding: 1.5rem 0; display: grid; gap: 2rem; grid-template-columns: repeat(auto-fit, minmax(min(100%, 18rem), 1fr))"
  >
    <div>
      <TileGroup legendText="Where to turn them" name="where" selected="own">
        <RadioTile value="own">In the own depot, 2 days</RadioTile>
        <RadioTile value="other">In Mannheim, 5 days</RadioTile>
      </TileGroup>
    </div>
    <div>
      <TextInput labelText="Order number" value="WO-7731" />
      <br />
      <Dropdown
        labelText="Lathe"
        selectedId="1"
        items={[
          { id: "1", text: "Hegenscheidt U2000" },
          { id: "2", text: "Mobile lathe" },
        ]}
      />
      <br />
      <ButtonSet>
        <Button kind="secondary">Cancel</Button>
        <Button icon={Add} on:click={() => (modalOpen = true)}>
          Plan the work
        </Button>
      </ButtonSet>
      <br />
      <Button size="xl" icon={Add}>Plan the night</Button>
    </div>
  </div>
  <DataTable
    title="Wheel sets"
    description="Measured on Dec 20"
    sortable
    sortKey="wear"
    sortDirection="descending"
    {headers}
    {rows}
  >
    <Toolbar>
      <ToolbarContent>
        <ToolbarSearch persistent />
        <Button icon={Add}>Add</Button>
      </ToolbarContent>
    </Toolbar>
    <svelte:fragment slot="cell" let:cell>
      {#if cell.key === "due" && cell.value === "Jan 3"}
        <Tag type="red" size="sm">{cell.value}</Tag>
      {:else}
        {cell.value}
      {/if}
    </svelte:fragment>
  </DataTable>
  <Pagination totalItems={24} pageSizes={[10, 20]} />
</Content>

<Modal
  bind:open={modalOpen}
  size="sm"
  modalHeading="Plan the work"
  primaryButtonText="Plan"
  secondaryButtonText="Cancel"
>
  Tram 2044 stays in the depot from Jan 2 to Jan 3.
</Modal>
