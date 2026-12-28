<script lang="ts">
  import { rovingFocus } from "carbon-components-svelte";

  let stops = [
    { id: "eye", at: "eye" },
    { id: "bee", at: "bee" },
    { id: "em", at: "em" },
    { id: "stripes", at: "bee" },
    { id: "antennae", at: "bee" },
  ];

  const remove = (id: string) => {
    stops = stops.filter((stop) => stop.id !== id);
  };
  const bringToFront = (id: string) => {
    stops = stops.toSorted((a, b) => Number(a.id === id) - Number(b.id === id));
  };
</script>

<button type="button">Before</button>
<div
  role="group"
  aria-label="Canvas"
  use:rovingFocus={{
    selector: "[data-stop]",
    orientation: "nested",
    groupOf: (item) => item.dataset.stop,
    manageTabindex: true,
  }}
>
  {#each stops as { id, at } (id)}
    <button
      type="button"
      data-stop={at}
      on:keydown={({ key }) => {
        if (key === "Delete") remove(id);
        if (key === "f") bringToFront(id);
      }}>{id}</button
    >
  {/each}
</div>
<button type="button">After</button>
