// @ts-check

/**
 * Default hover/focus delay before a tooltip opens. Icon and button
 * tooltips skip it when another tooltip in the group is already open
 * (warm handoff).
 */
export const TOOLTIP_ENTER_DELAY_MS = 100;

/**
 * Default delay before a `Tooltip` or `TooltipDefinition` closes, so the
 * pointer can move onto it (Carbon v11 `Tooltip`).
 */
export const TOOLTIP_LEAVE_DELAY_MS = 300;

/**
 * Default delay before an icon tooltip closes, so the pointer can move
 * onto it (WCAG 1.4.13, Carbon v11 `IconButton`).
 */
export const TOOLTIP_ICON_LEAVE_DELAY_MS = 100;

/**
 * Default window after a tooltip closes during which the next tooltip in
 * the same group still opens without the enter delay or fade.
 */
export const TOOLTIP_SKIP_DELAY_MS = 300;

/** Hover-intent delay to open or close a submenu (Carbon moderate-01). */
export const SUBMENU_HOVER_DELAY_MS = 150;

/**
 * Interval to re-check a pointer that left a submenu's item while moving
 * toward the submenu. Each check holds the close for one more interval
 * while the pointer keeps aiming at it, so a pointer still for this long
 * has paused and the close goes ahead.
 */
export const SUBMENU_AIM_PAUSE_MS = 100;

/**
 * Default hover delay before a resize separator (`Splitter`) highlights and
 * shows the resize cursor (Carbon moderate-01).
 */
export const SEPARATOR_HOVER_DELAY_MS = 150;

/** Idle time before a type-ahead search buffer resets. */
export const TYPEAHEAD_RESET_MS = 500;

/**
 * Default time `loading` stays `true` before a loading indicator shows, so
 * fast work shows none.
 */
export const LOADING_DELAY_MS = 300;

/**
 * Default minimum time a loading indicator stays once shown, so it does not
 * flash.
 */
export const LOADING_MIN_DURATION_MS = 500;

/**
 * How long `DataTable` loads before a screen reader hears about it, so only
 * a wait that could seem stuck interrupts.
 */
export const LOADING_ANNOUNCE_DELAY_MS = 1000;

/**
 * How long `NotificationQueue` waits before it removes the empty space a
 * closed toast held under the pointer. It matches the collapse transition
 * (Carbon moderate-01), and the space is already zero under reduced motion.
 */
export const NOTIFICATION_QUEUE_COLLAPSE_MS = 150;

/**
 * How long a stepper button is held before it starts to repeat, so a click
 * steps once.
 */
export const STEPPER_REPEAT_DELAY_MS = 400;

/** Time between steps while a stepper button stays held (Chromium spin button). */
export const STEPPER_REPEAT_INTERVAL_MS = 50;

/**
 * How long a copy confirmation takes to fade out (Carbon fast-02). The
 * feedback closes after this if `animationend` never fires, as when the
 * element is hidden or its animation is off.
 */
export const COPY_FEEDBACK_FADE_MS = 110;

/**
 * Typing pause before `Search` announces `resultsDescription`, when it has
 * no `debounce` of its own, so a screen reader does not interrupt each
 * keystroke with a new count.
 */
export const RESULTS_ANNOUNCE_DELAY_MS = 500;

/**
 * How long a live region is in the page before `announce()` writes to it. A
 * screen reader reports a change only in a region it has already seen, so a
 * message written as its region is made is often lost.
 */
export const ANNOUNCER_READY_DELAY_MS = 150;

/**
 * How long an announced message stays in its live region. The message is
 * removed afterward, so the region does not fill up and a screen reader
 * that browses the page does not find old messages.
 */
export const ANNOUNCER_CLEAR_AFTER_MS = 7000;

/**
 * How long `Dialog` stays open while its exit motion runs, so it leaves
 * with the same fade and slide it entered with. It matches the transition
 * (Carbon moderate-02), and the dialog closes at once under reduced motion.
 */
export const DIALOG_CLOSE_MS = 240;

/**
 * Default hover time before a `HoverCard` opens. Longer than a tooltip's
 * delay: the card is heavier, and a pointer crossing a list of triggers
 * should open none of them.
 */
export const HOVER_CARD_OPEN_DELAY_MS = 500;

/**
 * Default time a `HoverCard` stays open after the pointer or focus leaves,
 * so the pointer can cross the gap to the card (WCAG 1.4.13).
 */
export const HOVER_CARD_CLOSE_DELAY_MS = 300;

/**
 * Time keyboard focus rests on a `HoverCard` trigger before the card opens,
 * so tabbing through a list of triggers opens none of them.
 */
export const HOVER_CARD_FOCUS_DELAY_MS = 150;

/**
 * Pause after the last change before `SelectionBar` announces its count, so
 * a run of quick checks or a select all says the final count once.
 */
export const SELECTION_ANNOUNCE_DELAY_MS = 500;

/**
 * Shortest time between two refreshes of the live `RelativeTime` texts on a
 * page. Texts that change within it of each other update together, so a
 * thousand of them counting seconds at different offsets refresh ten times
 * a second, not a thousand.
 */
export const RELATIVE_TIME_REFRESH_GAP_MS = 100;

/**
 * Time to wait for more arrivals before a live region announces them, so a
 * burst reads as one count ("3 new notifications") and not one per item.
 */
export const ANNOUNCE_BATCH_MS = 300;

/**
 * Longest wait before the live `RelativeTime` texts check the clock again,
 * even when none can change sooner. Timers run on a clock that can stop
 * while the computer sleeps, so the texts are never more than this late
 * after it wakes. It also keeps the wait below `setTimeout`'s 2^31 - 1 ms
 * limit, past which a timer fires at once.
 */
export const RELATIVE_TIME_MAX_WAIT_MS = 60 * 60 * 1000;

/**
 * Time the pointer rests at the top or inline-start edge of the window, in
 * the focus mode of `Header`, before the hidden shell slides back over the
 * page. A pointer that passes the edge on its way to the browser's tabs or
 * scrollbar shows nothing.
 */
export const SHELL_PEEK_ENTER_DELAY_MS = 200;

/**
 * Time that shell stays after the pointer leaves it, so a pointer that
 * overshoots a header action keeps it.
 */
export const SHELL_PEEK_LEAVE_DELAY_MS = 300;
