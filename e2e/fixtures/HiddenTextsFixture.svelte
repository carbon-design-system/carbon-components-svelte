<script lang="ts">
  import {
    ComboBox,
    CopyText,
    Dropdown,
    FileDownloadItem,
    FileField,
    FileUploaderDropContainer,
    FileUploaderItem,
    Meter,
    MultiSelect,
    PaginationNav,
    ProgressBar,
    RadioButton,
    RadioTile,
    TextArea,
    TileGroup,
    Toggle,
    TreeSelect,
    UserAvatar,
  } from "carbon-components-svelte";

  const items = [
    { id: "0", text: "Hamburg" },
    { id: "1", text: "Kiel" },
  ];
  const props = { labelText: "Port", readonly: true, selectedId: "0" };
</script>

<!-- Each one has a text for screen readers only, or a native input out of sight. -->
<div class="scroll">
  <div class="wide">
    <Dropdown {...props} {items} />
    <ComboBox {...props} {items} />
    <MultiSelect labelText="Port" readonly {items} selectedIds={["0"]} />
    <TreeSelect {...props} nodes={items} />
    <TextArea labelText="Notes" maxCount={20} />
    <RadioButton labelText="Kiel" value="kiel" />
    <Toggle labelText="Reminders" />
    <FileField labelText="Invoice" />
    <FileUploaderDropContainer labelText="Add an invoice" />
    <FileUploaderItem id="invoice" name="invoice.pdf" status="uploading" />
    <FileDownloadItem name="invoice.pdf" href="/invoice.pdf" />
    <TileGroup legendText="Port">
      <RadioTile value="kiel">Kiel</RadioTile>
    </TileGroup>
    <ProgressBar labelText="Upload" value={40} />
    <Meter labelText="Storage" value={40} />
    <PaginationNav total={3} />
    <p><CopyText text="DE-4711" /></p>
    <UserAvatar name="Ana Lee" />
  </div>
</div>

<style>
  .scroll {
    overflow-x: auto;
  }

  .wide {
    display: grid;
    box-sizing: border-box;
    gap: 1rem;
    inline-size: 120rem;
    padding-inline-start: 100rem;
  }
</style>
