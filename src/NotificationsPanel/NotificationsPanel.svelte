<script>
  /**
   * @restProps {div}
   * @slot {{}} actions - Controls at the end of the heading, after the settings button.
   * @slot {{}} empty - Replaces `emptyText` and `emptyDescription`.
   */

  /**
   * @typedef {import("../Notification/messages.js").Message} Message
   */

  /**
   * Dispatched when a message is opened. It is marked as read, unless you
   * call `event.preventDefault()`. That also stops a link.
   * @event open:message
   * @type {{ message: Message }}
   */

  /**
   * Dispatched by the settings button, and by the menu of a message with
   * that `message`.
   * @event settings
   * @type {{ message?: Message }}
   */

  /** @event view:all */

  /**
   * Specify the list from `createMessages`.
   * @type {import("../Notification/messages.js").Messages}
   */
  export let messages;

  /** Specify the heading. It also names the panel. */
  export let titleText = "Notifications";

  /** Specify the text of the button that marks all as read. Set it to `""` to hide the button. */
  export let markAllReadText = "Mark all as read";

  /**
   * Specify the label of the settings button, such as "Notification
   * settings". Set it to show the button, and an item in the menu of each
   * message.
   */
  export let settingsText = "";

  /** Specify the item in the menu of a message that dispatches `settings`. */
  export let messageSettingsText = "Change what I get";

  /** Specify the text of "All notifications". Set it to show the link at the end. */
  export let viewAllText = "";

  /** Specify a link for `viewAllText`. Without it, a button dispatches `view:all`. */
  export let viewAllHref = "";

  /**
   * Specify how many messages show with `viewAllText`. Without `viewAllText`,
   * all of them do.
   */
  export let maxMessages = 30;

  /** Specify the heading of the messages that need action */
  export let attentionText = "Needs attention";

  /** Specify the heading of the jobs that run */
  export let runningText = "Running";

  /** Specify the text without messages */
  export let emptyText = "Nothing new";

  /** Specify what shows up here, below `emptyText` */
  export let emptyDescription = "";

  /** Specify the text that marks a new message for screen readers */
  export let unreadText = "New:";

  /** Specify the label of a message's menu. The title follows it. */
  export let optionsText = "Options";

  /** Specify the menu item that marks a message as read */
  export let markReadText = "Mark as read";

  /** Specify the menu item that marks a message as unread */
  export let markUnreadText = "Mark as unread";

  /** Specify the menu item that removes a message */
  export let removeText = "Remove";

  /**
   * Specify the text after a message is removed.
   * @type {(title: string) => string}
   */
  export let removedText = (title) => `Removed: ${title}`;

  /** Specify the button that puts a removed message back */
  export let undoText = "Undo";

  /**
   * Specify the button that shows the names behind a message.
   * `locale` is the one of this component or of `setLocaleContext`.
   * @type {(count: number, locale?: string) => string}
   */
  export let showItemsText = (count, locale) =>
    `Show all ${count.toLocaleString(locale)}`;

  /** Specify the button that hides the names behind a message */
  export let hideItemsText = "Show less";

  /**
   * Specify the text of a message that is solved.
   * @type {(resolution: { by?: string, timestamp: number }) => string}
   */
  export let resolvedText = ({ by }) => (by ? `Solved by ${by}` : "Solved");

  /**
   * Specify what a screen reader says when messages arrive while the panel
   * is open. `locale` is the one of this component or of `setLocaleContext`.
   * @type {(messages: Message[], locale?: string) => string}
   */
  export let arrivalText = (arrived, locale) =>
    arrived.length === 1
      ? arrived[0].title
      : `${arrived.length.toLocaleString(locale)} new notifications`;

  /**
   * Specify the locale of the days and times.
   * Defaults to the runtime locale.
   * @type {string | undefined}
   */
  export let locale = undefined;

  /**
   * Specify the IANA time zone of the days and times.
   * Defaults to the runtime time zone.
   * @type {string | undefined}
   */
  export let timeZone = undefined;

  /**
   * Fix the time that decides what "Today" is. Set it with `timeZone` when
   * you render on the server, so the server and the client agree.
   * @type {Date | number | undefined}
   */
  export let now = undefined;

  /** Set an id for the panel. */
  export let id = useId("notifications-panel");

  /**
   * Obtain a reference to the panel element.
   * @bindable readonly
   * @type {null | HTMLDivElement}
   */
  export let ref = null;

  import { createEventDispatcher, getContext, onMount, tick } from "svelte";
  import Button from "../Button/Button.svelte";
  import { ANNOUNCE_BATCH_MS } from "../constants/timing.js";
  import BuiltinSettings from "../icons/Settings.svelte";
  import { createAnnouncerChannel } from "../utils/announcer.js";
  import { focusQuietly } from "../utils/focus.js";
  import { hasModifierKey } from "../utils/has-modifier-key.js";
  import { getIconContext } from "../utils/icon-context.js";
  import { createIdScope, useId } from "../utils/id-scope.js";
  import { isImeComposition } from "../utils/ime-composition.js";
  import { getLocaleContext } from "../utils/locale-context.js";
  import { localeDirection } from "../utils/locale-direction.js";
  import { verticalListFocus } from "../utils/vertical-list-focus.js";
  import NotificationsPanelRow from "./NotificationsPanelRow.svelte";
  import {
    groupMessages,
    isNew,
    limitGroups,
    messageTime,
    placeMessages,
  } from "./group-messages.js";

  const localeContext = getLocaleContext();

  const { Settings = BuiltinSettings } = getIconContext();
  const dispatch = createEventDispatcher();
  createIdScope(id);
  // Its panel is a labelled region already.
  const host = getContext("carbon:HeaderAction");
  const status = createAnnouncerChannel(() => ref);

  /** @type {null | HTMLHeadingElement} */
  let headingRef = null;

  /** @type {null | { title: string, restore: () => void, id: string }} */
  let removed = null;

  let mounted = false;

  /** @type {Map<string, Message>} */
  const arrived = new Map();

  /** @type {Map<string, number>} */
  const places = new Map();

  $: effectiveLocale = locale ?? $localeContext.locale;
  $: effectiveTimeZone = timeZone ?? $localeContext.timeZone;
  // The clock is read again with each change of the list.
  $: list = $messages ?? [];
  $: time = getTime(list, now, effectiveLocale, effectiveTimeZone);
  $: groups = limitGroups(
    groupMessages(list, {
      ...time,
      attention: attentionText,
      running: runningText,
      places: placeMessages(list, places),
    }),
    viewAllText ? maxMessages : Number.POSITIVE_INFINITY,
  );
  $: hasUnread = list.some(isNew);
  $: timeDirection = localeDirection(effectiveLocale);
  $: texts = {
    unread: unreadText,
    options: optionsText,
    markRead: markReadText,
    markUnread: markUnreadText,
    settings: settingsText && messageSettingsText,
    remove: removeText,
    showItems: (/** @type {number} */ count) =>
      showItemsText(count, effectiveLocale),
    hideItems: hideItemsText,
  };

  /**
   * @param {unknown} _list
   * @param {Date | number | undefined} at
   * @param {string | undefined} locale
   * @param {string | undefined} timeZone
   */
  function getTime(_list, at, locale, timeZone) {
    const now = at === undefined ? Date.now() : new Date(at).getTime();
    return { now, locale, timeZone };
  }

  /** @type {undefined | (() => void)} */
  let unfollow;
  $: if (mounted && messages) follow(messages);

  /**
   * While the panel is open, messages arrive here and not as toasts. A store
   * tells its subscribers in turn, so this closes a toast before it renders.
   * @param {import("../Notification/messages.js").Messages} store
   */
  function follow(store) {
    unfollow?.();
    let first = true;
    unfollow = store.subscribe((list) => {
      const toasts = list.filter((message) => message.toast);
      for (const message of toasts) {
        if (!first) arrived.set(message.id, message);
        store.closeToast(message.id);
      }
      if (!first && toasts.length > 0) {
        status.announce(arrivalText([...arrived.values()], effectiveLocale), {
          debounce: ANNOUNCE_BATCH_MS,
        });
        clearArrived();
      }
      first = false;
    });
  }

  /** @type {undefined | ReturnType<typeof setTimeout>} */
  let arrivedTimer;

  // The messages of one announcement, which waits for the last of a burst.
  function clearArrived() {
    clearTimeout(arrivedTimer);
    arrivedTimer = setTimeout(() => arrived.clear(), ANNOUNCE_BATCH_MS);
  }

  onMount(() => {
    const disconnect = status.connect();
    mounted = true;
    return () => {
      unfollow?.();
      clearTimeout(arrivedTimer);
      disconnect();
    };
  });

  /** @returns {HTMLElement[]} */
  function rows() {
    return Array.from(
      ref?.querySelectorAll(".bx--notifications-panel__item") ?? [],
    ).filter((row) => row instanceof HTMLElement);
  }

  /** @param {HTMLElement | undefined} row */
  function focusRow(row) {
    const main = row?.querySelector(".bx--notifications-panel__main");
    const target = main instanceof HTMLElement ? main : headingRef;
    if (target) focusQuietly(target);
  }

  /** @param {Message} message */
  async function remove(message) {
    const index = rows().findIndex((row) => row.dataset.id === message.id);
    removed = {
      id: message.id,
      title: message.title,
      restore: messages.remove(message.id),
    };
    status.announce(removedText(message.title));
    await tick();
    const left = rows();
    focusRow(left[index] ?? left[index - 1]);
  }

  async function undo() {
    if (!removed) return;
    const { id: restoredId, restore } = removed;
    restore();
    removed = null;
    await tick();
    focusRow(rows().find((row) => row.dataset.id === restoredId));
  }

  /**
   * @param {Message} message
   * @param {Event} event
   */
  function open(message, event) {
    const proceed = dispatch("open:message", { message }, { cancelable: true });
    if (!proceed) {
      event.preventDefault();
      return;
    }
    messages.markRead(message.id);
    if (message.href) host?.select();
  }

  /**
   * @param {Message} message
   * @param {MouseEvent} event
   */
  async function act(message, event) {
    const index = rows().findIndex((row) => row.dataset.id === message.id);
    message.action?.onClick?.(event);
    messages.markRead(message.id);
    if (message.action?.href && !event.defaultPrevented) host?.select();
    await tick();
    // An Undo takes its message away. The app can have moved the focus to
    // what came back.
    const left = rows();
    const isGone = left.every((row) => row.dataset.id !== message.id);
    if (ref && isGone && document.activeElement === document.body) {
      focusRow(left[index] ?? left[index - 1]);
    }
  }

  /**
   * Delete or Backspace on a row removes it, as in an inbox.
   * @param {Message} message
   * @param {KeyboardEvent} event
   */
  function handleRowKeydown(message, event) {
    if (event.key !== "Delete" && event.key !== "Backspace") return;
    if (event.defaultPrevented || hasModifierKey(event)) return;
    if (isImeComposition(event)) return;
    event.preventDefault();
    remove(message);
  }

  async function markAllRead() {
    messages.markAllRead();
    await tick();
    // The button is gone.
    if (headingRef && document.activeElement === document.body) {
      focusQuietly(headingRef);
    }
  }

  /** @param {MouseEvent} event */
  function handleViewAll(event) {
    const proceed = dispatch("view:all", null, { cancelable: true });
    if (!proceed) event.preventDefault();
    else if (viewAllHref) host?.select();
  }
</script>

<div
  bind:this={ref}
  {id}
  role={host ? undefined : "region"}
  aria-labelledby={host || $$restProps["aria-label"]
    ? undefined
    : `${id}-heading`}
  class:bx--notifications-panel={true}
  {...$$restProps}
>
  <div class:bx--notifications-panel__header={true}>
    <h2
      bind:this={headingRef}
      id="{id}-heading"
      tabindex="-1"
      class:bx--notifications-panel__heading={true}
    >
      {titleText}
    </h2>
    {#if markAllReadText && hasUnread}
      <Button kind="ghost" on:click={markAllRead}>{markAllReadText}</Button>
    {/if}
    {#if settingsText}
      <Button
        kind="ghost"
        icon={Settings}
        iconDescription={settingsText}
        tooltipAlignment="end"
        on:click={() => dispatch("settings", {})}
      />
    {/if}
    <slot name="actions" />
  </div>
  {#if removed}
    <div class:bx--notifications-panel__removed={true}>
      <span>{removedText(removed.title)}</span>
      <Button kind="ghost" size="small" on:click={undo}>{undoText}</Button>
    </div>
  {/if}
  <div
    use:verticalListFocus={{ selector: ".bx--notifications-panel__main" }}
    class:bx--notifications-panel__body={true}
  >
    {#each groups as group (group.key)}
      <h3
        id="{id}-{group.key}"
        class:bx--notifications-panel__group-heading={true}
      >
        {group.label}
        {#if group.key === "attention"}<span>{group.total}</span>{/if}
      </h3>
      <ul
        aria-labelledby="{id}-{group.key}"
        class:bx--notifications-panel__list={true}
      >
        {#each group.messages as message (message.id)}
          <!-- svelte-ignore a11y-no-noninteractive-element-interactions -->
          <li
            data-id={message.id}
            class:bx--notifications-panel__item={true}
            on:keydown={(event) => handleRowKeydown(message, event)}
          >
            <NotificationsPanelRow
              id="{id}-{message.id}"
              {message}
              {texts}
              {timeDirection}
              time={messageTime(message.timestamp, {
                ...time,
                withDate: !group.key.startsWith("day"),
              })}
              resolvedText={message.resolved
                ? resolvedText(message.resolved)
                : ""}
              on:open={({ detail }) => open(message, detail.event)}
              on:action={({ detail }) => act(message, detail.event)}
              on:read={() => messages.markRead(message.id, !message.read)}
              on:settings={() => dispatch("settings", { message })}
              on:remove={() => remove(message)}
            />
          </li>
        {/each}
      </ul>
    {:else}
      <div class:bx--notifications-panel__empty={true}>
        <slot name="empty">
          <div class:bx--notifications-panel__empty-title={true}>
            {emptyText}
          </div>
          {emptyDescription}
        </slot>
      </div>
    {/each}
  </div>
  {#if viewAllText}
    <div class:bx--notifications-panel__footer={true}>
      <Button
        kind="ghost"
        href={viewAllHref || undefined}
        on:click={handleViewAll}
      >
        {viewAllText}
      </Button>
    </div>
  {/if}
</div>
