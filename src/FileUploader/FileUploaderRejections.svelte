<script>
  /**
   * @typedef {{ file: File; reason: "type" | "size" | "duplicate" | "invalid" | "count" | "folder" }} FileRejection
   * @typedef {{ accept?: string | ReadonlyArray<string>; minFileSize?: number; maxFileSize?: number; maxFiles?: number; multiple?: boolean }} FileLimits
   * @event {null} close - Dispatched when the user closes the list, after `rejected` is emptied.
   * @restProps {div}
   */

  /**
   * Specify the files that were refused, as the `rejected` event reports
   * them. Nothing shows without one, and closing the message empties it.
   * @type {ReadonlyArray<FileRejection>}
   * @bindable writable
   */
  export let rejected = [];

  /**
   * Specify how many files were added along with them, so that the title
   * says "3 of 12 files not added".
   */
  export let added = 0;

  /**
   * Specify the accepted file types, so that the reason can name them.
   * @type {string | ReadonlyArray<string>}
   */
  export let accept = [];

  /**
   * Specify the minimum file size in bytes.
   * @type {number | undefined}
   */
  export let minFileSize = undefined;

  /**
   * Specify the maximum file size in bytes.
   * @type {number | undefined}
   */
  export let maxFileSize = undefined;

  /**
   * Specify the maximum number of files.
   * @type {number | undefined}
   */
  export let maxFiles = undefined;

  /**
   * Override the title.
   * `locale` is the one of `setLocaleContext`.
   * @type {(rejected: number, added: number, locale?: string) => string}
   */
  export let titleText = (rejected, added, locale) => {
    const total = rejected + added;
    const files =
      total === 1 ? "File" : `${total.toLocaleString(locale)} files`;
    return added > 0
      ? `${rejected.toLocaleString(locale)} of ${files} not added`
      : `${files} not added`;
  };

  /**
   * Say why a file was refused and what to do instead.
   * `locale` is the one of `setLocaleContext`.
   * @type {(file: File, reason: FileRejection["reason"], limits: FileLimits, locale?: string) => string}
   */
  export let reasonText = fileRejectionReason;

  /**
   * Specify the text of the button that shows all files. More than three are
   * folded.
   * `locale` is the one of `setLocaleContext`.
   * @type {(count: number, locale?: string) => string}
   */
  export let showMoreText = (count, locale) =>
    `Show all ${count.toLocaleString(locale)}`;

  /** Specify the text of the button that folds the files again */
  export let showLessText = "Show fewer";

  /** Specify the ARIA label for the close button */
  export let closeButtonDescription = "Close notification";

  import { createEventDispatcher } from "svelte";
  import InlineNotification from "../Notification/InlineNotification.svelte";
  import { clampMiddle } from "../utils/clamp-middle.js";
  import { useId } from "../utils/id-scope.js";
  import { getLocaleContext } from "../utils/locale-context.js";
  import { overflowTitle } from "../utils/overflow-title.js";
  import { fileRejectionReason } from "./rejection-text.js";

  const localeContext = getLocaleContext();
  const MAX_ROWS = 3;
  const FOLDED_ROWS = 2;

  const dispatch = createEventDispatcher();
  const listId = useId("file-uploader-rejections");

  let expanded = false;

  $: folds = rejected.length > MAX_ROWS;
  $: shown = folds && !expanded ? rejected.slice(0, FOLDED_ROWS) : rejected;
  $: limits = { accept, minFileSize, maxFileSize, maxFiles };

  function close() {
    rejected = [];
    expanded = false;
    dispatch("close");
  }
</script>

{#if rejected.length > 0}
  <InlineNotification
    role="alert"
    lowContrast
    fullWidth
    title={titleText(rejected.length, added, $localeContext.locale)}
    {closeButtonDescription}
    {...$$restProps}
    class={["bx--file-rejections-message", $$restProps.class]
      .filter(Boolean)
      .join(" ")}
    on:close={close}
  >
    <div slot="subtitleChildren" class:bx--file-rejections={true}>
      <ul id={listId} class:bx--file-rejections__list={true}>
        {#each shown as { file, reason }, index (`${file.name}-${index}`)}
          <li>
            <span
              dir="auto"
              use:overflowTitle
              use:clampMiddle
              class:bx--file-rejections__name={true}
              >{file.webkitRelativePath || file.name}</span
            >
            <span class:bx--file-rejections__reason={true}
              >{reasonText(file, reason, limits, $localeContext.locale)}</span
            >
          </li>
        {/each}
      </ul>
      {#if folds}
        <button
          type="button"
          class:bx--link={true}
          class:bx--file-rejections__toggle={true}
          aria-expanded={expanded}
          aria-controls={listId}
          on:click={() => {
            expanded = !expanded;
          }}
        >
          {expanded
            ? showLessText
            : showMoreText(rejected.length, $localeContext.locale)}
        </button>
      {/if}
    </div>
  </InlineNotification>
{/if}
