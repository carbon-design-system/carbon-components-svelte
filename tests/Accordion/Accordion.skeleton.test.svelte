<script lang="ts">
  import Accordion from "carbon-components-svelte/Accordion/Accordion.svelte";

  export let count = 4;
  export let open = true;
</script>

<Accordion skeleton {count} {open} />
