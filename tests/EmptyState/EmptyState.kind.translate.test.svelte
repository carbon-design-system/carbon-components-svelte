<script lang="ts">
  import EmptyState from "carbon-components-svelte/EmptyState/EmptyState.svelte";
  import { setTranslateContext } from "carbon-components-svelte/utils/translate-context.js";

  export let translate: (id: string) => string | undefined;

  setTranslateContext(translate);
</script>

<EmptyState kind="offline" />
