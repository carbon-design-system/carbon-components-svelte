<script>
  /**
   * @typedef {object} PromptAttachment
   * @property {string} id - Unique id; used as the each-block key
   * @property {string} name - The name shown on the chip
   * @property {File} [file] - The file, when it came from the picker, a paste or a drop
   * @property {number} [size] - The size in bytes, shown on a finished chip
   * @property {string} [type] - The MIME type; `image/*` chips show a preview
   * @property {"uploading" | "complete" | "error"} [status] - Default `"complete"`
   * @property {number} [progress] - Percent uploaded, from 0 to 100, while `status` is `"uploading"`; unset shows an indeterminate bar
   * @property {string} [errorText] - Shown on the chip when `status` is `"error"`
   *
   * @typedef {"type" | "size" | "duplicate" | "count"} PromptRejectReason
   *
   * @typedef {object} PromptStatusEvent
   * @property {"attached" | "removed" | "rejected"} type
   * @property {string} name
   * @property {PromptRejectReason} [reason]
   *
   * @restProps {textarea}
   * @slot {{}} collapsedStart - Before the label of the button that stands in for a collapsed composer, such as avatars, a running state or a draft mark. It is inside a button, so it can't hold a control. Screen readers hear it as the button's description.
   * @slot {{}} context - Above the attachments, for what the assistant can see besides the message, such as a filter `Tag` for the open page. Removing one moves focus to the field.
   * @slot {{}} tools - After the attach button, such as a model or mode selector.
   * @slot {{}} end - Before the hint and the send button, such as a voice input button.
   * @event {{ text: string, attachments: ReadonlyArray<PromptAttachment> }} submit
   * @event {{ text: string, attachments: ReadonlyArray<PromptAttachment> }} queue - Dispatched in place of `submit` while `status` isn't `"ready"`, when `queueable` is set.
   * @event {null} stop
   * @event {{ items: ReadonlyArray<PromptAttachment> }} attach
   * @event {{ attachment: PromptAttachment }} remove
   * @event {{ file: File, reason: PromptRejectReason }} reject
   */

  /**
   * Specify the text of the message.
   * @bindable writable
   */
  export let value = "";

  /**
   * Specify what the app is doing with the last message. While it is
   * `"submitted"` (waiting for the first word) or `"streaming"`, the send
   * button becomes a stop button, Escape stops, and Enter doesn't send.
   * @type {"ready" | "submitted" | "streaming"}
   */
  export let status = "ready";

  /**
   * Set to `true` to take the next message while `status` isn't `"ready"`.
   * The keys that send then dispatch `queue`. Send the message once the
   * response has ended.
   */
  export let queueable = false;

  /**
   * Specify the keys that send. `"enter"` sends on Enter and starts a new
   * line on Shift+Enter. `"mod-enter"` starts a new line on Enter and sends
   * on Ctrl+Enter or Cmd+Enter, for long messages. Enter that confirms an
   * IME composition never sends.
   * @type {"enter" | "mod-enter"}
   */
  export let submitOn = "enter";

  /**
   * Specify the label of the field, which is visually hidden.
   */
  export let labelText = "Message";

  /** Specify the placeholder text */
  export let placeholder = "";

  /** Specify the number of rows the field starts at */
  export let rows = 1;

  /** Specify the number of rows the field grows to before it scrolls */
  export let maxRows = 8;

  /**
   * Set to `true` for a composer that opens on demand, such as over an
   * editor. A button with `labelText` stands in for it while `collapsed`.
   * Escape, a button in the toolbar and a sent message collapse it again,
   * and a draft stays. Set `collapseOnSubmit` to `false` to stay open after
   * a message.
   */
  export let collapsible = false;

  /**
   * Set to `false` to open a `collapsible` composer, which moves focus to
   * the field. Collapsing it moves focus back to where it was.
   * @bindable writable
   */
  export let collapsed = true;

  /**
   * Specify a keyboard shortcut that focuses the field from anywhere on the
   * page, such as `"/"` or `"mod+j"`, or a list of them. It opens a
   * collapsed composer, whose button shows the first one. A shortcut without
   * a modifier doesn't fire while the user types in another field.
   * @type {string | ReadonlyArray<string>}
   */
  export let shortcut = "";

  /** Set to `true` to disable the composer */
  export let disabled = false;

  /**
   * Specify the limit, in characters. A message over it can't be sent, and
   * the hint turns to the error color.
   * @type {number | undefined}
   */
  export let maxCount = undefined;

  /**
   * Specify the hint before the send button, such as a token estimate, as
   * text or a function of the message. Unset, it shows the count against
   * `maxCount`.
   * @type {string | ((value: string) => string) | undefined}
   */
  export let hintText = undefined;

  /**
   * Set to `false` to leave the attach button out and ignore pasted and
   * dropped files.
   */
  export let attachable = true;

  /**
   * Specify the files that are attached, as chips above the field. The
   * composer adds files from the picker, a paste or a drop, and removes a
   * chip when its button is pressed. Set a chip's `status` and `progress`
   * to show an upload.
   * @type {PromptAttachment[]}
   * @bindable writable
   */
  export let attachments = [];

  /**
   * Specify the types that can be attached, as the `accept` of a file
   * input: extensions such as `".pdf"`, and MIME types such as `"image/*"`.
   * Empty accepts any.
   * @type {string | ReadonlyArray<string>}
   */
  export let accept = "";

  /** Specify the most files that can be attached */
  export let maxFiles = 10;

  /**
   * Specify the largest file, in bytes.
   * @type {number | undefined}
   */
  export let maxFileSize = undefined;

  /**
   * Specify the messages sent before, oldest first. ArrowUp in an empty
   * field recalls the last, then older ones; ArrowDown goes back. Each sent
   * message is added.
   * @type {string[]}
   * @bindable writable
   */
  export let history = [];

  /** Specify how many messages `history` keeps. `0` keeps none. */
  export let historyLimit = 50;

  /** Set to `false` to keep the message and the attachments after sending */
  export let clearOnSubmit = true;

  /**
   * Set to `false` to keep a `collapsible` composer open after sending, for
   * a conversation of several messages.
   */
  export let collapseOnSubmit = true;

  /** Specify the label of the send button */
  export let sendText = "Send";

  /** Specify the label of the stop button */
  export let stopText = "Stop";

  /** Specify the label of the button that collapses the composer */
  export let collapseText = "Collapse";

  /** Specify the label of the attach button */
  export let attachText = "Attach files";

  /** Specify the accessible name of the `context` slot */
  export let contextLabelText = "What the assistant can see";

  /** Specify the accessible name of the list of attachments */
  export let attachmentsLabelText = "Attachments";

  /** Specify the text shown over the composer while files are dragged onto it */
  export let dropText = "Drop files to attach";

  /**
   * Specify the label of a chip's remove button.
   * @type {(name: string) => string}
   */
  export let removeText = (name) => `Remove ${name}`;

  /**
   * Specify the line under a chip's name: the size, the progress or the error.
   * `locale` is the one of `setLocaleContext`.
   * @type {(attachment: PromptAttachment, locale?: string) => string}
   */
  export let attachmentText = (attachment, locale) => {
    if (attachment.status === "uploading") {
      if (typeof attachment.progress !== "number") return "Uploading";
      const percent = getNumberFormatter(locale, {
        style: "percent",
        maximumFractionDigits: 0,
      });
      return `Uploading ${percent.format(attachment.progress / 100)}`;
    }
    if (attachment.status === "error") {
      return attachment.errorText || "Upload failed";
    }
    return typeof attachment.size === "number"
      ? formatFileSize(attachment.size, { locale })
      : "";
  };

  /**
   * Specify what screen readers hear when a file is attached, removed or
   * turned away.
   * @type {(event: PromptStatusEvent) => string}
   */
  export let statusDescription = ({ type, name, reason }) => {
    if (type === "attached") return `Attached ${name}`;
    if (type === "removed") return `Removed ${name}`;
    return `Couldn't attach ${name}: ${
      {
        type: "type not accepted",
        size: "too large",
        duplicate: "already attached",
        count: "too many files",
      }[reason ?? "type"]
    }`;
  };

  /**
   * Specify what screen readers hear when the message goes past
   * `maxCount`, such as after a long paste. Send is held until it is
   * shorter.
   * `locale` is the one of `setLocaleContext`.
   * @type {(count: number, max: number, locale?: string) => string}
   */
  export let overLimitDescription = (count, max, locale) =>
    `${count.toLocaleString(locale)} of ${max.toLocaleString(locale)} characters. Shorten the message to send it.`;

  /** Set an id for the textarea element */
  export let id = useId("prompt-input");

  /**
   * Obtain a reference to the textarea element.
   * @type {null | HTMLTextAreaElement}
   * @bindable readonly
   */
  export let ref = null;

  import { createEventDispatcher, onMount, setContext, tick } from "svelte";
  import Button from "../Button/Button.svelte";
  import { hasFiles } from "../FileUploader/file-drop-area.js";
  import Kbd from "../Kbd/Kbd.svelte";
  import ShortcutBinding from "../Kbd/ShortcutBinding.svelte";
  import TextArea from "../TextArea/TextArea.svelte";
  import { FORM_CONTEXT_KEY } from "../constants/context-keys.js";
  import BuiltinArrowUp from "../icons/ArrowUp.svelte";
  import BuiltinAttachment from "../icons/Attachment.svelte";
  import BuiltinClose from "../icons/Close.svelte";
  import BuiltinDocument from "../icons/Document.svelte";
  import BuiltinMinimize from "../icons/Minimize.svelte";
  import BuiltinStopFilledAlt from "../icons/StopFilledAlt.svelte";
  import { createAnnouncerChannel } from "../utils/announcer.js";
  import { filterIncomingFiles } from "../utils/filter-incoming-files.js";
  import { focusHandoff } from "../utils/focus-handoff.js";
  import { formatFileSize } from "../utils/format-file-size.js";
  import { graphemeCount } from "../utils/grapheme-count.js";
  import { getIconContext } from "../utils/icon-context.js";
  import { createIdScope, useId } from "../utils/id-scope.js";
  import { isImeComposition } from "../utils/ime-composition.js";
  import { getNumberFormatter } from "../utils/intl-formatter-cache.js";
  import {
    applePlatform,
    ariaKeyShortcuts,
  } from "../utils/keyboard-shortcut.js";
  import { LIMIT_ANNOUNCEMENT_DELAY_MS } from "../utils/limit-announcement.js";
  import { getLocaleContext } from "../utils/locale-context.js";

  const localeContext = getLocaleContext();
  const {
    ArrowUp = BuiltinArrowUp,
    Attachment = BuiltinAttachment,
    Close = BuiltinClose,
    Document = BuiltinDocument,
    Minimize = BuiltinMinimize,
    StopFilledAlt = BuiltinStopFilledAlt,
  } = getIconContext();

  const dispatch = createEventDispatcher();
  // TextArea and the buttons draw their inner ids from this scope.
  createIdScope(id);
  // The box around the text has no room for a fluid field.
  setContext(FORM_CONTEXT_KEY, { isFluid: false });
  // Attach, remove and reject messages share one channel, so a quick
  // remove after an attach says only the remove.
  const fileStatus = createAnnouncerChannel(() => ref);
  const limit = createAnnouncerChannel(() => ref);

  /** @type {null | HTMLInputElement} */
  let fileInput = null;
  /** @type {null | HTMLDivElement} */
  let rootRef = null;
  /** @type {null | HTMLButtonElement} */
  let openerRef = null;
  let mounted = false;
  let dragDepth = 0;
  let fileCount = 0;

  $: busy = status !== "ready";
  $: count = graphemeCount(value ?? "");
  $: over = typeof maxCount === "number" && count > maxCount;
  $: uploading = attachments.some((item) => item.status === "uploading");
  $: failed = attachments.some((item) => item.status === "error");
  $: filled = (value ?? "").trim() !== "" || attachments.length > 0;
  $: complete = !disabled && filled && !uploading && !failed && !over;
  $: hintId = `${id}-hint`;
  $: hint =
    typeof hintText === "function"
      ? hintText(value ?? "")
      : (hintText ??
        (typeof maxCount === "number"
          ? `${count.toLocaleString($localeContext.locale)}/${maxCount.toLocaleString($localeContext.locale)}`
          : ""));
  $: describedBy =
    [hint && hintId, $$restProps["aria-describedby"]]
      .filter(Boolean)
      .join(" ") || undefined;

  $: small = collapsible && collapsed;
  // The first of several shortcuts is the one the button shows.
  $: hintShortcut =
    typeof shortcut === "string" ? shortcut : (shortcut?.find(Boolean) ?? "");
  $: ariaShortcut = shortcut
    ? ariaKeyShortcuts(shortcut, { apple: $applePlatform }) || undefined
    : undefined;

  /**
   * What had focus when the composer opened, unless it was the button.
   * @type {null | HTMLElement}
   */
  let openedFrom = null;
  let wasSmall = small;
  $: if (small !== wasSmall) {
    wasSmall = small;
    if (mounted) moveFocus(small);
  }

  // Called before the DOM updates, while focus is still where it was.
  /** @param {boolean} closing */
  async function moveFocus(closing) {
    const active = document.activeElement;
    if (!closing) {
      openedFrom =
        active instanceof HTMLElement &&
        active !== openerRef &&
        active !== document.body
          ? active
          : null;
      await tick();
      ref?.focus();
      return;
    }
    if (!rootRef?.contains(active)) return;
    const target = openedFrom;
    openedFrom = null;
    await tick();
    target?.focus();
    if (!target || document.activeElement !== target) openerRef?.focus();
  }

  function open() {
    if (small) collapsed = false;
    else ref?.focus();
  }

  // On the whole composer, after a menu, a tooltip or the field took its own
  // Escape.
  /** @param {KeyboardEvent} event */
  function handleEscape(event) {
    if (event.key !== "Escape" || !collapsible) return;
    if (event.defaultPrevented || isImeComposition(event)) return;
    event.stopPropagation();
    event.preventDefault();
    collapsed = true;
  }

  // A paste that takes the message past the limit holds Send with no
  // sound, so say it once on the way over. The pause lets a screen reader
  // finish echoing the paste, and a composition settle.
  let wasOver = false;
  $: if (over !== wasOver) {
    wasOver = over;
    // Not at init: a draft that starts too long is shown, not announced.
    if (over && mounted && typeof maxCount === "number") {
      limit.announce(
        overLimitDescription(count, maxCount, $localeContext.locale),
        {
          debounce: LIMIT_ANNOUNCEMENT_DELAY_MS,
        },
      );
    } else {
      limit.clear();
    }
  }

  function send() {
    if (!complete || (busy && !queueable)) return;
    const text = (value ?? "").trim();
    if (text && history[history.length - 1] !== text) {
      // `slice(-0)` is the whole list.
      history = historyLimit > 0 ? [...history, text].slice(-historyLimit) : [];
    }
    const detail = { text, attachments: [...attachments] };
    browsing = -1;
    if (clearOnSubmit) {
      value = "";
      attachments = [];
    }
    dispatch(busy ? "queue" : "submit", detail);
    ref?.focus();
    if (collapsible && collapseOnSubmit) collapsed = true;
  }

  function stop() {
    dispatch("stop");
    ref?.focus();
  }

  /** Where in `history` the field is, or -1 while it holds the draft. */
  let browsing = -1;
  let draft = "";

  /** @param {number} index */
  async function recall(index) {
    if (browsing === -1) draft = value ?? "";
    browsing = index;
    value = index === -1 ? draft : history[index];
    await tick();
    ref?.setSelectionRange(value.length, value.length);
  }

  /** @param {KeyboardEvent} event */
  function handleKeydown(event) {
    // A key another handler took, such as a menu choosing a command. A
    // consumer's `on:keydown` runs first, so it can take one too.
    if (event.defaultPrevented || isImeComposition(event)) return;
    const field = /** @type {HTMLTextAreaElement} */ (event.target);

    if (event.key === "Enter") {
      const modifier = event.ctrlKey || event.metaKey;
      const sends =
        submitOn === "enter" ? !event.shiftKey && !event.altKey : modifier;
      if (!sends) return;
      event.preventDefault();
      send();
    } else if (event.key === "Escape" && busy) {
      // Stopping the response is all this Escape does: keep a surrounding
      // Modal from closing on it, and a native modal `<dialog>`, which
      // closes as Escape's default action.
      event.stopPropagation();
      event.preventDefault();
      stop();
    } else if (
      event.key === "ArrowUp" &&
      history.length > 0 &&
      !event.shiftKey &&
      // In an empty field, or in a recalled prompt with the caret on its
      // first line, where ArrowUp would have nowhere to go.
      (browsing === -1
        ? field.value === ""
        : !field.value.slice(0, field.selectionStart).includes("\n"))
    ) {
      event.preventDefault();
      recall(browsing === -1 ? history.length - 1 : Math.max(browsing - 1, 0));
    } else if (
      event.key === "ArrowDown" &&
      browsing !== -1 &&
      !event.shiftKey &&
      !field.value.slice(field.selectionEnd).includes("\n")
    ) {
      event.preventDefault();
      recall(browsing + 1 >= history.length ? -1 : browsing + 1);
    }
  }

  function handleInput() {
    browsing = -1;
  }

  // Safari doesn't focus a button on click, and the hand-off only follows
  // an item that had focus.
  /** @param {MouseEvent} event */
  function focusPressed(event) {
    if (event.target instanceof Element) {
      event.target.closest("button")?.focus();
    }
  }

  /** @param {ReadonlyArray<File>} files */
  function addFiles(files) {
    if (!attachable || disabled || files.length === 0) return;
    const { accepted, rejected } = filterIncomingFiles(files, {
      accept,
      maxFileSize,
      preventDuplicate: true,
      existingFiles: attachments.flatMap((item) =>
        item.file ? [item.file] : [],
      ),
    });
    const room = Math.max(0, maxFiles - attachments.length);
    /** @type {Array<{ file: File, reason: PromptRejectReason }>} */
    const turnedAway = [
      ...rejected,
      ...accepted
        .slice(room)
        .map((file) => ({ file, reason: /** @type {const} */ ("count") })),
    ];
    /** @type {PromptAttachment[]} */
    const items = accepted.slice(0, room).map((file) => ({
      id: `${id}-file-${++fileCount}`,
      name: file.name,
      file,
      size: file.size,
      type: file.type,
      status: "complete",
    }));
    if (items.length > 0) {
      attachments = [...attachments, ...items];
      dispatch("attach", { items });
    }
    for (const rejection of turnedAway) dispatch("reject", rejection);
    const messages = [
      ...items.map((item) =>
        statusDescription({ type: "attached", name: item.name }),
      ),
      ...turnedAway.map(({ file, reason }) =>
        statusDescription({ type: "rejected", name: file.name, reason }),
      ),
    ];
    if (messages.length > 0) fileStatus.announce(messages.join(". "));
  }

  /** @param {PromptAttachment} attachment */
  function removeAttachment(attachment) {
    attachments = attachments.filter((item) => item !== attachment);
    dispatch("remove", { attachment });
    fileStatus.announce(
      statusDescription({ type: "removed", name: attachment.name }),
    );
    // The button that had focus is gone.
    ref?.focus();
  }

  /** @param {Event & { currentTarget: HTMLInputElement }} event */
  function handlePick(event) {
    addFiles([...(event.currentTarget.files ?? [])]);
    event.currentTarget.value = "";
  }

  /** @param {ClipboardEvent} event */
  function handlePaste(event) {
    const data = event.clipboardData;
    // A consumer's `on:paste` that took the paste, such as one that turns
    // a long text into a file, runs first.
    if (event.defaultPrevented) return;
    if (!attachable || !data || data.files.length === 0) return;
    // Text wins: a spreadsheet copies its cells as text and as a picture.
    if (data.getData("text/plain")) return;
    event.preventDefault();
    addFiles([...data.files]);
  }

  /** @param {DragEvent} event */
  function handleDragEnter(event) {
    if (!attachable || disabled || !hasFiles(event.dataTransfer)) return;
    event.preventDefault();
    dragDepth++;
  }

  /** @param {DragEvent} event */
  function handleDragOver(event) {
    if (!attachable || disabled || !hasFiles(event.dataTransfer)) return;
    event.preventDefault();
  }

  /** @param {DragEvent} event */
  function handleDragLeave(event) {
    if (!attachable || disabled || !hasFiles(event.dataTransfer)) return;
    dragDepth = Math.max(0, dragDepth - 1);
  }

  /** @param {DragEvent} event */
  function handleDrop(event) {
    if (!attachable || disabled || !hasFiles(event.dataTransfer)) return;
    event.preventDefault();
    dragDepth = 0;
    addFiles([...(event.dataTransfer?.files ?? [])]);
    ref?.focus();
  }

  /** @type {Map<string, { file: File, url: string }>} */
  let previews = new Map();

  /** @param {ReadonlyArray<PromptAttachment>} items */
  function syncPreviews(items) {
    if (typeof URL.createObjectURL !== "function") return;
    const keep = new Set();
    let changed = false;
    for (const item of items) {
      if (!item.file || !item.type?.startsWith("image/")) continue;
      keep.add(item.id);
      if (previews.get(item.id)?.file !== item.file) {
        previews.set(item.id, {
          file: item.file,
          url: URL.createObjectURL(item.file),
        });
        changed = true;
      }
    }
    for (const [key, { url }] of previews) {
      if (!keep.has(key)) {
        URL.revokeObjectURL(url);
        previews.delete(key);
        changed = true;
      }
    }
    if (changed) previews = previews;
  }

  $: if (mounted) syncPreviews(attachments);

  onMount(() => {
    mounted = true;
    const releaseStatus = fileStatus.connect();
    const releaseLimit = limit.connect();
    return () => {
      releaseStatus();
      releaseLimit();
      for (const { url } of previews.values()) URL.revokeObjectURL(url);
      previews.clear();
    };
  });
</script>

{#if collapsible}
  <button
    bind:this={openerRef}
    type="button"
    hidden={!small}
    {disabled}
    aria-labelledby={$$slots.collapsedStart ? `${id}-opener` : undefined}
    aria-describedby={$$slots.collapsedStart ? `${id}-opener-start` : undefined}
    aria-keyshortcuts={ariaShortcut}
    class:bx--prompt-input__opener={true}
    on:click={open}
  >
    {#if $$slots.collapsedStart}
      <span id="{id}-opener-start" class:bx--prompt-input__opener-start={true}>
        <slot name="collapsedStart" />
      </span>
    {/if}
    <span id="{id}-opener" class:bx--prompt-input__opener-label={true}
      >{labelText}</span
    >
    {#if hintShortcut}
      <Kbd shortcut={hintShortcut} aria-hidden="true" />
    {/if}
  </button>
{/if}
<!-- svelte-ignore a11y-no-static-element-interactions -->
<div
  bind:this={rootRef}
  hidden={small || undefined}
  class:bx--prompt-input={true}
  class:bx--prompt-input--disabled={disabled}
  class:bx--prompt-input--dragging={dragDepth > 0}
  class:bx--prompt-input--invalid={over}
  on:dragenter={handleDragEnter}
  on:dragover={handleDragOver}
  on:dragleave={handleDragLeave}
  on:drop={handleDrop}
  on:keydown={handleEscape}
>
  {#if $$slots.context}
    <!-- svelte-ignore a11y-click-events-have-key-events a11y-no-noninteractive-element-interactions -->
    <div
      use:focusHandoff={{ target: () => null, fallback: () => ref }}
      class:bx--prompt-input__context={true}
      role="group"
      aria-label={contextLabelText}
      on:click|capture={focusPressed}
    >
      <slot name="context" />
    </div>
  {/if}
  {#if attachments.length > 0}
    <ul
      class:bx--prompt-input__attachments={true}
      aria-label={attachmentsLabelText}
    >
      {#each attachments as attachment (attachment.id)}
        <li
          class:bx--prompt-input__chip={true}
          class:bx--prompt-input__chip--error={attachment.status === "error"}
        >
          <span class:bx--prompt-input__thumb={true}>
            {#if previews.has(attachment.id)}
              <img src={previews.get(attachment.id)?.url} alt="" />
            {:else}
              <Document />
            {/if}
          </span>
          <span class:bx--prompt-input__chip-text={true}>
            <span
              class:bx--prompt-input__chip-name={true}
              dir="auto"
              title={attachment.name}>{attachment.name}</span
            >
            <span class:bx--prompt-input__chip-meta={true} dir="auto"
              >{attachmentText(attachment, $localeContext.locale)}</span
            >
          </span>
          <Button
            kind="ghost"
            size="xs"
            icon={Close}
            iconDescription={removeText(attachment.name)}
            tooltipPosition="top"
            tooltipAlignment="end"
            {disabled}
            on:click={() => removeAttachment(attachment)}
          />
          {#if attachment.status === "uploading"}
            <span
              class:bx--prompt-input__progress={true}
              class:bx--prompt-input__progress--indeterminate={typeof attachment.progress !==
                "number"}
              role="progressbar"
              aria-label={attachmentText(attachment, $localeContext.locale)}
              aria-valuemin="0"
              aria-valuemax="100"
              aria-valuenow={typeof attachment.progress === "number"
                ? Math.round(attachment.progress)
                : undefined}
            >
              <span
                style:width={typeof attachment.progress === "number"
                  ? `${Math.min(100, Math.max(0, attachment.progress))}%`
                  : undefined}
              ></span>
            </span>
          {/if}
        </li>
      {/each}
    </ul>
  {/if}
  <TextArea
    bind:ref
    bind:value
    {id}
    hideLabel
    grow
    {labelText}
    {placeholder}
    {rows}
    {maxRows}
    {disabled}
    aria-invalid={over ? "true" : undefined}
    aria-keyshortcuts={ariaShortcut}
    {...$$restProps}
    aria-describedby={describedBy}
    on:change
    on:input
    on:keydown
    on:keyup
    on:focus
    on:blur
    on:paste
    on:keydown={handleKeydown}
    on:input={handleInput}
    on:paste={handlePaste}
  />
  <div class:bx--prompt-input__toolbar={true}>
    <div class:bx--prompt-input__tools={true}>
      {#if attachable}
        <Button
          kind="ghost"
          size="sm"
          icon={Attachment}
          iconDescription={attachText}
          tooltipPosition="top"
          {disabled}
          on:click={() => fileInput?.click()}
        />
        <input
          bind:this={fileInput}
          type="file"
          multiple
          hidden
          tabindex="-1"
          accept={typeof accept === "string" ? accept : accept.join(",")}
          on:change={handlePick}
        />
      {/if}
      <slot name="tools" />
    </div>
    <div class:bx--prompt-input__end={true}>
      <slot name="end" />
      {#if hint}
        <span
          id={hintId}
          class:bx--prompt-input__hint={true}
          dir="auto"
          class:bx--prompt-input__hint--over={over}>{hint}</span
        >
      {/if}
      {#if collapsible}
        <Button
          kind="ghost"
          size="sm"
          icon={Minimize}
          iconDescription={collapseText}
          tooltipPosition="top"
          tooltipAlignment="end"
          on:click={() => (collapsed = true)}
        />
      {/if}
      <!-- One button for send and stop, so focus stays on it when it turns. -->
      <span
        class:bx--prompt-input__send={true}
        class:bx--prompt-input__send--waiting={status === "submitted"}
      >
        <Button
          kind="primary"
          size="sm"
          icon={busy ? StopFilledAlt : ArrowUp}
          iconDescription={busy ? stopText : sendText}
          aria-busy={status === "submitted" ? "true" : undefined}
          tooltipPosition="top"
          tooltipAlignment="end"
          disabled={busy ? disabled : !complete}
          on:click={() => (busy ? stop() : send())}
        />
      </span>
    </div>
  </div>
  {#if dragDepth > 0}
    <div class:bx--prompt-input__drop={true} aria-hidden="true">
      {dropText}
    </div>
  {/if}
</div>

{#if hintShortcut}
  <ShortcutBinding node={small ? openerRef : ref} {shortcut} run={open} />
{/if}
