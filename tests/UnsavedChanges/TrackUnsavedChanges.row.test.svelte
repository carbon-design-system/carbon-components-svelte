<script lang="ts">
  import { trackUnsavedChanges } from "carbon-components-svelte/UnsavedChanges/track-unsaved-changes.js";
  import type { UnsavedChangesStore } from "carbon-components-svelte/UnsavedChanges/unsaved-changes.js";

  export let store: UnsavedChangesStore;
  export let mirror = false;
  export let row = { id: "row-1", name: "Ada" };
</script>

<!-- Each key invalidates `row`, so the action gets new params. -->
<form
  use:trackUnsavedChanges={{
    store,
    id: row.id,
    dirty: mirror ? row.name !== "Ada" : undefined,
  }}
>
  <input aria-label="Name" bind:value={row.name} />
</form>
