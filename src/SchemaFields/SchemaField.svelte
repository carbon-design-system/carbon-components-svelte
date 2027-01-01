<script>
  /** @type {import("../Form/create-form.js").FormStore<any>} */
  export let form;

  /** @type {import("./read-schema.js").SchemaFieldNode} */
  export let node;

  /**
   * The name in the form, with the index of its row.
   * @type {string}
   */
  export let path;

  /** Whether other fields are beside it. */
  export let inRow = false;

  /** @type {Record<string, any>} */
  export let widgets;

  /** @type {(label: string) => string} */
  export let optionalText;

  import Checkbox from "../Checkbox/Checkbox.svelte";
  import CheckboxGroup from "../Checkbox/CheckboxGroup.svelte";
  import NumberInput from "../NumberInput/NumberInput.svelte";
  import RadioButton from "../RadioButton/RadioButton.svelte";
  import RadioButtonGroup from "../RadioButtonGroup/RadioButtonGroup.svelte";
  import Select from "../Select/Select.svelte";
  import SelectItem from "../Select/SelectItem.svelte";
  import TagInput from "../TagInput/TagInput.svelte";
  import TextArea from "../TextArea/TextArea.svelte";
  import PasswordInput from "../TextInput/PasswordInput.svelte";
  import TextInput from "../TextInput/TextInput.svelte";
  import Toggle from "../Toggle/Toggle.svelte";

  const MAX_RADIO_BUTTONS = 3;

  /** @type {Record<string, "email" | "url">} */
  const INPUT_MODES = { email: "email", uri: "url" };

  $: ({ kind, widget, readonly, choices, schema, helperText } = node);
  $: store = form.field(path);
  $: custom = widget === undefined ? undefined : widgets[widget];
  $: label =
    node.required || readonly || kind === "boolean"
      ? node.label
      : optionalText(node.label);
  $: hasStart = choices.some(({ value }) => value === schema.default);
  // A group of inputs takes no `required`: each of them would be required.
  $: ({ required, ...state } = $store.props);
  $: shared = { helperText, readonly, ...state, ...node.props };
</script>

{#if custom}
  <svelte:component this={custom} field={{ ...node, label, path }} {store} />
{:else if kind === "choice" && node.required && !inRow && choices.length <= MAX_RADIO_BUTTONS}
  <RadioButtonGroup
    legendText={label}
    orientation="vertical"
    {...shared}
    bind:selected={$store.value}
  >
    {#each choices as { value, text } (value)}
      <RadioButton {value} labelText={text} />
    {/each}
  </RadioButtonGroup>
{:else if kind === "choice"}
  <Select labelText={label} {required} {...shared} bind:selected={$store.value}>
    {#if !node.required || !hasStart}
      <SelectItem value="" text="" />
    {/if}
    {#each choices as { value, text } (value)}
      <SelectItem {value} {text} />
    {/each}
  </Select>
{:else if kind === "choices"}
  <CheckboxGroup legendText={label} {...shared} bind:selected={$store.value}>
    {#each choices as { value, text } (value)}
      <Checkbox {value} labelText={text} />
    {/each}
  </CheckboxGroup>
{:else if kind === "tags"}
  <TagInput
    labelText={label}
    {required}
    {...shared}
    bind:value={$store.value}
  />
{:else if kind === "boolean" && widget === "toggle"}
  <Toggle labelText={label} {...shared} bind:toggled={$store.value} />
{:else if kind === "boolean"}
  <Checkbox
    labelText={label}
    {required}
    {...shared}
    bind:checked={$store.value}
  />
{:else if kind === "number"}
  <NumberInput
    labelText={label}
    allowEmpty
    allowDecimal={schema.type === "number"}
    hideSteppers
    {required}
    {...shared}
    bind:value={$store.value}
  />
{:else if widget === "password"}
  <PasswordInput
    labelText={label}
    autocomplete="new-password"
    {required}
    {...shared}
    bind:value={$store.value}
  />
{:else if widget === "textarea"}
  <TextArea
    labelText={label}
    rows={4}
    {required}
    {...shared}
    bind:value={$store.value}
  />
{:else}
  <TextInput
    labelText={label}
    inputmode={INPUT_MODES[schema.format]}
    {required}
    {...shared}
    bind:value={$store.value}
  />
{/if}
