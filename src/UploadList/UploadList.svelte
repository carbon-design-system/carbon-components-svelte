<script>
  /**
   * @typedef {import("../FileUploader/upload-tasks.js").UploadTask} UploadTask
   * @event {{ file: File | undefined }} retry - Try a file again, or every failed file without one.
   * @event {{ file: File }} cancel - Stop a file, or take a failed one out.
   * @event {null} pause - Stop all files for now.
   * @event {null} resume - Go on with the paused files.
   * @event {null} close - The close button of a docked list, once all files are done.
   * @slot {{ task: UploadTask }} icon
   * @restProps {section}
   */

  /**
   * The files to show, from `createUploadTasks`.
   * @type {ReadonlyArray<UploadTask>}
   */
  export let tasks = [];

  /**
   * Set to `true` for a panel in the bottom corner of the window that can be
   * folded, for an upload that goes on while people use the page.
   */
  export let dock = false;

  /**
   * Whether a docked list shows its files.
   * @bindable writable
   */
  export let open = true;

  /** Specify how many of the files on the way to show. The rest are counted. */
  export let maxVisible = 6;

  /**
   * Specify the heading level of the title, to fit the page outline.
   * Inside a `Section`, defaults to one level below the section's heading;
   * otherwise to 3.
   * @type {1 | 2 | 3 | 4 | 5 | 6 | undefined}
   */
  export let headingLevel = undefined;

  /** Specify the accessible name of the list */
  export let labelText = "Uploads";

  /**
   * Specify the title.
   * `locale` is the one of `setLocaleContext`.
   * @type {(complete: number, total: number, locale?: string) => string}
   */
  export let titleText = (complete, total, locale) =>
    `${complete === total ? "" : `${complete.toLocaleString(locale)} of `}${total.toLocaleString(locale)} ${total === 1 ? "file" : "files"} uploaded`;

  /**
   * Specify the line below the title. `secondsLeft` is an estimate, and
   * `undefined` until there is one. `locale` is the one of `setLocaleContext`.
   * @type {(sent: string, total: string, secondsLeft: number | undefined, locale?: string) => string}
   */
  export let progressText = (sent, total, secondsLeft, locale) =>
    `${sent} of ${total}${secondsLeft === undefined ? "" : `, ${timeLeftText(secondsLeft, locale)}`}`;

  /** Specify the line below the title while there is no network */
  export let offlineText = "No connection. The upload goes on when it is back.";

  /** Specify the line below the title while all files are paused */
  export let pausedText = "Paused";

  /** Specify what follows the size of a file that waits for its turn */
  export let waitingFileText = "waiting";

  /** Specify what follows the size of a paused file */
  export let pausedFileText = "paused";

  /**
   * Specify the heading of the failed files.
   * `locale` is the one of `setLocaleContext`.
   * @type {(count: number, locale?: string) => string}
   */
  export let failedText = (count, locale) =>
    `${count.toLocaleString(locale)} ${count === 1 ? "file needs" : "files need"} your attention`;

  /**
   * Specify the heading of the files on the way. Shown below failed files.
   * `locale` is the one of `setLocaleContext`.
   * @type {(count: number, locale?: string) => string}
   */
  export let activeText = (count, locale) =>
    `${count.toLocaleString(locale)} on the way`;

  /**
   * Specify the text for the files that are not shown.
   * `locale` is the one of `setLocaleContext`.
   * @type {(count: number, locale?: string) => string}
   */
  export let moreText = (count, locale) =>
    `and ${count.toLocaleString(locale)} more`;

  /**
   * Specify the text of the button that shows the uploaded files.
   * `locale` is the one of `setLocaleContext`.
   * @type {(count: number, expanded: boolean, locale?: string) => string}
   */
  export let completeToggleText = (count, expanded, locale) =>
    `${expanded ? "Hide" : "Show"} ${count === 1 ? "the uploaded file" : `the ${count.toLocaleString(locale)} uploaded files`}`;

  /** Specify the accessible name of the icon of an uploaded file */
  export let completeText = "Uploaded";

  /** Specify the text of the pause button */
  export let pauseText = "Pause all";

  /** Specify the text of the resume button */
  export let resumeText = "Resume all";

  /** Specify the text of the button that hides the files of a docked list */
  export let foldText = "Hide files";

  /** Specify the text of the button that shows the files of a docked list */
  export let unfoldText = "Show files";

  /** Specify the text of the close button of a docked list */
  export let closeText = "Close";

  /**
   * Specify the text of the button that tries one file again.
   * @type {(file: File) => string}
   */
  export let retryText = (file) => `Try ${file.name} again`;

  /**
   * Specify the text of the button that tries all failed files again.
   * `locale` is the one of `setLocaleContext`.
   * @type {(count: number, locale?: string) => string}
   */
  export let retryAllText = (count, locale) =>
    `Try ${count.toLocaleString(locale)} files again`;

  /**
   * Specify the text of the button that stops one file.
   * @type {(file: File) => string}
   */
  export let cancelText = (file) => `Cancel ${file.name}`;

  /**
   * Specify the text of the button that takes a failed file out.
   * @type {(file: File) => string}
   */
  export let removeText = (file) => `Remove ${file.name}`;

  import { createEventDispatcher, getContext, onMount } from "svelte";
  import Button from "../Button/Button.svelte";
  import BuiltinChevronDown from "../icons/ChevronDown.svelte";
  import BuiltinChevronUp from "../icons/ChevronUp.svelte";
  import BuiltinClose from "../icons/Close.svelte";
  import BuiltinDocument from "../icons/Document.svelte";
  import BuiltinPause from "../icons/Pause.svelte";
  import BuiltinPlay from "../icons/Play.svelte";
  import BuiltinRestart from "../icons/Restart.svelte";
  import { createAnnouncerChannel } from "../utils/announcer.js";
  import { focusHandoff } from "../utils/focus-handoff.js";
  import { formatFileSize } from "../utils/format-file-size.js";
  import { getIconContext } from "../utils/icon-context.js";
  import { useId } from "../utils/id-scope.js";
  import { getLocaleContext } from "../utils/locale-context.js";
  import { addPooledListener } from "../utils/window-listener-pool.js";
  import UploadListItem from "./UploadListItem.svelte";
  import { createTimeLeft, timeLeftText } from "./time-left.js";

  const localeContext = getLocaleContext();
  const {
    ChevronDown = BuiltinChevronDown,
    ChevronUp = BuiltinChevronUp,
    Close = BuiltinClose,
    Document = BuiltinDocument,
    Pause = BuiltinPause,
    Play = BuiltinPlay,
    Restart = BuiltinRestart,
  } = getIconContext();

  // Hundreds of failed or finished files are more than anyone reads.
  const MAX_ROWS = 50;

  const dispatch = createEventDispatcher();
  const id = useId("upload-list");

  // Undefined outside a `Section`; `$sectionLevel` is read only when it is set.
  /** @type {import("svelte/store").Readable<1 | 2 | 3 | 4 | 5 | 6>} */
  const sectionLevel = getContext("carbon:Section");
  $: headingTag = `h${
    headingLevel ?? (sectionLevel ? Math.min($sectionLevel + 1, 6) : 3)
  }`;

  /** @type {null | HTMLElement} */
  let rootRef = null;
  /** @type {null | HTMLElement} */
  let titleRef = null;
  let offline = false;
  let showComplete = false;

  const status = createAnnouncerChannel(() => rootRef);
  const timeLeft = createTimeLeft();
  /** What has been said, so that each failure is said once. */
  const said = { failed: new Set(), done: true };

  onMount(() => {
    offline = navigator.onLine === false;
    const disconnect = status.connect();
    const stopOnline = addPooledListener("online", () => (offline = false));
    const stopOffline = addPooledListener("offline", () => (offline = true));
    return () => {
      stopOnline();
      stopOffline();
      disconnect();
    };
  });

  /** Which button was pressed last. Another press must not do the opposite. */
  const pressed = { selector: "button" };

  /**
   * @param {File | undefined} file Every failed file when `undefined`.
   */
  function retry(file) {
    pressed.selector = ".bx--upload-list__retry";
    dispatch("retry", { file });
  }

  /** @param {File} file */
  function cancel(file) {
    pressed.selector = ".bx--upload-list__cancel";
    dispatch("cancel", { file });
  }

  /**
   * @param {Element} item
   * @returns {HTMLElement | null}
   */
  function findNextControl(item) {
    return item.querySelector(pressed.selector);
  }

  /** @param {UploadTask} task */
  function isActive(task) {
    return task.status !== "complete" && task.status !== "error";
  }

  /**
   * @param {ReadonlyArray<UploadTask>} list
   * @param {(task: UploadTask) => number} measure
   */
  function sum(list, measure) {
    return list.reduce((total, task) => total + measure(task), 0);
  }

  $: failed = tasks.filter((task) => task.status === "error");
  $: complete = tasks.filter((task) => task.status === "complete");
  $: running = tasks.filter((task) => task.status === "uploading");
  // Those that move come first.
  $: active = [
    ...running,
    ...tasks.filter((task) => isActive(task) && task.status !== "uploading"),
  ];
  $: retryable = failed.filter((task) => task.canRetry);
  $: done = active.length === 0;
  $: isPaused =
    running.length === 0 && active.some((task) => task.status === "paused");
  $: isStopped = !done && (offline || isPaused);

  // A failed file is neither sent nor on the way.
  $: counted = [...complete, ...active];
  $: totalSize = sum(counted, (task) => task.file.size);
  $: sentSize = sum(counted, (task) =>
    task.status === "complete"
      ? task.file.size
      : task.file.size * (task.progress ?? 0),
  );
  $: emptyPercent = complete.length > 0 ? 100 : 0;
  $: percent =
    totalSize > 0 ? Math.round((sentSize / totalSize) * 100) : emptyPercent;
  // Nothing else is left to show.
  $: onlyComplete =
    done && failed.length === 0 && complete.length <= maxVisible;

  $: title = titleText(complete.length, tasks.length, $localeContext.locale);
  $: subtitle = resolveSubtitle(
    done,
    offline,
    isPaused,
    sentSize,
    totalSize,
    failed.length,
    open || !dock,
    [failedText, offlineText, pausedText, progressText, $localeContext.locale],
  );
  $: announce(tasks);

  /**
   * @param {boolean} done
   * @param {boolean} offline
   * @param {boolean} isPaused
   * @param {number} sent
   * @param {number} total
   * @param {number} failedCount
   * @param {boolean} showsFiles
   * @param {unknown[]} _changes
   */
  function resolveSubtitle(
    done,
    offline,
    isPaused,
    sent,
    total,
    failedCount,
    showsFiles,
    _changes,
  ) {
    // Folded, no row says that a file failed.
    if (failedCount > 0 && !showsFiles)
      return failedText(failedCount, $localeContext.locale);
    if (done || offline || isPaused) {
      timeLeft.reset();
      if (done) return "";
      return offline ? offlineText : pausedText;
    }
    return progressText(
      formatFileSize(sent, { locale: $localeContext.locale }),
      formatFileSize(total, { locale: $localeContext.locale }),
      timeLeft.update(sent, total),
      $localeContext.locale,
    );
  }

  /**
   * Say when a file fails and when all are done, not each step.
   * @param {ReadonlyArray<UploadTask>} list
   */
  function announce(list) {
    const errors = list.filter((task) => task.status === "error");
    const fresh = errors.filter((task) => !said.failed.has(task.id));
    said.failed = new Set(errors.map((task) => task.id));
    const isDone = !list.some(isActive);
    const isFinished = isDone && !said.done;
    said.done = isDone;
    if (!isFinished && fresh.length === 0) return;

    const messages = isFinished && list.length > 0 ? [title] : [];
    if (fresh.length === 1) {
      messages.push(`${fresh[0].file.name}: ${fresh[0].error}`);
    } else if (fresh.length > 1) {
      messages.push(failedText(errors.length, $localeContext.locale));
    }
    if (messages.length > 0) status.announce(messages.join(". "));
  }

  /**
   * @param {UploadTask} task
   * @param {unknown[]} _changes
   * @returns {string}
   */
  function describe({ file, status, progress }, _changes) {
    const size = formatFileSize(file.size, { locale: $localeContext.locale });
    if (status === "waiting") return `${size}, ${waitingFileText}`;
    if (status === "paused") return `${size}, ${pausedFileText}`;
    if (status === "complete" || progress === undefined) return size;
    return progressText(
      formatFileSize(file.size * progress, { locale: $localeContext.locale }),
      size,
      undefined,
      $localeContext.locale,
    );
  }
</script>

{#if tasks.length > 0}
  <section
    bind:this={rootRef}
    aria-label={labelText}
    use:focusHandoff={{
      items: "li, [data-upload-list-part]",
      target: findNextControl,
      fallback: () => titleRef,
    }}
    {...$$restProps}
    class:bx--upload-list={true}
    class:bx--upload-list--dock={dock}
    class:bx--upload-list--stopped={isStopped}
    class:bx--upload-list--complete={done && failed.length === 0}
  >
    <div data-upload-list-part class:bx--upload-list__header={true}>
      <div class:bx--upload-list__heading={true}>
        <svelte:element
          this={headingTag}
          bind:this={titleRef}
          class:bx--upload-list__title={true}
        >
          {title}
        </svelte:element>
        {#if subtitle}
          <p class:bx--upload-list__subtitle={true}>{subtitle}</p>
        {/if}
      </div>
      {#if !done && !offline}
        <Button
          kind="ghost"
          size="small"
          icon={isPaused ? Play : Pause}
          iconDescription={isPaused ? resumeText : pauseText}
          tooltipAlign="bottom-end"
          on:click={() => dispatch(isPaused ? "resume" : "pause")}
        />
      {/if}
      {#if dock}
        <Button
          kind="ghost"
          size="small"
          icon={open ? ChevronDown : ChevronUp}
          iconDescription={open ? foldText : unfoldText}
          aria-expanded={open}
          aria-controls={open ? `${id}-files` : undefined}
          tooltipAlign="bottom-end"
          on:click={() => (open = !open)}
        />
        {#if done}
          <Button
            kind="ghost"
            size="small"
            icon={Close}
            iconDescription={closeText}
            tooltipAlign="bottom-end"
            on:click={() => dispatch("close")}
          />
        {/if}
      {/if}
    </div>
    <div
      role="progressbar"
      aria-label={labelText}
      aria-valuemin="0"
      aria-valuemax="100"
      aria-valuenow={percent}
      class:bx--upload-list__track={true}
    >
      <div
        class:bx--upload-list__bar={true}
        style:inline-size="{percent}%"
      ></div>
    </div>
    {#if open || !dock}
      <div id="{id}-files" class:bx--upload-list__files={true}>
        {#if failed.length > 0}
          <p id="{id}-failed" class:bx--upload-list__group={true}>
            {failedText(failed.length, $localeContext.locale)}
          </p>
          <ul aria-labelledby="{id}-failed">
            {#each failed.slice(0, MAX_ROWS) as task (task.id)}
              <UploadListItem
                {task}
                text={task.error}
                retryLabel={task.canRetry ? retryText(task.file) : ""}
                cancelLabel={removeText(task.file)}
                on:retry={() => retry(task.file)}
                on:cancel={() => cancel(task.file)}
              >
                <slot name="icon" slot="icon" {task}
                  ><Document size={20} /></slot
                >
              </UploadListItem>
            {/each}
          </ul>
          {#if failed.length > MAX_ROWS}
            <p class:bx--upload-list__more={true}>
              {moreText(failed.length - MAX_ROWS, $localeContext.locale)}
            </p>
          {/if}
          {#if retryable.length > 1}
            <div data-upload-list-part class:bx--upload-list__footer={true}>
              <Button
                kind="tertiary"
                size="small"
                icon={Restart}
                on:click={() => retry(undefined)}
              >
                {retryAllText(retryable.length, $localeContext.locale)}
              </Button>
            </div>
          {/if}
        {/if}
        {#if active.length > 0}
          {#if failed.length > 0}
            <p id="{id}-active" class:bx--upload-list__group={true}>
              {activeText(active.length, $localeContext.locale)}
            </p>
          {/if}
          <ul
            aria-label={failed.length > 0 ? undefined : labelText}
            aria-labelledby={failed.length > 0 ? `${id}-active` : undefined}
          >
            {#each active.slice(0, maxVisible) as task (task.id)}
              <UploadListItem
                {task}
                text={describe(task, [
                  waitingFileText,
                  pausedFileText,
                  progressText,
                  $localeContext.locale,
                ])}
                cancelLabel={cancelText(task.file)}
                on:cancel={() => cancel(task.file)}
              >
                <slot name="icon" slot="icon" {task}
                  ><Document size={20} /></slot
                >
              </UploadListItem>
            {/each}
          </ul>
          {#if active.length > maxVisible}
            <p class:bx--upload-list__more={true}>
              {moreText(active.length - maxVisible, $localeContext.locale)}
            </p>
          {/if}
        {/if}
        {#if complete.length > 0}
          {#if !onlyComplete}
            <button
              type="button"
              aria-expanded={showComplete}
              aria-controls={showComplete ? `${id}-complete` : undefined}
              class:bx--upload-list__toggle={true}
              on:click={() => (showComplete = !showComplete)}
            >
              {completeToggleText(
                complete.length,
                showComplete,
                $localeContext.locale,
              )}
            </button>
          {/if}
          {#if showComplete || onlyComplete}
            <ul id="{id}-complete" aria-label={completeText}>
              {#each complete.slice(0, MAX_ROWS) as task (task.id)}
                <UploadListItem
                  {task}
                  text={describe(task, [
                    waitingFileText,
                    pausedFileText,
                    progressText,
                    $localeContext.locale,
                  ])}
                  {completeText}
                >
                  <slot name="icon" slot="icon" {task}
                    ><Document size={20} /></slot
                  >
                </UploadListItem>
              {/each}
            </ul>
            {#if complete.length > MAX_ROWS}
              <p class:bx--upload-list__more={true}>
                {moreText(complete.length - MAX_ROWS, $localeContext.locale)}
              </p>
            {/if}
          {/if}
        {/if}
      </div>
    {/if}
  </section>
{/if}
