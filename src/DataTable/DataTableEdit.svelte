<script>
  /**
   * Opens and closes the rows of a `DataTable` with `editable` columns. It
   * loads with the first such table, and serves every row.
   */

  /** @type {HTMLTableSectionElement | null} */
  export let tbody = null;

  /** @type {ReadonlyArray<any>} */
  export let rows = [];

  /**
   * Values that aren't saved, by row id and column key.
   * @bindable writable
   * @type {Record<string, any>}
   */
  export let changes = {};

  /**
   * @bindable writable
   * @type {any}
   */
  export let editingRowId = null;

  /**
   * Set to `true` once the open row shows its messages.
   * @bindable writable
   */
  export let checked = false;

  /** @type {((row: any) => Record<string, import("./row-edit.js").RowMessage>) | undefined} */
  export let validateRow = undefined;

  /**
   * The rows that can't be edited.
   * @type {ReadonlySet<any>}
   */
  export let lockedIds = new Set();

  /** Set to `true` while the rows are about to be replaced. */
  export let locked = false;

  import { onMount, tick } from "svelte";
  import { createAnnouncerChannel } from "../utils/announcer.js";
  import { deepEqual } from "../utils/deep-equal.js";
  import { isImeComposition } from "../utils/ime-composition.js";
  import { resolvePath } from "./data-table-utils.js";
  import {
    copyChanges,
    messagesOf,
    setCellChange,
    setRowChanges,
    withChanges,
  } from "./row-edit.js";

  const FIELD =
    "input:not([type='hidden'], :disabled), select:not(:disabled), textarea:not(:disabled), button:not(:disabled), [tabindex='0']";
  const TEXT_FIELD =
    "[data-edit-key] input:not([type='hidden'], [type='checkbox'], [type='radio'])";
  const OVERLAY = "[data-floating-portal], .bx--date-picker__calendar";
  const OWN_CLICK = "a, button, input, label, select, textarea";

  const announcer = createAnnouncerChannel(() => tbody);

  /**
   * The row's changes when it opened, for Cancel.
   * @type {Record<string, any> | undefined}
   */
  let before = copyChanges(changes)[editingRowId];
  let lastChanges = copyChanges(changes);
  let openId = editingRowId;
  let pressed = false;
  /** @type {EventTarget | null} */
  let typedIn = null;
  checked = Boolean(before && messagesOf(validateRow, changedRow(openId)));

  $: followChanges(changes);
  $: followRow(editingRowId, lockedIds);

  // The page saved or dropped the changes of the open row.
  /** @param {Record<string, any>} next */
  function followChanges(next) {
    const was = lastChanges[openId];
    lastChanges = copyChanges(next);
    if (!deepEqual(lastChanges[openId], was)) before = lastChanges[openId];
  }

  /**
   * @param {any} id
   * @param {typeof lockedIds} locked
   */
  function followRow(id, locked) {
    if (id !== null && id !== undefined && locked.has(id)) {
      close();
      return;
    }
    if (id === openId) return;
    openId = id;
    if (id !== null && id !== undefined) begin(id);
  }

  /**
   * @param {any} id
   * @param {string} [key]
   */
  async function begin(id, key) {
    before = copyChanges(changes)[id];
    const messages = before ? messagesOf(validateRow, changedRow(id)) : null;
    checked = messages !== null;
    await tick();
    if (openId === id) focusField(id, key ?? firstKey(messages));
  }

  /** @param {import("./row-edit.js").RowMessages | null} messages */
  function firstKey(messages) {
    return Object.keys(messages?.errors ?? messages?.warnings ?? {})[0];
  }

  /** @param {any} id */
  function changedRow(id) {
    return withChanges(
      rows.find((row) => row.id === id),
      changes?.[id],
    );
  }

  /**
   * @param {any} id
   * @param {Record<string, any> | undefined} values
   */
  function setRow(id, values) {
    changes = setRowChanges(changes ?? {}, id, values);
    lastChanges = copyChanges(changes);
  }

  /** @param {any} id */
  function trOf(id) {
    return [...(tbody?.rows ?? [])].find((tr) => tr.dataset.row === String(id));
  }

  /**
   * @param {any} id
   * @param {string} [key] The first field without one
   */
  function focusField(id, key) {
    const cells = [
      .../** @type {NodeListOf<HTMLElement>} */ (
        trOf(id)?.querySelectorAll("[data-edit-key]") ?? []
      ),
    ];
    const cell = cells.find((cell) => cell.dataset.editKey === key) ?? cells[0];
    const field = /** @type {HTMLElement | null | undefined} */ (
      cell?.querySelector(FIELD)
    );
    field?.focus();
    if (field instanceof HTMLInputElement) field.select();
  }

  /** @param {any} id */
  async function focusEdit(id) {
    await tick();
    const button = trOf(id)?.querySelector("[data-edit-action='open']");
    /** @type {HTMLElement | null | undefined} */ (button)?.focus();
  }

  function close() {
    openId = null;
    editingRowId = null;
    checked = false;
  }

  /**
   * @param {any} id
   * @param {string} [key] The column whose field takes the focus
   */
  export function open(id, key) {
    if (locked || id === openId || lockedIds.has(id)) return;
    const unread = unreadField();
    if (unread) {
      unread.focus();
      return;
    }
    if (openId !== null && changes?.[openId]) {
      const messages = messagesOf(validateRow, changedRow(openId));
      if (messages) say(messages);
    }
    openId = id;
    editingRowId = id;
    begin(id, key);
  }

  /**
   * @param {any} id
   * @param {string} key
   * @param {any} value
   */
  export function set(id, key, value) {
    // A field that leaves the page can still send its value.
    if (id !== openId) return;
    const saved = rows.find((row) => row.id === id);
    changes = setCellChange(
      changes ?? {},
      id,
      key,
      value,
      saved && resolvePath(saved, key),
    );
    lastChanges = copyChanges(changes);
  }

  /** @param {import("./row-edit.js").RowMessages} messages */
  function say({ errors, warnings }) {
    announcer.announce(Object.values({ ...warnings, ...errors }).join(". "));
  }

  /**
   * A field of the open row whose text it can't read, such as "1,5" for a
   * number. The change is `null`, so closing the row would lose the text.
   */
  function unreadField() {
    const values = changes?.[openId];
    if (!values) return;
    return [
      .../** @type {NodeListOf<HTMLInputElement>} */ (
        trOf(openId)?.querySelectorAll(TEXT_FIELD) ?? []
      ),
    ].find((input) => {
      const cell = /** @type {HTMLElement} */ (
        input.closest("[data-edit-key]")
      );
      return input.value && values[String(cell.dataset.editKey)] === null;
    });
  }

  /**
   * Keep the changes. A row with a problem stays open, unless the reader
   * is already somewhere else.
   * @param {{ left?: boolean }} [options]
   */
  export async function keep({ left = false } = {}) {
    if (left && unreadField()) return;
    const id = openId;
    const messages = changes?.[id]
      ? messagesOf(validateRow, changedRow(id))
      : null;
    if (messages?.errors && !left) {
      checked = true;
      const active = document.activeElement;
      await tick();
      focusField(id, firstKey(messages));
      // A field that takes the focus is read with its message.
      if (document.activeElement === active) say(messages);
      return;
    }
    if (!left) {
      await tick();
      if (openId !== id) return;
      // Such as a number that can't be read. Only the field knows about it.
      const invalid = trOf(id)?.querySelector(
        "[data-edit-key] [aria-invalid='true']",
      );
      if (invalid) {
        /** @type {HTMLElement} */ (invalid).focus();
        return;
      }
    }
    if (messages) say(messages);
    close();
    if (!left) focusEdit(id);
  }

  export function cancel() {
    const id = openId;
    setRow(id, before);
    close();
    focusEdit(id);
  }

  /** @param {any} id */
  export function undo(id) {
    if (locked) return;
    setRow(id, undefined);
    focusEdit(id);
  }

  /** @param {Node | null} node */
  function inOpenRow(node) {
    const tr = trOf(openId);
    return Boolean(tr && node && tr.contains(node));
  }

  /** @param {KeyboardEvent} event */
  function handleKeydown(event) {
    if (openId === null || event.defaultPrevented) return;
    const target = /** @type {HTMLElement} */ (event.target);
    if (isImeComposition(event) || !inOpenRow(target)) return;
    if (event.key === "Escape") {
      // A modal around the table stays open, and so does a native dialog.
      event.preventDefault();
      event.stopPropagation();
      cancel();
    } else if (
      event.key === "Enter" &&
      target instanceof HTMLInputElement &&
      target.closest("[data-edit-key]")
    ) {
      // Not the form around the table.
      event.preventDefault();
      // As on leaving the field, which reads a whole number. A field that
      // nobody typed in would report its rounded text.
      if (target === typedIn) {
        typedIn = null;
        target.dispatchEvent(new Event("change", { bubbles: true }));
      }
      keep();
    }
  }

  /** @param {Event} event */
  function handleInput({ target }) {
    typedIn =
      target instanceof Element && target.matches(TEXT_FIELD) ? target : null;
  }

  /** @param {FocusEvent} event */
  function handleFocusout({ target, relatedTarget }) {
    typedIn = null;
    if (openId === null || !inOpenRow(/** @type {Node} */ (target))) return;
    // Without one, the window lost focus or the reader pressed plain text.
    if (!(relatedTarget instanceof Element) || inOpenRow(relatedTarget)) return;
    // The menu or the calendar of a field in the `editCell` slot.
    if (relatedTarget.closest(OVERLAY)) return;
    if (!pressed) {
      keep({ left: true });
      return;
    }
    // A row that closes with a message moves the rows below it, and the
    // pressed button would never get its click.
    const id = openId;
    const leave = () => {
      if (openId === id && !inOpenRow(document.activeElement)) {
        keep({ left: true });
      }
    };
    document.addEventListener("mouseup", () => setTimeout(leave), {
      once: true,
    });
  }

  /** @param {MouseEvent} event */
  function handlePress({ type }) {
    pressed = type === "mousedown";
  }

  /** @param {MouseEvent} event */
  function handleClick({ target, defaultPrevented }) {
    if (defaultPrevented || !(target instanceof Element)) return;
    const cell = /** @type {HTMLElement | null} */ (
      target.closest("[data-edit-key]")
    );
    const tr = cell?.closest("tr");
    if (!cell || !tr || tr.parentElement !== tbody) return;
    const own = target.closest(OWN_CLICK);
    // The end of a drag that selects text isn't a press either.
    if ((own && cell.contains(own)) || !document.getSelection()?.isCollapsed) {
      return;
    }
    const row = rows.find((row) => String(row.id) === tr.dataset.row);
    if (row) open(row.id, cell.dataset.editKey);
  }

  /** @type {HTMLTableSectionElement | null} */
  let body = null;

  // Svelte 3 binds `tbody` after this component mounts.
  $: listen(tbody);

  /** @param {HTMLTableSectionElement | null} next */
  function listen(next) {
    if (next === body) return;
    body?.removeEventListener("keydown", handleKeydown);
    body?.removeEventListener("input", handleInput);
    body?.removeEventListener("focusout", handleFocusout);
    body?.removeEventListener("click", handleClick);
    body = next;
    body?.addEventListener("keydown", handleKeydown);
    body?.addEventListener("input", handleInput);
    body?.addEventListener("focusout", handleFocusout);
    body?.addEventListener("click", handleClick);
  }

  onMount(() => {
    const disconnect = announcer.connect();
    document.addEventListener("mousedown", handlePress, true);
    document.addEventListener("mouseup", handlePress, true);
    return () => {
      disconnect();
      document.removeEventListener("mousedown", handlePress, true);
      document.removeEventListener("mouseup", handlePress, true);
      listen(null);
    };
  });
</script>
