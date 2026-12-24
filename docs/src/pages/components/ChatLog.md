---
components: ["ChatLog", "ChatMessage", "ChatDivider"]
description: Chat logs show a conversation, with messages aligned by author, grouped when one author sends several in a row, day dividers, delivery status, attachments and a typing indicator.
---

<script>
  import { Button, ChatDivider, ChatLog, ChatMessage, ClickableTile, CodeSnippet, FileDownloadItem, FileUploaderItem, Link, linkSegments, Stack, Text, UserAvatar } from "carbon-components-svelte";
  import Bot from "carbon-icons-svelte/lib/Bot.svelte";
  import Copy from "carbon-icons-svelte/lib/Copy.svelte";
  import DocumentPdf from "carbon-icons-svelte/lib/DocumentPdf.svelte";

  const tracking = "Track it at https://shipping.example.com/track/1Z999AA1. The link javascript://example stays text.";
</script>

## Basic

ChatLog is a `role="log"` region around a list of messages that scrolls itself. It starts at the latest message and keeps new messages in view while the reader is at the end, but leaves the scroll alone while they read back; a message the user sends always comes into view. It takes focus so keyboard users can scroll it. Name it with `labelText`, and give it a height, such as by placing it in a flex column, where it fills the space left.

While there is more past an edge, the messages fade out there, so a table that is cut doesn't run into the composer. The fade has the color of the page, and of the surface in a SidePanel, a Modal, a Tile and the like. On a surface of your own, set `--ccs-chat-log-background` to its color.

Each ChatMessage sets `from` to `"me"` (end-aligned, in a filled bubble) or `"them"` (start-aligned, beside the `avatar` slot), and `author` to who sent it, such as "Sam", or "You" for the user's own. Alignment alone doesn't tell screen reader users who is speaking, so they hear the author before each message. Set `continued` on a message from the same author as the one before, to group them. ChatDivider labels a break, such as a new day.

A bubble is as wide as its text. When the text wraps, its lines get about the same length, so no word stands alone on the last one.

<FileSource src="/framed/Chat/Chat" />

The composer is a TextArea that grows with the message up to four lines (`grow`, `maxRows`). Enter sends and Shift+Enter starts a new line.

## Grouping and time

`groupChatMessages` works out the grouping from your messages' `author` and `time`. A message continues the group when it follows one from the same author within five minutes (`groupGap`), and the last message of each group is marked `last`, the place for its time and delivery status. A divider comes before each new day ("Today", "Yesterday", or a date) and after a pause of more than an hour (`dividerGap`), showing the time. Labels use `locale`; pass `label` to write your own.

Days start at midnight in the viewer's time zone by default. Set `timeZone` to an IANA name such as `"America/New_York"` to group, label "Today" and "Yesterday", and write dates and times in that zone instead. A server often runs in UTC while the browser runs in the viewer's zone, so without it a message sent at 11 pm can sit under a different day on each side. Pass the same `timeZone` on both.

```svelte
{#each groupChatMessages(messages) as item (item.key)}
  {#if item.type === "divider"}
    <ChatDivider>{item.label}</ChatDivider>
  {:else}
    <ChatMessage
      from={item.message.from}
      author={item.message.author}
      continued={item.continued}
      status={item.last ? item.message.status : undefined}
    >
      {item.message.text}
      <svelte:fragment slot="meta">
        {#if item.last}
          <RelativeTime
            date={item.message.time}
            minUnit="minute"
            absoluteAfter={60 * 60 * 1000}
          />
        {/if}
      </svelte:fragment>
    </ChatMessage>
  {/if}
{/each}
```

## Group chats

Set `showAuthor` to also show the author's name above the first message of each group, so readers can tell several people apart.

<ChatLog labelText="Launch planning">
  <ChatMessage author="Sam Carter" showAuthor>
    <UserAvatar slot="avatar" size="sm" name="Sam Carter" imageDescription="" />
    The release notes are ready for review.
  </ChatMessage>
  <ChatMessage author="Priya Shah" showAuthor>
    <UserAvatar slot="avatar" size="sm" name="Priya Shah" imageDescription="" />
    I'll take a look this afternoon.
  </ChatMessage>
  <ChatMessage author="Priya Shah" showAuthor continued>
    <UserAvatar slot="avatar" size="sm" name="Priya Shah" imageDescription="" />
    Can we ship on Thursday?
  </ChatMessage>
</ChatLog>

## Streaming replies

Set `streaming` on a message while it is still arriving, such as an assistant's reply streamed word by word. A caret blinks at the end of the text, holding still when reduced motion is preferred. The log announces new messages as they arrive, so without `streaming` screen readers would read every chunk. With it, they don't read the text as it grows: they hear "Response started" when it starts and "Response complete" when it ends, and reach the reply by moving to the message. Set `streamStartedDescription` and `streamCompleteDescription` to change what they hear, or to an empty string to say nothing.

```svelte
<ChatMessage author="Assistant" streaming={!reply.done}>{reply.text}</ChatMessage>
```

[ChatSession](/components/ChatSession) is a store that reads the reply, stops it, and keeps the conversation.

## Assistant answers

An assistant's answer is often a page, with headings, a table or code. Set `variant="plain"` on it: the message has no bubble and no avatar, and takes the full width. People keep the bubble, so the questions stand out and nobody mistakes one for the other. Set `showAuthor` to name the assistant above its text, with an [AILabel](/components/AILabel) in the `decorator` slot, and the model and the time in `meta`.

Put the text in [Prose](/components/Prose). Set `maxWidth` on ChatLog to center the messages in a column while the scrollbar stays at the edge, and give the composer below the same width. The log's `compact` slot prop is `true` while it is narrower than 480px, such as in a panel or on a phone. Give Prose its compact variant then.

The `footer` slot is a row under the message that is always visible, on a message of either variant. In an [ActionBar](/components/ActionBar), the actions of an answer are one tab stop. While the answer streams, leave them out.

<FileSource src="/framed/Chat/AssistantAnswer" />

An answer out of view isn't rendered again while others change, so a long conversation stays quick. The browser's own search still finds its text.

### Keep the question in place

A long answer runs away from the reader when the log follows its end. Set `follow="question"` on ChatLog, and the question that is sent goes to the top of the log and stays there while the answer grows below it. Once the answer is longer than the log, a button above the composer goes to its end. From then on the log follows the end, until the reader scrolls up or sends another message.

<FileSource src="/framed/PromptInput/PromptInputChat" />

The button also shows with `follow="end"`, the default, while the reader is further up. `jumpText` is its label. To make your own, set `jumpText` to an empty string, bind to `atLatest`, and call `scrollToLatest()`.

### An answer that ended early

Keep the text that arrived, up to its last whole word, and say under it what happened. Set `status="stopped"` when the reader stopped the answer and `status="failed"` when it broke off, with the reason in `statusText`. The button beside it has the label `retryText` and dispatches `retry`.

<ChatLog labelText="Answers that ended early">
  <ChatMessage variant="plain" author="Assistant" showAuthor status="stopped" statusText={() => "You stopped this answer."} retryText="Continue">
    Yes, on ten of the twelve nodes. The other two have
  </ChatMessage>
  <ChatMessage variant="plain" author="Assistant" showAuthor status="failed" statusText={() => "The connection was lost. The answer is not complete."} retryText="Continue">
    Free memory on each node over the last 30 days, at the
  </ChatMessage>
</ChatLog>

## Delivery status

Set `status` on your own message to `"sending"`, `"sent"`, `"delivered"`, `"read"` or `"failed"`, on the last message of a group. Each shows an icon and a word, which `statusText` can translate. A failed message adds a Retry button that dispatches `retry`.

<ChatLog labelText="Conversation with Sam">
  <ChatMessage from="me" author="You" status="read">
    Can it come to my office instead?
  </ChatMessage>
  <ChatMessage from="me" author="You" status="failed">
    It's the building on Pine Street.
  </ChatMessage>
</ChatLog>

## Attachments

Put cards, files, images and code blocks in the `attachments` slot. They sit under the bubble on the page's background, so they read the same in a message from anyone. Use the components you would use elsewhere: CodeSnippet for code, and ClickableTile for a link preview, so the whole card is the link. For an assistant, give UserAvatar an `icon`. Suggested replies go here too, as [quick actions](/components/ChatButton#quick-actions-under-a-message).

<ChatLog labelText="Conversation with the assistant">
  <ChatMessage from="me" author="You" status="read">
    How do I list overdue invoices?
  </ChatMessage>
  <ChatMessage author="Assistant">
    <UserAvatar slot="avatar" size="sm" icon={Bot} backgroundColor="purple" />
    Call the invoices endpoint with a status filter.
    <svelte:fragment slot="attachments">
      <CodeSnippet code="GET /v1/invoices?status=overdue" />
      <ClickableTile size="sm" href="#attachments">
        <Stack gap={2}>
          <Text type="heading-01">API reference: Invoices</Text>
          <Text type="body-compact-01" color="secondary">List, filter and page through invoices.</Text>
        </Stack>
      </ClickableTile>
    </svelte:fragment>
  </ChatMessage>
</ChatLog>

### Files

Show a file someone sent with FileDownloadItem, a link that downloads it, and a file you are sending with FileUploaderItem, whose `status` follows the upload. Both are the same row, so a thread reads the same either way.

<ChatLog labelText="Conversation with Jordan">
  <ChatMessage author="Jordan">
    <UserAvatar slot="avatar" size="sm" name="Jordan Kim" imageDescription="" />
    Notes from today's review.
    <svelte:fragment slot="attachments">
      <FileDownloadItem noMargin href="#files" icon={DocumentPdf} name="Q3-roadmap.pdf" fileSize="2.4 MB · PDF" />
    </svelte:fragment>
  </ChatMessage>
  <ChatMessage from="me" author="You" status="sending">
    Here are my comments.
    <svelte:fragment slot="attachments">
      <FileUploaderItem noMargin status="uploading" name="Q3-roadmap-comments.pdf" fileSize={310_000} />
    </svelte:fragment>
  </ChatMessage>
</ChatLog>

## Links and rich text

Message text rendered with `{text}` is escaped, so it can't inject markup, but its URLs aren't links. `linkSegments` splits plain text into text and links without parsing HTML. Only `http:`, `https:` and `mailto:` URLs become links (pass `schemes` to change them), so `javascript:` and `data:` stay text, and a link's text is its own URL. A URL with credentials, such as `https://google.com@evil.example/`, stays text too, since it opens the host after the `@`. A bidi or zero-width character ends a link, so it can't reorder or hide part of the link text. For the common case, [LinkifiedText](/components/LinkifiedText) renders the links for you, also linking email addresses and showing the real address of a look-alike host.

<ChatLog labelText="Conversation with support">
  <ChatMessage author="Dana">
    {#each linkSegments(tracking) as part}{#if part.href}<Link href={part.href} target="_blank" rel="noopener noreferrer">{part.text}</Link>{:else}{part.text}{/if}{/each}
  </ChatMessage>
</ChatLog>

| Do | Why |
| --- | --- |
| Render message text with `{text}`, or with `linkSegments` for clickable URLs. | Both treat the message as text, so nothing in it can run as markup. |
| Never pass a message, or a model's reply, to `{@html}` as it is. | Svelte doesn't sanitize `{@html}`, and an assistant can repeat HTML injected into a page it read. |
| Draw Markdown with [Markdown](/components/Markdown). Sanitize other rich text with a library such as DOMPurify before `{@html}`, allowing only the tags you need. | Which tags are safe depends on what your app shows. |
| Check a link's scheme before putting user text in `href`. | Svelte doesn't block `javascript:` URLs in attributes; `linkSegments` does this for you. |
| Set `rel="noopener noreferrer"` on links that open a new tab. | The new page can't reach back into yours or see where it came from. |

## Meta and actions

The `meta` slot sits under a message, such as for the time, and the `actions` slot beside it, such as for a reply button. For several actions, or ones that are always visible, use the [`footer` slot](#assistant-answers). Actions that don't fit beside a message go under it, so they don't make it narrower. Show the time on the last message of a group, as `groupChatMessages` marks it. Actions appear on hover or focus where the device can hover, and always on touch screens.

<ChatLog labelText="Conversation with Sam">
  <ChatMessage author="Sam">
    <UserAvatar slot="avatar" size="sm" name="Sam Carter" imageDescription="" />
    Your order shipped this morning.
    <Button slot="actions" kind="ghost" size="small" icon={Copy} iconDescription="Copy message" />
    <span slot="meta">9:41 AM</span>
  </ChatMessage>
</ChatLog>

## Typing indicator

Set `typing` to show animated dots in place of the content. Screen readers hear `typingText`, announced as a status. The dots hold still when reduced motion is preferred.

<ChatLog labelText="Conversation with Sam">
  <ChatMessage typing typingText="Sam is typing">
    <UserAvatar slot="avatar" size="sm" name="Sam Carter" imageDescription="" />
  </ChatMessage>
</ChatLog>
