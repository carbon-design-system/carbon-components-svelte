<script lang="ts">
  import TimeSlotPicker from "carbon-components-svelte/TimeSlotPicker/TimeSlotPicker.svelte";

  export let slots: ReadonlyArray<Date> = [];
  export let value: Date | null = null;
  export let timeZone: string | undefined = "UTC";
  export let timeZones: string[] | undefined = undefined;
  export let duration: number | undefined = undefined;
  export let loading = false;
  export let maxDate: Date | undefined = undefined;
  /** Loads the times of each view. The picker gets them on `release`. */
  export let load: ((view: { start: Date; end: Date }) => Date[]) | undefined =
    undefined;
  export let onEvent: (name: string, detail: unknown) => void = () => {};

  let next: Date[] = [];

  function release() {
    slots = next;
    loading = false;
  }
</script>

<TimeSlotPicker
  {slots}
  bind:value
  bind:timeZone
  {timeZones}
  {duration}
  {loading}
  {maxDate}
  today={new Date(2026, 11, 2)}
  on:change={(event) => onEvent("change", event.detail)}
  on:view={(event) => {
    onEvent("view", event.detail);
    if (!load) return;
    loading = true;
    next = load(event.detail);
  }}
>
  <button slot="actions" let:time type="button" disabled={!time}>
    {time ? `Book ${time}` : "Book"}
  </button>
</TimeSlotPicker>
<button type="button" on:click={release}>Release</button>
<button
  type="button"
  on:click={() => (slots = slots.filter((slot) => +slot !== +(value ?? 0)))}
  >Take</button
>
<output>{value ? value.toISOString() : "none"}</output>
