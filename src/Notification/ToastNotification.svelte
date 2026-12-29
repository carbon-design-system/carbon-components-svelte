<script>
  /**
   * @restProps {div}
   * @slot {{}} icon - Replaces the status icon.
   * @event close - Dispatched when the user or the timeout closes the notification. Cancelable: call `preventDefault()` to keep it open.
   * @property {boolean} timeout
   * @property {"close-button" | "escape-key" | "timeout"} trigger
   */

  /**
   * @event {CustomEvent<null>} introstart
   * @event {CustomEvent<null>} introend
   * @event {CustomEvent<null>} outrostart
   * @event {CustomEvent<null>} outroend
   */

  /**
   * Specify the kind of notification.
   * @type {"error" | "info" | "info-square" | "success" | "warning" | "warning-alt"}
   */
  export let kind = "error";

  /** Set to `true` to use the low contrast variant */
  export let lowContrast = false;

  /**
   * Set the timeout duration (ms) to hide the notification after opening it.
   * Ignored when the notification is `actionable` or has an `actions` slot.
   */
  export let timeout = 0;

  /** Set to `true` to pause the auto-dismiss timeout while the pointer is over the notification or while focus is inside it. */
  export let pauseOnHover = false;

  /**
   * Specify the ARIA `role` for the notification container.
   * `actionable` overrides it with `alertdialog`. A notification that opens
   * after the page did has no `log` or `status` role, since a region that
   * was there before announces it.
   * @type {"alert" | "log" | "status"}
   */
  export let role = "status";

  /**
   * Set to `true` when the notification holds an action that users must
   * reach, such as an undo or a retry. The notification becomes an
   * `alertdialog` named by its title, moves focus to its first action
   * (or the close button) when it opens, keeps Tab inside, and closes
   * on Escape.
   */
  export let actionable = false;

  /**
   * Set to `false` to keep focus where it is when an actionable
   * notification opens. Has no effect unless `actionable` is `true`.
   */
  export let focusOnOpen = true;

  /**
   * Set to `false` to keep the notification open on Escape. Escape closes
   * a notification with a close button, or an actionable one without it.
   * With `hideCloseButton` also set, Tab can leave an actionable
   * notification.
   */
  export let closeOnEscape = true;

  /** Specify the title text */
  export let title = "";

  /** Specify the subtitle text */
  export let subtitle = "";

  /** Specify the caption text */
  export let caption = "";

  /** Specify the ARIA label for the close button */
  export let closeButtonDescription = "Close notification";

  /**
   * Specify the label of the status icon for screen readers.
   * Defaults to the kind, such as "Warning".
   * @type {string | undefined}
   */
  export let statusIconDescription = undefined;

  /** Set to `true` to hide the close button */
  export let hideCloseButton = false;

  /**
   * Set to `true` for the notification to span
   * the full width of its containing element.
   */
  export let fullWidth = false;

  /**
   * Set to `true` to show the notification, `false` to hide it.
   * @bindable writable
   */
  export let open = true;

  /**
   * Set an id for the top-level element. The title and subtitle ids derive
   * from it as `{id}-title` and `{id}-subtitle`, so the server and the
   * browser render the same ids.
   * @type {string | undefined}
   */
  export let id = undefined;

  /**
   * Animate the notification as it opens and closes, and when a parent's
   * `{#if}` adds or removes it. Set to `true` for Carbon's fly, which
   * moves the toast in from 32px to the right while it fades and shrinks
   * its height so notifications around it close the gap (`moderate02`),
   * to fly params (e.g., `{ x: -32 }`) to customize it, or to `{ fn }` to
   * use another transition. The notification does not animate by default.
   * When `undefined`, the nearest `Motion` sets it through the
   * `notification` role.
   * @type {import("../motion/resolve-transition.js").TransitionProp<import("../motion/transitions.js").FlyParams>}
   */
  export let transition = undefined;

  import {
    createEventDispatcher,
    getContext,
    onMount,
    setContext,
  } from "svelte";
  import { writable } from "svelte/store";
  import { getMotionDefault } from "../motion/context.js";
  import { resolveTransition } from "../motion/resolve-transition.js";
  import { fly } from "../motion/transitions.js";
  import { announceNotification } from "../utils/announce-notification.js";
  import { getAnnouncer } from "../utils/announcer.js";
  import { splitAriaNaming } from "../utils/aria-naming.js";
  import { createDismissibleNotification } from "../utils/dismissible-notification.js";
  import { joinDescribedBy } from "../utils/field-status.js";
  import { useId } from "../utils/id-scope.js";
  import NotificationIcon from "./NotificationIcon.svelte";
  import ToastNotificationContent from "./ToastNotificationContent.svelte";
  import { statusIconLabel } from "./status-icon-label.js";

  const dispatch = createEventDispatcher();
  /** @type {{ fn: typeof fly; params: import("../motion/transitions.js").FlyParams }} */
  const flyPreset = { fn: fly, params: { x: 32, collapse: true } };
  const fallbackId = useId("toast-notification");
  $: titleId = `${id ?? fallbackId}-title`;
  $: subtitleId = `${id ?? fallbackId}-subtitle`;

  /** @type {null | HTMLDivElement} */
  let notificationRef = null;

  /** @type {import("svelte/store").Writable<string | undefined>} */
  const describedBy = writable(undefined);

  setContext("carbon:NotificationAction", { describedBy, toast: true });

  // A `NotificationQueue` holds every toast's timer while the pointer or
  // focus is inside the queue.
  const queue = getContext("carbon:NotificationQueue");
  const queuePaused = queue?.paused;
  const queueWaiting = queue?.waiting;

  const {
    close,
    sync,
    syncFocusOnOpen,
    handleKeydown,
    handleMouseenter,
    handleMouseleave,
    handleFocusIn,
    handleFocusOut,
    setPaused,
    dispose,
  } = createDismissibleNotification({
    dispatch,
    getPauseOnHover: () => pauseOnHover,
    setOpen: (value) => {
      open = value;
    },
    getRef: () => notificationRef,
  });

  const motionDefault = getMotionDefault("notification");

  $: ({
    fn: transitionFn,
    params: transitionParams,
    animated,
  } = resolveTransition(transition ?? $motionDefault, flyPreset));

  // A queue has already decided whether one with an action times out.
  $: sync(open, timeout, !queue && (actionable || !!$$slots.actions));
  // One that the queue has no room for waits unseen.
  $: inOverflow = $$restProps["data-queue-overflow"] !== undefined;
  $: setPaused(Boolean($queuePaused) || inOverflow);
  $: syncFocusOnOpen(
    open && !$queueWaiting && !inOverflow,
    actionable && focusOnOpen,
  );

  $: hasTitle = !!(title || $$slots.titleChildren);
  $: hasSubtitle = !!(subtitle || $$slots.subtitleChildren);
  $: ({ ariaLabel, ariaLabelledBy, ariaDescribedBy, rest } =
    splitAriaNaming($$restProps));
  // As in Carbon React, the title names the dialog, or the subtitle when
  // there is no title. aria-labelledby beats aria-label, so a consumer
  // aria-label drops the built-in id.
  $: labelId = hasTitle ? titleId : hasSubtitle ? subtitleId : undefined;
  $: builtInLabelledBy = actionable && !ariaLabel ? labelId : undefined;
  $: builtInDescribedBy =
    actionable && hasTitle && hasSubtitle ? subtitleId : undefined;
  // The title describes an action, as in a Callout. An actionable
  // notification is a dialog named by its title, so the action skips it.
  $: describedBy.set(hasTitle && !actionable ? titleId : undefined);

  // One that is open from the start is part of the page, and keeps its live
  // role. One that opens later is announced through the shared region. An
  // alert is heard either way, and a dialog when it takes focus.
  let appeared = !!queue;
  let wasOpen = open;
  $: if (open !== wasOpen) {
    wasOpen = open;
    appeared = true;
  }
  $: announced = appeared && (actionable ? !focusOnOpen : role !== "alert");
  // A name needs a role to belong to.
  $: silentRole = ariaLabel || ariaLabelledBy ? "group" : undefined;
  $: liveRole = announced ? silentRole : role;

  onMount(() => {
    // The region has to be there before the first message.
    const release = open ? undefined : getAnnouncer().acquire();
    return () => {
      release?.();
      dispose();
    };
  });
</script>

{#if open}
  {#if animated}
    <!-- An actionable notification takes focus itself when it holds no button. -->
    <!-- svelte-ignore a11y-no-noninteractive-tabindex -->
    <div
      bind:this={notificationRef}
      use:announceNotification={announced && !$queueWaiting}
      role={actionable ? "alertdialog" : liveRole}
      tabindex={actionable ? -1 : undefined}
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledBy ?? builtInLabelledBy}
      aria-describedby={joinDescribedBy(builtInDescribedBy, ariaDescribedBy)}
      class:bx--toast-notification={true}
      class:bx--toast-notification--low-contrast={lowContrast}
      class:bx--toast-notification--high-contrast={!lowContrast}
      class:bx--toast-notification--error={kind === "error"}
      class:bx--toast-notification--low-contrast-error={lowContrast &&
        kind === "error"}
      class:bx--toast-notification--info={kind === "info"}
      class:bx--toast-notification--low-contrast-info={lowContrast &&
        kind === "info"}
      class:bx--toast-notification--info-square={kind === "info-square"}
      class:bx--toast-notification--low-contrast-info-square={lowContrast &&
        kind === "info-square"}
      class:bx--toast-notification--success={kind === "success"}
      class:bx--toast-notification--low-contrast-success={lowContrast &&
        kind === "success"}
      class:bx--toast-notification--warning={kind === "warning"}
      class:bx--toast-notification--low-contrast-warning={lowContrast &&
        kind === "warning"}
      class:bx--toast-notification--warning-alt={kind === "warning-alt"}
      class:bx--toast-notification--low-contrast-warning-alt={lowContrast &&
        kind === "warning-alt"}
      style:width={fullWidth ? "100%" : undefined}
      {id}
      {...rest}
      transition:transitionFn|global={transitionParams}
      on:introstart
      on:introend
      on:outrostart
      on:outroend
      on:click
      on:mouseover
      on:mouseenter
      on:mouseenter={handleMouseenter}
      on:mouseleave
      on:mouseleave={handleMouseleave}
      on:focusin={handleFocusIn}
      on:focusout={handleFocusOut}
      on:keydown={(event) => {
        handleKeydown(event, { actionable, closeOnEscape, hideCloseButton });
      }}
    >
      <ToastNotificationContent
        {kind}
        {lowContrast}
        statusIconDescription={statusIconDescription || statusIconLabel(kind)}
        {hasTitle}
        {hasSubtitle}
        hasCaption={!!(caption || $$slots.captionChildren)}
        hasActions={!!$$slots.actions}
        {titleId}
        subtitleId={actionable ? subtitleId : undefined}
        {hideCloseButton}
        {closeButtonDescription}
        on:close={() => close()}
      >
        <slot name="icon" slot="icon">
          <NotificationIcon
            {kind}
            {lowContrast}
            iconDescription={statusIconDescription || statusIconLabel(kind)}
          />
        </slot>
        <slot name="titleChildren" slot="titleChildren">{title}</slot>
        <slot name="subtitleChildren" slot="subtitleChildren">{subtitle}</slot>
        <slot name="captionChildren" slot="captionChildren">{caption}</slot>
        <slot />
        <slot name="actions" slot="actions" />
      </ToastNotificationContent>
    </div>
  {:else}
    <!-- An actionable notification takes focus itself when it holds no button. -->
    <!-- svelte-ignore a11y-no-noninteractive-tabindex -->
    <div
      bind:this={notificationRef}
      use:announceNotification={announced && !$queueWaiting}
      role={actionable ? "alertdialog" : liveRole}
      tabindex={actionable ? -1 : undefined}
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledBy ?? builtInLabelledBy}
      aria-describedby={joinDescribedBy(builtInDescribedBy, ariaDescribedBy)}
      class:bx--toast-notification={true}
      class:bx--toast-notification--low-contrast={lowContrast}
      class:bx--toast-notification--high-contrast={!lowContrast}
      class:bx--toast-notification--error={kind === "error"}
      class:bx--toast-notification--low-contrast-error={lowContrast &&
        kind === "error"}
      class:bx--toast-notification--info={kind === "info"}
      class:bx--toast-notification--low-contrast-info={lowContrast &&
        kind === "info"}
      class:bx--toast-notification--info-square={kind === "info-square"}
      class:bx--toast-notification--low-contrast-info-square={lowContrast &&
        kind === "info-square"}
      class:bx--toast-notification--success={kind === "success"}
      class:bx--toast-notification--low-contrast-success={lowContrast &&
        kind === "success"}
      class:bx--toast-notification--warning={kind === "warning"}
      class:bx--toast-notification--low-contrast-warning={lowContrast &&
        kind === "warning"}
      class:bx--toast-notification--warning-alt={kind === "warning-alt"}
      class:bx--toast-notification--low-contrast-warning-alt={lowContrast &&
        kind === "warning-alt"}
      style:width={fullWidth ? "100%" : undefined}
      {id}
      {...rest}
      on:click
      on:mouseover
      on:mouseenter
      on:mouseenter={handleMouseenter}
      on:mouseleave
      on:mouseleave={handleMouseleave}
      on:focusin={handleFocusIn}
      on:focusout={handleFocusOut}
      on:keydown={(event) => {
        handleKeydown(event, { actionable, closeOnEscape, hideCloseButton });
      }}
    >
      <ToastNotificationContent
        {kind}
        {lowContrast}
        statusIconDescription={statusIconDescription || statusIconLabel(kind)}
        {hasTitle}
        {hasSubtitle}
        hasCaption={!!(caption || $$slots.captionChildren)}
        hasActions={!!$$slots.actions}
        {titleId}
        subtitleId={actionable ? subtitleId : undefined}
        {hideCloseButton}
        {closeButtonDescription}
        on:close={() => close()}
      >
        <slot name="icon" slot="icon">
          <NotificationIcon
            {kind}
            {lowContrast}
            iconDescription={statusIconDescription || statusIconLabel(kind)}
          />
        </slot>
        <slot name="titleChildren" slot="titleChildren">{title}</slot>
        <slot name="subtitleChildren" slot="subtitleChildren">{subtitle}</slot>
        <slot name="captionChildren" slot="captionChildren">{caption}</slot>
        <slot />
        <slot name="actions" slot="actions" />
      </ToastNotificationContent>
    </div>
  {/if}
{/if}
