<script>
  /** @type {import("../Form/create-form.js").FormStore<any>} */
  export let form;

  /** @type {ReadonlyArray<import("./read-schema.js").SchemaFieldNode>} */
  export let nodes;

  /** The path of the group or row that the fields are in. */
  export let prefix = "";

  /** @type {ReadonlyArray<import("./read-schema.js").SchemaFieldRow>} */
  export let rows;

  /** @type {Record<string, any>} */
  export let widgets;

  /** @type {(label: string) => string} */
  export let optionalText;

  import { joinPath } from "../Form/form-path.js";
  import FormGroup from "../FormGroup/FormGroup.svelte";
  import FormHelperText from "../FormHelperText/FormHelperText.svelte";
  import FormRow from "../FormRow/FormRow.svelte";
  import SchemaField from "./SchemaField.svelte";
  import SchemaRows from "./SchemaRows.svelte";
  import { drawnNodes } from "./drawn-nodes.js";

  /**
   * The fields of a row stand where the first of them is.
   * @param {ReadonlyArray<import("./read-schema.js").SchemaFieldNode>} list
   * @param {typeof rows} groups
   */
  function toLines(list, groups) {
    /** @type {Map<unknown, Array<import("./read-schema.js").SchemaFieldNode>>} */
    const lines = new Map();
    for (const node of list) {
      const row = groups.find(({ names }) => names.includes(node.name));
      const key = node.children.length > 0 || !row ? node : row;
      lines.set(key, [...(lines.get(key) ?? []), node]);
    }
    return [...lines].map(([key, members]) => {
      const row = groups.find((group) => group === key);
      const order = row?.names ?? [];
      return {
        row,
        members: members.sort(
          (a, b) => order.indexOf(a.name) - order.indexOf(b.name),
        ),
      };
    });
  }

  $: drawn = drawnNodes(form, nodes, prefix);
  $: lines = toLines($drawn, rows);
</script>

{#each lines as { row, members } (members[0].path)}
  {@const node = members[0]}
  {@const path = joinPath(prefix, node.key)}
  {#if row && members.length > 1}
    <FormRow columns={row.columns}>
      {#each members as member (member.path)}
        <SchemaField
          {form}
          node={member}
          path={joinPath(prefix, member.key)}
          inRow
          {widgets}
          {optionalText}
        />
      {/each}
    </FormRow>
  {:else if widgets[node.widget ?? ""]}
    <SchemaField {form} {node} {path} {widgets} {optionalText} />
  {:else if node.kind === "group"}
    <FormGroup
      legendText={node.label}
      {...node.props}
      class={["bx--schema-fields__group", node.props.class]
        .filter(Boolean)
        .join(" ")}
    >
      {#if node.helperText}
        <FormHelperText>{node.helperText}</FormHelperText>
      {/if}
      <div class:bx--schema-fields__group-fields={true}>
        <svelte:self
          {form}
          nodes={node.children}
          prefix={path}
          {rows}
          {widgets}
          {optionalText}
        />
      </div>
    </FormGroup>
  {:else if node.kind === "rows"}
    <SchemaRows {form} {node} {path} nested={prefix !== ""} let:prefix={row}>
      {#if node.layout === "row"}
        <!-- Each field is a column, also an empty one that is read-only. -->
        {#each node.children as child (child.path)}
          {#if child.kind !== "const"}
            <SchemaField
              {form}
              node={child}
              path={joinPath(row, child.key)}
              inRow
              {widgets}
              {optionalText}
            />
          {/if}
        {/each}
      {:else}
        <svelte:self
          {form}
          nodes={node.children}
          prefix={row}
          {rows}
          {widgets}
          {optionalText}
        />
      {/if}
    </SchemaRows>
  {:else}
    <SchemaField {form} {node} {path} {widgets} {optionalText} />
  {/if}
{/each}
