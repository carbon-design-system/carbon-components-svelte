<script lang="ts">
  import EmptyState, {
    type EmptyStateSuggestion,
  } from "carbon-components-svelte/EmptyState/EmptyState.svelte";

  export let suggestions: ReadonlyArray<EmptyStateSuggestion>;
  export let select: (suggestion: EmptyStateSuggestion) => void;
</script>

<EmptyState
  titleText="Nothing has all of this"
  {suggestions}
  on:select={({ detail }) => select(detail)}
/>
