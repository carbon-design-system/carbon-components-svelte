<script lang="ts">
  import { ActivityFeed, Button } from "carbon-components-svelte";
  import type {
    ActivityFeedComment,
    ActivityFeedEvent,
    ActivityFeedItem,
  } from "carbon-components-svelte/ActivityFeed/ActivityFeed.svelte";
  import Box from "carbon-icons-svelte/lib/Box.svelte";
  import Calendar from "carbon-icons-svelte/lib/Calendar.svelte";
  import Checkmark from "carbon-icons-svelte/lib/Checkmark.svelte";
  import Play from "carbon-icons-svelte/lib/Play.svelte";
  import View from "carbon-icons-svelte/lib/View.svelte";

  const params = new URLSearchParams(location.search);
  if (params.has("rtl")) document.documentElement.dir = "rtl";
  const isHidden = params.has("hidden");

  const amina = { id: "ad", name: "Amina Diallo" };
  const tobias = { id: "tk", name: "Tobias Kern" };
  const jana = { id: "jw", name: "Jana Wendt" };
  const pavel = { id: "pn", name: "Pavel Novák" };
  const time = {
    now: new Date("2026-12-29T12:00:00Z"),
    locale: "en-GB",
    timeZone: "UTC",
  };
  const triggers = [
    {
      char: "@",
      items: [tobias, jana, pavel].map(({ id, name }) => ({ id, text: name })),
      allowSpaces: true,
      label: "People",
    },
  ];
  const event = (
    id: string,
    author: { name: string },
    date: string,
    text: string,
    icon: unknown,
  ): ActivityFeedEvent => ({
    id,
    kind: "event",
    author,
    date: `${date}:00Z`,
    text,
    icon,
  });
  const comment = (
    id: string,
    author: { id: string; name: string },
    date: string,
    text: string,
  ): ActivityFeedComment => ({ id, author, date: `${date}:00Z`, text });

  const day: ActivityFeedItem[] = [
    event("a1", pavel, "2026-12-28T16:10", "booked the inspection", Calendar),
    event("a2", tobias, "2026-12-29T07:55", "started", Play),
    comment(
      "a3",
      pavel,
      "2026-12-29T08:10",
      "The driver says it pulls to the left when he brakes.",
    ),
    event(
      "a4",
      tobias,
      "2026-12-29T09:12",
      "set the front left disc to Watch",
      View,
    ),
    comment(
      "a5",
      amina,
      "2026-12-29T09:41",
      "@Tobias Kern, wheels off on both sides, please.",
    ),
    event(
      "a6",
      { name: "Rhönmilch" },
      "2026-12-29T10:05",
      "approved €1,900",
      Checkmark,
    ),
    comment(
      "a7",
      tobias,
      "2026-12-29T10:24",
      "Wheels are off. Both calipers move freely, so it was the disc.",
    ),
    event("a8", jana, "2026-12-29T10:31", "took 2 brake discs from B 14", Box),
    comment(
      "a9",
      jana,
      "2026-12-29T10:33",
      "That was the last pair. Two more come on January 4.",
    ),
    event(
      "a10",
      tobias,
      "2026-12-29T11:20",
      "set the marker light to Passed",
      Checkmark,
    ),
    comment(
      "a11",
      pavel,
      "2026-12-29T11:26",
      "The driver is here at 16:30 and wants to know if he can load tonight.",
    ),
  ];
  const later: ActivityFeedItem[] = [
    comment(
      "z1",
      tobias,
      "2026-12-29T11:40",
      "Discs are on. Test drive at 14:00.",
    ),
    event(
      "z2",
      tobias,
      "2026-12-29T11:41",
      "set the front left disc to Passed",
      Checkmark,
    ),
  ];
  const lastVisit = "2026-12-29T10:00:00Z";

  let live = day;
  let earlier = 14;
  let onlyComments = false;

  function loadEarlier() {
    live = [
      ...Array.from({ length: earlier }, (_, index) =>
        event(
          `e${index}`,
          pavel,
          "2026-12-27T09:00",
          `measured part ${index + 1}`,
          View,
        ),
      ),
      ...live,
    ];
    earlier = 0;
  }
</script>

<div class="cases" style:display={isHidden ? "none" : undefined}>
  <div class="pane" data-testid="new">
    <ActivityFeed items={day} userId="ad" {lastVisit} {...time} />
  </div>
  <div class="pane" data-testid="live">
    <ActivityFeed
      labelText="Activity of the job"
      items={live}
      userId="ad"
      {earlier}
      {triggers}
      bind:onlyComments
      {...time}
      on:earlier={loadEarlier}
      on:comment={({ detail }) => {
        live = [
          ...live,
          {
            id: `n${live.length}`,
            author: amina,
            date: time.now,
            text: detail.text,
            mentions: detail.mentions,
          },
        ];
      }}
      on:edit={({ detail }) => {
        live = live.map((item) =>
          item === detail.comment
            ? { ...detail.comment, text: detail.text }
            : item,
        );
      }}
      on:delete={({ detail }) => {
        live = live.filter((item) => item !== detail.comment);
      }}
    />
  </div>
  <div class="pane" data-testid="comments">
    <ActivityFeed
      labelText="Comments on the job"
      items={day.slice(0, 7)}
      userId="ad"
      {lastVisit}
      onlyComments
      {...time}
    />
  </div>
  <div class="pane" data-testid="empty">
    <ActivityFeed labelText="Activity of a new job" items={[]} {...time} />
  </div>
  <div class="pane" data-testid="no-comments">
    <ActivityFeed
      labelText="Events of the job"
      items={day.slice(0, 2)}
      onlyComments
      {...time}
    />
  </div>
  <div class="pane" data-testid="writing">
    <ActivityFeed
      labelText="Activity while writing"
      items={day.slice(0, 8)}
      userId="ad"
      value="@Pavel Novák, he can load from 17:30."
      helperText={() => "Message to Pavel Novák"}
      {...time}
    />
  </div>
</div>
<Button
  size="small"
  on:click={() => {
    live = [
      ...live,
      ...later.map((item) => ({ ...item, id: `${item.id}-${live.length}` })),
    ];
  }}
>
  Add two
</Button>

<style>
  .cases {
    display: grid;
    gap: 2rem;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 20rem), 1fr));
    padding: 1rem;
  }

  .pane {
    block-size: 26rem;
    border: 1px solid var(--cds-border-subtle);
    box-sizing: border-box;
  }
</style>
