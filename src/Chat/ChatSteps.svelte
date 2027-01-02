<script>
  /**
   * @template {ChatStep} [Step=ChatStep]
   */

  /**
   * @typedef {object} ChatStep
   * @property {string} id - Unique id; used as the each-block key
   * @property {string} text - What was done, such as "Read the memory of 12 nodes"
   * @property {string} [activeText] - The same while it is being done, such as "Reading the memory of 12 nodes"; falls back to `text`
   * @property {"complete" | "error"} [status] - Default `"complete"`
   * @property {string} [note] - A second line, such as why the step failed
   * @property {number} [duration] - How long it took, in milliseconds
   * @property {string} [name] - What the step is called in its group, whose text already has the verb, such as "Pod restarts"; falls back to `text`
   * @property {string} [group] - More than three steps in a row with the same group show as one
   */

  /**
   * @restProps {div}
   * @slot {{ step: Step }} - What a step opens to, such as its request and the result. Without it, steps don't open.
   */

  /**
   * Specify the steps, in order.
   * @type {ReadonlyArray<Step>}
   */
  export let steps = [];

  /** Set to `true` while the assistant works. The last step is the current one. */
  export let running = false;

  /** Set to `true` to show all the steps */
  export let open = false;

  /** Specify the line while `running`, before the first step */
  export let startingText = "Starting";

  /**
   * Specify the line once the work is done. `duration` is the sum of the
   * steps, or `undefined` when none has one.
   * `locale` is the one of `setLocaleContext`.
   * @type {(summary: { count: number, failed: number, duration: number | undefined }, locale?: string) => string}
   */
  export let summaryText = ({ count, failed, duration }, locale) =>
    `${count.toLocaleString(locale)} ${count === 1 ? "step" : "steps"}${
      duration === undefined ? "" : ` in ${durationText(duration, locale)}`
    }${failed > 0 ? `, ${failed.toLocaleString(locale)} failed` : ""}`;

  /**
   * Specify the text of a duration, in milliseconds.
   * `locale` is the one of `setLocaleContext`.
   * @type {(duration: number, locale?: string) => string}
   */
  export let durationText = (duration, locale) => {
    if (duration < 950) return `< ${(1).toLocaleString(locale)} s`;
    const seconds = Math.round(duration / 1000);
    return seconds < 60
      ? `${seconds.toLocaleString(locale)} s`
      : `${Math.floor(seconds / 60).toLocaleString(locale)} min ${(seconds % 60).toLocaleString(locale)} s`;
  };

  /**
   * Specify the text of a group, such as "Read 12 runbooks".
   * `locale` is the one of `setLocaleContext`.
   * @type {(group: string, count: number, locale?: string) => string}
   */
  export let groupText = (group, count, locale) =>
    `${group} (${count.toLocaleString(locale)})`;

  /**
   * Specify the text of the button that shows the rest of a group.
   * `locale` is the one of `setLocaleContext`.
   * @type {(count: number, locale?: string) => string}
   */
  export let showMoreText = (count, locale) =>
    `Show ${count.toLocaleString(locale)} more`;

  /** Specify the text that screen readers hear before a step that failed */
  export let failedText = "Failed";

  /** Set an id for the element */
  export let id = useId("chat-steps");

  import { onMount, tick } from "svelte";
  import Loading from "../Loading/Loading.svelte";
  import BuiltinCheckmark from "../icons/Checkmark.svelte";
  import BuiltinChevronDown from "../icons/ChevronDown.svelte";
  import BuiltinErrorFilled from "../icons/ErrorFilled.svelte";
  import BuiltinWarningAltFilled from "../icons/WarningAltFilled.svelte";
  import { createAnnouncerChannel } from "../utils/announcer.js";
  import { focusHandoff } from "../utils/focus-handoff.js";
  import { getIconContext } from "../utils/icon-context.js";
  import { useId } from "../utils/id-scope.js";
  import { getLocaleContext } from "../utils/locale-context.js";
  import { titleWhenTruncated } from "../utils/title-when-truncated.js";

  const localeContext = getLocaleContext();
  const {
    Checkmark = BuiltinCheckmark,
    ChevronDown = BuiltinChevronDown,
    ErrorFilled = BuiltinErrorFilled,
    WarningAltFilled = BuiltinWarningAltFilled,
  } = getIconContext();

  const MIN_GROUP = 4;
  const SHOWN_MEMBERS = 5;
  // In a group, a time only stands out when it is long.
  const MIN_MEMBER_DURATION_MS = 2000;
  const ANNOUNCE_INTERVAL_MS = 5000;

  /** @type {null | HTMLDivElement} */
  let element = null;
  /** @type {null | HTMLButtonElement} */
  let lineRef = null;

  /**
   * The rows that were opened or closed, by key.
   * @type {Record<string, boolean>}
   */
  let toggled = {};

  /** @param {string} key */
  function toggle(key) {
    toggled = { ...toggled, [key]: !toggled[key] };
  }

  /**
   * The groups that show all of their steps, by key.
   * @type {Record<string, boolean>}
   */
  let complete = {};

  // The button goes away, so the focus goes to the first step it added.
  /**
   * @param {MouseEvent & { currentTarget: HTMLElement }} event
   * @param {string} key
   */
  async function showAll(event, key) {
    const list = event.currentTarget.closest("ol");
    complete = { ...complete, [key]: true };
    await tick();
    const added = list?.children[SHOWN_MEMBERS];
    if (!(added instanceof HTMLElement)) return;
    added.tabIndex = -1;
    added.focus();
  }

  // One step more takes the room of the button.
  /**
   * @param {Step[]} members
   * @param {boolean} all
   */
  function shownMembers(members, all) {
    return all || members.length <= SHOWN_MEMBERS + 1
      ? members
      : members.slice(0, SHOWN_MEMBERS);
  }

  /** @param {ReadonlyArray<Step>} list */
  function sumDurations(list) {
    /** @type {number | undefined} */
    let sum;
    for (const { duration } of list) {
      if (duration !== undefined) sum = (sum ?? 0) + duration;
    }
    return sum;
  }

  /**
   * @param {ReadonlyArray<Step>} steps
   * @param {Step | undefined} current
   * @param {Record<string, boolean>} toggled
   */
  function toRows(steps, current, toggled) {
    /** @type {Array<{ key: string, step: Step, members: Step[] }>} */
    const rows = [];
    /** @type {Step[]} */
    let run = [];
    const endRun = () => {
      if (run.length >= MIN_GROUP) {
        rows.push({ key: `group-${run[0].id}`, step: run[0], members: run });
      } else {
        for (const step of run) rows.push({ key: step.id, step, members: [] });
      }
      run = [];
    };
    for (const step of steps) {
      // A step that somebody opened stays, or it would vanish while it is
      // being read.
      const alone =
        !step.group ||
        step.status === "error" ||
        step === current ||
        step.id in toggled;
      if (alone || run[0]?.group !== step.group) endRun();
      if (alone) rows.push({ key: step.id, step, members: [] });
      else run.push(step);
    }
    endRun();
    return rows;
  }

  $: current = running ? steps[steps.length - 1] : undefined;
  $: failed = steps.filter((step) => step.status === "error").length;
  $: rows = open ? toRows(steps, current, toggled) : [];
  $: line = running
    ? current
      ? (current.activeText ?? current.text)
      : startingText
    : summaryText(
        {
          count: steps.length,
          failed,
          duration: sumDurations(steps),
        },
        $localeContext.locale,
      );

  const channel = createAnnouncerChannel(() => element);
  /** @type {undefined | (() => void)} */
  let disconnect;
  /** @type {ReturnType<typeof setTimeout> | undefined} */
  let timer;
  let mounted = false;
  let wasRunning = false;
  let lastSaid = Number.NEGATIVE_INFINITY;

  // Short steps would talk over each other, so the current one is said at
  // most every 5 seconds, and the summary at once.
  /**
   * @param {string} text
   * @param {boolean} running
   */
  function say(text, running) {
    if (!running && !wasRunning) return;
    wasRunning = running;
    clearTimeout(timer);
    // An answer that was complete from the start never holds the region.
    disconnect ??= channel.connect();
    const wait = running ? lastSaid + ANNOUNCE_INTERVAL_MS - Date.now() : 0;
    timer = setTimeout(
      () => {
        lastSaid = Date.now();
        channel.announce(text);
      },
      Math.max(0, wait),
    );
  }

  $: if (mounted) say(line, running);

  onMount(() => {
    mounted = true;
    return () => {
      clearTimeout(timer);
      disconnect?.();
    };
  });
</script>

{#if running || steps.length > 0}
  <div
    {...$$restProps}
    {id}
    class:bx--chat-steps={true}
    class:bx--chat-steps--running={running}
    bind:this={element}
  >
    <button
      bind:this={lineRef}
      type="button"
      class:bx--chat-steps__line={true}
      aria-expanded={open}
      aria-controls={open ? `${id}-list` : undefined}
      disabled={steps.length === 0}
      on:click={() => (open = !open)}
    >
      <span class:bx--chat-steps__icon={true}>
        {#if running}
          <Loading small withOverlay={false} decorative />
        {:else if failed > 0}
          <WarningAltFilled class="bx--chat-steps__icon--warning" />
        {:else}
          <Checkmark />
        {/if}
      </span>
      <span use:titleWhenTruncated class:bx--chat-steps__text={true} dir="auto"
        >{line}</span
      >
      <ChevronDown class="bx--chat-steps__chevron" />
    </button>
    {#if open && steps.length > 0}
      <ol
        use:focusHandoff={{ fallback: () => lineRef }}
        id="{id}-list"
        class:bx--chat-steps__list={true}
      >
        {#each rows as { key, step, members }, index (key)}
          {@const grouped = members.length > 0}
          {@const opens = grouped || !!$$slots.default}
          {@const expanded = opens && !!toggled[key]}
          {@const error = step.status === "error"}
          {@const duration =
            step === current
              ? undefined
              : grouped
                ? sumDurations(members)
                : step.duration}
          <li class:bx--chat-steps__item={true}>
            <!-- svelte-ignore a11y_no_static_element_interactions -->
            <svelte:element
              this={opens ? "button" : "div"}
              type={opens ? "button" : undefined}
              class:bx--chat-steps__step={true}
              aria-expanded={opens ? expanded : undefined}
              aria-controls={expanded ? `${id}-detail-${index}` : undefined}
              on:click={opens ? () => toggle(key) : undefined}
            >
              <span class:bx--chat-steps__icon={true}>
                {#if step === current}
                  <Loading small withOverlay={false} decorative />
                {:else if error}
                  <ErrorFilled class="bx--chat-steps__icon--error" />
                {:else}
                  <Checkmark />
                {/if}
              </span>
              <span class:bx--chat-steps__text={true}>
                <span class:bx--chat-steps__name={true} dir="auto">
                  {#if error}
                    <span class:bx--visually-hidden={true}>{failedText}: </span>
                  {/if}
                  {grouped
                    ? groupText(
                        step.group ?? "",
                        members.length,
                        $localeContext.locale,
                      )
                    : step === current
                      ? (step.activeText ?? step.text)
                      : step.text}
                </span>
                {#if step.note && !grouped}
                  <span class:bx--chat-steps__note={true} dir="auto"
                    >{step.note}</span
                  >
                {/if}
              </span>
              {#if duration !== undefined}
                <span class:bx--chat-steps__duration={true}
                  >{durationText(duration, $localeContext.locale)}</span
                >
              {/if}
              {#if opens}
                <ChevronDown class="bx--chat-steps__chevron" />
              {/if}
            </svelte:element>
            {#if expanded}
              <div id="{id}-detail-{index}" class:bx--chat-steps__detail={true}>
                {#if grouped}
                  {@const shown = shownMembers(members, complete[key])}
                  <ol class:bx--chat-steps__members={true}>
                    {#each shown as member (member.id)}
                      <li class:bx--chat-steps__member={true}>
                        <span class:bx--chat-steps__text={true} dir="auto"
                          >{member.name ?? member.text}</span
                        >
                        {#if member.duration !== undefined && member.duration >= MIN_MEMBER_DURATION_MS}
                          <span class:bx--chat-steps__duration={true}
                            >{durationText(
                              member.duration,
                              $localeContext.locale,
                            )}</span
                          >
                        {/if}
                      </li>
                    {/each}
                    {#if shown.length < members.length}
                      <li>
                        <button
                          type="button"
                          class:bx--chat-steps__more={true}
                          on:click={(event) => showAll(event, key)}
                          >{showMoreText(
                            members.length - shown.length,
                            $localeContext.locale,
                          )}</button
                        >
                      </li>
                    {/if}
                  </ol>
                {:else}
                  <slot {step} />
                {/if}
              </div>
            {/if}
          </li>
        {/each}
      </ol>
    {/if}
  </div>
{/if}
