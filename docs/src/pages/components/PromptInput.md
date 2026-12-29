---
components: ["PromptInput"]
description: Prompt inputs compose a message to an AI assistant, with a text area that grows, files attached as chips, a send button that turns into stop, and recall of earlier prompts.
keywords: ["composer", "chat input", "message input", "AI"]
---

<script>
  import { PromptInput } from "carbon-components-svelte";
</script>

## Basic

Bind `value` to read or set the message, and listen to `submit`, which carries the trimmed `text` and the `attachments`. Press <DocKbd label="Enter" /> to send and <DocKbd label="Shift" />+<DocKbd label="Enter" /> to start a new line. The field starts a line high and grows with the message up to `maxRows`, then scrolls. It is cleared after sending and keeps focus, so the next message can be typed at once. Set `clearOnSubmit` to `false` to keep the message and the attachments.

Set `labelText` to name the field. It is visually hidden, like the label of any field whose purpose a placeholder and the surrounding conversation already give. Other attributes, such as `aria-describedby` and `name`, go to the text area.

<FileSource src="/framed/PromptInput/PromptInputBasic" />

## Submit keys

Set `submitOn` to `"mod-enter"` for long messages: <DocKbd label="Enter" /> starts a new line, and <DocKbd label="Ctrl" />+<DocKbd label="Enter" /> or <DocKbd label="⌘" />+<DocKbd label="Enter" /> sends. The default is `"enter"`.

<PromptInput submitOn="mod-enter" placeholder="Describe the incident for the postmortem" />

Keys that belong to an IME composition, such as choosing a Japanese word, are left to it: the <DocKbd label="Enter" /> that confirms the word never sends, the <DocKbd label="Escape" /> that cancels it never stops a response, and the arrow keys never recall a message.

## History

Bind `history` to the messages sent before, oldest first. In an empty field, <DocKbd label="↑" /> recalls the last message sent, then older ones. In a recalled message, <DocKbd label="↑" /> with the caret on its first line recalls the one before it, and <DocKbd label="↓" /> with the caret on its last line goes to the next one, and back to the draft. Each message sent is added, and `historyLimit` keeps the most recent 50. Set it to `0` to keep none, for example where messages are private.

Keep the array in [LocalStorage](/components/LocalStorage) to recall messages across visits.

<FileSource src="/framed/PromptInput/PromptInputHistory" />

## Response

Set `status` to what the app is doing with the last message: `"ready"`, `"submitted"` while waiting for the first word, or `"streaming"` while the reply arrives. Once it isn't `"ready"`, the send button becomes a stop button, <DocKbd label="Escape" /> in the field stops, and <DocKbd label="Enter" /> doesn't send. Listen to `stop` to cancel the request. Send and stop are one button, so focus on it stays when it turns. While `"submitted"`, a ring turns around the stop icon, which holds still when reduced motion is preferred.

<FileSource src="/framed/PromptInput/PromptInputStreaming" />

### Next message

While a response arrives, the next message can be typed but not sent. Set `queueable` to take it: the keys that send dispatch `queue` instead of `submit`, with the same detail, and clear the field. Keep the message, show that it waits, and send it once the response has ended.

<FileSource src="/framed/PromptInput/PromptInputQueue" />

## Context

Use the `context` slot for what the assistant can see besides the message, such as the open page or the selected rows. The row sits above the attachments and wraps, and an empty slot takes no space. Unlike attachments, its items stay after a message is sent.

Use a filter [Tag](/components/Tag) for each item, and set its `title` to "Remove". Removing one moves focus to the field. Set `contextLabelText` to name the row for screen readers.

<FileSource src="/framed/PromptInput/PromptInputContext" />

## Attachments

The attach button opens the file picker, and files can also be pasted or dropped on the composer. A paste carries a file only when it has no text, since a spreadsheet copies its cells as both text and a picture. Each file becomes a chip above the field, with a preview for an image, its size, and a button that removes it. Screen readers hear when a file is attached, removed or turned away, through the shared [Announcer](/components/Announcer).

Set `accept`, `maxFileSize` and `maxFiles` to limit what can be attached, to what your API takes, so the composer turns a file away at once instead of after an upload that fails. A file turned away dispatches `reject`, with its `reason`: `"type"`, `"size"`, `"duplicate"` or `"count"`.

The composer adds each file as an attachment with `status: "complete"` and dispatches `attach`. To upload them, set each attachment's `status` to `"uploading"` and its `progress` from 0 to 100, then to `"complete"` or `"error"` with an `errorText`. Update an attachment by its `id`, with a new object: a chip redraws when its object changes, and the `id` keeps it in place. Send is held while a file uploads or has failed, so a message never goes without its files. Remove a failed chip to send without it. Listen to `remove` to cancel an upload.

<FileSource src="/framed/PromptInput/PromptInputAttachments" />

### Without attachments

Set `attachable` to `false` to leave out the attach button and ignore pasted and dropped files.

<PromptInput attachable={false} placeholder="Ask about your deployments" />

## Open on demand

Where the message is the exception, such as over an editor or a dashboard, set `collapsible`. A button with `labelText` stands in for the composer until someone wants it. The composer opens with focus in the field. <DocKbd label="Escape" />, the collapse button and a sent message collapse it again and move focus back to where it was. A draft and its attachments stay. While a response arrives, the first <DocKbd label="Escape" /> stops it.

Bind `collapsed` to read or set which form shows; it starts as `true`. Set `shortcut` to open the composer from anywhere on the page, such as `"/"` or `"mod+j"`. The button shows the keys. A shortcut without a modifier doesn't fire while the user types in another field, and [ShortcutProvider](/components/ShortcutProvider) can turn such shortcuts off. Without `collapsible`, the shortcut focuses the field.

The page places the composer. The example floats it over a canvas.

<FileSource src="/framed/PromptInput/PromptInputCollapsible" />

### Before the label

Use the `collapsedStart` slot for what the reader should know while the composer is collapsed: the agents it reaches, that a response is running, or that a draft waits. It is inside a button, so it can't hold a control. The button keeps `labelText` as its name, and screen readers hear the slot as its description, so give a picture that says something a text alternative.

<FileSource src="/framed/PromptInput/PromptInputCollapsedStart" />

### Several messages

Set `collapseOnSubmit` to `false` to keep the composer open after sending. <DocKbd label="Escape" /> and the collapse button still collapse it.

<PromptInput collapsible collapseOnSubmit={false} labelText="Ask about this page" />

## Tools

The `tools` slot follows the attach button, for a model or mode selector. The `end` slot comes before the hint and the send button, for a voice input button. Compose them from Carbon components, such as [MenuButton](/components/MenuButton).

The hint is a line before the send button. Unset, it counts characters against `maxCount`. Set `hintText` to a string or a function of the message, such as a token estimate.

<FileSource src="/framed/PromptInput/PromptInputTools" />

PromptInput forwards the field's `keydown`, `keyup`, `input`, `change`, `focus`, `blur` and `paste` events, and runs a consumer's handler before its own. For commands that start with a slash, or for mentions, open a menu from `on:keydown` and call `preventDefault()` on a key the menu takes. PromptInput then leaves that key alone, so choosing a command with <DocKbd label="Enter" /> doesn't send the message. In the same way, a file paste that `on:paste` prevents isn't attached. Position the menu against the text area through `bind:ref`.

## States

Reflect validation and interaction states.

### Invalid

Set `maxCount` to limit the message, in characters. Past it, the hint turns to the error color, the composer is outlined as invalid, and Send is held. A long paste is kept whole rather than cut at the limit, so it can be trimmed, and screen readers hear once that the message is over the limit. Set `overLimitDescription` to word it.

<PromptInput maxCount={60} value="Summarize every incident from last week, grouped by service and by severity" />

### Disabled

Set `disabled` to `true` to prevent interaction with the field and every button, the stop button too, such as when the conversation has ended.

<PromptInput disabled placeholder="The conversation has ended" />

## Translations

Every string is a prop. Set `sendText`, `stopText`, `collapseText`, `attachText`, `contextLabelText`, `attachmentsLabelText` and `dropText` for the labels. `removeText`, `attachmentText`, `statusDescription` and `overLimitDescription` are functions, so a translation controls the word order and plurals.

```svelte
<PromptInput
  labelText="Nachricht"
  sendText="Senden"
  stopText="Stoppen"
  attachText="Dateien anhängen"
  removeText={(name) => `${name} entfernen`}
  statusDescription={({ type, name }) =>
    type === "attached" ? `${name} angehängt` : type === "removed" ? `${name} entfernt` : `${name} nicht angehängt`}
/>
```

## Patterns

### Assistant chat

Put PromptInput under a [ChatLog](/components/ChatLog) in a flex column, so the log fills the space above it. Set `streaming` on the reply's ChatMessage while it arrives, and `status` on the composer, so stop is available until the reply ends. The example keeps the conversation in a [ChatSession](/components/ChatSession).

<FileSource src="/framed/PromptInput/PromptInputChat" />

## Right-to-left

The composer follows the page direction: the attach button and tools sit at the start, and the send button at the end. A chip's file name and the hint take the direction of their own text, so a Hebrew file name reads correctly in a left-to-right page.

## Forced colors

Under forced colors, such as a Windows contrast theme, the composer draws its own outline, which thickens on focus and when the message is over the limit. Chips get an edge, a failed chip a heavier one, and the upload bar the system highlight.

## Server rendering

The field, the hint and the send button render on the server, with ids that derive from `id`, so the markup matches when the page hydrates. Attachments that come with the page render as chips. Image previews appear once the page is in the browser, since they read the file there.

## Usage

| Do | Why |
| --- | --- |
| Use PromptInput for the message box of an AI assistant. | It handles streaming, stop, file attachments and prompt history, which a plain text area leaves to you. |
| Use a [TextArea](/components/TextArea) in a form for chat between people, as in [ChatLog](/components/ChatLog). | A person's reply has no stop button or streaming state. |
| Set `accept` and `maxFileSize` to what your API takes. | The composer turns a file away at once, instead of after an upload that fails. |
| Keep `status` in step with the request, and handle `stop`. | Stop is the only way a user can end a reply they don't want. |
