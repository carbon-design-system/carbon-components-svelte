<script>
  /** Internal. One message of a `NotificationsPanel`. */

  /** @type {import("../Notification/messages.js").Message} */
  export let message;

  /** @type {string} */
  export let id;

  /** @type {string} */
  export let time;

  /** @type {"ltr" | "rtl"} */
  export let timeDirection;

  /** @type {string} */
  export let resolvedText;

  /**
   * @type {{
   *   unread: string,
   *   options: string,
   *   markRead: string,
   *   markUnread: string,
   *   settings: string,
   *   remove: string,
   *   showItems: (count: number) => string,
   *   hideItems: string,
   * }}
   */
  export let texts;

  import { createEventDispatcher } from "svelte";
  import Button from "../Button/Button.svelte";
  import Loading from "../Loading/Loading.svelte";
  import NotificationIcon from "../Notification/NotificationIcon.svelte";
  import { statusIconLabel } from "../Notification/status-icon-label.js";
  import OverflowMenu from "../OverflowMenu/OverflowMenu.svelte";
  import OverflowMenuItem from "../OverflowMenu/OverflowMenuItem.svelte";
  import ProgressBar from "../ProgressBar/ProgressBar.svelte";
  import BuiltinChevronDown from "../icons/ChevronDown.svelte";
  import BuiltinInProgress from "../icons/InProgress.svelte";
  import { getIconContext } from "../utils/icon-context.js";
  import { isNew } from "./group-messages.js";

  const { ChevronDown = BuiltinChevronDown, InProgress = BuiltinInProgress } =
    getIconContext();
  const dispatch = createEventDispatcher();

  let expanded = false;

  $: ({ title, subtitle, source, items, progress, action } = message);
  $: unread = isNew(message);
  $: running = !!progress && message.kind === "info";
  $: tag = message.href ? "a" : "button";
  $: target = message.href ? { href: message.href } : { type: "button" };
</script>

<div
  class:bx--notifications-panel__icon={true}
  class:bx--notifications-panel__icon--running={running}
>
  {#if running && progress?.value === undefined}
    <Loading small decorative withOverlay={false} />
  {:else if running}
    <InProgress size={16} />
  {:else}
    <NotificationIcon
      kind={message.kind}
      notificationType="inline"
      lowContrast
      iconDescription={message.statusIconDescription ||
        statusIconLabel(message.kind)}
    />
  {/if}
</div>
<div class:bx--notifications-panel__content={true}>
  <svelte:element
    this={tag}
    {...target}
    aria-describedby="{id}-details"
    class:bx--notifications-panel__main={true}
    class:bx--notifications-panel__main--unread={unread}
    on:click={(/** @type {Event} */ event) => dispatch("open", { event })}
  >
    {#if unread}
      <span class:bx--visually-hidden={true}>{texts.unread}</span>
    {/if}
    <bdi>{title}</bdi>
  </svelte:element>
  <div id="{id}-details">
    {#if subtitle}
      <div dir="auto" class:bx--notifications-panel__subtitle={true}>
        {subtitle}
      </div>
    {/if}
    {#if progress?.value !== undefined}
      <ProgressBar
        size="sm"
        hideLabel
        labelText={title}
        value={progress.value}
        max={progress.max}
        helperText={progress.text}
      />
    {:else if progress?.text}
      <div class:bx--progress-bar__helper-text={true}>{progress.text}</div>
    {/if}
    <div class:bx--notifications-panel__caption={true}>
      {#if message.resolved}
        <bdi>{resolvedText}</bdi>
      {:else if source}
        <bdi>{source}</bdi>
      {/if}
      <time
        datetime={new Date(message.timestamp).toISOString()}
        dir={timeDirection}
      >
        {time}
      </time>
    </div>
  </div>
  {#if items.length > 1}
    <button
      type="button"
      aria-expanded={expanded}
      aria-controls={expanded ? `${id}-items` : undefined}
      class:bx--notifications-panel__more={true}
      on:click={() => {
        expanded = !expanded;
      }}
    >
      {expanded ? texts.hideItems : texts.showItems(items.length)}
      <ChevronDown />
    </button>
    {#if expanded}
      <ul id="{id}-items" class:bx--notifications-panel__items={true}>
        {#each items as item (item)}
          <li><bdi>{item}</bdi></li>
        {/each}
      </ul>
    {/if}
  {/if}
  {#if action}
    <div class:bx--notifications-panel__action={true}>
      <Button
        kind="tertiary"
        size="small"
        href={action.href}
        on:click={(event) => dispatch("action", { event })}
      >
        {action.label}
      </Button>
    </div>
  {/if}
</div>
{#if unread}
  <span aria-hidden="true" class:bx--notifications-panel__dot={true}></span>
{/if}
<div class:bx--notifications-panel__options={true}>
  <OverflowMenu
    size="sm"
    flipped
    iconDescription="{texts.options}: {title}"
    tooltipPosition="left"
  >
    <OverflowMenuItem
      text={message.read ? texts.markUnread : texts.markRead}
      on:click={() => dispatch("read")}
    />
    {#if texts.settings}
      <OverflowMenuItem
        text={texts.settings}
        on:click={() => dispatch("settings")}
      />
    {/if}
    <OverflowMenuItem text={texts.remove} on:click={() => dispatch("remove")} />
  </OverflowMenu>
</div>
