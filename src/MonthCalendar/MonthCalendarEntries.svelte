<script>
  /**
   * @template {import("./MonthCalendar.svelte").MonthCalendarItem} [Item=import("./MonthCalendar.svelte").MonthCalendarItem]
   * @internal
   */

  /** @event {{ item: Item; originalEvent: MouseEvent }} select */

  /**
   * The entries of a day, and when each one is.
   * @type {ReadonlyArray<{ item: Item; when: string }>}
   */
  export let entries = [];

  /** @type {Item["id"] | null} */
  export let selectedId = null;

  /** Name of the list */
  export let label = "";

  import { createEventDispatcher } from "svelte";

  const dispatch = createEventDispatcher();
</script>

<!-- Safari drops the role of a list without markers. -->
<ul role="list" aria-label={label} class:bx--month-calendar__entries={true}>
  {#each entries as { item, when } (item.id)}
    <li>
      <button
        type="button"
        class="bx--month-calendar__entry bx--month-calendar--{item.color ??
          'gray'}"
        aria-current={item.id === selectedId ? "true" : undefined}
        on:click={(originalEvent) =>
          dispatch("select", { item, originalEvent })}
      >
        <span class:bx--month-calendar__mark={true}></span>
        <span class:bx--month-calendar__entry-text={true}
          ><bdi>{item.text}</bdi></span
        >
        {#if when}
          <span class:bx--month-calendar__time={true}><bdi>{when}</bdi></span>
        {/if}
      </button>
    </li>
  {/each}
</ul>
