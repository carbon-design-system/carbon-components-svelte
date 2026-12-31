<script lang="ts">
  import { ActivityFeed } from "carbon-components-svelte";
  import type { ActivityFeedItem } from "carbon-components-svelte/src/ActivityFeed/ActivityFeed.svelte";
  import Box from "carbon-icons-svelte/lib/Box.svelte";
  import Calendar from "carbon-icons-svelte/lib/Calendar.svelte";
  import Checkmark from "carbon-icons-svelte/lib/Checkmark.svelte";
  import Play from "carbon-icons-svelte/lib/Play.svelte";

  // Leave `now` out to use the clock.
  const now = new Date("2026-12-29T10:42");
  const me = { id: "ad", name: "Amina Diallo" };

  let items: ActivityFeedItem[] = [
    {
      id: 1,
      kind: "event",
      author: { name: "Pavel Novák" },
      date: "2026-12-28T16:10",
      text: "booked the inspection",
      icon: Calendar,
    },
    {
      id: 2,
      kind: "event",
      author: { name: "Tobias Kern" },
      date: "2026-12-29T07:55",
      text: "started",
      icon: Play,
    },
    {
      id: 3,
      author: me,
      date: "2026-12-29T09:41",
      text: "Wheels off on both sides, please.",
    },
    {
      id: 4,
      kind: "event",
      author: { name: "Rhönmilch" },
      date: "2026-12-29T10:05",
      text: "approved €1,900",
      icon: Checkmark,
    },
    {
      id: 5,
      author: { id: "tk", name: "Tobias Kern" },
      date: "2026-12-29T10:24",
      text: "Wheels are off. Both calipers move freely, so it was the disc.",
    },
    {
      id: 6,
      kind: "event",
      author: { name: "Jana Wendt" },
      date: "2026-12-29T10:31",
      text: "took 2 brake discs from B 14",
      icon: Box,
    },
  ];
</script>

<ActivityFeed
  {items}
  userId={me.id}
  lastVisit="2026-12-29T10:00"
  {now}
  on:comment={({ detail }) => {
    items = [
      ...items,
      {
        id: crypto.randomUUID(),
        author: me,
        date: now,
        text: detail.text,
        mentions: detail.mentions,
      },
    ];
  }}
  on:edit={({ detail }) => {
    items = items.map((item) =>
      item.id === detail.comment.id
        ? { ...detail.comment, text: detail.text, editedAt: now }
        : item,
    );
  }}
  on:delete={({ detail }) => {
    items = items.filter((item) => item.id !== detail.comment.id);
  }}
/>
