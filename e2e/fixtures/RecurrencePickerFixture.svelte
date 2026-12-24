<script lang="ts">
  import { Button, Modal, RecurrencePicker } from "carbon-components-svelte";

  const params = new URLSearchParams(location.search);
  if (params.has("rtl")) document.documentElement.dir = "rtl";

  const inFreeze = (date: Date) =>
    date >= new Date(2026, 11, 18) && date <= new Date(2027, 0, 3)
      ? "Year-end freeze, Dec 18 – Jan 3"
      : undefined;
  const dayNote = (date: Date) =>
    date.getDate() === 15
      ? { text: "Payroll runs from 2 to 5 AM", kind: "warning" as const }
      : undefined;

  let value = params.get("value") ?? "FREQ=WEEKLY;BYDAY=TU";
  let disabledAction: "skip" | "next" = "skip";
  let modalValue = "";
  let open = false;
  const [year, month, firstDay] = (params.get("start") ?? "2026-12-08")
    .split("-")
    .map(Number);
  let day = firstDay;
</script>

{#if params.has("states")}
  <div class="states">
    {#each [["", "2026-12-08"], ["FREQ=MONTHLY;BYDAY=2TU;UNTIL=20270630", "2026-12-08"], ["FREQ=MONTHLY;BYMONTHDAY=31", "2026-12-31"], ["FREQ=YEARLY", "2024-02-29"], ["FREQ=MONTHLY;BYSETPOS=-1;BYDAY=MO,TU,WE,TH,FR", "2026-12-08"]] as [rule, start] (rule)}
      <RecurrencePicker
        value={rule}
        startDate={new Date(`${start}T09:00`)}
        previewCount={3}
      />
    {/each}
    <RecurrencePicker
      disabled
      value="FREQ=WEEKLY;INTERVAL=2;BYDAY=TU,TH;COUNT=10"
      startDate={new Date(2026, 11, 3)}
      disabledReason={inFreeze}
      {dayNote}
    />
  </div>
{:else}
  <div data-testid="picker" style:padding="1rem" style:max-width="29rem">
    <RecurrencePicker
      bind:value
      bind:disabledAction
      startDate={new Date(year, month - 1, day)}
      disabledReason={params.has("freeze") ? inFreeze : undefined}
      dayNote={params.has("freeze") ? dayNote : undefined}
      locale={params.get("locale") ?? "en"}
    />
    <pre
      data-testid="value"
      style:overflow-wrap="anywhere"
      style:white-space="pre-wrap">{JSON.stringify({
        value,
        disabledAction,
      })}</pre>
    <Button size="small" on:click={() => (day += 1)}>Next day</Button>
    <Button size="small" on:click={() => (open = true)}>Open modal</Button>
  </div>

  <Modal
    bind:open
    modalHeading="Repeat event"
    primaryButtonText="Save"
    secondaryButtonText="Cancel"
    on:click:button--secondary={() => (open = false)}
  >
    <RecurrencePicker
      bind:value={modalValue}
      startDate={new Date(2026, 11, 8)}
    />
    <span data-testid="modal-value">{modalValue}</span>
  </Modal>
{/if}

<style>
  .states {
    display: grid;
    gap: 2rem;
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 20rem), 1fr));
    padding: 1rem;
  }
</style>
