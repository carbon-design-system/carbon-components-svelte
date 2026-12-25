---
components: ["ItemLabel"]
description: Item labels name a person, file or other item with a title and a smaller second line, in table cells, list items and tiles.
---

<script>
  import { ContainedList, ContainedListItem, ItemLabel, Link, Tag, Tile, UserAvatar } from "carbon-components-svelte";
  import Document from "carbon-icons-svelte/lib/Document.svelte";
</script>

## Basic

Set `titleText` for the first line and `subtitleText` for the smaller second line.

<ItemLabel titleText="Ada Lovelace" subtitleText="ada@example.com" />

## Avatar or icon

Use the `start` slot for an avatar or icon. It stays beside the first two lines when the text wraps.

<ItemLabel titleText="Ada Lovelace" subtitleText="ada@example.com">
  <UserAvatar slot="start" size="sm" name="Ada Lovelace" imageDescription="" backgroundColor="auto" />
</ItemLabel>

## Status or date

Use the `end` slot for a tag, date or other short detail. It moves below the text when there is no room beside it.

<ContainedList labelText="Reports">
  <ContainedListItem>
    <ItemLabel titleText="Quarterly report" subtitleText="Edited today">
      <Document slot="start" />
      <Tag slot="end">Draft</Tag>
    </ItemLabel>
  </ContainedListItem>
  <ContainedListItem>
    <ItemLabel titleText="Annual report" subtitleText="Edited March 4">
      <Document slot="start" />
      <Tag slot="end" type="green">Final</Tag>
    </ItemLabel>
  </ContainedListItem>
</ContainedList>

## Link

Set `href` to make the title a link. The rest of the label isn't part of the link, so its name stays short for screen readers. The label forwards the link's `click` event.

For a link that needs more than an `href`, such as a `target`, put a `Link` in the `titleChildren` slot.

<ItemLabel href="#reports" titleText="Quarterly report" subtitleText="Finance" />

## In a table

Use the `cell` slot of a [DataTable](/components/DataTable) to put a label in a cell. The `"tall"` row size leaves room for two lines.

<FileSource src="/framed/ItemLabel/ItemLabelDataTable" />

## Heading variant

Set `variant` to `"heading"` for a semibold title that names a whole tile. It changes only the look. When the title should appear in the page outline, put a [Heading](/components/Heading) in the `titleChildren` slot.

<Tile>
  <ItemLabel variant="heading" titleText="Order platform" subtitleText="Updated today">
    <Tag slot="end" type="green">Healthy</Tag>
  </ItemLabel>
</Tile>

## Long text

Text wraps by default. Set `truncate` to `true` to keep each line on one line. Text that is cut off ends in an ellipsis and shows in full in a native tooltip.

<Tile style="max-width: 16rem">
  <ItemLabel
    truncate
    titleText="Reconcile the supplier invoices for the third quarter"
    subtitleText="Assigned to the finance operations team"
  />
</Tile>

## Custom text

Use the `titleChildren` and `subtitleChildren` slots for custom content in either line.

<ItemLabel titleText="Quarterly report">
  <svelte:fragment slot="subtitleChildren">
    Shared by <Link size="sm" href="#ada">Ada Lovelace</Link>
  </svelte:fragment>
</ItemLabel>
