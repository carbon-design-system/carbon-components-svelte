<script lang="ts">
  import ActivityFeed, {
    type ActivityFeedItem,
  } from "carbon-components-svelte/ActivityFeed/ActivityFeed.svelte";
  import type { ComponentProps } from "svelte";

  export let items: ReadonlyArray<ActivityFeedItem> = [];
  export let lastVisit: ComponentProps<ActivityFeed>["lastVisit"] = undefined;
  export let onlyComments = false;
  export let earlier = 0;
  export let refuse = false;
  export let onEvent: (name: string, detail: unknown) => void = () => {};
</script>

<ActivityFeed
  {items}
  userId="ad"
  {lastVisit}
  bind:onlyComments
  {earlier}
  now={new Date("2026-12-29T10:42:00Z")}
  locale="en-GB"
  timeZone="UTC"
  on:comment={(event) => {
    if (refuse) event.preventDefault();
    onEvent("comment", event.detail);
  }}
  on:edit={(event) => {
    if (refuse) event.preventDefault();
    onEvent("edit", event.detail);
  }}
  on:delete={({ detail }) => {
    items = items.filter(({ id }) => id !== detail.comment.id);
  }}
  on:retry={({ detail }) => onEvent("retry", detail)}
  on:earlier={() => onEvent("earlier", null)}
/>
