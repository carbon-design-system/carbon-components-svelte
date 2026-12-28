<script>
  /**
   * The two dates of a facet. `FilterPanel` loads it when a facet needs it.
   * @event {{ from: string; to: string }} change - The days, as "2026-12-31"
   */

  /** @type {import("./filter-model.js").DateFacet} */
  export let facet;

  /** The first day, as "2026-12-31" */
  export let from = "";

  /** The last day, as "2026-12-31" */
  export let to = "";

  /** @type {string | undefined} */
  export let locale = undefined;

  export let fromText = "";

  export let toText = "";

  import { createEventDispatcher } from "svelte";
  import DatePicker from "../DatePicker/DatePicker.svelte";
  import DatePickerInput from "../DatePicker/DatePickerInput.svelte";

  const dispatch = createEventDispatcher();

  let open = false;

  /**
   * The first of two days is only half of a choice, so the calendar has to
   * close first.
   * @param {CustomEvent<any>} event
   */
  function choose(event) {
    const { from = "", to = "" } = event.detail?.dateStr ?? {};
    if (event.type === "change" && open && (from || to)) return;
    dispatch("change", { from, to });
  }
</script>

<DatePicker
  datePickerType="range"
  dateFormat="Y-m-d"
  fullWidth
  {locale}
  minDate={facet.min ?? null}
  maxDate={facet.max ?? null}
  valueFrom={from}
  valueTo={to}
  bind:open
  on:change={choose}
  on:close={choose}
>
  <DatePickerInput
    size="sm"
    hideLabel
    labelText={fromText}
    placeholder={fromText}
  />
  <DatePickerInput
    size="sm"
    hideLabel
    labelText={toText}
    placeholder={toText}
  />
</DatePicker>
