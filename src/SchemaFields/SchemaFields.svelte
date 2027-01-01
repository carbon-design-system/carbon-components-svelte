<script>
  /**
   * Specify the form: what `createForm` returns for the `options` of
   * `readSchema`. Nothing is drawn without one.
   * @type {import("../Form/create-form.js").FormStore<any> | undefined}
   */
  export let form = undefined;

  /**
   * Specify the fields that `readSchema` found.
   * @type {import("./read-schema.js").SchemaFieldList}
   */
  export let fields = { title: "", description: "", nodes: [], rows: [] };

  /**
   * Specify components for the fields that `widget` of the `ui`, or the
   * `format` of the schema, names. Each gets the props `field`, with its
   * `label` and its part of the `schema`, and `store`, as `form.field()`
   * returns it.
   * @type {Record<string, any>}
   */
  export let widgets = {};

  /**
   * Return the label of a field that can stay empty.
   * @type {(label: string) => string}
   */
  export let optionalText = (label) => `${label} (optional)`;

  import { readable } from "svelte/store";
  import FormSection from "../FormSection/FormSection.svelte";
  import SchemaNodes from "./SchemaNodes.svelte";
  import { drawnNodes } from "./drawn-nodes.js";

  /**
   * A group or a list of rows is a section of its own. Other fields that
   * follow each other share one.
   * @param {ReadonlyArray<import("./read-schema.js").SchemaFieldNode>} nodes
   */
  function toSections(nodes) {
    /** @type {Array<{ key: string, own: import("./read-schema.js").SchemaFieldNode | undefined, nodes: Array<import("./read-schema.js").SchemaFieldNode> }>} */
    const sections = [];
    for (const node of nodes) {
      const last = sections.at(-1);
      if (node.kind === "group" || node.kind === "rows") {
        const inside = node.kind === "group" ? [...node.children] : [node];
        sections.push({ key: node.path, own: node, nodes: inside });
      } else if (last && !last.own) {
        last.nodes.push(node);
      } else {
        sections.push({
          key: `after ${last?.key ?? ""}`,
          own: undefined,
          nodes: [node],
        });
      }
    }
    return sections;
  }

  const nothing = readable(/** @type {typeof fields.nodes} */ ([]));

  $: drawn = form ? drawnNodes(form, fields.nodes, "") : nothing;
  $: sections = toSections($drawn);
</script>

{#if form}
  {#each sections as { key, own, nodes }, index (key)}
    {@const isFirst = index === 0 && !own}
    <FormSection
      titleText={own?.label ?? (isFirst ? fields.title : "")}
      descriptionText={own?.helperText ?? (isFirst ? fields.description : "")}
    >
      <SchemaNodes
        {form}
        {nodes}
        prefix={own?.kind === "group" ? own.path : ""}
        rows={fields.rows}
        {widgets}
        {optionalText}
      />
    </FormSection>
  {/each}
{/if}
