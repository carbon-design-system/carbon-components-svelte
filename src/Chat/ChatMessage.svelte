<script>
  /**
   * @restProps {li}
   * @slot {{}} - The message content.
   * @slot {{}} avatar - Shown beside messages from others, such as a UserAvatar of size "sm". A plain message has none.
   * @slot {{}} decorator - Beside the name of a plain message, such as an AILabel of size "2xs".
   * @event {null} retry
   * @slot {{}} meta - Under the message, such as the time, or beside the name of a plain message. Show it on the last message of a group.
   * @slot {{}} actions - Beside the message, such as a reply button, or under it when there is no room.
   * @slot {{}} attachments - Under the message, outside its bubble, such as an image, a file, a link card or a code block.
   * @slot {{}} footer - A row under the message that is always visible, such as an ActionBar to copy or rate an answer.
   */

  /**
   * Specify who sent the message: `"me"` aligns it to the end with the
   * accent color, `"them"` to the start with the avatar.
   * @type {"me" | "them"}
   */
  export let from = "them";

  /**
   * Specify how the message looks. `"plain"` has no bubble and takes the
   * full width of the log, for an assistant whose answers have headings,
   * tables and code. People keep the bubble.
   * @type {"bubble" | "plain"}
   */
  export let variant = "bubble";

  /**
   * Specify who sent the message, such as "Sam", or "You" for your own.
   * Screen readers announce it before the message, since alignment alone
   * doesn't say who is speaking.
   */
  export let author = "";

  /**
   * Set to `true` to also show `author` above the first message of a
   * group, as in a group chat.
   */
  export let showAuthor = false;

  /**
   * Set to `true` when the previous message has the same author, to group
   * them: the avatar is left out and the gap is smaller.
   */
  export let continued = false;

  /**
   * Set to `true` while the message is still arriving, such as a reply
   * streamed word by word. Screen readers don't read the text as it grows:
   * they hear `streamStartedDescription` when it starts and
   * `streamCompleteDescription` when it ends, and reach the text by moving
   * to the message.
   */
  export let streaming = false;

  /**
   * Specify the text screen readers announce when the message starts to
   * stream. Set to an empty string to announce nothing.
   */
  export let streamStartedDescription = "Response started";

  /**
   * Specify the text screen readers announce when the message has finished
   * streaming. Set to an empty string to announce nothing.
   */
  export let streamCompleteDescription = "Response complete";

  /**
   * Set to `true` to show a typing indicator in place of the content.
   */
  export let typing = false;

  /** Specify the text screen readers announce for the typing indicator */
  export let typingText = "Typing";

  /**
   * Set the delivery status of your own message, shown under it with the
   * meta. Show it on the last message of a group. `"failed"` adds a Retry
   * button that dispatches `retry`. For an answer that ended early, use
   * `"stopped"` when the reader stopped it and `"failed"` when it broke
   * off, with the reason in `statusText`.
   * @type {undefined | "sending" | "sent" | "delivered" | "read" | "stopped" | "failed"}
   */
  export let status = undefined;

  /**
   * Specify the text for each delivery status.
   * @type {(status: "sending" | "sent" | "delivered" | "read" | "stopped" | "failed") => string}
   */
  export let statusText = (status) =>
    ({
      sending: "Sending",
      sent: "Sent",
      delivered: "Delivered",
      read: "Read",
      stopped: "Stopped",
      failed: "Not sent",
    })[status];

  /** Specify the text of the button beside a failed or stopped status, such as "Continue" for an answer */
  export let retryText = "Retry";

  import { onMount } from "svelte";
  import { createAnnouncerChannel } from "../utils/announcer.js";
  import { fitBubble } from "../utils/fit-bubble.js";
  import ChatMessageMeta from "./ChatMessageMeta.svelte";

  /** @type {null | HTMLLIElement} */
  let element = null;

  // The log around the messages announces what is added to it, and screen
  // readers ignore `aria-busy`, so a streamed reply was read a chunk at a
  // time. Once a message streams, its text stays out of the log's
  // announcements, and the starts and ends of the stream are said instead,
  // on one channel: a reply that finishes before "started" is spoken says
  // only "complete".
  const channel = createAnnouncerChannel(() => element);
  /** @type {undefined | (() => void)} */
  let disconnect;
  let mounted = false;
  let wasStreaming = false;
  let streamed = false;

  /** @param {boolean} next */
  function announceEdge(next) {
    if (next === wasStreaming) return;
    wasStreaming = next;
    if (next) streamed = true;
    // Most messages never stream, so only one that does holds the region.
    if (mounted) disconnect ??= channel.connect();
    const text = next ? streamStartedDescription : streamCompleteDescription;
    if (text) channel.announce(text);
    else channel.clear();
  }

  $: announceEdge(streaming);

  $: plain = variant === "plain";
  $: authorShown = !!author && showAuthor && !continued;
  $: metaShown = $$slots.meta && !typing;
  $: statusShown = !!status && !typing;

  // The browser may skip a plain message out of view once it has drawn it and
  // so knows its height. Skipped from the start, it would have a wrong
  // height, and in Safari what is being read jumped when it came into view.
  let measured = false;

  onMount(() => {
    mounted = true;
    if (streamed) disconnect = channel.connect();
    let frame = 0;
    if (plain)
      frame = requestAnimationFrame(() => {
        frame = requestAnimationFrame(() => {
          measured = true;
        });
      });
    return () => {
      cancelAnimationFrame(frame);
      disconnect?.();
    };
  });
</script>

<li
  class:bx--chat-message={true}
  class:bx--chat-message--me={from === "me"}
  class:bx--chat-message--plain={plain}
  class:bx--chat-message--measured={plain && measured}
  class:bx--chat-message--continued={continued}
  class:bx--chat-message--with-author={authorShown}
  class:bx--chat-message--streaming={streaming}
  class:bx--chat-message--with-status={statusShown}
  aria-busy={streaming ? "true" : undefined}
  {...$$restProps}
  bind:this={element}
>
  {#if from === "them" && !plain}
    <span class:bx--chat-message__avatar={true}>
      {#if !continued}
        <slot name="avatar" />
      {/if}
    </span>
  {/if}
  <div class:bx--chat-message__main={true}>
    {#if plain}
      {#if author && !authorShown}
        <span class:bx--visually-hidden={true}>{author}</span>
      {/if}
      {#if authorShown || $$slots.decorator || metaShown}
        <div class:bx--chat-message__head={true}>
          {#if authorShown}
            <span class:bx--chat-message__author={true}>{author}</span>
          {/if}
          <slot name="decorator" />
          {#if metaShown}
            <div class:bx--chat-message__meta={true}><slot name="meta" /></div>
          {/if}
        </div>
      {/if}
    {:else if author}
      <span
        class:bx--chat-message__author={true}
        class:bx--visually-hidden={!authorShown}>{author}</span
      >
    {/if}
    <div class:bx--chat-message__line={true}>
      {#if typing}
        <!-- The status sits inside the list item, so the list keeps its
             items. -->
        <div
          role="status"
          class:bx--chat-message__bubble={true}
          class:bx--chat-message__bubble--typing={true}
        >
          <span class:bx--chat-message__dot={true} aria-hidden="true"></span>
          <span class:bx--chat-message__dot={true} aria-hidden="true"></span>
          <span class:bx--chat-message__dot={true} aria-hidden="true"></span>
          <span class:bx--visually-hidden={true}>{typingText}</span>
        </div>
      {:else}
        <div
          use:fitBubble={!plain && !streaming}
          class:bx--chat-message__bubble={true}
          dir="auto"
          aria-live={streamed ? "off" : undefined}
        >
          <slot />
        </div>
      {/if}
      {#if $$slots.actions && !typing}
        <span class:bx--chat-message__actions={true}
          ><slot name="actions" /></span
        >
      {/if}
    </div>
    {#if $$slots.attachments && !typing}
      <div class:bx--chat-message__attachments={true}>
        <slot name="attachments" />
      </div>
    {/if}
    {#if plain}
      {#if statusShown}
        <ChatMessageMeta plain {status} {statusText} {retryText} on:retry />
      {/if}
    {:else if metaShown || statusShown}
      <ChatMessageMeta {status} {statusText} {retryText} on:retry>
        <slot name="meta" />
      </ChatMessageMeta>
    {/if}
    {#if $$slots.footer && !typing}
      <div class:bx--chat-message__footer={true}>
        <slot name="footer" />
      </div>
    {/if}
  </div>
</li>
