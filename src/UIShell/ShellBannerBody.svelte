<script>
  // Internal: what one banner of `ShellBanner` shows. Not part of the public
  // API, so there is no `index.js` export.

  /** @type {"error" | "info" | "info-square" | "success" | "warning" | "warning-alt"} */
  export let kind;

  export let title = "";
  export let subtitle = "";

  /** The parent always passes its slots on, so it says which have content. */
  export let titled = false;
  export let subtitled = false;

  /** @type {string} */
  export let titleId;

  export let thin = false;
  export let lowContrast = true;
  export let aboveHeader = false;

  /** @type {string | undefined} */
  export let statusIconDescription = undefined;

  export let dismissible = false;
  export let closeButtonDescription = "";

  /** Names the banner that the close button closes, when there are more. */
  export let describeClose = false;

  /** @type {(event: MouseEvent) => void} */
  export let onClose;

  import { setContext } from "svelte";
  import { writable } from "svelte/store";
  import NotificationButton from "../Notification/NotificationButton.svelte";
  import NotificationIcon from "../Notification/NotificationIcon.svelte";
  import { statusIconLabel } from "../Notification/status-icon-label.js";

  /** @type {import("svelte/store").Writable<string | undefined>} */
  const describedBy = writable(undefined);

  setContext("carbon:NotificationAction", { describedBy, toast: false });

  $: describedBy.set(titled ? titleId : undefined);
</script>

<div class:bx--shell-banner__body={true}>
  <div class:bx--shell-banner__details={true}>
    <!-- A thin banner shows the icon in its tab too, so the kind does
    not rest on the strip's color alone. -->
    <NotificationIcon
      notificationType="inline"
      {kind}
      {lowContrast}
      iconDescription={statusIconDescription || statusIconLabel(kind)}
    />
    <!-- The action follows the text in one wrapping row, so in a narrow
    banner it moves under the text instead of squeezing it. -->
    <div class:bx--shell-banner__content={true}>
      <div class:bx--shell-banner__text={true}>
        {#if titled}
          <p
            id={titleId}
            class:bx--shell-banner__title={true}
            title={aboveHeader && title ? title : undefined}
          >
            <slot name="title">{title}</slot>
          </p>
        {/if}
        {#if !thin}
          {#if subtitled}
            <div
              class:bx--shell-banner__subtitle={true}
              title={aboveHeader && subtitle ? subtitle : undefined}
            >
              <slot name="subtitle">{subtitle}</slot>
            </div>
          {/if}
          <slot />
        {/if}
      </div>
      {#if !thin}
        <slot name="actions" />
      {/if}
    </div>
  </div>
  {#if dismissible}
    <NotificationButton
      notificationType="inline"
      {lowContrast}
      iconDescription={closeButtonDescription}
      aria-describedby={describeClose && titled ? titleId : undefined}
      on:click={onClose}
    />
  {/if}
</div>
