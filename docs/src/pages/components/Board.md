---
components: ["Board"]
description: A board shows cards in columns, such as the stages of a process. Readers move a card by dragging it, or with the menu of its handle.
keywords: ["kanban", "drag and drop", "columns", "cards", "stages", "workflow", "pipeline", "tasks"]
---

## Default

Each item names its `column`, and the default slot has what its card shows. The cards of a column stand in the order of `items`.

A mouse drags the whole card, apart from the links and buttons in it. A finger drags the handle, so that the page still scrolls. The handle also opens a menu with every move, which is the way with a keyboard.

The board doesn't change `items`. Set them to the ones in the `move` event.

<FileSource src="/framed/Board/Board" />

### Limits

A column with a `limit` takes no card once it is full. With a `cardHeight`, a limit of 6 or less also shows as free places. The height is a minimum, so that a card with larger text can grow.

### Moves you don't allow

Return a short reason from `canMove`. It shows under the card while it is over that column, and in the menu. Check the move on your server too.

### Below the cards

Put a button that adds a card in the slot `columnEnd`.

### On a phone

Below 42rem of its own width, the board puts its columns under each other. A wider board without room for all of its columns scrolls sideways.

## Save a move

Pass the promise of your request to `waitUntil`. The card waits in its new place, and no other card can move meanwhile. When the promise rejects, the card goes back, and a screen reader says so. Tell the others too, for example with a [ToastNotification](/components/ToastNotification).

The `items` of the event are those at the moment of the move. When cards can change while you save, take them from the answer of your server instead, or a card that came meanwhile is gone.

<FileSource src="/framed/Board/BoardSave" />

## Which component to use

| To show | Use |
| :-- | :-- |
| Items that go through stages | Board |
| Items with many values to compare or sort | [DataTable](/components/DataTable) |
| A list the reader puts in order | [DataTable](/components/DataTable) with rows that can move |
