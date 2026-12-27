---
components: ["SubHeader"]
description: A sub header is a row under the UI Shell header with the name, state, pages and actions of the one item that is open.
---

## Basic

Place a `SubHeader` first in the `Content` of a [UI Shell](/components/UIShell) for work on one order, tram or job. It is 48px high, reaches the edges of `Content`, and stays under the header while the page scrolls. Open the example in a new tab, and try it at different widths.

<FileSource src="/framed/SubHeader/SubHeader" />

| Part | Shows | Its menu |
| :-- | :-- | :-- |
| `parent` slot | A [Link](/components/Link) to the list it came from | None |
| `title` | The name, as the heading of the page | The `switcher` slot: the others, with a search |
| `detail` | One fact, the first to give way | None |
| `status` slot | One small [Tag](/components/Tag) | Change it, or see who has it |
| Default slot | The pages: a `HeaderNav` with `HeaderNavItem`s and their `count` | A `HeaderNavMenu` for a group |
| `scope` slot | A version or a period, in a ghost [MenuButton](/components/MenuButton) | The others |
| `actions` slot | At most two, and one of them a [Button](/components/Button) | The rest |

A short text before the menu in the `scope` slot says that the item was saved, or who else is changing it. An [InlineLoading](/components/InlineLoading) fits there too.

A `HeaderNav` in a `SubHeader` is always a list of links, as with its [`links`](/components/UIShell#links-instead-of-a-menu-bar) prop.

## Switch to another item

Fill the `switcher` slot to make the title a button that opens a panel. Focus moves to the first field in it. The panel closes with <DocKbd label="Escape" />, a press outside, and a press on a link or an option. Bind `switcherOpen` to open or close it yourself.

Set `portal={false}` on a [SearchMenu](/components/SearchMenu), so its list is a part of the panel.

## Lower row

Set `lower` for a client or a plant that holds many things. The row is 40px high and has the layer color.

<FileSource src="/framed/SubHeader/SubHeaderLower" />

## With less room

| Width | What changes |
| :-- | :-- |
| Any | Pages that don't fit go to a "More" menu. The open page never does. Set its text with `moreText` on `HeaderNav`. |
| Below 1056px | The pages and the scope get a second row. |
| Below 672px | The parent is an arrow, the detail is hidden, and the pages scroll sideways. The header scrolls away with the page and the row stays. |

On a phone, move the button to the bottom of the page with an [ActionSet](/components/ActionSet). `SubHeader` leaves that to you, since only the app knows whether the page has a footer already.

```svelte
<Breakpoint let:size>
  {#if size === "sm"}
    <ActionSet sticky><Button>Fix all 17</Button></ActionSet>
  {/if}
</Breakpoint>
```

## Loading

Set `loading` to show a skeleton in place of the title, the detail and the status. The pages stay.

```svelte
<SubHeader loading>
  <Link slot="parent" href="/orders">Orders</Link>
</SubHeader>
```

## Content without padding

`SubHeader` cancels the 2rem of padding around `Content`. For a page that fills the window, change the padding with a CSS custom property, and the row follows. Give it a unit, also for zero.

```svelte
<Content style="--ccs-content-padding: 0px">...</Content>
```

## Usage

| Use | When |
| :-- | :-- |
| `SubHeader` | One item is open, and its name and pages are needed all the time. |
| [PageHeader](/components/PageHeader) | The page is a list, an overview or settings, with a title and a sentence. |

| Do | Why |
| :-- | :-- |
| Use one of the two on a page | Each has the heading of the page |
| Put an action that ends the work in a footer, such as "Approve 239 lines" | The button in the row leaves the page open |
| Leave out the button in the row when the page has a footer | A page has one primary action |
