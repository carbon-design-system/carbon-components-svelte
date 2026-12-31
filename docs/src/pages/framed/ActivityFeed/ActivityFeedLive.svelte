<script lang="ts">
  import { ActivityFeed, Button, Stack } from "carbon-components-svelte";
  import type { ActivityFeedItem } from "carbon-components-svelte/src/ActivityFeed/ActivityFeed.svelte";
  import Checkmark from "carbon-icons-svelte/lib/Checkmark.svelte";

  const me = { id: "ad", name: "Amina Diallo" };
  // Leave `now` out to use the clock.
  const now = new Date("2026-12-29T18:00");
  const start = Date.parse("2026-12-29T08:00");

  /** An entry for a part of the truck: every third one is a comment. */
  function entry(number: number): ActivityFeedItem {
    const date = start + number * 300_000;
    return number % 3 === 0
      ? {
          id: number,
          author: { id: "tk", name: "Tobias Kern" },
          date,
          text: `Part ${number} is worn, but it can go another 8,000 km.`,
        }
      : {
          id: number,
          kind: "event",
          author: { name: "Jana Wendt" },
          date,
          text: `set part ${number} to Passed`,
          icon: Checkmark,
        };
  }

  const PAGE = 10;
  let first = 21;
  let last = 32;
  let items = Array.from({ length: 12 }, (_, index) => entry(first + index));

  function showEarlier() {
    first -= PAGE;
    items = [
      ...Array.from({ length: PAGE }, (_, index) => entry(first + index)),
      ...items,
    ];
  }
</script>

<Stack gap={5}>
  <Button
    size="small"
    kind="tertiary"
    on:click={() => {
      last += 1;
      items = [...items, entry(last)];
    }}
  >
    Add an entry
  </Button>
  <div>
    <ActivityFeed
      {items}
      userId={me.id}
      {now}
      earlier={first - 1}
      earlierText={() => `Show ${PAGE} earlier`}
      on:earlier={showEarlier}
      on:comment={({ detail }) => {
        items = [
          ...items,
          {
            id: crypto.randomUUID(),
            author: me,
            date: now,
            text: detail.text,
          },
        ];
      }}
    />
  </div>
</Stack>

<style>
  div {
    block-size: 24rem;
  }
</style>
