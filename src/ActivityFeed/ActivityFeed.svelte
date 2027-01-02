<script>
  /**
   * @template {ActivityFeedEvent} [Event=ActivityFeedEvent]
   */

  /**
   * @typedef {import("../CommentThread/CommentThread.svelte").CommentThreadComment & { kind?: "comment" }} ActivityFeedComment
   * @typedef {import("../Mentions/Mentions.svelte").Mention} ActivityFeedMention
   * @typedef {import("../Mentions/Mentions.svelte").MentionTrigger} ActivityFeedTrigger
   * @typedef {import("../CommentThread/CommentThread.svelte").CommentThreadTimeContext} ActivityFeedTimeContext
   * @typedef {object} ActivityFeedEvent
   * @property {string | number} id - Unique in the feed.
   * @property {"event"} kind - Tells it from a comment.
   * @property {{ id?: string | number; name: string }} [author] - Whose name stands before the text.
   * @property {Date | number | string} date
   * @property {string} text - What happened, such as "started" after a name.
   * @property {any} [icon] - An icon component.
   * @typedef {ActivityFeedComment | ActivityFeedEvent} ActivityFeedItem
   */

  /**
   * @restProps {section}
   * @event {{ text: string; mentions: ActivityFeedMention[] }} comment - Fires when the user sends a comment. Call `preventDefault()` to keep the text in the field.
   * @event {{ comment: ActivityFeedComment; text: string; mentions: ActivityFeedMention[] }} edit - Fires when the user saves a changed comment. Call `preventDefault()` to keep the field open.
   * @event {{ comment: ActivityFeedComment }} delete - Fires for "Delete". Nothing was asked yet.
   * @event {{ comment: ActivityFeedComment }} retry - Fires for "Try again" at a comment with the state `"failed"`.
   * @event {null} earlier - Fires for "Show earlier". Add the entries at the start of `items`.
   * @slot {{ comment: ActivityFeedComment }} text - Instead of the text of each comment, such as a `Markdown`.
   * @slot {{ event: Event }} event - Instead of the name and the text of each event, such as with a `Link`.
   */

  /**
   * Specify the comments and the events, the oldest first. An event has the
   * `kind` `"event"`.
   * @type {ReadonlyArray<ActivityFeedComment | Event>}
   */
  export let items = [];

  /**
   * Specify the `id` of the user as an author. Only their own comments can be
   * changed and deleted, and nothing of theirs is new to them.
   * @type {string | number | undefined}
   */
  export let userId = undefined;

  /**
   * Specify when the user was here last. The feed opens at the first entry
   * by somebody else after that, below the line `newText`.
   * @type {Date | number | string | null | undefined}
   */
  export let lastVisit = undefined;

  /**
   * Set to `true` to leave out the events.
   * @bindable writable
   */
  export let onlyComments = false;

  /** Specify how many entries there are before the first one */
  export let earlier = 0;

  /**
   * The `id` of the comment that is being changed.
   * @type {(string | number) | null | undefined}
   * @bindable writable
   */
  export let editingId = null;

  /** Specify the text of the comment that isn't sent yet */
  export let value = "";

  /**
   * The mentions in `value`.
   * @type {ActivityFeedMention[]}
   * @bindable writable
   */
  export let mentions = [];

  /**
   * Specify what can be mentioned, as the `triggers` of `Mentions`.
   * @type {ReadonlyArray<ActivityFeedTrigger>}
   */
  export let triggers = [];

  /**
   * Specify the text beside the buttons, such as who gets a message.
   * `comment` is set while a comment is being changed, so its own `mentions`
   * tell who got one already.
   * @type {((draft: { text: string; mentions: ReadonlyArray<ActivityFeedMention>; comment?: ActivityFeedComment }) => string) | undefined}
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
   * @type {(time: number, context: ActivityFeedTimeContext) => string}
   */
  export let timeText = commentTime;

  /** Specify the title */
  export let labelText = "Activity";

  /**
   * Specify the heading level of the title, to fit the page outline. Inside a
   * `Section`, defaults to one level below the section's heading; otherwise
   * to 2.
   * @type {1 | 2 | 3 | 4 | 5 | 6 | undefined}
   */
  export let headingLevel = undefined;

  /** Specify the label of the checkbox that leaves out the events */
  export let onlyCommentsText = "Only comments";

  /** Specify the text of the line before what is new */
  export let newText = "New";

  /**
   * Specify the text of the button that goes to what came in while the user
   * was reading further up.
   * `locale` is the one of this component or of `setLocaleContext`.
   * @type {(count: number, locale?: string) => string}
   */
  export let jumpText = (count, locale) =>
    `${count.toLocaleString(locale)} new`;

  /**
   * Specify the text of the button that asks for earlier entries.
   * `locale` is the one of this component or of `setLocaleContext`.
   * @type {(count: number, locale?: string) => string}
   */
  export let earlierText = (count, locale) =>
    `Show ${count.toLocaleString(locale)} earlier`;

  /** Specify the text of a feed without an entry */
  export let emptyText = "Nothing yet";

  /** Specify the text when `onlyComments` leaves nothing */
  export let noCommentsText = "No comments";

  /** Specify the name of the field, which is also its placeholder */
  export let commentText = "Comment";

  /** Specify the text of the button that sends a comment */
  export let sendText = "Send";

  /** Specify the text of the button that clears the field */
  export let cancelText = "Cancel";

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
   * Specify what screen readers hear when somebody else adds a comment.
   * @type {(comment: ActivityFeedComment) => string}
   */
  export let addedText = ({ author }) => `New comment by ${author.name}`;

  /** Set an id for the feed */
  export let id = useId("activity-feed");

  import { createEventDispatcher, getContext, onMount, tick } from "svelte";
  import Button from "../Button/Button.svelte";
  import Checkbox from "../Checkbox/Checkbox.svelte";
  import CommentField from "../CommentField/CommentField.svelte";
  import CommentItem from "../CommentThread/CommentItem.svelte";
  import CommentText from "../CommentThread/CommentText.svelte";
  import CommentTime from "../CommentThread/CommentTime.svelte";
  import { createCommentFocus } from "../CommentThread/comment-focus.js";
  import { commentTime } from "../CommentThread/comment-time.js";
  import BuiltinArrowDown from "../icons/ArrowDown.svelte";
  import { createAnnouncerChannel } from "../utils/announcer.js";
  import { getIconContext } from "../utils/icon-context.js";
  import { createIdScope, useId } from "../utils/id-scope.js";
  import { getLocaleContext } from "../utils/locale-context.js";
  import { toTimestamp } from "../utils/relative-time.js";

  const localeContext = getLocaleContext();

  /** How close to the end, in pixels, still counts as being there. */
  const NEAR_END = 24;
  /** The space above the entry that the feed goes to. */
  const LIST_PADDING = 16;
  const ENTRY = "[data-entry], [data-comment]";

  const { ArrowDown = BuiltinArrowDown } = getIconContext();
  const dispatch = createEventDispatcher();
  const sectionLevel = getContext("carbon:Section");
  createIdScope(id);

  /** @type {null | HTMLElement} */
  let ref = null;
  /** @type {null | HTMLDivElement} */
  let listRef = null;
  /** @type {null | HTMLButtonElement} */
  let earlierRef = null;
  /** @type {null | HTMLTextAreaElement} */
  let fieldRef = null;

  let mounted = false;
  /** @type {number | undefined} */
  let clock;

  /** @type {ReadonlyArray<ActivityFeedComment | Event> | undefined} */
  let known;
  /**
   * The entry below the line `newText`.
   * @type {(string | number) | null}
   */
  let newId = null;
  /**
   * What came in since the user left the end.
   * @type {ReadonlyArray<(string | number)>}
   */
  let waiting = [];
  let isAtEnd = true;
  let isScrollable = false;
  /** Whether the user was at the end since something came in. */
  let hasSeenAll = true;
  /** Whether the next own comment is the one that was just sent. */
  let hasSent = false;
  let lastScrollTop = 0;
  let lastScrollHeight = 0;
  let lastClientHeight = 0;
  /** Whether the list went on from where it opened. */
  let hasMoved = false;
  let hadEarlierFocus = false;

  /** @type {Map<(string | number), { text: string; mentions: ActivityFeedMention[] }>} */
  const drafts = new Map();
  const channel = createAnnouncerChannel(() => ref);
  const focus = createCommentFocus(
    () => ref,
    () => (hadEarlierFocus && isScrollable ? listRef : fieldRef),
  );

  /**
   * @param {ActivityFeedComment | Event} item
   * @returns {item is Event}
   */
  const isEvent = (item) => item.kind === "event";
  /**
   * @param {ActivityFeedComment | Event} item
   * @param {typeof userId} user
   */
  const isOwn = (item, user) => user !== undefined && item.author?.id === user;
  /** @param {ActivityFeedComment | Event} item */
  const isDeleted = (item) => !isEvent(item) && Boolean(item.deleted);

  /**
   * @param {ReadonlyArray<ActivityFeedComment | Event>} list
   * @param {number} time
   */
  function firstAfter(list, time) {
    if (Number.isNaN(time)) return null;
    const first = list.find(
      (item) =>
        !isOwn(item, userId) &&
        !isDeleted(item) &&
        toTimestamp(item.date) > time,
    );
    return first?.id ?? null;
  }

  /** @type {number | undefined} */
  let visited;
  // Runs before the page is patched, while the entries are where the user
  // sees them.
  /**
   * @param {ReadonlyArray<ActivityFeedComment | Event>} list
   * @param {number} visit
   * @param {boolean} _filter
   */
  function track(list, visit, _filter) {
    const before = known;
    known = list;
    if (!before?.length || !Object.is(visit, visited)) {
      visited = visit;
      newId = firstAfter(list, visit);
    }
    if (!before?.length) {
      if (mounted) tick().then(open);
      return;
    }

    readScroll();
    if (listRef?.clientHeight) hasMoved = true;
    const place = isAtEnd ? [] : readPlace();
    let shouldFollow = isAtEnd;
    if (list !== before) {
      const ids = new Set(before.map((item) => item.id));
      let last = list.length - 1;
      while (last >= 0 && !ids.has(list[last].id)) last--;
      const added = list.slice(last + 1).filter((item) => !isDeleted(item));
      const others = added.filter((item) => !isOwn(item, userId));

      if (hasSent && added.length > others.length) {
        hasSent = false;
        shouldFollow = true;
      }
      if (!shouldFollow && others.length > 0) {
        if (hasSeenAll) newId = others[0].id;
        hasSeenAll = false;
        waiting = [...waiting, ...others.map((item) => item.id)];
      }
      if (newId !== null) newId = stillThere(newId, before, list);
      announce(before, list, others);
    }
    tick().then(() => {
      if (shouldFollow) scrollToEnd();
      else keepPlace(place);
    });
  }

  /**
   * The entry itself, or the next one that wasn't deleted.
   * @param {(string | number)} key
   * @param {ReadonlyArray<ActivityFeedComment | Event>} before
   * @param {ReadonlyArray<ActivityFeedComment | Event>} list
   */
  function stillThere(key, before, list) {
    const ids = new Set(list.map((item) => item.id));
    if (ids.has(key)) return key;
    const index = before.findIndex((item) => item.id === key);
    return before.slice(index).find((item) => ids.has(item.id))?.id ?? null;
  }

  /**
   * @param {ReadonlyArray<ActivityFeedComment | Event>} before
   * @param {ReadonlyArray<ActivityFeedComment | Event>} list
   * @param {ReadonlyArray<ActivityFeedComment | Event>} others
   */
  function announce(before, list, others) {
    const messages = new Set();
    for (const item of others) {
      if (!isEvent(item)) messages.add(addedText(item));
    }
    const failed = new Set(
      before
        .filter((item) => !isEvent(item) && item.state === "failed")
        .map((item) => item.id),
    );
    for (const item of list) {
      if (!isEvent(item) && item.state === "failed" && !failed.has(item.id))
        messages.add(failedText);
    }
    if (messages.size > 0) channel.announce([...messages].join(". "));
  }

  /**
   * Where the entries that the user sees are, from the top of the list.
   * @returns {Array<{ entry: Element; top: number }>}
   */
  function readPlace() {
    if (!listRef) return [];
    const { top } = listRef.getBoundingClientRect();
    return [...listRef.querySelectorAll(ENTRY)]
      .map((entry) => {
        const box = entry.getBoundingClientRect();
        return { entry, top: box.top - top, bottom: box.bottom - top };
      })
      .filter(({ bottom }) => bottom > 0);
  }

  /**
   * Browsers don't keep the place of someone at the very top, and Safari
   * never does.
   * @param {ReturnType<typeof readPlace>} place
   */
  function keepPlace(place) {
    if (!listRef) return;
    const { top } = listRef.getBoundingClientRect();
    const kept = place.find(({ entry }) => entry.isConnected);
    if (kept) {
      listRef.scrollTop +=
        kept.entry.getBoundingClientRect().top - top - kept.top;
    }
    settle();
  }

  function scrollToEnd() {
    if (listRef) listRef.scrollTop = listRef.scrollHeight;
    settle();
  }

  /** @param {Element} entry */
  function scrollTo(entry) {
    if (!listRef) return;
    listRef.scrollTop +=
      entry.getBoundingClientRect().top -
      listRef.getBoundingClientRect().top -
      LIST_PADDING;
    settle();
  }

  function open() {
    const line = listRef?.querySelector(".bx--activity-feed__new");
    waiting = [];
    hasMoved = false;
    if (line) scrollTo(line);
    else scrollToEnd();
    hasSeenAll = isAtEnd;
  }

  function settle() {
    // In a closed tab nothing can be measured, and nothing is seen.
    if (!listRef?.clientHeight) return;
    lastScrollTop = listRef.scrollTop;
    lastScrollHeight = listRef.scrollHeight;
    lastClientHeight = listRef.clientHeight;
    const hiddenHeight = lastScrollHeight - lastClientHeight;
    isAtEnd = hiddenHeight - lastScrollTop <= NEAR_END;
    isScrollable = hiddenHeight > 0 || document.activeElement === listRef;
    if (!isAtEnd) return;
    hasSeenAll = true;
    if (waiting.length > 0) waiting = [];
  }

  function handleResize() {
    if (!listRef?.clientHeight) return;
    readScroll();
    // A font that loads late changes where the line is.
    if (!hasMoved) open();
    else if (isAtEnd) scrollToEnd();
    else settle();
  }

  // Also before the entries change, since the event comes a frame later.
  function readScroll() {
    if (!listRef?.clientHeight) return;
    // A list that gets taller can scroll less far, which isn't the user.
    if (
      listRef.scrollHeight === lastScrollHeight &&
      listRef.clientHeight === lastClientHeight &&
      Math.abs(listRef.scrollTop - lastScrollTop) > 1
    )
      hasMoved = true;
    // An entry that grows moves the end away, which isn't the user.
    if (isAtEnd && listRef.scrollTop >= lastScrollTop) {
      lastScrollTop = listRef.scrollTop;
      return;
    }
    settle();
  }

  function jump() {
    const [first] = waitingShown;
    const entry = [...(listRef?.querySelectorAll(ENTRY) ?? [])].find(
      (element) =>
        element instanceof HTMLElement &&
        (element.dataset.entry ?? element.dataset.comment) === String(first.id),
    );
    const before = entry?.previousElementSibling;
    waiting = [];
    if (entry)
      scrollTo(before?.matches(".bx--activity-feed__new") ? before : entry);
    listRef?.focus({ preventScroll: true });
  }

  /** @param {CustomEvent<{ text: string; mentions: ActivityFeedMention[] }>} event */
  function send(event) {
    hasSent = dispatch("comment", event.detail, { cancelable: true });
    if (!hasSent) event.preventDefault();
  }

  /** @param {CustomEvent<{ comment: ActivityFeedComment; text: string; mentions: ActivityFeedMention[] }>} event */
  function edit(event) {
    if (!dispatch("edit", event.detail, { cancelable: true }))
      event.preventDefault();
  }

  /** @param {CustomEvent<{ comment: ActivityFeedComment }>} event */
  function remove({ detail }) {
    focus.willDelete(detail.comment.id);
    dispatch("delete", detail);
  }

  /**
   * @param {ReadonlyArray<ActivityFeedComment | Event>} list
   * @param {ReadonlyArray<unknown>} _changes
   */
  function keepFocus(list, _changes) {
    if (!ref) return;
    hadEarlierFocus =
      earlierRef !== null && document.activeElement === earlierRef;
    focus.keep(list.map((item) => ({ id: item.id, deleted: isDeleted(item) })));
  }

  $: headingTag = `h${
    headingLevel ?? (sectionLevel ? Math.min($sectionLevel + 1, 6) : 2)
  }`;
  $: track(items, toTimestamp(lastVisit ?? undefined), onlyComments);
  $: shown = items.filter(
    (item) => !isDeleted(item) && !(onlyComments && isEvent(item)),
  );
  $: isShown = new Set(shown.map((item) => item.id));
  $: newIndex = items.findIndex((item) => item.id === newId);
  $: lineId =
    newIndex < 0
      ? undefined
      : items
          .slice(newIndex)
          .find((item) => isShown.has(item.id) && !isOwn(item, userId))?.id;
  $: waitingIds = new Set(waiting);
  $: waitingShown = shown.filter((item) => waitingIds.has(item.id));
  $: keepFocus(items, [earlier, editingId, onlyComments, waiting]);

  $: if (mounted) readClock(items);
  $: context = {
    now: now == null ? clock : toTimestamp(now),
    locale: locale ?? $localeContext.locale ?? (mounted ? undefined : "en"),
    timeZone:
      timeZone ?? $localeContext.timeZone ?? (mounted ? undefined : "UTC"),
  };

  /** @param {ReadonlyArray<ActivityFeedComment | Event>} _items */
  function readClock(_items) {
    clock = Date.now();
  }

  onMount(() => {
    mounted = true;
    open();
    const disconnect = channel.connect();
    if (typeof ResizeObserver === "undefined" || !listRef) return disconnect;
    const observer = new ResizeObserver(handleResize);
    observer.observe(listRef);
    if (listRef.firstElementChild) observer.observe(listRef.firstElementChild);
    return () => {
      observer.disconnect();
      disconnect?.();
    };
  });
</script>

<section
  aria-labelledby={$$restProps["aria-label"] ? undefined : `${id}-title`}
  {...$$restProps}
  bind:this={ref}
  {id}
  class={["bx--activity-feed", $$restProps.class].filter(Boolean).join(" ")}
>
  <div class:bx--activity-feed__header={true}>
    <svelte:element
      this={headingTag}
      id="{id}-title"
      class:bx--activity-feed__title={true}
    >
      {labelText}
    </svelte:element>
    <Checkbox labelText={onlyCommentsText} bind:checked={onlyComments} />
  </div>
  <!-- svelte-ignore a11y-no-noninteractive-tabindex -->
  <div
    bind:this={listRef}
    role="group"
    aria-labelledby="{id}-title"
    tabindex={isScrollable ? 0 : undefined}
    class:bx--activity-feed__scroller={true}
    on:scroll={readScroll}
  >
    <div class:bx--activity-feed__content={true}>
      {#if earlier > 0}
        <div class:bx--activity-feed__earlier={true}>
          <button
            bind:this={earlierRef}
            type="button"
            dir="auto"
            class:bx--comment__link={true}
            on:click={() => dispatch("earlier")}
            >{earlierText(earlier, context.locale)}</button
          >
        </div>
      {/if}
      {#if shown.length > 0}
        <ol class:bx--activity-feed__list={true}>
          {#each shown as item (item.id)}
            {#if item.id === lineId}
              <li class:bx--activity-feed__new={true}>
                <span>{newText}</span>
              </li>
            {/if}
            {#if item.kind === "event"}
              <li data-entry={item.id} class:bx--activity-feed__event={true}>
                <span aria-hidden="true" class:bx--activity-feed__icon={true}>
                  <svelte:component this={item.icon} />
                </span>
                <div dir="auto">
                  <slot name="event" event={item}>
                    {#if item.author}
                      <span class:bx--activity-feed__author={true}
                        >{item.author.name}</span
                      >
                    {/if}
                    {item.text}
                  </slot>
                  <CommentTime date={item.date} {context} {timeText} />
                </div>
              </li>
            {:else}
              <CommentItem
                comment={item}
                {userId}
                bind:editingId
                {drafts}
                {triggers}
                {helperText}
                {context}
                {timeText}
                {editedText}
                {actionsText}
                {editText}
                {deleteText}
                {editLabelText}
                {saveText}
                {cancelText}
                {sendingText}
                {failedText}
                {retryText}
                on:edit={edit}
                on:delete={remove}
                on:retry={({ detail }) => dispatch("retry", detail)}
              >
                <slot name="text" comment={item}>
                  <CommentText
                    text={item.text}
                    mentions={item.mentions ?? []}
                  />
                </slot>
              </CommentItem>
            {/if}
          {/each}
        </ol>
      {:else}
        <p class:bx--activity-feed__empty={true}>
          {onlyComments ? noCommentsText : emptyText}
        </p>
      {/if}
    </div>
  </div>
  {#if waitingShown.length > 0}
    <div class:bx--activity-feed__jump={true}>
      <Button kind="ghost" size="small" icon={ArrowDown} on:click={jump}
        ><span dir="auto">{jumpText(waitingShown.length, context.locale)}</span
        ></Button
      >
    </div>
  {/if}
  <CommentField
    class="bx--comment-field--flush"
    bind:ref={fieldRef}
    bind:value
    bind:mentions
    labelText={commentText}
    helperText={helperText?.({ text: value, mentions }) ?? ""}
    {sendText}
    {cancelText}
    {triggers}
    on:submit={send}
  />
</section>
