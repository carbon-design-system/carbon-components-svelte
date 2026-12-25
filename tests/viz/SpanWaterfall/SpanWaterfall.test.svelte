<script lang="ts">
  import SpanWaterfall from "carbon-components-svelte/viz/SpanWaterfall/SpanWaterfall.svelte";
  import type { ComponentProps } from "svelte";

  export let data = [
    { id: "gw", parent: "", name: "route", service: "web", start: 0, ms: 160 },
    { id: "api", parent: "gw", name: "GET", service: "api", start: 20, ms: 90 },
    {
      id: "db",
      parent: "api",
      name: "query",
      service: "db",
      start: 35,
      ms: 40,
    },
    {
      id: "auth",
      parent: "gw",
      name: "login",
      service: "auth",
      start: 22,
      ms: 28,
    },
    {
      id: "html",
      parent: "gw",
      name: "html",
      service: "api",
      start: 115,
      ms: 45,
    },
  ].map((span) => ({ ...span, broken: span.id === "db", rows: span.ms * 100 }));
  export let collapsed: ReadonlyArray<string | number> = [];
  export let selected: string | number | null = null;
  export let options: Partial<
    ComponentProps<SpanWaterfall<Record<string, unknown>>>
  > = {};
  export let onselect: (detail: unknown) => void = () => {};
  export let onhover: (detail: unknown) => void = () => {};
  export let ontoggle: (detail: unknown) => void = () => {};
</script>

<SpanWaterfall
  {data}
  id="id"
  parent="parent"
  start="start"
  duration="ms"
  label="name"
  group="service"
  title="Checkout trace"
  locale="en-US"
  bind:selected
  bind:collapsed
  {...options}
  on:select={(e) => onselect(e.detail)}
  on:hover={(e) => onhover(e.detail)}
  on:toggle={(e) => ontoggle(e.detail)}
/>
<output data-testid="selected">{selected ?? ""}</output>
<output data-testid="collapsed">{collapsed.join(",")}</output>
