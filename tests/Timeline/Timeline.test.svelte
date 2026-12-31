<script lang="ts">
  import Timeline from "carbon-components-svelte/Timeline/Timeline.svelte";
  import TimelineItem from "carbon-components-svelte/Timeline/TimelineItem.svelte";
  import type { ComponentProps } from "svelte";

  export let items: ComponentProps<Timeline>["items"] = [];
  export let order: ComponentProps<Timeline>["order"] = "asc";
  export let groupBy: ComponentProps<Timeline>["groupBy"] = "none";
  export let size: ComponentProps<Timeline>["size"] = "md";
  export let limit = Number.POSITIVE_INFINITY;
  export let live = false;
  export let withContent = false;
  export let withChildren = false;
  export let now = Date.parse("2026-11-06T15:00:00Z");
  export let liveDescription:
    ComponentProps<Timeline>["liveDescription"] | undefined = undefined;
</script>

<Timeline
  aria-label="History"
  {items}
  {order}
  {groupBy}
  {size}
  {limit}
  {live}
  {...liveDescription ? { liveDescription } : {}}
  {now}
  locale="en-US"
  timeZone="UTC"
>
  <svelte:fragment slot="content" let:item let:index>
    {#if withContent && item.id === "b"}
      <button type="button">Details for {item.id} at {index}</button>
    {/if}
  </svelte:fragment>
  {#if withChildren}
    <TimelineItem titleText="Composed" status="pending" time={now} {now} />
  {/if}
</Timeline>
