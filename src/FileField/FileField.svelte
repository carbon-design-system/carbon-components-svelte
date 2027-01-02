<script>
  /**
   * @typedef {import("../utils/admit-files.js").FileRejection} FileRejection
   * @typedef {import("../utils/admit-files.js").FileLimits} FileLimits
   * @event {ReadonlyArray<File>} add - The files that were added.
   * @event {File} remove - The file that was removed.
   * @event {ReadonlyArray<File>} change - All files, after some were added or one was removed.
   * @event {Array<{ file: File; reason: "type" | "size" | "duplicate" | "invalid" | "count" | "folder" }>} rejected
   * @restProps {button}
   */

  /**
   * Specify the files, also with a single one.
   * Emptied when the owning form resets.
   * @type {ReadonlyArray<File>}
   * @bindable writable
   */
  export let files = [];

  /**
   * Set to `true` to allow more than one file. The files are then listed
   * below the field. A single file is shown in the field.
   */
  export let multiple = false;

  /**
   * Specify the accepted file types, such as `[".pem", "image/*"]`.
   * @type {ReadonlyArray<string>}
   */
  export let accept = [];

  /**
   * Specify the minimum file size in bytes. Use `1` to refuse empty files.
   * @type {number | undefined}
   */
  export let minFileSize = undefined;

  /**
   * Specify the maximum file size in bytes.
   * @type {number | undefined}
   */
  export let maxFileSize = undefined;

  /**
   * Specify the maximum number of files, with `multiple`.
   * @type {number | undefined}
   */
  export let maxFiles = undefined;

  /**
   * Set to `true` to refuse a file that is already added, by name, size and
   * date. Only with `multiple`.
   */
  export let preventDuplicate = false;

  /**
   * Check the files yourself, after the type and the size. Return the ones to
   * keep. The others are refused with the reason `"invalid"`.
   * @type {undefined | ((files: ReadonlyArray<File>) => ReadonlyArray<File>)}
   */
  export let validateFiles = undefined;

  /**
   * Send a file as soon as it is added. The field shows its progress and its
   * error, with a button to try again. Without it, the files wait for the form.
   * See `createUploadTasks`.
   * @type {undefined | import("../FileUploader/upload-tasks.js").UploadFile}
   */
  export let upload = undefined;

  /** Specify how many files upload at the same time. Read once, at the start. */
  export let concurrency = 3;

  /**
   * The state of each upload, with `upload`.
   * @type {ReadonlyArray<import("../FileUploader/upload-tasks.js").UploadTask>}
   * @bindable readonly
   */
  export let uploads = [];

  /**
   * Set the size of the field.
   * Inherits the parent `Form` size when unset.
   * Also accepts Carbon v11's `"md"` (the 40px default, which overrides a
   * `Form` size) and `"lg"` (`"xl"`).
   * @type {"xs" | "sm" | "md" | "lg" | "xl" | undefined}
   */
  export let size = undefined;

  /** Specify the label text */
  export let labelText = "";

  /** Set to `true` to visually hide the label text */
  export let hideLabel = false;

  /** Specify the helper text */
  export let helperText = "";

  /** Set to `true` to indicate an invalid state */
  export let invalid = false;

  /** Specify the invalid state text */
  export let invalidText = "";

  /** Set to `true` to indicate a warning state */
  export let warn = false;

  /** Specify the warning state text */
  export let warnText = "";

  /** Set to `true` to disable the field and the buttons of its files */
  export let disabled = false;

  /** Set to `true` to show the files without letting users change them */
  export let readonly = false;

  /**
   * Set to `true` to require a file. A wrapping `<form>` blocks submission
   * until there is one, and the field shows its invalid state with
   * `requiredInvalidText` instead of the browser's error bubble.
   */
  export let required = false;

  /**
   * Specify the invalid state text shown when a required field without a file
   * blocks submission. `invalid` and `invalidText` take precedence.
   */
  export let requiredInvalidText = "Choose a file";

  /**
   * Open the device camera instead of the file picker on mobile.
   * @type {"user" | "environment" | undefined}
   */
  export let capture = undefined;

  /** Specify the text of the empty field */
  export let buttonText = "Choose a file";

  /** Specify the text of the field with `multiple` */
  export let multipleButtonText = "Drag files here, or choose";

  /** Specify what the field does once it has a file, for screen readers */
  export let replaceText = "Choose another file";

  /** Specify the text of a read-only field without a file */
  export let emptyText = "No file";

  /** Specify the text beside a file that waits to upload */
  export let waitingText = "Waiting";

  /** Specify the accessible name of the icon of an uploaded file */
  export let completeText = "Uploaded";

  /**
   * Specify the accessible name of the button that removes a file.
   * @type {(file: File) => string}
   */
  export let removeText = (file) => `Remove ${file.name}`;

  /**
   * Specify the accessible name of the button that stops an upload.
   * @type {(file: File) => string}
   */
  export let stopText = (file) => `Stop ${file.name}`;

  /**
   * Specify the accessible name of the button that tries an upload again.
   * @type {(file: File) => string}
   */
  export let retryText = (file) => `Try ${file.name} again`;

  /**
   * Say why files were refused. All of `files` have the same reason.
   * `locale` is the one of `setLocaleContext`.
   * @type {(files: ReadonlyArray<File>, reason: "type" | "size" | "duplicate" | "invalid" | "count" | "folder", limits: { accept?: string | ReadonlyArray<string>; minFileSize?: number; maxFileSize?: number; maxFiles?: number; multiple?: boolean }, locale?: string) => string}
   */
  export let rejectedText = fileRejectionText;

  /**
   * Announcement after files are added.
   * @type {(files: ReadonlyArray<File>) => string}
   */
  export let addedText = (files) => `${nameFiles(files)} added.`;

  /**
   * Announcement after a file is removed.
   * @type {(file: File) => string}
   */
  export let removedText = (file) => `${file.name} removed.`;

  /**
   * Announcement after the uploads are done.
   * @type {(files: ReadonlyArray<File>) => string}
   */
  export let uploadedText = (files) => `${nameFiles(files)} uploaded.`;

  /** Set an id for the field */
  export let id = useId("file-field");

  /**
   * Specify a name to submit the files with the form.
   * @type {string | undefined}
   */
  export let name = undefined;

  /**
   * Specify the id of a form element outside the component to associate
   * the files with.
   * @type {string | undefined}
   */
  export let form = undefined;

  /**
   * Obtain a reference to the button element.
   * @bindable readonly
   * @type {null | HTMLButtonElement}
   */
  export let ref = null;

  import { createEventDispatcher, getContext, onMount } from "svelte";
  import { fileRejectionText } from "../FileUploader/rejection-text.js";
  import { createUploadTasks } from "../FileUploader/upload-tasks.js";
  import { FORM_SIZE_CONTEXT_KEY } from "../constants/context-keys.js";
  import BuiltinEditOff from "../icons/EditOff.svelte";
  import BuiltinUpload from "../icons/Upload.svelte";
  import BuiltinWarningAltFilled from "../icons/WarningAltFilled.svelte";
  import BuiltinWarningFilled from "../icons/WarningFilled.svelte";
  import { admitFiles } from "../utils/admit-files.js";
  import { createAnnouncerChannel } from "../utils/announcer.js";
  import { clampMiddle } from "../utils/clamp-middle.js";
  import {
    buildFieldIds,
    joinDescribedBy,
    resolveStatusDescribedBy,
    resolveValidationVisibility,
  } from "../utils/field-status.js";
  import { fieldsetDisabled } from "../utils/fieldset-disabled.js";
  import { captureFocusTarget } from "../utils/focus-handoff.js";
  import { formReset } from "../utils/form-reset.js";
  import { formatFileSize } from "../utils/format-file-size.js";
  import { getIconContext } from "../utils/icon-context.js";
  import { useId } from "../utils/id-scope.js";
  import { getNumberFormatter } from "../utils/intl-formatter-cache.js";
  import { getLocaleContext } from "../utils/locale-context.js";
  import { overflowTitle } from "../utils/overflow-title.js";
  import { readDroppedFolders } from "../utils/read-dropped-folders.js";
  import { requiredInvalid } from "../utils/required-invalid.js";
  import { normalizeFieldSize } from "../utils/size-aliases.js";
  import { syncInputFiles } from "../utils/sync-input-files.js";
  import FileFieldStatus from "./FileFieldStatus.svelte";

  const {
    EditOff = BuiltinEditOff,
    Upload = BuiltinUpload,
    WarningAltFilled = BuiltinWarningAltFilled,
    WarningFilled = BuiltinWarningFilled,
  } = getIconContext();

  const dispatch = createEventDispatcher();
  const localeContext = getLocaleContext();

  /** @type {undefined | import("svelte/store").Readable<undefined | "xs" | "sm" | "md" | "xl">} */
  const formSize = getContext(FORM_SIZE_CONTEXT_KEY);
  $: effectiveSize = normalizeFieldSize(size ?? $formSize);

  // A disabled `<fieldset>` around the component disables it too.
  let inDisabledFieldset = false;
  $: effectiveDisabled = disabled || inDisabledFieldset;

  /** @type {null | HTMLDivElement} */
  let rootRef = null;
  /** @type {null | HTMLInputElement} */
  let inputRef = null;
  let mounted = false;
  let over = false;
  let missing = false;
  /** Why files were refused, when no row says it. */
  let notice = "";
  /** @type {ReadonlyArray<{ key: number; file: File; text: string }>} */
  let refused = [];
  let refusedCount = 0;

  const status = createAnnouncerChannel(() => rootRef);

  const uploadTasks = createUploadTasks(
    (file, options) =>
      /** @type {import("../FileUploader/upload-tasks.js").UploadFile} */ (
        upload
      )(file, options),
    { concurrency },
  );
  const settled = { busy: false, done: new Set() };

  onMount(() => {
    mounted = true;
    const disconnect = status.connect();
    return () => {
      uploadTasks.remove();
      disconnect();
    };
  });

  /** @param {ReadonlyArray<File>} list */
  function nameFiles(list) {
    return list.length === 1 ? list[0].name : `${list.length} files`;
  }

  /** @param {ReadonlyArray<import("../FileUploader/upload-tasks.js").UploadTask>} tasks */
  function announceUploads(tasks) {
    const busy = tasks.some(
      ({ status }) => status === "uploading" || status === "waiting",
    );
    if (settled.busy && !busy) {
      const done = tasks.filter(
        (task) => task.status === "complete" && !settled.done.has(task.file),
      );
      for (const task of done) settled.done.add(task.file);
      // The field's own error is an alert.
      const failed = multiple
        ? tasks.filter((task) => task.status === "error")
        : [];
      const messages = failed.map((task) => `${task.file.name}: ${task.error}`);
      if (done.length > 0) {
        messages.unshift(uploadedText(done.map((task) => task.file)));
      }
      if (messages.length > 0) status.announce(messages.join(" "));
    }
    settled.busy = busy;
  }

  // Above the statements that read `$uploadTasks`, since it writes them.
  $: if (mounted) uploadTasks.sync(upload ? files : []);
  $: uploads = $uploadTasks;
  $: announceUploads($uploadTasks);
  $: taskByFile = new Map($uploadTasks.map((task) => [task.file, task]));

  // The native input holds the same files, so that the form submits them.
  $: if (inputRef && files) syncInputFiles(inputRef, files);

  $: current = multiple ? undefined : files[0];
  $: currentTask = current && taskByFile.get(current);
  $: full = multiple && maxFiles !== undefined && files.length >= maxFiles;
  $: locked = readonly || full;
  $: fieldText = multiple ? multipleButtonText : buttonText;
  $: showField = !(multiple && readonly && files.length > 0);

  $: errorText = invalid
    ? invalidText
    : (missing && files.length === 0 && requiredInvalidText) ||
      (!current && !multiple && notice) ||
      currentTask?.error ||
      "";
  $: hasError = invalid || errorText !== "";
  $: ({ showInvalid, showWarn } = resolveValidationVisibility({
    invalid: hasError,
    warn: warn || notice !== "",
    disabled: effectiveDisabled,
    readonly,
  }));
  $: shownWarnText = notice || warnText;
  $: ({ helperId, errorId, warnId } = buildFieldIds(id));
  $: labelId = `${id}-label`;
  $: textId = `${id}-text`;
  $: replaceId = `${id}-replace`;
  $: hasLabel = !!labelText || !!$$slots.labelChildren;

  /** @param {FileRejection[]} rejected */
  function refuse(rejected) {
    /** @type {FileLimits} */
    const limits = {
      accept,
      minFileSize,
      maxFileSize,
      maxFiles: multiple ? maxFiles : 1,
      multiple,
    };
    const groups = [...new Set(rejected.map(({ reason }) => reason))].map(
      (reason) => ({
        reason,
        text: rejectedText(
          rejected
            .filter((rejection) => rejection.reason === reason)
            .map(({ file }) => file),
          reason,
          limits,
          $localeContext.locale,
        ),
      }),
    );
    // Files over the limit get one message, not a row each.
    notice = groups
      .filter(({ reason }) => !multiple || reason === "count")
      .map(({ text }) => text)
      .join(" ");
    refused = multiple
      ? rejected
          .filter(({ reason }) => reason !== "count")
          .map(({ file, reason }) => {
            refusedCount += 1;
            return {
              key: refusedCount,
              file,
              text: rejectedText([file], reason, limits, $localeContext.locale),
            };
          })
      : [];
    return groups.map(({ text }) => text);
  }

  /**
   * @param {ReadonlyArray<File>} incoming
   * @param {ReadonlyArray<File>} [unreadableFolders]
   */
  function processIncoming(incoming, unreadableFolders = []) {
    const {
      files: next,
      added,
      rejected,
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
    missing = false;
    const reasons = refuse(rejected);
    if (rejected.length > 0) dispatch("rejected", rejected);
    if (added.length > 0) {
      files = next;
      dispatch("add", added);
      dispatch("change", files);
    } else if (inputRef) {
      syncInputFiles(inputRef, files);
    }
    const messages = added.length > 0 ? [addedText(added)] : [];
    // Without a file, the reason is the field's error, which is an alert.
    if (multiple || files.length > 0) messages.push(...reasons);
    if (messages.length > 0) status.announce(messages.join(" "));
  }

  /**
   * @param {HTMLElement} button The one that was pressed, which goes away.
   * @param {() => void} change
   */
  function removeRow(button, change) {
    const row = button.closest("li");
    const moveFocus = captureFocusTarget(row ?? button, {
      siblings: row ? "li" : () => [],
      target: ".bx--file-field__remove",
      fallback: () => ref,
    });
    change();
    moveFocus();
  }

  /**
   * @param {File} file
   * @param {HTMLElement} button
   */
  function removeFile(file, button) {
    removeRow(button, () => {
      files = files.filter((other) => other !== file);
      notice = "";
    });
    status.announce(removedText(file));
    dispatch("remove", file);
    dispatch("change", files);
  }

  /** @param {number} key */
  function dismissRefused(key) {
    refused = refused.filter((row) => row.key !== key);
  }

  function openPicker() {
    if (locked || !inputRef) return;
    // Otherwise the same file can't be picked again.
    inputRef.value = "";
    inputRef.click();
  }

  /** @param {DragEvent} event */
  function hasFiles(event) {
    return Array.from(event.dataTransfer?.types ?? []).includes("Files");
  }

  /** @param {DragEvent} event */
  function handleDragOver(event) {
    if (!hasFiles(event)) return;
    // Also when it takes none: the browser would leave the page for the file.
    event.preventDefault();
    const takes = !effectiveDisabled && !readonly;
    if (event.dataTransfer) {
      event.dataTransfer.dropEffect = takes ? "copy" : "none";
    }
    over = takes;
  }

  /** @param {DragEvent} event */
  function handleDragLeave(event) {
    const to = event.relatedTarget;
    if (!(to instanceof Node && rootRef?.contains(to))) over = false;
  }

  /** @param {DragEvent} event */
  function handleDrop(event) {
    if (!hasFiles(event)) return;
    event.preventDefault();
    over = false;
    if (effectiveDisabled || readonly) return;
    const folders = readDroppedFolders(event.dataTransfer);
    if (folders) {
      folders.then(({ files: incoming, unreadable }) =>
        processIncoming(incoming, unreadable),
      );
    } else {
      processIncoming([...(event.dataTransfer?.files ?? [])]);
    }
  }

  function handleFormReset() {
    files = [];
    refused = [];
    notice = "";
    missing = false;
  }

  /**
   * @param {File} file
   * @param {undefined | import("../FileUploader/upload-tasks.js").UploadTask} task
   * @param {string} waiting
   * @param {string | undefined} locale
   */
  function describe(file, task, waiting, locale) {
    if (task?.status === "waiting") return waiting;
    if (task?.status === "uploading" && task.progress !== undefined) {
      return getNumberFormatter(locale, {
        style: "percent",
        maximumFractionDigits: 0,
      }).format(task.progress);
    }
    return formatFileSize(file.size, { locale });
  }

  /**
   * @param {File} file
   * @param {undefined | import("../FileUploader/upload-tasks.js").UploadTask} task
   * @param {typeof stopText} stop
   * @param {typeof removeText} remove
   */
  function resolveRemoveLabel(file, task, stop, remove) {
    return task?.status === "waiting" || task?.status === "uploading"
      ? stop(file)
      : remove(file);
  }

  // A consumer class and style go on the root, so a margin moves the whole
  // field. The class falls back to "", since Svelte 3 and 4 render an unset
  // class as "undefined" on the server.
  $: ({ class: rootClass, style: rootStyle, ...controlProps } = $$restProps);
</script>

<!-- svelte-ignore a11y-no-static-element-interactions -->
<div
  use:fieldsetDisabled={(value) => (inDisabledFieldset = value)}
  bind:this={rootRef}
  class:bx--form-item={true}
  class={rootClass ?? ""}
  style={rootStyle}
  on:dragover={handleDragOver}
  on:dragleave={handleDragLeave}
  on:drop={handleDrop}
>
  {#if hasLabel}
    <label
      id={labelId}
      for={id}
      class:bx--label={true}
      class:bx--visually-hidden={hideLabel}
      class:bx--label--disabled={effectiveDisabled}
    >
      <slot name="labelChildren">{labelText}</slot>
    </label>
  {/if}
  {#if showField}
    <div
      data-invalid={showInvalid || undefined}
      data-warn={showWarn || undefined}
      class:bx--file-field={true}
      class:bx--file-field--xs={effectiveSize === "xs"}
      class:bx--file-field--sm={effectiveSize === "sm"}
      class:bx--file-field--xl={effectiveSize === "xl"}
      class:bx--file-field--invalid={showInvalid}
      class:bx--file-field--over={over}
      class:bx--file-field--disabled={effectiveDisabled}
      class:bx--file-field--readonly={readonly}
    >
      <button
        bind:this={ref}
        type="button"
        {id}
        aria-disabled={locked ? "true" : undefined}
        aria-labelledby={$$restProps["aria-label"]
          ? undefined
          : `${hasLabel ? `${labelId} ` : ""}${textId}`}
        class:bx--file-field__button={true}
        class:bx--file-field__button--empty={!current}
        {...controlProps}
        disabled={effectiveDisabled}
        {...showInvalid ? { "aria-invalid": "true" } : {}}
        aria-describedby={joinDescribedBy(
          !!current && !locked && replaceId,
          resolveStatusDescribedBy({
            showInvalid,
            showWarn,
            invalidText: errorText,
            warnText: shownWarnText,
            helperText,
            errorId,
            warnId,
            helperId,
          }),
          $$restProps["aria-describedby"],
        )}
        on:click={openPicker}
        on:click
        on:keydown
        on:focus
        on:blur
      >
        {#if current}
          <span
            id={textId}
            dir="auto"
            use:overflowTitle
            use:clampMiddle
            class:bx--file-field__name={true}>{current.name}</span
          >
          <span
            aria-hidden={currentTask?.status === "uploading"
              ? "true"
              : undefined}
            class:bx--file-field__meta={true}
          >
            <bdi
              >{describe(
                current,
                currentTask,
                waitingText,
                $localeContext.locale,
              )}</bdi
            >
          </span>
        {:else}
          <span id={textId} class:bx--file-field__name={true}>
            {readonly ? emptyText : fieldText}
          </span>
          {#if showInvalid}
            <WarningFilled
              class="bx--file-field__icon bx--file-field__icon--invalid"
            />
          {:else if showWarn}
            <WarningAltFilled
              class="bx--file-field__icon bx--file-field__icon--warning"
            />
          {/if}
          {#if !readonly}
            <Upload />
          {/if}
        {/if}
        {#if readonly}
          <EditOff />
        {/if}
      </button>
      {#if current}
        <FileFieldStatus
          file={current}
          task={currentTask}
          invalid={showInvalid}
          warn={showWarn}
          disabled={effectiveDisabled}
          {readonly}
          {completeText}
          removeLabel={resolveRemoveLabel(
            current,
            currentTask,
            stopText,
            removeText,
          )}
          retryLabel={retryText(current)}
          on:remove={({ detail }) => {
            if (current) removeFile(current, detail);
          }}
          on:retry={() => uploadTasks.retry(current)}
        />
      {/if}
    </div>
  {/if}
  {#if current && !locked}
    <span id={replaceId} class:bx--visually-hidden={true}>{replaceText}</span>
  {/if}
  {#if !showInvalid && !showWarn && helperText}
    <div
      id={helperId}
      class:bx--form__helper-text={true}
      class:bx--form__helper-text--disabled={effectiveDisabled}
    >
      {helperText}
    </div>
  {/if}
  {#if showInvalid && errorText}
    <div class:bx--form-requirement={true} id={errorId} role="alert">
      {errorText}
    </div>
  {/if}
  {#if showWarn && shownWarnText}
    <div class:bx--form-requirement={true} id={warnId}>{shownWarnText}</div>
  {/if}
  {#if multiple && files.length + refused.length > 0}
    <ul
      aria-labelledby={hasLabel ? labelId : undefined}
      class:bx--file-field__files={true}
    >
      {#each files as file (file)}
        {@const task = taskByFile.get(file)}
        {@const failed = task?.status === "error"}
        <li>
          <div
            data-invalid={failed || undefined}
            class:bx--file-field={true}
            class:bx--file-field--xs={effectiveSize === "xs"}
            class:bx--file-field--sm={effectiveSize === "sm"}
            class:bx--file-field--xl={effectiveSize === "xl"}
            class:bx--file-field--invalid={failed}
            class:bx--file-field--disabled={effectiveDisabled}
            class:bx--file-field--readonly={readonly}
          >
            <span
              dir="auto"
              use:overflowTitle
              use:clampMiddle
              class:bx--file-field__name={true}>{file.name}</span
            >
            <span
              aria-hidden={task?.status === "uploading" ? "true" : undefined}
              class:bx--file-field__meta={true}
            >
              <bdi
                >{describe(file, task, waitingText, $localeContext.locale)}</bdi
              >
            </span>
            <FileFieldStatus
              {file}
              {task}
              invalid={failed}
              disabled={effectiveDisabled}
              {readonly}
              {completeText}
              removeLabel={resolveRemoveLabel(file, task, stopText, removeText)}
              retryLabel={retryText(file)}
              on:remove={({ detail }) => removeFile(file, detail)}
              on:retry={() => uploadTasks.retry(file)}
            />
          </div>
          {#if failed}
            <div class:bx--form-requirement={true}>{task?.error}</div>
          {/if}
        </li>
      {/each}
      {#each refused as { key, file, text } (key)}
        <li>
          <div
            data-invalid
            class:bx--file-field={true}
            class:bx--file-field--xs={effectiveSize === "xs"}
            class:bx--file-field--sm={effectiveSize === "sm"}
            class:bx--file-field--xl={effectiveSize === "xl"}
            class:bx--file-field--invalid={true}
          >
            <span
              dir="auto"
              use:overflowTitle
              use:clampMiddle
              class:bx--file-field__name={true}>{file.name}</span
            >
            <span class:bx--file-field__meta={true}>
              <bdi
                >{formatFileSize(file.size, {
                  locale: $localeContext.locale,
                })}</bdi
              >
            </span>
            <FileFieldStatus
              {file}
              invalid
              disabled={effectiveDisabled}
              removeLabel={removeText(file)}
              on:remove={({ detail }) =>
                removeRow(detail, () => dismissRefused(key))}
            />
          </div>
          <div class:bx--form-requirement={true}>{text}</div>
        </li>
      {/each}
    </ul>
  {/if}
  <input
    bind:this={inputRef}
    use:formReset={handleFormReset}
    use:requiredInvalid={{
      enabled: required && !readonly,
      proxy: true,
      onChange: (value) => (missing = value),
      getFocusTarget: () => ref,
    }}
    type="file"
    tabindex="-1"
    aria-hidden="true"
    aria-label={labelText || undefined}
    accept={typeof accept === "string" ? accept : accept.join(",")}
    {capture}
    {name}
    {form}
    {multiple}
    disabled={effectiveDisabled}
    required={required && !readonly && files.length === 0}
    class:bx--file-input={true}
    on:change={({ currentTarget }) =>
      processIncoming([...(currentTarget.files ?? [])])}
    on:cancel={() => {
      // The click emptied the input.
      if (inputRef) syncInputFiles(inputRef, files);
    }}
  />
</div>
