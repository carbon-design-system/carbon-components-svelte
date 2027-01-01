<script>
  /**
   * @slot {{ prefix: string }} - The fields of a row. Its path is `prefix`.
   */

  /** @type {import("../Form/create-form.js").FormStore<any>} */
  export let form;

  /** @type {import("./read-schema.js").SchemaFieldNode} */
  export let node;

  /**
   * The name in the form, with the index of its row.
   * @type {string}
   */
  export let path;

  /** Whether it is in a group or a row, and not in a section of its own. */
  export let nested = false;

  import FieldRepeater from "../FieldRepeater/FieldRepeater.svelte";

  $: store = form.field(path);
  $: ({ id, invalid, invalidText } = $store.props);
</script>

<FieldRepeater
  {id}
  {invalid}
  {invalidText}
  itemName={node.itemName.toLowerCase()}
  layout={node.layout}
  min={node.required ? node.schema.minItems : 0}
  max={node.schema.maxItems}
  readonly={node.readonly}
  legendText={nested ? node.label : ""}
  helperText={nested ? node.helperText : ""}
  createItem={() => ({ ...node.blank })}
  {...node.props}
  class={[nested && "bx--schema-fields__rows", node.props.class]
    .filter(Boolean)
    .join(" ")}
  bind:items={$store.value}
  let:index
>
  <slot prefix="{path}.{index}" />
</FieldRepeater>
