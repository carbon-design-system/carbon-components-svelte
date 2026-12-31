<script lang="ts">
  import { DecisionQueue } from "carbon-components-svelte";

  const questions = [
    {
      id: "stripes",
      titleText: "How many stripes?",
      subtitleText: "Bee",
      suggestedId: "3",
      options: [
        { id: "2", text: "2" },
        { id: "3", text: "3" },
        { id: "4", text: "4" },
      ],
    },
    {
      id: "color",
      titleText: "Which color?",
      subtitleText: "Bee, body",
      suggestedId: "#f1c21b",
      options: [
        { id: "#f1c21b", text: "Yellow" },
        { id: "#ff832b", text: "Orange" },
      ],
    },
  ];

  let items = questions;
  let selectedIds: Record<string, string> = {};

  $: bee = { stripes: "3", color: "#f1c21b", ...selectedIds };

  // In the middle of the body, which is 64 from the start.
  function stripesOf(count: string) {
    const first = 68 - Number(count) * 8;
    return [0, 16, 32, 48].slice(0, Number(count)).map((x) => first + x);
  }

  function without(id: string) {
    return items.filter((item) => item.id !== id);
  }

  function defer(id: string) {
    items = [...without(id), ...items.filter((item) => item.id === id)];
  }
</script>

<div class="editor">
  <div class="canvas">
    <svg viewBox="0 0 120 56" width="240" role="img" aria-label="Bee">
      <path d="M12 20 0 28l12 8z" fill="currentColor" />
      <rect x="8" width="112" height="56" rx="28" fill={bee.color} />
      {#each stripesOf(bee.stripes) as x (x)}
        <rect {x} width="8" height="56" fill="#161616" />
      {/each}
    </svg>
  </div>
  <DecisionQueue
    size="sm"
    {items}
    bind:selectedIds
    on:decide={({ detail }) => (items = without(detail.id))}
    on:defer={({ detail }) => defer(detail.id)}
    let:item
    let:option
  >
    {@const drawn = { ...bee, [item.id]: option.id }}
    <svg viewBox="0 0 120 56" width="56" height="26" aria-hidden="true">
      <path d="M12 20 0 28l12 8z" fill="currentColor" />
      <rect x="8" width="112" height="56" rx="28" fill={drawn.color} />
      {#each stripesOf(drawn.stripes) as x (x)}
        <rect {x} width="8" height="56" fill="#161616" />
      {/each}
    </svg>
  </DecisionQueue>
</div>

<style>
  .editor {
    display: grid;
    align-items: start;
    gap: 1rem;
    grid-template-columns: minmax(0, 1fr) minmax(0, 16rem);
  }

  .canvas {
    display: grid;
    min-block-size: 12rem;
    place-items: center;
  }

  .canvas svg {
    max-inline-size: 100%;
  }

  @media (width < 32rem) {
    .editor {
      grid-template-columns: minmax(0, 1fr);
    }
  }
</style>
