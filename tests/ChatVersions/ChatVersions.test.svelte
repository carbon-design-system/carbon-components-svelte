<script lang="ts">
  import ChatVersions from "carbon-components-svelte/Chat/ChatVersions.svelte";

  export let page = 1;
  export let count = 1;
  export let onChange: (detail: { page: number }) => void = () => {};
</script>

<ChatVersions bind:page {count} on:change={(event) => onChange(event.detail)} />
<span data-testid="page">{page}</span>
