---
components: ["EmptyState"]
description: Empty states fill a panel, card or table that has nothing to show yet, with an illustration, a title, a line of explanation and the action that fills it.
---

<script>
  import { Button, EmptyState } from "carbon-components-svelte";
  import Add from "carbon-icons-svelte/lib/Add.svelte";
  import Folder from "carbon-pictograms-svelte/lib/Folder.svelte";
  import Lock from "carbon-pictograms-svelte/lib/Lock_01.svelte";
  import ShoppingCart from "carbon-pictograms-svelte/lib/ShoppingCart.svelte";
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

Set `size` to `"sm"` in a card, drawer or table body.

<EmptyState size="sm" titleText="Your bag is empty" subtitleText="Items you add show up here.">
  <ShoppingCart slot="illustration" />
  <Button kind="tertiary" size="small">Continue shopping</Button>
</EmptyState>

## Heading level

Inside a [Section](/components/Heading), the title is one level below the section's heading; elsewhere it is an `h3`. Set `headingLevel` to fit the page outline.

<EmptyState headingLevel={2} titleText="No reports yet" subtitleText="Reports you schedule appear here." />
