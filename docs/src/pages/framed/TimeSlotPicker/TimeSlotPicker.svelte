<script lang="ts">
  import { Button, Stack, TimeSlotPicker } from "carbon-components-svelte";

  // Leave `today` out to use the clock.
  const today = new Date(2026, 11, 2);

  let slots: Date[] = [];
  let loading = false;
  let value: Date | null = null;
  let timeZone: string | undefined;
  let booked: Date | null = null;
  let request = 0;

  /** Stands in for a server: some hours of each weekday. */
  function fetchSlots(start: Date, end: Date) {
    const free: Date[] = [];
    for (let day = +start; day < +end; day += 86_400_000) {
      const date = new Date(day);
      if (date.getUTCDay() % 6 === 0 || day < +today) continue;
      const hours = [15, 15.5, 16, 17, 18, 19, 19.5].slice(
        date.getUTCDate() % 6,
      );
      free.push(...hours.map((hour) => new Date(day + hour * 3_600_000)));
    }
    return new Promise<Date[]>((resolve) => setTimeout(resolve, 600, free));
  }

  async function load({ start, end }: { start: Date; end: Date }) {
    request += 1;
    const current = request;
    loading = true;
    const free = await fetchSlots(start, end);
    // The reader may be a month further by now.
    if (current !== request) return;
    slots = free;
    loading = false;
  }

  function timeIn(zone: string | undefined, time: Date) {
    return new Intl.DateTimeFormat("en", {
      weekday: "long",
      hour: "numeric",
      minute: "2-digit",
      timeZone: zone,
    }).format(time);
  }
</script>

{#if booked}
  <Stack gap={5}>
    <div>
      <h2>Architecture review booked</h2>
      <p>{timeIn(timeZone, booked)} for you</p>
      <p>{timeIn("America/Chicago", booked)} for Jonas in Austin</p>
    </div>
    <div>
      <Button kind="tertiary" on:click={() => (booked = null)}>Change</Button>
    </div>
  </Stack>
{:else}
  <TimeSlotPicker
    {slots}
    {loading}
    bind:value
    bind:timeZone
    duration={30}
    {today}
    on:view={({ detail }) => load(detail)}
  >
    <svelte:fragment slot="actions" let:time>
      <Button disabled={!time} on:click={() => (booked = value)}>
        {time ? `Book ${time}` : "Book"}
      </Button>
    </svelte:fragment>
  </TimeSlotPicker>
{/if}
