<script>
  /**
   * @event {ReadonlyArray<File>} add - Dispatched when files are dropped or picked, with all files, or only the new ones when the container wraps content.
   * @event {ReadonlyArray<File>} change - Dispatched after `add`, with all files.
   * @event {Array<{ file: File; reason: "type" | "size" | "duplicate" | "invalid" | "count" | "folder" }>} rejected - Dispatched with the files that were refused, and why.
   * @slot {{}} - Content that takes the files instead of a box of its own, such as a table.
   * @slot {{}} labelChildren
   * @restProps {div}
   */

  /**
   * Specify the accepted file types.
   * Dropped files that don't match, including those of a dropped folder, are
   * reported through the `rejected` event with `reason: 'type'`, like the file
   * picker would exclude them.
   * @type {ReadonlyArray<string>}
   */
  export let accept = [];

  /**
   * Obtain a reference to the uploaded files.
   * @type {ReadonlyArray<File>}
   * @bindable writable
   */
  export let files = [];

  /**
   * Obtain the files that were refused last, each with its reason. With
   * content in the default slot, a message above the content names them until
   * it is closed. Elsewhere, pass them to `FileUploaderRejections`.
   * @type {ReadonlyArray<{ file: File; reason: "type" | "size" | "duplicate" | "invalid" | "count" | "folder" }>}
   * @bindable writable
   */
  export let rejected = [];

  /**
   * Set to `"window"` to take files that are dropped or pasted anywhere on
   * the page. A text field keeps what is pasted into it, and a dialog keeps
   * files from what is behind it.
   * @type {"element" | "window"}
   */
  export let target = "element";

  /**
   * Set to `true` to allow multiple files.
   * When `false`, only the first valid file is kept; additional files are
   * reported via the `rejected` event with `reason: 'count'`.
   */
  export let multiple = false;

  /**
   * Specify the minimum file size in bytes.
   * Smaller files are filtered out and reported via the `rejected` event
   * with `reason: 'size'`. Use `1` to reject empty files.
   * @type {number | undefined}
   */
  export let minFileSize = undefined;

  /**
   * Specify the maximum file size in bytes.
   * Files exceeding this limit are filtered out and reported via the
   * `rejected` event with `reason: 'size'`.
   * The limit is a raw byte count: use `5 * 1000 * 1000` for 5 MB
   * (decimal) or `5 * 1024 * 1024` for 5 MiB (binary).
   * @type {number | undefined}
   * @example
   * ```svelte
   * <!-- 5 MB = 5 × 1000 × 1000 = 5,000,000 bytes -->
   * <FileUploaderDropContainer maxFileSize={5 * 1000 * 1000} />
   * ```
   */
  export let maxFileSize = undefined;

  /**
   * Set to `true` to reject files that match an already-selected file
   * (by name, size, and lastModified). Rejected duplicates are reported
   * via the `rejected` event with `reason: 'duplicate'`.
   */
  export let preventDuplicate = false;

  /**
   * Specify the maximum number of files that can be attached.
   * Excess files are rejected after `validateFiles`, in selection order, via
   * the `rejected` event with `reason: "count"`.
   * When the list is at capacity, further picks are disabled until a file is removed.
   * @type {number | undefined}
   * @example
   * ```svelte
   * <FileUploaderDropContainer multiple maxFiles={3} />
   * ```
   */
  export let maxFiles = undefined;

  /**
   * Override the default behavior of validating uploaded files.
   * Runs after the `minFileSize`, `maxFileSize`, and `preventDuplicate` checks.
   * Files removed by this function are reported via `rejected` with
   * `reason: 'invalid'`.
   * By default, files are not validated.
   * @type {(files: ReadonlyArray<File>) => ReadonlyArray<File>}
   */
  export let validateFiles = function validateFiles(files) {
    return files;
  };

  /**
   * Specify the label text. With content in the default slot, it is the name
   * of the place the files go to, as in "Add 12 files to Contracts".
   */
  export let labelText = "Add file";

  /**
   * Specify the text while files hang over the area, if it wraps content or
   * takes the whole window. Some browsers don't tell the number, which is
   * then 0. `place` is the `labelText` of an area that wraps content.
   * `locale` is the one of `setLocaleContext`.
   * @type {(count: number, place: string | undefined, locale?: string) => string}
   */
  export let dropText = (count, place, locale) => {
    const files =
      count === 0
        ? "files"
        : `${count.toLocaleString(locale)} ${count === 1 ? "file" : "files"}`;
    return place ? `Add ${files} to ${place}` : `Add ${files}`;
  };

  /**
   * Specify the text below it when the types or the number show that some
   * files don't fit. `locale` is the one of `setLocaleContext`.
   * @type {(refused: number, count: number, locale?: string) => string}
   */
  export let dropRefusedText = (refused, count, locale) => {
    if (count === 1) return "It can't be added";
    return refused === count
      ? "None of them can be added"
      : `${refused.toLocaleString(locale)} of them can't be added`;
  };

  /** Specify the `role` attribute of the drop container */
  export let role = "button";

  /**
   * Open the device camera instead of the file picker on mobile.
   * `"user"` requests the front camera and `"environment"` the rear camera.
   * Desktop browsers ignore it and open the file picker.
   * @type {"user" | "environment" | undefined}
   */
  export let capture = undefined;

  /**
   * Set to `true` for the drop area to fill the container instead of
   * stopping at 20rem.
   */
  export let fullWidth = false;

  /** Set to `true` to disable the input */
  export let disabled = false;

  /**
   * Specify `tabindex` attribute
   * @type {number | string | undefined}
   */
  export let tabindex = "0";

  /** Set an id for the input element */
  export let id = useId("file-uploader-drop-container");

  /** Specify a name attribute for the input */
  export let name = "";

  /**
   * Specify the id of a form element outside the component to associate
   * the file input with.
   * @type {string | undefined}
   */
  export let form = undefined;

  /**
   * Obtain a reference to the input HTML element.
   * @bindable readonly
   * @type {null | HTMLInputElement}
   */
  export let ref = null;

  import { createEventDispatcher, onMount } from "svelte";
  import { admitFiles } from "../utils/admit-files.js";
  import { createAnnouncerChannel } from "../utils/announcer.js";
  import { splitAriaNaming } from "../utils/aria-naming.js";
  import { fieldsetDisabled } from "../utils/fieldset-disabled.js";
  import { formReset } from "../utils/form-reset.js";
  import { useId } from "../utils/id-scope.js";
  import { getLocaleContext } from "../utils/locale-context.js";
  import { readDroppedFolders } from "../utils/read-dropped-folders.js";
  import { syncInputFiles } from "../utils/sync-input-files.js";
  import { tabindexAttribute } from "../utils/tabindex.js";
  import FileUploaderDropOverlay from "./FileUploaderDropOverlay.svelte";
  import FileUploaderRejections from "./FileUploaderRejections.svelte";
  import { fileDropArea } from "./file-drop-area.js";
  import { isRefusedType } from "./file-types.js";

  const localeContext = getLocaleContext();
  // A disabled `<fieldset>` around the component disables it too.
  let inDisabledFieldset = false;
  $: effectiveDisabled = disabled || inDisabledFieldset;

  const dispatch = createEventDispatcher();

  let over = false;

  const DEFAULT_LABEL = "Add file";

  $: wrapsContent = !!$$slots.default;
  $: isArea = wrapsContent || target === "window";
  $: place =
    wrapsContent && labelText !== DEFAULT_LABEL ? labelText : undefined;

  /** @type {null | { text: string; refusedText: string }} */
  let hovering = null;

  // How many files were added along with the ones in `rejected`.
  let addedCount = 0;

  const status = createAnnouncerChannel(() => ref);
  onMount(() => status.connect());

  /** @param {DataTransfer | null} dataTransfer */
  function handleHover(dataTransfer) {
    if (!dataTransfer) {
      hovering = null;
      return;
    }
    const items = Array.from(dataTransfer.items ?? []).filter(
      ({ kind }) => kind === "file",
    );
    const fitting = items.filter(
      ({ type }) => !isRefusedType(type, accept),
    ).length;
    const capacity = multiple ? (maxFiles ?? Infinity) - files.length : 1;
    const refused = items.length - Math.min(fitting, capacity);
    hovering = {
      text: dropText(items.length, place, $localeContext.locale),
      refusedText:
        refused > 0
          ? dropRefusedText(refused, items.length, $localeContext.locale)
          : "",
    };
    status.announce(
      [hovering.text, hovering.refusedText].filter(Boolean).join(". "),
    );
  }

  /** @param {DataTransfer | null} dataTransfer */
  function handleDrop(dataTransfer) {
    const folders = readDroppedFolders(dataTransfer);
    if (folders) {
      folders.then(({ files: incoming, unreadable }) => {
        // An empty folder has nothing to add, or to replace a file with.
        if (incoming.length > 0 || unreadable.length > 0)
          processIncoming(incoming, unreadable);
      });
    } else if (dataTransfer?.files.length) {
      processIncoming([...dataTransfer.files]);
    }
  }

  $: atMaxFiles = maxFiles !== undefined && files.length >= maxFiles;
  $: inputDisabled = effectiveDisabled || atMaxFiles;

  /**
   * @param {ReadonlyArray<File>} incoming
   * @param {ReadonlyArray<File>} [unreadableFolders]
   */
  function processIncoming(incoming, unreadableFolders = []) {
    const {
      files: next,
      added,
      rejected: refused,
    } = admitFiles(incoming, {
      accept,
      minFileSize,
      maxFileSize,
      maxFiles,
      multiple,
      preventDuplicate,
      validateFiles,
      existingFiles: files,
      unreadableFolders,
    });

    if (refused.length > 0) {
      rejected = refused;
      addedCount = added.length;
      dispatch("rejected", refused);
    }
    // A page uploads what `add` brings, so it only brings what is new.
    if (wrapsContent && added.length === 0) return;
    files = next;
    dispatch("add", wrapsContent ? added : files);
    dispatch("change", files);
  }

  // Keep the native input equal to `files` so native form submission posts
  // exactly the accepted files, whichever way they arrived (drop, browse, or
  // a programmatic `files` update).
  $: if (ref && files !== undefined) syncInputFiles(ref, files);

  // A form reset always empties a file input, and fires no change event.
  // Clear `files` to match; this also restores the initial label.
  function handleFormReset() {
    files = [];
  }

  $: dropTargetId = `${id}-drop-target`;

  // Rest props go to the wrapper, which never takes focus. Move the naming
  // and description attributes to the drop target that does.
  $: ({
    ariaLabel,
    ariaLabelledBy,
    ariaDescribedBy,
    rest: wrapperRestProps,
  } = splitAriaNaming($$restProps));
</script>

<div
  use:fieldsetDisabled={(value) => (inDisabledFieldset = value)}
  use:fileDropArea={{
    active: isArea,
    target,
    disabled: inputDisabled,
    onHover: handleHover,
    onDrop: handleDrop,
    onPaste: processIncoming,
  }}
  class:bx--file={!wrapsContent}
  class:bx--file-drop-area={wrapsContent}
  {...wrapsContent ? $$restProps : wrapperRestProps}
  on:dragover
  on:dragover={(event) => {
    if (isArea) return;
    event.preventDefault();
    event.stopPropagation();
    if (!inputDisabled) {
      over = true;
      if (event.dataTransfer) event.dataTransfer.dropEffect = "copy";
    }
  }}
  on:dragleave
  on:dragleave={(event) => {
    if (isArea) return;
    event.preventDefault();
    event.stopPropagation();
    if (effectiveDisabled) return;
    const next = event.relatedTarget;
    const current = event.currentTarget;
    if (
      next instanceof Node &&
      current instanceof Node &&
      current.contains(next)
    ) {
      return;
    }
    over = false;
    if (event.dataTransfer) event.dataTransfer.dropEffect = "move";
  }}
  on:drop
  on:drop={(event) => {
    if (isArea) return;
    event.preventDefault();
    event.stopPropagation();
    if (!inputDisabled) {
      over = false;
      handleDrop(event.dataTransfer);
    }
  }}
>
  {#if wrapsContent}
    <FileUploaderRejections
      bind:rejected
      added={addedCount}
      {accept}
      {minFileSize}
      {maxFileSize}
      maxFiles={multiple ? maxFiles : 1}
    />
    <slot />
  {:else}
    <!-- A <label> may not take role="button", so the drop target is a div
         that opens the file picker itself. -->
    <!-- svelte-ignore a11y-no-noninteractive-tabindex -->
    <div
      id={dropTargetId}
      {role}
      aria-label={ariaLabel}
      aria-describedby={ariaDescribedBy}
      aria-labelledby={ariaLabelledBy}
      tabindex={tabindexAttribute(inputDisabled ? -1 : tabindex)}
      aria-disabled={inputDisabled || undefined}
      class:bx--file-browse-btn={true}
      class:bx--file-browse-btn--full-width={fullWidth}
      class:bx--file-browse-btn--disabled={inputDisabled}
      on:click={() => {
        if (!inputDisabled) /** @type {HTMLInputElement} */ (ref).click();
      }}
      on:keydown
      on:keydown={(event) => {
        if (event.key === " " || event.key === "Enter") {
          event.preventDefault();
          if (!inputDisabled) /** @type {HTMLInputElement} */ (ref).click();
        }
      }}
    >
      <div
        class:bx--file__drop-container={true}
        class:bx--file__drop-container--drag-over={over}
      >
        <slot name="labelChildren">{labelText}</slot>
      </div>
    </div>
  {/if}
  <input
    bind:this={ref}
    use:formReset={handleFormReset}
    type="file"
    tabindex="-1"
    aria-hidden="true"
    aria-label={wrapsContent ? labelText : undefined}
    aria-labelledby={wrapsContent ? undefined : dropTargetId}
    {id}
    disabled={inputDisabled}
    accept={typeof accept === "string" ? accept : accept.join(",")}
    {capture}
    {name}
    {form}
    {multiple}
    class:bx--file-input={true}
    on:change={({ target }) => {
      processIncoming([
        .../** @type {FileList} */ (
          /** @type {HTMLInputElement} */ (target).files
        ),
      ]);
    }}
    on:click
    on:click={(event) => {
      /** @type {HTMLInputElement} */ (event.target).value = "";
    }}
    on:cancel={() => {
      // The click cleared the input so the same file can be picked again; a
      // dismissed picker fires no change, so put the current files back.
      if (ref) syncInputFiles(ref, files);
    }}
  />
  {#if hovering}
    <FileUploaderDropOverlay {...hovering} isWindow={target === "window"} />
  {/if}
</div>
