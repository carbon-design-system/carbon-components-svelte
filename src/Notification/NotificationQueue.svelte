<script context="module">
  /** @param {string} value */
  function isTopPosition(value) {
    return value.startsWith("top");
  }

  /** @param {string} value */
  function isLeftPosition(value) {
    return value.endsWith("left");
  }

  /** @param {string} value */
  function isRightPosition(value) {
    return value.endsWith("right");
  }

  /**
   * Whether the position follows the text direction, as `bottom-end` does.
   * @param {string} value
   */
  function isLogicalPosition(value) {
    return value.endsWith("start") || value.endsWith("end");
  }

  /** @param {string} value */
  function isCenterPosition(value) {
    return value.endsWith("center");
  }

  // The middle of the space that the open side panels leave.
  const CENTER =
    "calc(50% + (var(--ccs-panel-offset-left, 0px) - var(--ccs-panel-offset-right, 0px)) / 2)";

  // The panel offsets name physical sides. The stylesheet turns them into the
  // start and the end of the text direction for a logical position.
  const DEFAULT_OFFSETS = new Map([
    [
      "calc(var(--ccs-panel-offset-left, 0px) + 1rem)",
      "calc(var(--ccs-notification-queue-start, 0px) + 1rem)",
    ],
    [
      "calc(var(--ccs-panel-offset-right, 0px) + 1rem)",
      "calc(var(--ccs-notification-queue-end, 0px) + 1rem)",
    ],
  ]);

  /** @param {string} offset */
  function logicalOffset(offset) {
    return DEFAULT_OFFSETS.get(offset) ?? offset;
  }

  /**
   * `0` without a unit is not a length inside `calc()`.
   * @param {string} offset
   */
  function length(offset) {
    return Number(offset) === 0 ? "0px" : offset;
  }

  /**
   * A toast that holds an action, or that is an `alertdialog`, persists
   * until the user acts on it or closes it, as in Carbon's usage guidance
   * and React Spectrum's toast queue. A timer could remove it before a
   * keyboard or screen reader user reaches it (WCAG 2.2.1).
   * @param {Persistence & { timeout?: number }} notification
   * @returns {number}
   */
  function resolveTimeout(notification) {
    return persists(notification) ? 0 : (notification.timeout ?? 0);
  }

  /**
   * The toast of a message says itself whether it stays, since its action is
   * in the list of messages too.
   * @typedef {{ action?: unknown, actionable?: boolean, message?: { needsAction: boolean } }} Persistence
   * @param {Persistence} notification
   * @returns {boolean}
   */
  function persists({ action, actionable, message }) {
    return message ? message.needsAction : !!action || !!actionable;
  }

  /**
   * How long the toast of a message shows: 5 seconds, 10 with an action, and
   * a second more for every 20 characters over 80.
   * @param {import("./messages.js").Message} message
   * @returns {number}
   */
  function messageTimeout({ title, subtitle = "", action }) {
    const extra = Math.max(0, title.length + subtitle.length - 80);
    return (action ? 10_000 : 5000) + Math.ceil(extra / 20) * 1000;
  }

  /**
   * The toast to drop when the queue is full: the oldest one that does not
   * persist, so a new toast does not push out an action the user has not
   * reached. The newest toast always shows.
   * @param {Persistence[]} list
   * @param {boolean} top - Newest first, as in top positions
   * @returns {number}
   */
  function dropIndex(list, top) {
    const oldestFirst = list.map((_, index) => index);
    if (top) oldestFirst.reverse();
    const older = oldestFirst.slice(0, -1);
    return older.find((index) => !persists(list[index])) ?? oldestFirst[0];
  }
</script>

<script>
  /**
   * @restProps {div} Rest props are spread to the queue's region, which renders while it holds a notification. A consumer `aria-label` replaces `labelText`.
   * @slot {{}} - The page, whose components can then call `getNotificationQueue`.
   */

  /**
   * @typedef {object} NotificationAction
   * @property {string} label - The action button text
   * @property {(event: MouseEvent) => void} [onClick] - Called when the action is clicked. The toast then closes, unless the handler calls `event.preventDefault()`.
   * @property {string} [href] - Render the action as a link
   */

  /**
   * @typedef {object} NotificationData
   * @property {string} [id] - Optional id for deduplication
   * @property {"error" | "info" | "info-square" | "success" | "warning" | "warning-alt"} [kind]
   * @property {string} [title]
   * @property {string} [subtitle]
   * @property {string} [caption]
   * @property {number} [timeout] - Ignored when the notification has an `action` or is `actionable`
   * @property {boolean} [lowContrast]
   * @property {string} [closeButtonDescription]
   * @property {string} [statusIconDescription]
   * @property {boolean} [hideCloseButton]
   * @property {boolean} [pauseOnHover]
   * @property {"alert" | "log" | "status"} [role]
   * @property {boolean} [fullWidth]
   * @property {boolean} [actionable] - Render as an `alertdialog` that takes focus and closes on Escape
   * @property {boolean} [focusOnOpen]
   * @property {boolean} [closeOnEscape]
   * @property {NotificationAction} [action] - Add an action button. The toast keeps focus where it is and does not time out.
   * @property {import("../motion/resolve-transition.js").TransitionProp<import("../motion/transitions.js").FlyParams>} [transition] - Override the queue's `transition` for this notification. `false` turns it off.
   */

  /**
   * Show toasts for a list from `createMessages`, which a bell and a page can
   * read from too. A message that needs action shows until it is closed, any
   * other for 5 seconds or more. A closed one stays in the list.
   * @type {undefined | import("./messages.js").Messages}
   */
  export let messages = undefined;

  /**
   * Specify the caption of a message that is solved.
   * @type {(resolution: { by?: string, timestamp: number }) => string}
   */
  export let resolvedText = ({ by }) => (by ? `Solved by ${by}` : "Solved");

  /**
   * Set props for all toasts, such as `lowContrast` or
   * `closeButtonDescription`. Those of a notification win.
   * @type {undefined | Omit<NotificationData, "id" | "action" | "transition">}
   */
  export let toastProps = undefined;

  /**
   * Specify the position of the notification queue.
   * `start` and `end` follow the text direction, and their toasts are 352px
   * wide. `bottom-end` keeps clear of the buttons at the top of a page.
   * @type {"top-left" | "top-center" | "top-right" | "top-start" | "top-end" | "bottom-left" | "bottom-center" | "bottom-right" | "bottom-start" | "bottom-end"}
   */
  export let position = "top-right";

  /**
   * Specify the top offset (CSS value). The default clears the UI Shell
   * header, and an above-header `ShellBanner` above it.
   */
  export let offsetTop = "calc(var(--ccs-shell-offset, 0px) + 3rem)";

  /** Specify the bottom offset (CSS value) */
  export let offsetBottom = "1rem";

  /**
   * Specify the left offset (CSS value). Below 672px, toasts take the width
   * between both offsets in every position. With a logical position, it is
   * the offset at the start side. The default clears a `SidePanel` that is
   * open on that side.
   */
  export let offsetLeft = "calc(var(--ccs-panel-offset-left, 0px) + 1rem)";

  /**
   * Specify the right offset (CSS value). With a logical position, it is the
   * offset at the end side. The default clears a `SidePanel` that is open on
   * that side.
   */
  export let offsetRight = "calc(var(--ccs-panel-offset-right, 0px) + 1rem)";

  /**
   * Specify the z-index of the notification queue.
   * By default, this matches the z-index of modals.
   */
  export let zIndex = 9000;

  /**
   * Specify the maximum number of notifications to display.
   * When this limit is exceeded, the oldest notification is automatically removed.
   * Notifications without an `action` or `actionable` go first.
   * With `moreText`, none is removed.
   */
  export let maxNotifications = 3;

  /**
   * Keep the notifications over `maxNotifications` and say how many there
   * are in a line beside the others, such as "3 more in Notifications".
   * Those with an `action` or `actionable` show first, then the newest. The
   * others wait, with the time they have left, and take the place of one
   * that goes. Below 672px, one shows at a time.
   * @type {undefined | ((count: number) => string)}
   */
  export let moreText = undefined;

  /**
   * Called when the line of `moreText` is pressed, for example to open a
   * panel with all notifications. Without it, the line is plain text.
   * @type {undefined | ((event: MouseEvent) => void)}
   */
  export let onMore = undefined;

  /** Specify the accessible name of the notifications landmark */
  export let labelText = "Notifications";

  /**
   * Animate notifications as they enter and leave, including when `remove`,
   * `clear` or `maxNotifications` takes them out. Set to `true` for Carbon's
   * fly, which moves a toast in from the edge the queue sits on (32px
   * sideways in the corners, 16px vertically in the centered positions)
   * while its height grows and shrinks so the rest of the stack slides
   * (`moderate02`). Set to fly params (e.g., `{ mode: "expressive" }`) to
   * customize it, or to `{ fn }` to use another transition. A
   * notification's own `transition` overrides this. Notifications do not
   * animate by default.
   * When `undefined`, the nearest `Motion` sets it through the
   * `notification` role.
   * @type {import("../motion/resolve-transition.js").TransitionProp<import("../motion/transitions.js").FlyParams>}
   */
  export let transition = undefined;

  import { onMount, setContext, tick } from "svelte";
  import { writable } from "svelte/store";
  import { observeBreakpoint } from "../Breakpoint/breakpoint-observer.js";
  import { NOTIFICATION_QUEUE_COLLAPSE_MS } from "../constants/timing.js";
  import { getMotionDefault } from "../motion/context.js";
  import { fly } from "../motion/transitions.js";
  import { getAnnouncer } from "../utils/announcer.js";
  import { focusActionableNotification } from "../utils/dismissible-notification.js";
  import { durationToken } from "../utils/duration-token.js";
  import { returnFocus } from "../utils/focus.js";
  import { isBehindDialog, openDialogs } from "../utils/open-dialogs.js";
  import NotificationActionButton from "./NotificationActionButton.svelte";
  import NotificationQueueContent from "./NotificationQueueContent.svelte";
  import NotificationQueueIcon from "./NotificationQueueIcon.svelte";
  import NotificationQueueMore from "./NotificationQueueMore.svelte";
  import NotificationQueueProgress from "./NotificationQueueProgress.svelte";
  import ToastNotification from "./ToastNotification.svelte";
  import { statusIconLabel } from "./status-icon-label.js";

  /**
   * @typedef {import("./messages.js").Message} Message
   * @typedef {NotificationData & { id: string, message?: Message, placeholder?: undefined }} QueuedNotification
   * @typedef {{ id?: undefined, placeholder: { height: number, after?: string, held: boolean } }} Placeholder
   */

  /** @type {null | HTMLDivElement} */
  let queueRef = null;

  /**
   * Where F6 took focus from, so F6 inside the queue can send it back.
   * @type {null | HTMLElement}
   */
  let prevFocus = null;

  /**
   * Toasts, and the empty space of toasts that closed under the pointer.
   * Each entry renders one element, so `entryNodes()[index]` is its node.
   * @type {Array<QueuedNotification | Placeholder>}
   */
  let notifications = [];

  /**
   * Arrival order of each toast. A toast that arrives during a hold is out
   * of place until the hold ends.
   * @type {Map<string, number>}
   */
  const arrivals = new Map();

  /**
   * The toasts over the limit, with `moreText`. They stay in the page unseen,
   * so that each keeps the time it has left and is announced once.
   * @type {Set<string>}
   */
  let overflow = new Set();

  let isPhone = false;

  /**
   * The messages with an open toast, as the toast shows them.
   * @type {Map<string, Message>}
   */
  const shownMessages = new Map();

  let idCounter = 0;
  let arrivalCounter = 0;

  let hovered = false;
  let focused = false;
  let collapsing = false;

  /** @type {undefined | ReturnType<typeof setTimeout>} */
  let collapseTimer;

  // As in React Aria's toast region, every toast's timer pauses while the
  // pointer or focus is in the queue, then resumes with the time it had left.
  const paused = writable(false);

  // A modal dialog keeps the user from the toasts behind it. They wait for it
  // to close, unheard, and the time that is left waits too.
  const waiting = writable(false);

  setContext("carbon:NotificationQueue", { paused, waiting });
  setContext("carbon:NotificationQueueApi", {
    add,
    update,
    remove,
    clear,
    get messages() {
      return messages;
    },
  });

  // Above the statements that read `notifications`, which this changes.
  $: showMessages($messages ?? []);
  // The queue unmounts when it empties, which fires no leave events.
  $: if (notifications.length === 0) {
    hovered = false;
    focused = false;
  }
  $: $waiting = isBehindDialog($openDialogs, queueRef);
  // A hidden queue fires no leave events either.
  $: if ($waiting) tick().then(leave);
  $: paused.set(hovered || focused || $waiting);
  $: refold(maxNotifications, isPhone);
  $: more = {
    text: moreText?.(overflow.size) ?? "",
    onPress: onMore,
    lowContrast: notifications.every(
      (entry) =>
        !isToast(entry) ||
        overflow.has(entry.id) ||
        (entry.lowContrast ?? toastProps?.lowContrast) === true,
    ),
  };

  onMount(() => {
    // The region has to be there before the first toast.
    const release = getAnnouncer().acquire();
    const unobserve = observeBreakpoint((size) => {
      isPhone = size === "sm";
    });
    return () => {
      release();
      unobserve();
      clearTimeout(collapseTimer);
    };
  });

  /**
   * @param {number} _max
   * @param {boolean} _isPhone
   */
  function refold(_max, _isPhone) {
    if (moreText) settle();
  }

  function leave() {
    hovered = false;
    focused = false;
    collapse();
  }

  function generateId() {
    return `notification-${idCounter++}`;
  }

  /**
   * @param {QueuedNotification | Placeholder} entry
   * @returns {entry is QueuedNotification}
   */
  function isToast(entry) {
    return !entry.placeholder;
  }

  /**
   * @param {Message} message
   * @param {number} [timeout]
   * @returns {NotificationData & { message: Message }}
   */
  function messageToast(message, timeout = messageTimeout(message)) {
    const { kind, title, subtitle, action, resolved } = message;
    return {
      kind,
      statusIconDescription: message.statusIconDescription,
      title,
      subtitle,
      caption: resolved ? resolvedText(resolved) : undefined,
      action,
      timeout,
      message,
    };
  }

  /**
   * @param {Message} message
   * @param {Message} previous - What its toast shows now
   */
  function updateMessage(message, previous) {
    const { id, timestamp } = message;
    const shown = notifications.find((entry) => entry.id === id);
    let timeout = messageTimeout(message);
    // News in an open toast starts its time again, which takes a new value.
    if (
      timestamp !== previous.timestamp &&
      shown &&
      isToast(shown) &&
      shown.timeout === timeout
    ) {
      timeout += 1;
    }
    update(id, messageToast(message, timeout));
  }

  /**
   * Bring the toasts in line with the list: one for each message whose toast
   * is open.
   * @param {ReadonlyArray<Message>} list
   */
  function showMessages(list) {
    const open = list.filter((message) => message.toast);
    const ids = new Set(open.map(({ id }) => id));
    for (const id of [...shownMessages.keys()]) {
      if (ids.has(id)) continue;
      shownMessages.delete(id);
      remove(id);
    }
    for (const message of open.reverse()) {
      const { id } = message;
      const previous = shownMessages.get(id);
      if (previous === message) continue;
      shownMessages.set(id, message);
      if (previous) updateMessage(message, previous);
      else add({ ...messageToast(message), id });
    }
  }

  /**
   * A toast that goes for any reason closes for its message too.
   * @param {string} id
   */
  function closeMessage(id) {
    if (shownMessages.delete(id)) messages?.closeToast(id);
  }

  /**
   * The props a queued notification passes to ToastNotification.
   * @param {QueuedNotification} entry
   * @param {Set<string>} overflow
   * @param {typeof toastProps} defaults
   */
  function entryProps(entry, overflow, defaults) {
    const {
      id,
      action: _action,
      message: _message,
      placeholder: _placeholder,
      transition: _transition,
      ...props
    } = entry;
    // Marks the toast's element as the entry's, so a toast that is leaving
    // can be told from one that is not (see `entryNodes`).
    return {
      ...defaults,
      ...props,
      "data-queue-entry": id,
      "data-queue-overflow": overflow.has(id) ? "" : undefined,
    };
  }

  /** @param {NotificationData} notification */
  function iconProps({ kind = "error", lowContrast, statusIconDescription }) {
    return {
      kind,
      lowContrast,
      iconDescription: statusIconDescription || statusIconLabel(kind),
    };
  }

  /**
   * The element of each entry, in order. A toast that left the array stays
   * in the page until its exit ends, and is not an entry. A placeholder that
   * waits for that exit renders nothing yet, so its slot is `undefined`.
   * @returns {Array<Element | undefined>}
   */
  function entryNodes() {
    const ids = new Set(notifications.map((entry) => entry.id));
    const rendered = Array.from(queueRef?.children ?? []).filter((node) => {
      const id = node.getAttribute("data-queue-entry");
      return id === null || ids.has(id);
    });
    let next = 0;
    return notifications.map((entry) =>
      entry.placeholder?.held === false ? undefined : rendered[next++],
    );
  }

  /**
   * A toast that animates out keeps its full height there, so a placeholder
   * that holds its space waits for the exit to end, then takes over in the
   * same frame. A placeholder cannot start at full height, or the stack
   * would drop by it while the toast still fills it.
   * @param {string} id
   */
  function releasePlaceholder(id) {
    const index = notifications.findIndex((n) => n.placeholder?.after === id);
    const entry = notifications[index];
    if (entry?.placeholder) {
      notifications[index] = {
        placeholder: { height: entry.placeholder.height, held: true },
      };
      notifications = notifications;
    }
  }

  const motionDefault = getMotionDefault("notification");
  $: queueTransition = transition ?? $motionDefault;

  // A toast that closes under the pointer leaves a placeholder of its
  // height, so it must not shrink as well, or the stack would drop twice.
  // Svelte 3 and 4 call a transition function once per element, so the
  // choice is made in `css`, which every version runs when an exit starts.
  /**
   * @param {Element} node
   * @param {import("../motion/transitions.js").FlyParams} params
   * @param {import("../motion/transitions.js").TransitionOptions} options
   * @returns {import("svelte/transition").TransitionConfig}
   */
  function holdingFly(node, params, options) {
    const config = fly(node, params, options);
    const { css } = config;
    if (!css || !params.collapse) return config;
    const held = fly(node, { ...params, collapse: false }, options).css;
    return {
      ...config,
      css: (t, u) => (hovered && held ? held : css)(t, u),
    };
  }

  /**
   * The `transition` prop of a toast: it flies in from the edge the queue
   * sits on, sideways in the corners and vertically in the centered
   * positions. A `{ fn }` of another transition passes through as is.
   * @param {import("../motion/resolve-transition.js").TransitionProp<import("../motion/transitions.js").FlyParams> | undefined} prop
   * @param {string} position
   * @returns {import("../motion/resolve-transition.js").TransitionProp<import("../motion/transitions.js").FlyParams>}
   */
  function toastTransition(prop, position) {
    if (!prop) return false;
    const { fn, ...params } =
      /** @type {{ fn?: unknown } & import("../motion/transitions.js").FlyParams} */ (
        prop === true ? {} : prop
      );
    if (fn && fn !== fly) return prop;
    const from = isCenterPosition(position)
      ? { x: 0, y: isTopPosition(position) ? -16 : 16 }
      : {
          x: isLeftPosition(position) || position.endsWith("start") ? -32 : 32,
        };
    return {
      fn: isLogicalPosition(position) ? logicalFly : holdingFly,
      ...from,
      collapse: true,
      ...params,
    };
  }

  /** @type {typeof holdingFly} */
  function logicalFly(node, params, options) {
    const isRtl = getComputedStyle(node).direction === "rtl";
    return holdingFly(
      node,
      isRtl ? { ...params, x: -Number(params.x) } : params,
      options,
    );
  }

  /**
   * @param {QueuedNotification} entry
   * @returns {number}
   */
  function arrivalOf(entry) {
    return arrivals.get(entry.id) ?? 0;
  }

  /**
   * Add a notification to the queue.
   * If a notification with the same id already exists, the call is ignored.
   * To change an existing notification in place, use `update`.
   * Returns the notification id (either the provided id or a generated one).
   * @type {(notification: NotificationData) => string}
   */
  export function add(notification) {
    const id = notification.id ?? generateId();

    if (notifications.some((n) => n.id === id)) {
      return id;
    }

    /** @type {QueuedNotification} */
    const newNotification = { ...notification, id };
    arrivals.set(id, arrivalCounter++);

    // The newest toast goes at the screen edge. While the pointer or focus
    // is in the queue, it goes at the other end instead, so the toasts
    // already there stay in place, and none drops out. It is announced now
    // all the same.
    const held = hovered || focused;
    notifications =
      isTopPosition(position) === held
        ? [...notifications, newNotification]
        : [newNotification, ...notifications];

    if (!held) trim();
    settleFocus();

    return id;
  }

  /** @param {QueuedNotification} entry */
  function withDefaults(entry) {
    return { ...toastProps, ...entry };
  }

  /**
   * With `moreText`, nothing drops: the toasts over the limit wait unseen.
   * @param {number} limit
   */
  function fold(limit) {
    const newestFirst = notifications
      .filter(isToast)
      .sort((a, b) => arrivalOf(b) - arrivalOf(a));
    const ranked = [
      ...newestFirst.filter((entry) => persists(withDefaults(entry))),
      ...newestFirst.filter((entry) => !persists(withDefaults(entry))),
    ];
    overflow = new Set(ranked.slice(limit).map(({ id }) => id));
  }

  // Drop the oldest toasts over `maxNotifications`.
  function trim() {
    if (moreText) {
      const limit = Math.max(maxNotifications, 0);
      fold(isPhone ? Math.min(limit, 1) : limit);
      return;
    }
    const oldestFirst = notifications
      .filter(isToast)
      .sort((a, b) => arrivalOf(a) - arrivalOf(b));
    if (oldestFirst.length <= Math.max(maxNotifications, 0)) return;
    while (oldestFirst.length > Math.max(maxNotifications, 0)) {
      const index = dropIndex(oldestFirst.map(withDefaults), false);
      const [dropped] = oldestFirst.splice(index, 1);
      arrivals.delete(dropped.id);
      closeMessage(dropped.id);
      notifications.splice(notifications.indexOf(dropped), 1);
    }
    notifications = notifications;
  }

  // Once the pointer and focus leave, put toasts that arrived during the
  // hold in order and drop the extras.
  function settle() {
    if (hovered || focused || collapsing) return;
    const sign = isTopPosition(position) ? -1 : 1;
    const sorted = notifications
      .filter(isToast)
      .sort((a, b) => sign * (arrivalOf(a) - arrivalOf(b)));
    if (sorted.some((entry, index) => entry !== notifications[index])) {
      notifications = sorted;
    }
    trim();
  }

  // A placeholder at the end away from the screen edge holds nothing in
  // place.
  function pruneFarEnd() {
    const top = isTopPosition(position);
    while (notifications.length > 0) {
      const index = top ? notifications.length - 1 : 0;
      if (isToast(notifications[index])) break;
      notifications.splice(index, 1);
    }
  }

  function collapse() {
    if (notifications.every(isToast)) {
      settle();
      return;
    }
    collapsing = true;
    clearTimeout(collapseTimer);
    // Not `transitionend`, which does not fire under reduced motion.
    collapseTimer = setTimeout(
      () => {
        collapsing = false;
        notifications = notifications.filter(isToast);
        settle();
      },
      durationToken(queueRef, "moderate-01", NOTIFICATION_QUEUE_COLLAPSE_MS),
    );
  }

  /**
   * Update an existing notification by id, merging `patch` into it.
   * The id of the notification cannot be changed.
   * Returns true if the notification was found and updated, false otherwise.
   * @type {(id: string, patch: Partial<NotificationData>) => boolean}
   */
  export function update(id, patch) {
    const index = notifications.findIndex((n) => n.id === id);
    const entry = notifications[index];
    if (!entry || !isToast(entry)) return false;

    notifications[index] = { ...entry, ...patch, id };
    notifications = notifications;
    // An action that comes or goes changes which toasts show.
    if (moreText) settle();
    return true;
  }

  /**
   * Remove a notification by id.
   * Returns true if the notification was found and removed, false otherwise.
   * @type {(id: string) => boolean}
   */
  export function remove(id) {
    const index = notifications.findIndex((n) => n.id === id);
    if (index === -1) return false;

    moveFocusFrom(index);
    arrivals.delete(id);
    closeMessage(id);
    const node = entryNodes()[index];
    if (hovered && node instanceof HTMLElement) {
      // The toasts after it would slide under the pointer, and a second
      // click would close one of them. Keep its space until the pointer
      // leaves. Focus inside it has already moved to the next toast.
      const entry = notifications[index];
      notifications[index] = {
        placeholder: {
          height: node.offsetHeight,
          after: id,
          // Without an exit, nothing else holds the space.
          held: !toastTransition(
            isToast(entry) ? (entry.transition ?? queueTransition) : false,
            position,
          ),
        },
      };
    } else {
      notifications.splice(index, 1);
    }
    pruneFarEnd();
    notifications = notifications;
    if (moreText && (!(hovered || focused) || isAllOverflow())) trim();
    settleFocus();
    return true;
  }

  // Every toast in view is gone, so the pointer or focus holds none.
  function isAllOverflow() {
    return notifications.every(
      (entry) => !isToast(entry) || overflow.has(entry.id),
    );
  }

  /**
   * Clear all notifications.
   * @returns {void}
   */
  export function clear() {
    clearTimeout(collapseTimer);
    collapsing = false;
    arrivals.clear();
    for (const id of [...shownMessages.keys()]) closeMessage(id);
    overflow = new Set();
    notifications = [];
  }

  /**
   * When the toast at `index` holds focus, move it to the next toast in
   * visual order, else the previous one, else back to where F6 took it
   * from. The toast's own focus return then finds focus taken and stays
   * put, so the user keeps their place in the queue.
   * @param {number} index
   */
  function moveFocusFrom(index) {
    if (!queueRef) return;
    // A slot per entry, so `index` also counts placeholders, which never take
    // focus.
    const nodes = entryNodes();
    const current = nodes[index];
    if (!current?.contains(document.activeElement)) return;

    const nearest = [
      ...nodes.slice(index + 1),
      ...nodes.slice(0, index).reverse(),
    ];
    for (const toast of nearest) {
      if (!toast?.classList.contains("bx--toast-notification")) continue;
      if (toast.hasAttribute("data-queue-overflow")) continue;
      if (toast instanceof HTMLElement) focusActionableNotification(toast);
      if (!current.contains(document.activeElement)) return;
    }

    returnFocus(prevFocus, current);
    prevFocus = null;
  }

  // Firefox and Safari fire no `focusout` when they remove the focused toast.
  function settleFocus() {
    if (!focused) return;
    tick().then(() => {
      focused = !!queueRef?.contains(document.activeElement);
      settle();
    });
  }

  /**
   * @param {string} id
   * @param {NotificationAction} action
   * @param {MouseEvent} event
   */
  function handleAction(id, action, event) {
    action.onClick?.(event);
    if (shownMessages.has(id)) messages?.markRead(id);
    if (!event.defaultPrevented) remove(id);
  }

  /**
   * F6 and Shift+F6 move focus into the queue and back, as with React
   * Aria's toast region, so a toast's action is reachable without
   * stealing focus when it opens.
   * @param {KeyboardEvent} event
   */
  function handleWindowKeydown(event) {
    if (event.key !== "F6" || event.defaultPrevented) return;
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (!queueRef || $waiting) return;

    const active = document.activeElement;

    if (queueRef.contains(active)) {
      if (!prevFocus?.isConnected) return;
      event.preventDefault();
      prevFocus.focus();
      prevFocus = null;
      return;
    }

    // The newest toast first. During a hold it may not be at the edge.
    const newestFirst = notifications
      .flatMap((entry, index) =>
        isToast(entry) && !overflow.has(entry.id)
          ? [{ index, arrival: arrivalOf(entry) }]
          : [],
      )
      .sort((a, b) => b.arrival - a.arrival);

    for (const { index } of newestFirst) {
      const toast = entryNodes()[index];
      if (!(toast instanceof HTMLElement)) continue;
      focusActionableNotification(toast);
      if (queueRef.contains(document.activeElement)) {
        event.preventDefault();
        prevFocus =
          active instanceof HTMLElement && active !== document.body
            ? active
            : null;
        return;
      }
    }
  }
</script>

{#if $$slots.default}
  <NotificationQueueContent><slot /></NotificationQueueContent>
{/if}
<svelte:window on:keydown={handleWindowKeydown} />

{#if notifications.length > 0}
  <div
    bind:this={queueRef}
    role="region"
    aria-label={labelText}
    {...$$restProps}
    class:bx--notification-queue={true}
    class:bx--notification-queue--top-left={position === "top-left"}
    class:bx--notification-queue--top-center={position === "top-center"}
    class:bx--notification-queue--top-right={position === "top-right"}
    class:bx--notification-queue--bottom-left={position === "bottom-left"}
    class:bx--notification-queue--bottom-center={position === "bottom-center"}
    class:bx--notification-queue--bottom-right={position === "bottom-right"}
    class:bx--notification-queue--logical={isLogicalPosition(position)}
    style:position="fixed"
    style:display={$waiting ? "none" : undefined}
    style:left={isLeftPosition(position)
      ? offsetLeft
      : isCenterPosition(position)
        ? CENTER
        : undefined}
    style:right={isRightPosition(position) ? offsetRight : undefined}
    style:inset-inline-start={position.endsWith("start")
      ? logicalOffset(offsetLeft)
      : undefined}
    style:inset-inline-end={position.endsWith("end")
      ? logicalOffset(offsetRight)
      : undefined}
    style:top={isTopPosition(position) ? offsetTop : undefined}
    style:bottom={isTopPosition(position) ? undefined : offsetBottom}
    style:transform={isCenterPosition(position)
      ? "translateX(-50%)"
      : undefined}
    style:z-index={zIndex}
    style:--ccs-notification-queue-offsets="{length(offsetLeft)} + {length(
      offsetRight,
    )}"
    on:pointerenter={(event) => {
      // Touch has no hover. A tap would leave the queue paused.
      if (event.pointerType === "touch") return;
      hovered = true;
      // Back in before the space collapsed: the transition reverses.
      clearTimeout(collapseTimer);
      collapsing = false;
    }}
    on:pointerleave={() => {
      hovered = false;
      collapse();
    }}
    on:focusin={() => {
      focused = true;
    }}
    on:focusout={(event) => {
      // Focus moving from one toast to another stays inside.
      const next = event.relatedTarget;
      focused = next instanceof Node && event.currentTarget.contains(next);
      settle();
    }}
  >
    {#if overflow.size > 0 && !isTopPosition(position)}
      <NotificationQueueMore {...more} />
    {/if}
    <!-- `id` keys the queue; spreading it would set duplicate DOM ids across queues. -->
    {#each notifications as entry (entry.placeholder ?? entry.id)}
      {#if entry.placeholder}
        <!-- Until the toast it replaces has left, that toast holds the space. -->
        {#if entry.placeholder.held}
          <div
            aria-hidden="true"
            class:bx--notification-queue__placeholder={true}
            style:block-size="{collapsing ? 0 : entry.placeholder.height}px"
          ></div>
        {/if}
      {:else}
        {@const id = entry.id}
        {@const action = entry.action}
        {@const progress = entry.message?.progress}
        {@const timeout = resolveTimeout({ ...toastProps, ...entry })}
        {@const icon = iconProps({ ...toastProps, ...entry })}
        {@const motion = toastTransition(
          entry.transition ?? queueTransition,
          position,
        )}
        {#if action}
          <ToastNotification
            {...entryProps(entry, overflow, toastProps)}
            {timeout}
            transition={motion}
            on:close={() => remove(id)}
            on:outroend={() => releasePlaceholder(id)}
          >
            <NotificationQueueIcon
              slot="icon"
              {...icon}
              loading={!!progress && progress.value === undefined}
            />
            {#if progress}
              <NotificationQueueProgress {progress} title={entry.title} />
            {/if}
            <svelte:fragment slot="actions">
              <NotificationActionButton
                href={action.href}
                on:click={(event) => handleAction(id, action, event)}
              >
                {action.label}
              </NotificationActionButton>
            </svelte:fragment>
          </ToastNotification>
        {:else}
          <ToastNotification
            {...entryProps(entry, overflow, toastProps)}
            {timeout}
            transition={motion}
            on:close={() => remove(id)}
            on:outroend={() => releasePlaceholder(id)}
          >
            <NotificationQueueIcon
              slot="icon"
              {...icon}
              loading={!!progress && progress.value === undefined}
            />
            {#if progress}
              <NotificationQueueProgress {progress} title={entry.title} />
            {/if}
          </ToastNotification>
        {/if}
      {/if}
    {/each}
    {#if overflow.size > 0 && isTopPosition(position)}
      <NotificationQueueMore {...more} />
    {/if}
  </div>
{/if}
