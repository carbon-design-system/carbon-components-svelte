<svelte:options accessors />

<script lang="ts">
  import FileField from "carbon-components-svelte/FileField/FileField.svelte";
  import type { ComponentProps } from "svelte";

  export let files: ComponentProps<FileField>["files"] = [];
  export let uploads: ComponentProps<FileField>["uploads"] = [];
  export let onevent: (type: string, detail: unknown) => void = () => {};
</script>

<form data-testid="form" on:submit|preventDefault>
  <FileField
    labelText="Certificate"
    {...$$restProps}
    bind:files
    bind:uploads
    on:add={({ detail }) => onevent("add", detail)}
    on:remove={({ detail }) => onevent("remove", detail)}
    on:change={({ detail }) => onevent("change", detail)}
    on:rejected={({ detail }) => onevent("rejected", detail)}
  />
  <button type="submit">Send</button>
</form>
