<svelte:options accessors />

<script lang="ts">
  import DiffViewer from "carbon-components-svelte/DiffViewer/DiffViewer.svelte";
  import type { ComponentProps } from "svelte";

  type Props = ComponentProps<DiffViewer>;
  type Note = {
    id: string;
    side: "old" | "new";
    number: number;
    author?: string;
  };

  export let oldText: Props["oldText"] = undefined;
  export let newText: Props["newText"] = undefined;
  export let sideBySide = false;
  export let contextLines = 1;
  export let highlight: Props["highlight"] = undefined;
  export let details: Note[] = [];
  export let detailsLabel:
    | ((note: Note, change: "added" | "removed" | undefined) => string)
    | undefined = undefined;
</script>

<DiffViewer
  {oldText}
  {newText}
  {sideBySide}
  {contextLines}
  {highlight}
  {detailsLabel}
  {details}
>
  <svelte:fragment slot="details" let:item>
    <input aria-label={`Reply to ${item.author ?? item.id}`} />
    <button
      type="button"
      on:click={() => (details = details.filter((note) => note !== item))}
    >
      Resolve
    </button>
  </svelte:fragment>
</DiffViewer>
