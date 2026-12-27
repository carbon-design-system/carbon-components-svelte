<script lang="ts">
  import Toolbar from "carbon-components-svelte/DataTable/Toolbar.svelte";
  import ToolbarViews from "carbon-components-svelte/DataTable/ToolbarViews.svelte";
  import type { ToolbarView } from "carbon-components-svelte/DataTable/toolbar-views.js";
  import type { ComponentProps } from "svelte";
  import { type Writable, writable } from "svelte/store";

  type State = { search: string; pageSize: number; page?: number };

  export let table: Writable<State> = writable({
    search: "",
    pageSize: 10,
    page: 3,
  });
  export let views: ReadonlyArray<ToolbarView<State>> = [
    {
      id: "all",
      name: "All orders",
      locked: true,
      state: { search: "", pageSize: 10 },
    },
    { id: "oslo", name: "Oslo", shared: false, state: { search: "Oslo" } },
    { id: "late", name: "Late", shared: true, state: { search: "late" } },
  ];
  export let selectedId: string | undefined = undefined;
  export let drafts: Record<string, Partial<State>> = {};
  export let shareText: string | undefined = undefined;
  export let linkTo: ComponentProps<ToolbarViews<State>>["linkTo"] = undefined;
  export let onchange: (detail: unknown) => void = () => {};
  export let onselect: (detail: unknown) => void = () => {};
</script>

<Toolbar>
  <ToolbarViews
    {table}
    bind:views
    bind:selectedId
    bind:drafts
    {shareText}
    {linkTo}
    on:change={({ detail }) => onchange(detail)}
    on:select={({ detail }) => onselect(detail)}
  />
</Toolbar>
