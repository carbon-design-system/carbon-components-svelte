<script lang="ts">
  import type { FormFieldState } from "carbon-components-svelte/Form/create-form";
  import type { SchemaFieldNode } from "carbon-components-svelte/SchemaFields/read-schema";
  import type { Writable } from "svelte/store";

  export let field: SchemaFieldNode;
  export let store: Writable<FormFieldState<string>>;
</script>

<label for={$store.props.id}>{field.label}</label>
<input type="date" id={$store.props.id} bind:value={$store.value} />
