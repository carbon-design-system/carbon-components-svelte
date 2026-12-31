<script>
  /**
   * @template {CommentThreadComment} [Comment=CommentThreadComment]
   */

  /**
   * @typedef {import("../Mentions/Mentions.svelte").MentionTrigger} CommentThreadTrigger
   * @typedef {import("../Mentions/Mentions.svelte").Mention} CommentThreadMention
   * @typedef {object} CommentThreadAuthor
   * @property {string | number} id
   * @property {string} name
   * @property {string} [image] - The address of a picture. Without one, the initials show.
   * @typedef {object} CommentThreadComment
   * @property {string | number} id - Unique in the thread.
   * @property {CommentThreadAuthor} author
   * @property {Date | number | string} date
   * @property {string} text
   * @property {ReadonlyArray<CommentThreadMention>} [mentions] - The mentions in the text, as `reply` and `edit` give them.
   * @property {Date | number | string} [editedAt] - When the text was last changed.
   * @property {"sending" | "failed"} [state] - Unset once it is sent. `"failed"` shows "Try again".
   * @property {boolean} [deleted] - Set it on the first comment to say that it was deleted, for as long as it has replies. Elsewhere the comment doesn't show.
   * @typedef {object} CommentThreadDone
   * @property {string} name - Who marked the thread as done.
   * @property {Date | number | string} date
   * @typedef {object} CommentThreadTimeContext
   * @property {number} [now] - In milliseconds. Unset until the browser's clock is read.
   * @property {string} [locale]
   * @property {string} [timeZone]
   */

  /**
   * @restProps {div}
   * @event {{ text: string; mentions: CommentThreadMention[]; reopens: boolean }} reply - Fires when the user sends a comment. `reopens` is `true` in a thread that is done. Call `preventDefault()` to keep the text in the field.
   * @event {{ comment: Comment; text: string; mentions: CommentThreadMention[] }} edit - Fires when the user saves a changed comment. Call `preventDefault()` to keep the field open.
   * @event {{ comment: Comment }} delete - Fires for "Delete". Nothing was asked yet.
   * @event {{ comment: Comment }} retry - Fires for "Try again" at a comment with the state `"failed"`.
   * @event {null} done - Fires for "Done". Set `done`.
   * @event {null} reopen - Fires for "Reopen". Set `done` to `null`.
   * @slot {{}} about - What the thread is about, such as the words that were selected. It is cut to one line.
   * @slot {{ comment: Comment }} text - Instead of the text of each comment, such as a `Markdown`.
   */

  /**
   * Specify the comments, the oldest first.
   * @type {ReadonlyArray<Comment>}
   */
  export let comments = [];

  /**
   * Specify the `id` of the user as an author. Only their own comments can be
   * changed and deleted.
   * @type {string | number | undefined}
   */
  export let userId = undefined;

  /**
   * Specify who marked the thread as done, and when. It then folds to one
   * line.
   * @type {CommentThreadDone | null | undefined}
   */
  export let done = null;

  /**
   * Set to `true` to show the comments of a thread that is done.
   * @bindable writable
   */
  export let expanded = false;

  /**
   * The `id` of the comment that is being changed.
   * @type {Comment["id"] | null | undefined}
   * @bindable writable
   */
  export let editingId = null;

  /** Specify the text of the comment that isn't sent yet */
  export let value = "";

  /**
   * The mentions in `value`.
   * @type {CommentThreadMention[]}
   * @bindable writable
   */
  export let mentions = [];

  /**
   * Specify what can be mentioned, as the `triggers` of `Mentions`.
   * @type {ReadonlyArray<CommentThreadTrigger>}
   */
  export let triggers = [];

  /**
   * Specify the text beside the buttons, such as who gets a message.
   * `comment` is set while a comment is being changed, so its own `mentions`
   * tell who got one already.
   * @type {((draft: { text: string; mentions: ReadonlyArray<CommentThreadMention>; comment?: Comment }) => string) | undefined}
   */
  export let helperText = undefined;

  /**
   * Fix the reference instant for the times. Unset, the clock is read once
   * the page is in the browser, and until then every time is a date.
   * @type {Date | number | undefined}
   */
  export let now = undefined;

  /**
   * Specify the locale of the times. Unset, it is `"en"` on the server and
   * until the page mounts, then the browser's locale.
   * @type {string | undefined}
   */
  export let locale = undefined;

  /**
   * Specify the IANA time zone of the times. Unset, it is `"UTC"` on the
   * server and until the page mounts, then the browser's zone.
   * @type {string | undefined}
   */
  export let timeZone = undefined;

  /**
   * Specify how each time is written. By default it is the time for today and
   * the date before that.
   * @type {(time: number, context: CommentThreadTimeContext) => string}
   */
  export let timeText = commentTime;

  /** Specify the accessible name of the thread */
  export let labelText = "Comments";

  /** Specify the name of the field, which is also its placeholder */
  export let replyText = "Reply";

  /** Specify the text of the button that sends a comment */
  export let sendText = "Send";

  /** Specify the text of the button that sends a comment in a thread that is done */
  export let sendAndReopenText = "Send and reopen";

  /** Specify the text of the button that clears the field */
  export let cancelText = "Cancel";

  /** Specify the text of the button that marks the thread as done, and of a thread that is */
  export let doneText = "Done";

  /**
   * Specify the text that says who marked the thread as done, and when.
   * @type {(name: string, time: string) => string}
   */
  export let doneByText = (name, time) => (time ? `${name}, ${time}` : name);

  /** Specify the text of the button that takes "Done" back */
  export let reopenText = "Reopen";

  /**
   * Specify the text of the button that shows a thread that is done.
   * @type {(count: number) => string}
   */
  export let showText = (count) => `Show ${count}`;

  /** Specify the text of the button that folds a thread that is done */
  export let hideText = "Hide";

  /**
   * Specify the text of the button that shows the comments between the first
   * and the last two.
   * @type {(count: number) => string}
   */
  export let moreText = (count) => `${count} more replies`;

  /** Specify the accessible name of the menu of a comment */
  export let actionsText = "Actions";

  /** Specify the text of the action that changes a comment */
  export let editText = "Edit";

  /** Specify the text of the action that deletes a comment */
  export let deleteText = "Delete";

  /** Specify the name of the field that changes a comment */
  export let editLabelText = "Edit comment";

  /** Specify the text of the button that saves a changed comment */
  export let saveText = "Save";

  /**
   * Specify the time of a comment that was changed.
   * @type {(time: string) => string}
   */
  export let editedText = (time) => `${time}, edited`;

  /** Specify the text shown instead of the time while a comment is sent */
  export let sendingText = "Sending";

  /** Specify the text at a comment that couldn't be sent */
  export let failedText = "Not sent";

  /** Specify the text of the button that sends a comment again */
  export let retryText = "Try again";

  /**
   * Specify the text that stands for a first comment that was deleted.
   * @type {(comment: Comment) => string}
   */
  export let deletedText = ({ author }) => `Deleted by ${author.name}`;

  /**
   * Specify what screen readers hear when somebody else adds a comment.
   * @type {(comment: Comment) => string}
   */
  export let addedText = ({ author }) => `New comment by ${author.name}`;

  /** Set an id for the thread */
  export let id = useId("comment-thread");

  import { createEventDispatcher, onMount, tick } from "svelte";
  import Button from "../Button/Button.svelte";
  import CommentField from "../CommentField/CommentField.svelte";
  import BuiltinCheckmark from "../icons/Checkmark.svelte";
  import BuiltinCheckmarkFilled from "../icons/CheckmarkFilled.svelte";
  import { createAnnouncerChannel } from "../utils/announcer.js";
  import { focusIsFree, focusQuietly } from "../utils/focus.js";
  import { getIconContext } from "../utils/icon-context.js";
  import { createIdScope, useId } from "../utils/id-scope.js";
  import { getDateTimeFormatter } from "../utils/intl-formatter-cache.js";
  import { toTimestamp } from "../utils/relative-time.js";
  import { titleWhenTruncated } from "../utils/title-when-truncated.js";
  import CommentItem from "./CommentItem.svelte";
  import CommentText from "./CommentText.svelte";
  import { commentTime } from "./comment-time.js";

  /** The first comment and the last two always show. */
  const FOLDED_FROM = 5;

  const {
    Checkmark = BuiltinCheckmark,
    CheckmarkFilled = BuiltinCheckmarkFilled,
  } = getIconContext();
  const dispatch = createEventDispatcher();
  createIdScope(id);

  /** @type {null | HTMLDivElement} */
  let ref = null;
  /** @type {null | HTMLTextAreaElement} */
  let fieldRef = null;
  /** @type {null | HTMLTextAreaElement} */
  let editRef = null;
  /** @type {null | HTMLButtonElement | HTMLAnchorElement} */
  let toggleRef = null;

  let mounted = false;
  /** @type {number | undefined} */
  let clock;

  /**
   * The comments as they were, to tell what is new.
   * @type {Map<Comment["id"], Comment> | undefined}
   */
  let known;
  /** @type {Set<Comment["id"]>} */
  let folded = new Set();
  /** @type {boolean | undefined} */
  let wasDone;
  /**
   * What the user pressed last, until `done` follows.
   * @type {"done" | "reopen" | null}
   */
  let asked = null;
  /**
   * The comment for which "Delete" was pressed, and those after it.
   * @type {{ id: string; next: string[] } | null}
   */
  let deleting = null;

  let editValue = "";
  /** @type {CommentThreadMention[]} */
  let editMentions = [];
  /** @type {Comment["id"] | null | undefined} */
  let editedId = null;
  /**
   * Changed texts that weren't saved when the user went on to another one.
   * @type {Map<Comment["id"], { text: string; mentions: CommentThreadMention[] }>}
   */
  const unsaved = new Map();

  const channel = createAnnouncerChannel(() => ref);

  /**
   * @param {ReadonlyArray<Comment>} list
   * @param {boolean} isDone
   */
  function track(list, isDone) {
    const before = known;
    const doneBefore = wasDone;
    known = new Map(list.map((comment) => [comment.id, comment]));
    wasDone = isDone;

    if (!before || !list.some((comment) => before.has(comment.id))) {
      const ids = list
        .filter((comment, index) => index === 0 || !comment.deleted)
        .map((comment) => comment.id);
      folded = new Set(ids.length < FOLDED_FROM ? [] : ids.slice(1, -2));
    }

    const messages = new Set();
    for (const comment of before?.size ? list : []) {
      const last = before?.get(comment.id);
      if (comment.state === "failed" && last?.state !== "failed") {
        messages.add(failedText);
      } else if (!last && !comment.deleted && comment.author.id !== userId) {
        messages.add(addedText(comment));
      }
    }

    if (doneBefore !== undefined && isDone !== doneBefore) {
      if (isDone) {
        messages.add(doneText);
        // Nothing that the user writes goes away with the thread.
        expanded =
          value.trim() !== "" ||
          editingId != null ||
          (asked !== "done" && !!ref?.contains(document.activeElement));
      } else {
        expanded = false;
        if (asked === "reopen") tick().then(() => fieldRef?.focus());
      }
      asked = null;
    }

    if (messages.size > 0) channel.announce([...messages].join(". "));
  }

  /**
   * @param {Comment["id"] | null | undefined} next
   * @param {ReadonlyArray<Comment>} list
   */
  function trackEditing(next, list) {
    if (next === editedId) return;
    const comment = list.find(({ id: key }) => key === next);
    if (!comment && next != null) return;
    const before = known?.get(/** @type {Comment["id"]} */ (editedId));
    if (before && editValue && editValue !== before.text) {
      unsaved.set(before.id, { text: editValue, mentions: editMentions });
    }
    editedId = next;
    if (!comment) return;
    const draft = unsaved.get(comment.id) ?? comment;
    unsaved.delete(comment.id);
    editValue = draft.text;
    editMentions = [...(draft.mentions ?? [])];
  }

  /** @param {string | undefined} key */
  function itemOf(key) {
    for (const item of ref?.querySelectorAll("[data-comment]") ?? []) {
      if (item instanceof HTMLElement && item.dataset.comment === key)
        return item;
    }
  }

  /** @param {string | undefined} key */
  function menuOf(key) {
    const button = itemOf(key)?.querySelector(".bx--overflow-menu");
    return button instanceof HTMLElement ? button : undefined;
  }

  /** @param {HTMLElement | undefined} item */
  function focusItem(item) {
    if (!item) return;
    item.tabIndex = -1;
    item.addEventListener("blur", () => item.removeAttribute("tabindex"), {
      once: true,
    });
    focusQuietly(item);
  }

  /**
   * What is left at the place of the control that had the focus: the field or
   * the menu of its comment, or the next one's menu after a comment that is
   * gone, or the field of the thread.
   *
   * @param {string | undefined} key
   * @param {ReadonlyArray<string>} next
   */
  function focusNear(key, next) {
    const item = itemOf(key);
    if (item && !item.classList.contains("bx--comment--deleted")) {
      const control = item.querySelector("textarea") ?? menuOf(key);
      if (control) focusQuietly(control);
      else focusItem(item);
      return;
    }
    const menu = next.map(menuOf).find(Boolean);
    const target = menu ?? fieldRef ?? toggleRef;
    if (target) focusQuietly(target);
  }

  /** @param {Element} item */
  function keysAfter(item) {
    const keys = [];
    let sibling = item.nextElementSibling;
    while (sibling) {
      if (sibling instanceof HTMLElement && sibling.dataset.comment)
        keys.push(sibling.dataset.comment);
      sibling = sibling.nextElementSibling;
    }
    return keys;
  }

  // Runs before the page is patched, while the control that goes still has
  // the focus.
  /** @param {ReadonlyArray<unknown>} _changes */
  function keepFocus(_changes) {
    if (!ref) return;
    const focused = document.activeElement;
    if (focused instanceof HTMLElement && ref.contains(focused)) {
      const item = focused.closest("[data-comment]");
      const key = item instanceof HTMLElement ? item.dataset.comment : "";
      const next = item ? keysAfter(item) : [];
      tick().then(() => {
        if (!focused.isConnected && focusIsFree(null)) focusNear(key, next);
      });
    } else if (deleting && !shows(deleting.id)) {
      // The page asked in a dialog, which has the focus until it is closed.
      const { id: key, next } = deleting;
      tick().then(() => {
        if (focusIsFree(null)) focusNear(key, next);
      });
    }
    if (deleting && !shows(deleting.id)) deleting = null;
  }

  /** @param {string} key */
  function shows(key) {
    return comments.some(
      (comment) => String(comment.id) === key && !comment.deleted,
    );
  }

  /** @param {CustomEvent<{ text: string; mentions: CommentThreadMention[] }>} event */
  function reply(event) {
    const detail = { ...event.detail, reopens: isDone };
    if (!dispatch("reply", detail, { cancelable: true }))
      event.preventDefault();
  }

  /** @param {Comment} comment */
  async function edit(comment) {
    editingId = comment.id;
    await tick();
    editRef?.focus();
    editRef?.setSelectionRange(editRef.value.length, editRef.value.length);
  }

  /**
   * @param {CustomEvent<{ text: string; mentions: CommentThreadMention[] }>} event
   * @param {Comment} comment
   */
  function save(event, comment) {
    const isChanged =
      event.detail.text !== comment.text || comment.state === "failed";
    if (
      comment.state === "sending" ||
      (isChanged &&
        !dispatch("edit", { comment, ...event.detail }, { cancelable: true }))
    ) {
      event.preventDefault();
      return;
    }
    editingId = null;
  }

  /** @param {Comment} comment */
  function remove(comment) {
    const item = itemOf(String(comment.id));
    deleting = { id: String(comment.id), next: item ? keysAfter(item) : [] };
    dispatch("delete", { comment });
  }

  async function showRest() {
    const [first] = hidden;
    folded = new Set();
    await tick();
    focusItem(itemOf(String(first.id)));
  }

  function toggleDone() {
    asked = isDone ? "reopen" : "done";
    dispatch(asked);
  }

  $: isDone = Boolean(done);
  $: track(comments, isDone);
  $: trackEditing(editingId, comments);
  $: isOpen = !isDone || expanded;
  $: present = comments.filter((comment) => !comment.deleted);
  $: visible = comments.filter(
    (comment, index) => !comment.deleted || (index === 0 && present.length > 0),
  );
  $: foldable = visible.filter(
    (comment) =>
      folded.has(comment.id) && !comment.state && comment.id !== editingId,
  );
  $: hidden = foldable.length > 1 ? foldable : [];
  $: shown = visible.filter((comment) => !hidden.includes(comment));
  $: keepFocus([comments, isDone, expanded, editingId]);

  $: if (mounted) readClock(comments);
  $: context = {
    now: now == null ? clock : toTimestamp(now),
    locale: locale ?? (mounted ? undefined : "en"),
    timeZone: timeZone ?? (mounted ? undefined : "UTC"),
  };
  $: fullTime = getDateTimeFormatter(context.locale, {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: context.timeZone,
  });
  $: doneTime = toTimestamp(done?.date);

  /** @param {ReadonlyArray<Comment>} _comments */
  function readClock(_comments) {
    clock = Date.now();
  }

  onMount(() => {
    mounted = true;
    return channel.connect();
  });
</script>

<div
  role="group"
  aria-label={labelText}
  {...$$restProps}
  bind:this={ref}
  {id}
  class={["bx--comment-thread", $$restProps.class].filter(Boolean).join(" ")}
>
  {#if $$slots.about}
    <div class:bx--comment-thread__about={true}>
      <div>
        <div dir="auto" use:titleWhenTruncated><slot name="about" /></div>
      </div>
    </div>
  {/if}
  {#if done}
    <div class:bx--comment-thread__done={true}>
      <CheckmarkFilled />
      <strong>{doneText}</strong>
      <span dir="auto">
        {doneByText(
          done.name,
          Number.isNaN(doneTime) ? "" : timeText(doneTime, context),
        )}
      </span>
      <Button
        bind:ref={toggleRef}
        kind="ghost"
        size="field"
        aria-expanded={isOpen}
        on:click={() => (expanded = !expanded)}
        >{isOpen ? hideText : showText(present.length)}</Button
      >
    </div>
  {/if}
  {#if isOpen}
    {#if visible.length > 0}
      <ol class:bx--comment-thread__list={true}>
        {#each shown as comment, index (comment.id)}
          {@const time = toTimestamp(comment.date)}
          {@const isValid = !Number.isNaN(time)}
          <CommentItem
            {comment}
            own={userId !== undefined && comment.author.id === userId}
            editing={comment.id === editingId}
            timeText={isValid ? timeText(time, context) : ""}
            timeTitle={isValid ? fullTime.format(time) : ""}
            dateTime={isValid ? new Date(time).toISOString() : undefined}
            {editedText}
            deletedText={comment.deleted ? deletedText(comment) : ""}
            {actionsText}
            {editText}
            {deleteText}
            {sendingText}
            {failedText}
            {retryText}
            on:edit={() => edit(comment)}
            on:delete={() => remove(comment)}
            on:retry={() => dispatch("retry", { comment })}
          >
            <slot name="text" {comment}>
              <CommentText
                text={comment.text}
                mentions={comment.mentions ?? []}
              />
            </slot>
            <CommentField
              slot="field"
              open
              bind:ref={editRef}
              bind:value={editValue}
              bind:mentions={editMentions}
              labelText={editLabelText}
              helperText={helperText?.({
                text: editValue,
                mentions: editMentions,
                comment,
              }) ?? ""}
              sendText={saveText}
              {cancelText}
              {triggers}
              readonly={comment.state === "sending"}
              on:cancel={() => (editingId = null)}
              on:submit={(event) => save(event, comment)}
            />
          </CommentItem>
          {#if index === 0 && hidden.length > 0}
            <li class:bx--comment-thread__more={true}>
              <button
                type="button"
                dir="auto"
                class:bx--comment__link={true}
                on:click={showRest}>{moreText(hidden.length)}</button
              >
            </li>
          {/if}
        {/each}
      </ol>
    {/if}
    <CommentField
      class="bx--comment-thread__field"
      bind:ref={fieldRef}
      bind:value
      bind:mentions
      labelText={replyText}
      helperText={helperText?.({ text: value, mentions }) ?? ""}
      sendText={isDone ? sendAndReopenText : sendText}
      {cancelText}
      {triggers}
      on:submit={reply}
    >
      <svelte:fragment slot="end">
        {#if isDone || present.length > 0}
          <Button
            kind="ghost"
            size="field"
            icon={isDone ? undefined : Checkmark}
            on:click={toggleDone}>{isDone ? reopenText : doneText}</Button
          >
        {/if}
      </svelte:fragment>
    </CommentField>
  {/if}
</div>
