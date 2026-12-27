<script lang="ts">
  import Scheduler from "carbon-components-svelte/Scheduler/Scheduler.svelte";
  import type { ComponentProps } from "svelte";

  type Item = NonNullable<ComponentProps<Scheduler>["items"]>[number];

  export let items: Item[] = [
    { id: "b", row: 1, from: 660, to: 720, text: "Kassel", movable: true },
    { id: "a", row: 1, from: 540, to: 600, text: "Bremen", movable: true },
    { id: "c", row: 4, from: 600, to: 660, text: "Fulda" },
  ];
  export let held: ComponentProps<Scheduler>["held"] = null;
  export let selectedId: Item["id"] | undefined = undefined;
  export let snap: ComponentProps<Scheduler>["snap"] = undefined;
  export let onmove: (detail: unknown) => void = () => {};
  export let onselect: (id: unknown) => void = () => {};
</script>

<Scheduler
  labelText="Doors"
  rows={[
    { id: 1, text: "Door 1" },
    { id: 2, text: "Door 2", off: "Broken" },
    { id: 3, text: "Door 3", detail: "Cold" },
    { id: 4, text: "Door 4" },
  ]}
  {items}
  {snap}
  spans={[{ from: 480, to: 960 }]}
  step={30}
  locale="en-GB"
  fits={(_, row) => row.detail !== "Cold"}
  bind:held
  bind:selectedId
  on:select={({ detail }) => onselect(detail.id)}
  on:move={({ detail: { id, row, from, to } }) => {
    onmove({ id, row, from, to });
    items = items
      .map((item) => (item.id === id ? { ...item, row, from, to } : item))
      .sort((a, b) => a.from - b.from);
  }}
/>
<output data-testid="held">{JSON.stringify(held)}</output>
<button type="button">After</button>
