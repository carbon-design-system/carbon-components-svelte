---
components: ["DecisionQueue"]
description: A decision queue holds the choices that agents or people need somebody to make. One is open, and the others wait below it.
keywords: ["agent", "human in the loop", "question", "approve", "options", "AI"]
---

## Default

Pass the open decisions in `items`, in the order to ask them. Set `suggestedId` to the answer the agent would take: it starts selected and has its mark. Without one, nothing is selected and "Use" waits for an answer.

The page owns `items`. Remove an item on `decide`, and move it to the end on `defer`. To undo, put it back and set `openId` to it: `selectedIds` still has its answer. Without `openId`, the item that somebody reads stays open, and the one that came back waits.

Use the `avatar` slot to show who asks. Give it `size` from the slot, since it also stands beside the suggested answer and before each waiting question. An item can have fields of your own, such as `agent` here.

<FileSource src="/framed/DecisionQueue/DecisionQueue" />

For a yes or a no inside a conversation, use a [ChatApproval](/components/ChatApproval). To show one new value where it would stand, use a [ProposedChange](/components/ProposedChange).

## Pictures

Draw each answer in the default slot. Two or three stand side by side, four in two rows, and more in rows of three. Set `columns` on an item for another number. Use `size="sm"` in a narrow panel.

`change` fires on a press, before the answer is final, so the work can show it. Here the large bee follows `selectedIds`.

<FileSource src="/framed/DecisionQueue/DecisionQueuePictures" />

## Answers that don't fit

`reply` fires for the button at the end of the row. Open a message field to the one who asks, or set `hideReply` to leave the button out.

An option that isn't possible can be `disabled`. Say why in its `subtitleText`.

```svelte
<DecisionQueue
  items={[
    {
      id: "terms",
      titleText: "Which terms go into the contract?",
      options: [
        { id: "30", text: "30 days" },
        {
          id: "0",
          text: "Pay in advance",
          subtitleText: "Not allowed above €5,000",
          disabled: true,
        },
      ],
    },
  ]}
  on:reply={({ detail }) => openMessage(detail.id)}
/>
```

## Slow or refused answers

An item stays open until it leaves `items`, so an answer that the server refuses is still there. Then the first item opens and the focus goes to its answers, unless the user has moved on to another part of the page. After the last one it goes to the region.

A new item is only counted in the heading, not announced, since somebody is at work.
