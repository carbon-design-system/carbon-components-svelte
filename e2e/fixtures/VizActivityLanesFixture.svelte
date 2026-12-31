<script lang="ts">
  import "carbon-components-svelte/css/viz.css";
  import { Stack } from "carbon-components-svelte";
  import { ActivityLanes } from "carbon-components-svelte/viz";
  import AiAgent from "carbon-icons-svelte/lib/AiAgent.svelte";
  import type { ComponentProps } from "svelte";

  const params = new URLSearchParams(location.search);
  const view = params.get("view");
  if (params.has("rtl")) document.documentElement.dir = "rtl";

  const at = (time: string) => Date.parse(`2026-12-27T${time}Z`);
  const now = at("18:46:20");
  const lanes: ComponentProps<ActivityLanes>["lanes"] = [
    { id: "ines", name: "Ines Albrecht", color: "purple" },
    { id: "farid", name: "Farid Rahimi", color: "teal" },
    { id: "agent", name: "Agent", icon: AiAgent },
  ];
  const events: ComponentProps<ActivityLanes>["events"] = [
    {
      id: "places",
      lane: "agent",
      start: at("18:42:05"),
      text: "5 places",
      state: "proposed",
    },
    {
      id: "piotr",
      lane: "ines",
      start: at("18:43:04"),
      text: "Mon 06:00 Piotr",
      label: "Mon 06:00 to Piotr",
    },
    {
      id: "nils",
      lane: "farid",
      start: at("18:44:08"),
      text: "Thu 22:00 Nils",
      label: "Thu 22:00 to Nils",
    },
    {
      id: "emil",
      lane: "agent",
      start: at("18:44:14"),
      text: "Thu 06:00 Emil",
      state: "removed",
      because: "nils",
    },
    {
      id: "wednesday",
      lane: "farid",
      start: at("18:45:24"),
      text: "Wed 14:00",
      state: "open",
    },
    {
      id: "tuesday",
      lane: "ines",
      start: at("18:45:34"),
      text: "Tue 06:00",
      state: "open",
    },
  ];
  const busy: typeof events = [
    ...events.slice(0, 4),
    {
      id: "clara",
      lane: "farid",
      start: at("18:44:20"),
      text: "Fri 14:00 Clara",
      because: "piotr",
    },
    {
      id: "jonas",
      lane: "agent",
      start: at("18:43:02"),
      text: "Mon 14:00 Jonas",
      state: "removed",
      because: "piotr",
    },
    {
      id: "wed-nils",
      lane: "farid",
      start: at("18:45:30"),
      text: "Wed 14:00 Nils",
      marked: true,
    },
    {
      id: "wed-piotr",
      lane: "ines",
      start: at("18:45:34"),
      text: "Wed 14:00 Piotr",
      marked: true,
    },
  ];

  const on = (time: string) => Date.parse(`2026-12-28T${time}:00Z`);
  const team: typeof lanes = [
    { id: "lena", name: "Lena Vogt", color: "magenta" },
    { id: "omar", name: "Omar Nasser", color: "teal" },
    { id: "hana", name: "Hana Mori", color: "blue" },
  ];
  const poster: typeof events = [
    { id: "eye", lane: "lena", start: on("14:12"), text: "Eye drawn" },
    { id: "colors", lane: "omar", start: on("14:26"), text: "Three inks" },
    { id: "spacing", lane: "hana", start: on("14:58"), text: "Margins" },
    { id: "bee", lane: "lena", start: on("15:10"), text: "Bee drawn" },
    { id: "grid", lane: "hana", start: on("15:14"), text: "Grid of 8" },
    {
      id: "thin",
      lane: "omar",
      start: on("15:26"),
      text: "Thinner eye",
      because: "eye",
    },
    { id: "letter", lane: "lena", start: on("15:31"), text: "M wider" },
    { id: "bleed", lane: "hana", start: on("15:36"), text: "Bleed 3 mm" },
    {
      id: "gold",
      lane: "omar",
      start: on("15:39"),
      text: "Gold ink",
      state: "proposed",
    },
  ];
  // ?markers=close: names that would touch, and one at the end of the axis.
  const markers: ComponentProps<ActivityLanes>["markers"] =
    params.get("markers") === "close"
      ? [
          { x: on("14:15"), label: "Icon library" },
          { x: on("15:19"), label: "Sent to the lobby in Armonk" },
          { x: on("15:24"), label: "Files locked", kind: "error" },
          { x: on("15:29"), label: "Print shop" },
          { x: on("15:45"), label: "Print deadline", kind: "warning" },
        ]
      : [
          { x: on("14:15"), label: "Icon library" },
          { x: on("15:20"), label: "Lobby, Armonk" },
          { x: on("15:34"), label: "Print shop" },
        ];

  const tile = (ink: string, shape: string, width = 20) =>
    `data:image/svg+xml,${encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} 20" width="${width}" height="20"><path fill="${ink}" d="M0 0h${width}v20H0z"/>${shape}</svg>`,
    )}`;
  const eye =
    '<path fill="#fff" d="M2 10c4-7 12-7 16 0-4 7-12 7-16 0z"/><circle cx="10" cy="10" r="3"/>';
  const bee =
    '<path fill="#fff" d="M3 4h14v2H3zm0 5h14v2H3zm0 5h14v2H3z"/><path d="M8 2h4v16H8z"/>';
  const letter =
    '<path fill="#fff" d="M3 16V4h3l4 6 4-6h3v12h-3V9l-4 6-4-6v7z"/>';
  // ?slow: the pictures arrive later, ?icons: narrow pictures without a tile.
  const PICTURES: Record<string, string> = {
    eye: tile("#0f62fe", eye),
    bee: tile("#0f62fe", bee),
    thin: tile("#198038", eye),
    letter: tile("#0f62fe", letter),
    gold: tile("#b28600", `<g transform="translate(6)">${bee}</g>`, 32),
  };
  let pictures = params.has("slow") ? {} : PICTURES;
  if (params.has("slow")) setTimeout(() => (pictures = PICTURES), 300);
  $: drawn = poster.map((event) => ({
    ...event,
    image: pictures[event.id],
    state: event.id === "bee" ? ("removed" as const) : event.state,
    marked: event.id === "letter",
  }));

  let playing = false;
  let selected: string | undefined;
</script>

{#if view === "states"}
  <Stack gap={7}>
    <ActivityLanes
      {lanes}
      events={busy}
      {now}
      utc
      locale="en-GB"
      label="At the same time"
    />
    <ActivityLanes
      {lanes}
      {events}
      {now}
      utc
      locale="en-GB"
      label="Before"
      selected="piotr"
    />
    <ActivityLanes {lanes} {now} utc locale="en-GB" label="Nothing yet" />
  </Stack>
{:else if view === "markers"}
  <ActivityLanes
    lanes={team}
    events={poster}
    {markers}
    domain={[on("14:00"), on("15:45")]}
    utc
    locale="en-GB"
    label="Work on the poster"
    playable={params.has("play")}
    playInterval={Number(params.get("play")) || undefined}
    bind:playing
    bind:selected
  />
{:else if view === "slot"}
  <ActivityLanes
    lanes={team}
    events={drawn}
    {markers}
    domain={[on("14:00"), on("15:45")]}
    utc
    locale="en-GB"
    label="Work on the poster"
    bind:selected
  >
    <svelte:fragment slot="event" let:event>
      {#if params.has("icons")}
        <AiAgent />
      {:else if event.id in PICTURES}
        <img src={event.image} alt="" />
      {:else}
        {event.text}
      {/if}
    </svelte:fragment>
  </ActivityLanes>
{:else}
  <ActivityLanes
    {lanes}
    {events}
    {now}
    utc
    locale="en-GB"
    label="Changes to the plan"
    bind:selected
  />
{/if}
