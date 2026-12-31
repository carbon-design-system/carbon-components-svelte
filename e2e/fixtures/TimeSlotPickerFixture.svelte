<script lang="ts">
  // Lena Vogt in Berlin books an architecture review with Jonas Lindqvist in
  // Austin. `?slots=few|none|night` changes the times, `?zone=` the zone.
  import { Button, TimeSlotPicker } from "carbon-components-svelte";

  const params = new URLSearchParams(location.search);
  const kind = params.get("slots");
  const month = kind === "night" ? 10 : 11;

  // Hours of UTC by day of December 2026.
  const hours: Record<number, number[]> = {
    3: [15, 15.5, 17],
    4: [15, 16, 16.5, 18, 19],
    7: [14.5, 15, 15.5, 16, 17.5, 19, 19.5],
    8: [16],
    9: [15, 15.5, 18],
    10: [14.5, 15, 16, 16.5, 17, 18.5, 19, 20],
    11: [15, 17],
    14: [15, 15.5, 16],
    15: [14.5, 19],
    16: [15, 16, 17, 18],
    17: [15.5, 16],
  };
  // The night of November 1 in New York, when 1:30 comes twice.
  const night: Record<number, number[]> = { 1: [4.5, 5.5, 6.5, 7.5] };

  function startsOf(byDay: Record<number, number[]>) {
    return Object.entries(byDay).flatMap(([day, starts]) =>
      starts.map((hour) => new Date(Date.UTC(2026, month, +day, 0, hour * 60))),
    );
  }

  const all = startsOf(kind === "night" ? night : hours);

  let slots: Date[] = kind === "none" ? [] : all;
  const loading = params.has("loading");
  let timeZone = params.get("zone") ?? "Europe/Berlin";
  let value: Date | null = params.has("picked")
    ? new Date(Date.UTC(2026, 11, 10, 16))
    : null;
  if (params.has("rtl")) document.documentElement.dir = "rtl";

  function take() {
    slots = slots.filter((slot) => +slot !== +(value ?? 0));
  }
</script>

<main class="page">
  <h1>Architecture review</h1>
  <p>30 minutes with Jonas Lindqvist, Austin</p>
  <TimeSlotPicker
    {slots}
    {loading}
    bind:value
    bind:timeZone
    duration={30}
    locale={params.get("locale") ?? "en-US"}
    today={kind === "night" ? new Date(2026, 9, 30) : new Date(2026, 11, 2)}
    disabled={params.has("disabled")}
  >
    <svelte:fragment slot="actions" let:time>
      <Button disabled={!time}>{time ? `Book ${time}` : "Book"}</Button>
    </svelte:fragment>
  </TimeSlotPicker>
  <p class="after">
    <button type="button" id="take" on:click={take}>Take the time</button>
    <output>{value?.toISOString() ?? "none"} {timeZone}</output>
  </p>
</main>

<style>
  .page {
    padding: 1rem;
  }

  .page > p {
    margin-block-end: 2.5rem;
  }

  .after {
    margin-block-start: 4rem;
  }
</style>
