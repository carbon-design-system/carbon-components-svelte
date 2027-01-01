---
components: ["EmptyState"]
description: Empty states fill a panel, card or table that has nothing to show yet, with an illustration, a title, a line of explanation and the action that fills it.
keywords: ["no results", "zero state"]
---

<script>
  import { Button, EmptyState } from "carbon-components-svelte";
  import Add from "carbon-icons-svelte/lib/Add.svelte";
  import Binocular from "carbon-pictograms-svelte/lib/Binocular.svelte";
  import DataSet from "carbon-pictograms-svelte/lib/DataSet.svelte";
  import Folder from "carbon-pictograms-svelte/lib/Folder.svelte";
  import Lock from "carbon-pictograms-svelte/lib/Lock_01.svelte";
  import ShoppingCart from "carbon-pictograms-svelte/lib/ShoppingCart.svelte";
  import Warning from "carbon-pictograms-svelte/lib/Warning_02.svelte";
</script>

## Basic

Give the empty state a `titleText`, a `subtitleText` that says why it's empty, and the action that fills it in the default slot. Put a pictogram from [carbon-pictograms-svelte](https://github.com/carbon-design-system/carbon-pictograms-svelte) in the `illustration` slot. It is hidden from screen readers.

The pictogram draws at 64px, and at 48px in the small size. Icons are drawn for 32px and smaller, so an icon in this slot keeps its own size. Give it `size={32}`.

<EmptyState
  titleText="Create your first project"
  subtitleText="Projects hold the files, comments and people for one piece of work."
>
  <Folder slot="illustration" />
  <Button icon={Add}>Create project</Button>
  <Button kind="ghost">Import files</Button>
</EmptyState>

## Kinds

Set `kind` for a common reason an area is empty. It sets the title and subtitle; `titleText`, `subtitleText` and their slots replace them. Put the pictogram in the `illustration` slot yourself, so your bundle holds only the ones you use. These are the suggested ones:

| `kind` | Pictogram | Why |
| :--- | :--- | :--- |
| `"error"` | `Warning_02` | A circle with an exclamation mark, the shape of Carbon's error icon. A triangle means a warning. |
| `"permission"` | `Lock_01` | The content exists, but it is closed to you. |
| `"not-found"` | `Binocular` | Something was looked for and is not there, as in the no-results example below. |
| `"no-data"` | `DataSet` | An empty table that fills in once data arrives. |
| `"offline"` | `OperateOffline` | A broken connection, not a broken page. |

To translate the text across an app, return it from [`setTranslateContext`](/internationalization). The ids, such as `errorTitle` and `offlineSubtitle`, are in `i18n/strings.json`. `translateWithId` does the same for one empty state.

### Error

`kind="error"` adds a Retry button that dispatches `retry`. Load again in the handler. Actions in the default slot replace the button, for example a link to a status page; `retryText` changes its text.

When the button goes away with the empty state, focus moves to the closest element around it that is left. Make that a region with a name, as below, so that a screen reader says where focus is. Focus stays where it is if your handler moved it. The same goes for [suggestions](#ways-out-of-too-many-filters).

The empty state doesn't announce itself, because it can't tell a load that failed just now from a page that arrived with the error. Call `announce` from the code that knows the request failed, once.

<FileSource src="/framed/EmptyState/EmptyStateRetry" />

### Permission

<EmptyState kind="permission">
  <Lock slot="illustration" />
  <Button kind="tertiary">Request access</Button>
</EmptyState>

### Not found

For a search or filter with no matches, write your own text, as in [No results](#no-results).

<EmptyState kind="not-found">
  <Binocular slot="illustration" />
</EmptyState>

### No data

<EmptyState kind="no-data">
  <DataSet slot="illustration" />
  <Button icon={Add}>Add data</Button>
</EmptyState>

### Offline

Show `kind="offline"` where content couldn't load because the browser is offline. Keep content that has already loaded, and say the connection dropped with an `InlineNotification` above it, so the rest of the page stays usable. [SavingStatus](/components/SavingStatus) does the same for unsaved changes. Follow the window's `online` and `offline` events.

<FileSource src="/framed/EmptyState/EmptyStateOffline" />

## No results

For a search or filter with no matches, offer a way back.

To have screen readers announce it, put the empty state in an element with `role="status"` that is always on the page. Screen readers often skip a live region that appears with its content already inside, so a `role` on the `EmptyState` itself is not reliable.

<FileSource src="/framed/EmptyState/EmptyStateNoResults" />

## Ways out of too many filters

When no row matches every filter, say which one is in the way. Each of the `suggestions` is a button with the number of results it leads to. `relaxFilters` works them out for the `filters` of a [DataTable](/components/DataTable#by-column) or a [FilterPanel](/components/FilterPanel). It leaves out one filter, or two when no single one helps, and returns three ways at most, the fewest results first.

After a press the button is gone, so move the focus to the number of results. Set `align` to `"start"` where the empty state takes the place of a list.

<FileSource src="/framed/EmptyState/EmptyStateSuggestions" />

Name the results with `resultsText`, such as "2 payments". Screen readers hear it as part of the button's name.

## Subtitle slot

Use the `subtitleChildren` slot for a subtitle with a link. `titleChildren` does the same for the title.

<EmptyState titleText="You don't have access to Billing">
  <Lock slot="illustration" />
  <svelte:fragment slot="subtitleChildren">
    Ask a workspace admin, or <a href="#roles">read about roles</a>.
  </svelte:fragment>
  <Button kind="tertiary">Request access</Button>
</EmptyState>

## Small size

Set `size` to `"sm"` in a card, drawer or table body. It works with every `kind`; the Retry button is small too.

<EmptyState size="sm" titleText="Your bag is empty" subtitleText="Items you add show up here.">
  <ShoppingCart slot="illustration" />
  <Button kind="tertiary" size="small">Continue shopping</Button>
</EmptyState>

<EmptyState size="sm" kind="error">
  <Warning slot="illustration" />
</EmptyState>

## Heading level

Inside a [Section](/components/Heading), the title is one level below the section's heading; elsewhere it is an `h3`. Set `headingLevel` to fit the page outline.

<EmptyState headingLevel={2} titleText="No reports yet" subtitleText="Reports you schedule appear here." />
