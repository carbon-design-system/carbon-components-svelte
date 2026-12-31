<script lang="ts">
  import {
    Tab,
    TabContent,
    Tabs,
    TabsVertical,
  } from "carbon-components-svelte";

  const params = new URLSearchParams(location.search);
  const dir = params.get("dir") as "ltr" | "rtl" | null;
  // `?vertical` renders the row layout of `TabsVertical`, which shares the
  // overflow buttons, and `?responsive` the one below the breakpoint.
  const responsive = params.has("responsive");
  const component = responsive || params.has("vertical") ? TabsVertical : Tabs;
  const props = params.has("vertical")
    ? ({ orientation: "horizontal" } as const)
    : {};
  // `?actions` adds buttons in the `actions` slot.
  const actions = params.has("actions");

  const items = Array.from({ length: 10 }, (_, i) => `Tab label ${i + 1}`);
</script>

<!-- Constrain the width so the list overflows regardless of the viewport. -->
<div style="inline-size: 320px;" {dir} data-testid="tabs-overflow">
  {#if actions}
    <Tabs>
      {#each items as item}
        <Tab label={item} />
      {/each}
      <button slot="actions" type="button">Add tab</button>
    </Tabs>
  {:else}
    <svelte:component this={component} {...props}>
      {#each items as item}
        <Tab>
          {item}
          {#if params.has("hidden")}
            <span class="bx--visually-hidden">, 2 problems</span>
          {/if}
        </Tab>
      {/each}
      <svelte:fragment slot="content">
        {#each items as item}
          <TabContent>{item} content</TabContent>
        {/each}
      </svelte:fragment>
    </svelte:component>
  {/if}
</div>
