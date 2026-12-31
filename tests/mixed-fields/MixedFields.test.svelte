<script lang="ts">
  import ComboBox from "carbon-components-svelte/ComboBox/ComboBox.svelte";
  import Dropdown from "carbon-components-svelte/Dropdown/Dropdown.svelte";
  import NumberInput from "carbon-components-svelte/NumberInput/NumberInput.svelte";
  import Select from "carbon-components-svelte/Select/Select.svelte";
  import SelectItem from "carbon-components-svelte/Select/SelectItem.svelte";
  import TextInput from "carbon-components-svelte/TextInput/TextInput.svelte";

  export let kind: "number" | "text" | "select" | "dropdown" | "combobox";
  /** A page that takes the new value for all objects. */
  export let isApplied = true;
  export let mixed = true;
  export let fieldProps: Record<string, unknown> = {};
  export let value: string | number | null = kind === "number" ? 3 : "a";
  export let onEvent: (type: string, detail: unknown) => void = () => {};
  export let onSubmit: (entries: [string, unknown][]) => void = () => {};

  const items = [
    { id: "a", text: "Amber" },
    { id: "b", text: "Blue" },
  ];

  $: text = String(value);

  function apply(type: string, next: unknown) {
    onEvent(type, next);
    if (!isApplied) return;
    value = next as string | number | null;
    mixed = false;
  }
</script>

<form
  on:submit|preventDefault={(event) =>
    onSubmit([...new FormData(event.currentTarget)])}
>
  {#if kind === "number"}
    <NumberInput
      labelText="Field"
      name="field"
      value={Number(value)}
      {mixed}
      {...fieldProps}
      on:adjust={(event) => onEvent("adjust", event.detail)}
      on:input={(event) => onEvent("input", event.detail)}
      on:change={(event) => apply("change", event.detail)}
    />
  {:else if kind === "text"}
    <TextInput
      labelText="Field"
      name="field"
      {value}
      {mixed}
      {...fieldProps}
      on:input={(event) => onEvent("input", event.detail)}
      on:change={(event) => apply("change", event.detail)}
    />
  {:else if kind === "select"}
    <Select
      labelText="Field"
      name="field"
      selected={text}
      {mixed}
      {...fieldProps}
      on:update={(event) => apply("update", event.detail)}
    >
      <SelectItem value="a" text="Amber" />
      <SelectItem value="b" text="Blue" />
    </Select>
  {:else if kind === "dropdown"}
    <Dropdown
      labelText="Field"
      name="field"
      {items}
      selectedId={text}
      {mixed}
      {...fieldProps}
      on:select={(event) => apply("select", event.detail.selectedId)}
    />
  {:else}
    <ComboBox
      labelText="Field"
      name="field"
      {items}
      selectedId={text}
      {mixed}
      {...fieldProps}
      on:clear={() => onEvent("clear", undefined)}
      on:select={(event) => apply("select", event.detail.selectedId)}
    />
  {/if}
  <button type="submit">Save</button>
  <button type="reset">Reset</button>
</form>
