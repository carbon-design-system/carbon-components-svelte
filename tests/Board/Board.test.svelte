<script lang="ts">
  import Board from "carbon-components-svelte/Board/Board.svelte";
  import type { ComponentProps } from "svelte";

  type Card = { id: string; name: string; column: string };

  export let columns: ComponentProps<Board<Card>>["columns"] = [
    { id: "tests", title: "Tests", limit: 2 },
    { id: "rehearse", title: "Rehearsal", limit: 2 },
    { id: "live", title: "Open" },
  ];
  export let items: ReadonlyArray<Card> = [
    { id: "vercors", name: "Banque du Vercors", column: "tests" },
    { id: "ebro", name: "Caja del Ebro", column: "tests" },
    { id: "mosel", name: "Moselbank", column: "rehearse" },
  ];
  export let canMove: ComponentProps<Board<Card>>["canMove"] = undefined;
  export let cardHeight: string | undefined = undefined;
  /** Stands in for the request that saves a move. */
  export let save: (() => Promise<void>) | undefined = undefined;
  export let onMove: (detail: Record<string, unknown>) => void = () => {};
</script>

<Board
  labelText="New banks"
  {columns}
  {items}
  {canMove}
  {cardHeight}
  itemToString={(item) => item.name}
  on:move={({ detail }) => {
    onMove(detail);
    if (!save) {
      items = detail.items;
      return;
    }
    detail.waitUntil(
      save().then(() => {
        items = detail.items;
      }),
    );
  }}
  let:item
>
  {item.name}
  <svelte:fragment slot="columnEnd" let:column>
    <button type="button">Add to {column.title}</button>
  </svelte:fragment>
</Board>
