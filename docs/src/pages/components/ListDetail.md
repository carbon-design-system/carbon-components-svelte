---
components: ["ListDetail", "ListDetailItem"]
description: ListDetail shows a list and the details of one item beside it. On a phone, the details take the place of the list.
keywords: ["master detail", "split view", "two pane", "inbox", "list and detail"]
---

## Default

Put a [ContainedList](/components/ContainedList) of `ListDetailItem` in the `list` slot, and what belongs to the open item in the `detail` slot. While nothing is open, the list has all the room. Below a width of 832 px, the details take the place of the list, and a button leads back to it.

Give each item an `href`, so that people can open it in a new tab. A plain click opens it here.

<FileSource src="/framed/ListDetail/ListDetail" />

`ids` holds the ids of all items in the order of the list, also those on other pages, or "3 of 24" is wrong. Without `ids`, there are no buttons for the previous and the next item. An open item that a filter removes from `ids` stays open, with "Not in this list" in place of its position.

## The browser's Back

Bind `selectedId` to [queryParam](/components/Tabs#query-string) with `addHistory`, as above. Opening an item then adds a history entry, so the browser's Back returns to the list, which matters most on a phone. The next item replaces that entry, and closing the details goes back to the one before.

```js
const requestId = queryParam("request", { defaultValue: "", addHistory: true });
```

The browser's Back changes the URL first, so it fires no `close` event and can't be prevented. To keep an unsent answer, save it as a draft.

## Table as the list

The `list` slot passes `open`. Call it with the id of a row. For the row's name, use a link with `aria-current="true"` while the row is open, and highlight the row for everyone who sees it.

Set `data-list-detail-id` on the link. The focus then returns to the row that was open last, and the previous and next buttons scroll to it. They can't reach a row that isn't rendered: turn to its page in `on:open`, as here.

<FileSource src="/framed/ListDetail/ListDetailTable" />

## In the height of its parent

By default, the list scrolls with the page and the details stay in view. Set `fill` to give each side its own scroll bar, in a parent with a height.

<FileSource src="/framed/ListDetail/ListDetailFill" />

## Loading

When an item takes time to load, show a skeleton in the `detail` slot, and set `detailText` once its title is known. The bar stays, so people can go on to the next item.

```svelte
<ListDetail {ids} bind:selectedId listText="Requests" detailText={request?.title}>
  <RequestList slot="list" />
  <svelte:fragment slot="detail">
    {#if request}
      <h2>{request.title}</h2>
    {:else}
      <SkeletonText heading />
      <SkeletonText paragraph />
    {/if}
  </svelte:fragment>
</ListDetail>
```

## Events

`open` and `close` fire before anything changes. Cancel them to keep the item that is open, for example to ask about an unsent answer first. `trigger` says what was used. Setting `selectedId` fires neither.

```svelte
<ListDetail
  on:close={(event) => {
    if (answer === "") return;
    event.preventDefault();
    confirming = true;
  }}
/>
```

## Focus

Opening an item moves the focus to the first heading in the `detail` slot, or to the details if there is none yet. The previous and next buttons keep the focus, and a screen reader says `detailText`. Closing returns the focus to the item in the list.

<DocKbd label="Escape" /> closes the details, except in a text field, or while it closes a menu.

## Other languages

`listText` names the list and is the text of the button that leads back to it. Set `translateWithId` for the rest.

```svelte
<ListDetail
  listText="Anfragen"
  translateWithId={(id, { list, index, total } = {}) =>
    ({
      backToList: `Zurück zu ${list}`,
      previousItem: "Vorige",
      nextItem: "Nächste",
      closeDetails: "Schließen",
      itemPosition: `${index} von ${total}`,
      itemNotInList: "Nicht in dieser Liste",
      itemDetails: "Einzelheiten",
    })[id]}
/>
```

## Usage

| Use | When |
| --- | --- |
| ListDetail | People go through many items and act on each, such as requests or messages. |
| [SidePanel](/components/SidePanel) | The page is about something else, and one item needs a closer look or an edit. |
| Expandable rows of a [DataTable](/components/DataTable#expansion) | A few more values, compared across rows. |
