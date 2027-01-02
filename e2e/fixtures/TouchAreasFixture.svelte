<script lang="ts">
  import {
    Button,
    Checkbox,
    CheckboxGroup,
    CodeEditor,
    ComboBox,
    DataTable,
    NumberInput,
    OverflowMenu,
    OverflowMenuItem,
    Popconfirm,
    RadioButton,
    RadioButtonGroup,
    Stack,
    TagInput,
    TextInput,
    Toggletip,
    Tooltip,
    TooltipIcon,
  } from "carbon-components-svelte";
  import Information from "carbon-components-svelte/icons/Information.svelte";

  const items = [
    { id: "fra", text: "Frankfurt" },
    { id: "ldn", text: "London" },
  ];
  const headers = [{ key: "name", value: "Server" }] as const;
  const rows = [
    { id: "a", name: "eu-de-1" },
    { id: "b", name: "eu-de-2" },
  ];
</script>

<main style:padding="2rem">
  <Stack gap={7}>
    <div style:display="flex" style:gap="1rem" style:align-items="center">
      <Toggletip labelText="Region">Where the server runs.</Toggletip>
      <Button size="small">Create</Button>
      <TooltipIcon tooltipText="Billed by the hour" icon={Information} />
      <OverflowMenu size="sm" iconDescription="Server actions">
        <OverflowMenuItem text="Restart" />
      </OverflowMenu>
    </div>
    <TextInput labelText="Name">
      <Tooltip slot="labelChildren" triggerText="Name"
        >Letters and digits.</Tooltip
      >
    </TextInput>
    <CheckboxGroup legendText="Alerts" selected={["cpu"]}>
      <Checkbox value="cpu" labelText="CPU over 90%" />
      <Checkbox value="disk" labelText="Disk almost full" />
    </CheckboxGroup>
    <RadioButtonGroup legendText="Size" orientation="vertical" selected="small">
      <RadioButton value="small" labelText="2 vCPU" />
      <RadioButton value="large" labelText="8 vCPU" />
    </RadioButtonGroup>
    <ComboBox labelText="Location" {items} selectedId="fra" />
    <NumberInput size="xs" labelText="Replicas" value={3} />
    <TagInput size="sm" labelText="Tags" value={["web", "eu"]} />
    <DataTable batchSelection {headers} {rows} selectedRowIds={["a"]} />
    <DataTable batchSelection size="compact" {headers} {rows} />
    {#each ["20rem", "12rem"] as width (width)}
      <div style:max-width={width}>
        <CodeEditor
          labelText="Rule in {width}"
          height="8rem"
          value="timeout: 30s"
          problems={[
            {
              line: 1,
              column: 10,
              endColumn: 13,
              text: "Not a number",
              fix: { text: "Use 30", value: "30" },
            },
          ]}
        />
      </div>
    {/each}
    <div style:min-height="12rem">
      <Popconfirm open title="Delete eu-de-1?" confirmText="Delete">
        <Button size="small" kind="danger-tertiary">Delete server</Button>
      </Popconfirm>
    </div>
  </Stack>
</main>
