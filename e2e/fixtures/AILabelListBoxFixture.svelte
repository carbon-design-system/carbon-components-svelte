<script lang="ts">
  import {
    AILabel,
    ComboBox,
    Dropdown,
    MultiSelect,
    TextArea,
    TextInput,
  } from "carbon-components-svelte";

  const items = [
    {
      id: "pager",
      text: "Legacy pager gateway for the platform on-call rotation",
    },
    { id: "email", text: "Email" },
  ];
</script>

<div data-testid="dropdown">
  <Dropdown clearable labelText="Contact" selectedId="pager" {items}>
    <AILabel slot="decorator" />
  </Dropdown>
</div>

<div data-testid="dropdown-invalid">
  <Dropdown
    clearable
    labelText="Contact"
    selectedId="pager"
    {items}
    invalid
    invalidText="This contact method is no longer supported"
  >
    <AILabel slot="decorator" />
  </Dropdown>
</div>

<div data-testid="dropdown-warning">
  <Dropdown
    clearable
    labelText="Contact"
    selectedId="pager"
    {items}
    warn
    warnText="This contact method is deprecated"
  >
    <AILabel slot="decorator" />
  </Dropdown>
</div>

<div data-testid="dropdown-inline">
  <Dropdown type="inline" labelText="Contact" selectedId="email" {items}>
    <AILabel slot="decorator" />
  </Dropdown>
</div>

<div data-testid="dropdown-inline-clearable-invalid">
  <Dropdown
    type="inline"
    clearable
    labelText="Contact"
    selectedId="email"
    {items}
    invalid
    invalidText="This contact method is no longer supported"
  >
    <AILabel slot="decorator" />
  </Dropdown>
</div>

<div data-testid="multi-select-inline-warning">
  <MultiSelect
    type="inline"
    labelText="Contact"
    label="Email"
    {items}
    warn
    warnText="This contact method is deprecated"
  >
    <AILabel slot="decorator" />
  </MultiSelect>
</div>

<div data-testid="combobox-invalid">
  <ComboBox
    labelText="Contact"
    selectedId="pager"
    {items}
    invalid
    invalidText="This contact method is no longer supported"
  >
    <AILabel slot="decorator" />
  </ComboBox>
</div>

<div data-testid="dropdown-fluid">
  <Dropdown fluid clearable labelText="Contact" selectedId="email" {items}>
    <AILabel slot="decorator" />
  </Dropdown>
</div>

<div data-testid="combobox-fluid">
  <ComboBox fluid labelText="Contact" selectedId="email" {items}>
    <AILabel slot="decorator" />
  </ComboBox>
</div>

<!-- The revert button is wider than the label it replaces. -->
<div data-testid="text-input">
  <TextInput labelText="Incident title" value="Database failover">
    <AILabel slot="decorator" />
  </TextInput>
</div>

<div data-testid="text-input-revert">
  <TextInput labelText="Incident title" value="Database failover">
    <AILabel slot="decorator" edited />
  </TextInput>
</div>

<div data-testid="text-area">
  <TextArea labelText="Summary" value="Failed over at 04:12">
    <AILabel slot="decorator" />
  </TextArea>
</div>

<div data-testid="text-area-revert">
  <TextArea labelText="Summary" value="Failed over at 04:12">
    <AILabel slot="decorator" edited />
  </TextArea>
</div>
