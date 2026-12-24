---
components: []
description: createChatSession keeps a conversation with an assistant as a store. It reads replies as they arrive, stops and continues them, and keeps the old version when a message is edited or a reply is asked for again.
---

## Basic

`createChatSession` is a store with the state of a conversation. `$chat.messages` goes in a [ChatLog](/components/ChatLog) and `$chat.status` in the `status` of a [PromptInput](/components/PromptInput). Give it an `onSend` that returns the reply as an async iterable, such as from a `fetch`. It doesn't touch the DOM, so it is safe to create on the server.

```svelte
<script>
  import {
    ChatLog,
    ChatMessage,
    createChatSession,
    PromptInput,
    sseStream,
  } from "carbon-components-svelte";
  import { onMount } from "svelte";

  const chat = createChatSession({
    onSend: async ({ messages, signal }) => {
      const response = await fetch("/api/chat", {
        method: "POST",
        body: JSON.stringify({ messages }),
        signal,
      });
      return sseStream(response, { parse: (data) => JSON.parse(data).text });
    },
  });

  onMount(() => chat.stop);
</script>

<ChatLog labelText="Conversation with the assistant">
  {#each $chat.messages as message (message.id)}
    <ChatMessage
      from={message.role === "user" ? "me" : "them"}
      author={message.role === "user" ? "You" : "Assistant"}
      streaming={message.state === "streaming"}
    >
      {message.content}
    </ChatMessage>
  {/each}
</ChatLog>
<PromptInput
  status={$chat.status}
  on:submit={(event) => chat.send(event.detail)}
  on:stop={chat.stop}
/>
```

This example stops, continues, edits, tries again and turns between versions. A message with the word "fail" shows what happens when the connection is lost.

<FileSource src="/framed/Chat/ChatSession" />

## Reading a reply

`onSend` gets the conversation so far in `messages`, the text and attachments of the message to answer, and a `signal` that aborts when the reply is stopped or replaced. It returns an async iterable or a `ReadableStream`. Each piece is one of these:

| Piece | What it does |
| --- | --- |
| A string, or `{ type: "text", text }` | Adds to `content`. |
| `{ type: "status", text }` | Sets `statusText`, such as "Searching the docs", until the reply ends. |
| `{ type: "source", title, url }` | Adds to `sources`. |

A piece with another `type` is left out. Pieces that arrive within one frame update the store once.

| Helper | For |
| --- | --- |
| `sseStream(response, { parse })` | A server that sends server-sent events. `parse` turns the data of an event into a piece, or returns `undefined` to skip it. Ends at `[DONE]`. |
| `textStream(response)` | A server that streams plain text. |
| `fakeChatStream(text, options)` | A demo or a test. Sends a few words at a time, with no network. |

Both `sseStream` and `textStream` throw when the response isn't `ok`.

## Stopping and continuing

The `state` of each message is `"done"`, `"streaming"`, `"stopped"` or `"failed"`.

`stop()` ends a reply and keeps what it says so far, up to the last whole word. Text in a script written without spaces, such as Chinese or Thai, stays as it is. A reply fails when `onSend` or the stream throws. It keeps what it says too, and `error` has what was thrown.

`resume()` goes on with the last reply after either. `onSend` then gets what it says so far as `partial`, so that the request can ask for the rest, and the new text is added to the same message.

```js
const chat = createChatSession({
  onSend: ({ messages, partial, signal }) =>
    ask({ messages, continueFrom: partial || undefined, signal }),
});
```

## Versions

`regenerate()` asks for the last reply again, and `edit(id, { text })` changes a message and asks for a new reply. Neither throws the old one away. Each message has a `version` and a count of `versions`, and `showVersion(id, version)` turns to another one. The messages that followed a version belong to it: they go when you turn away from it, and come back with it.

- `$chat.messages` has the versions that are shown, and `onSend` gets only those.
- `regenerate(id)` does the same for an earlier reply.
- A reply that stopped or failed before it said anything is replaced, since there is nothing to turn back to.
- A reply goes on arriving while another version is shown.

## Saving and restoring

`$chat.all` has every version of every message, in the order they were made. The `parent` of each is the message it follows. Save it with the id of the last message that is shown, and pass both to restore the conversation as it was. A list without `parent`, such as from your own database, is read as one conversation in order.

```js
localStorage.setItem(
  "conversation",
  JSON.stringify({
    messages: $chat.all,
    current: $chat.messages[$chat.messages.length - 1]?.id,
  }),
);

const saved = JSON.parse(localStorage.getItem("conversation") ?? "{}");
const chat = createChatSession({ onSend, ...saved });
```

A reply that was still arriving when it was saved is restored as `"stopped"`. `chat.reset(saved)` replaces the conversation with another one, and `chat.reset()` starts a new one.

## Usage

| Do | Why |
| --- | --- |
| Call `chat.stop()` when the page goes away. | A reply goes on arriving after the component that shows it is gone. |
| Pass `signal` to `fetch`. | Otherwise the server goes on writing a reply that nobody reads. |
| Say in words that a reply was stopped, and offer to continue. | A cut reply can look complete. |
| Turn a version in place, with the arrows on the same message. | The focus stays on the arrow that was pressed. |
