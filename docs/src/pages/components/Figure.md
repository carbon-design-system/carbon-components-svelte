---
components: ["Figure"]
description: Figures put the same title and actions above a table, a chart, code or an image, in an article, a report or an answer of an assistant.
keywords: ["caption", "copy", "expand", "fullscreen"]
---

<script>
  import { CodeSnippet, Figure } from "carbon-components-svelte";

  const query = "max_over_time(node_memory[7d])";
</script>

## Basic

Set `titleText` and put the content inside. The title names the figure for screen readers, and also a [DataTable](/components/DataTable) without a title of its own. Leave out the title of the content, since the figure has it. Set `descriptionText` for a smaller second line.

<FileSource src="/framed/Figure/FigureBasic" />

## Copy

Set `copyText` to add a Copy button. It copies that text, so a table can be copied as CSV and a chart as its numbers. The figure dispatches `copy`, or `copy:error` when copying fails. Hide the button of a [CodeSnippet](/components/CodeSnippet) with `hideCopyButton`, so there is only one.

<Figure titleText="PromQL" copyText={query}>
  <CodeSnippet type="multi" hideCopyButton code={query} />
</Figure>

## Expanded

Put a larger version in the `expanded` slot to add an Open button, which shows it in a large [Modal](/components/Modal): all the rows with search and sorting, or a taller chart. It renders the first time it opens. Set `expandedDescriptionText` when the modal shows more than the figure does, and bind `open` to open it from somewhere else.

<FileSource src="/framed/Figure/FigureExpanded" />

## Actions

Use the `actions` slot for more buttons, as `ActionBarButton`s. They go between Copy and Open. The actions are one tab stop, and the arrow keys move between them. A long title takes the room of all but three of them, and the rest move into a "More" menu, as in an [ActionBar](/components/ActionBar).

<FileSource src="/framed/Figure/FigureActions" />

## Wide content

Set `scrollable` for content that has a fixed width, such as a diagram. It scrolls sideways in its own box, which becomes a tab stop only when the content is wider than the figure. `DataTable` and `CodeSnippet` scroll by themselves and don't need it.

<FileSource src="/framed/Figure/FigureScrollable" />

## In running copy

[Prose](/components/Prose) gives a figure the same space above and below as any other component.

<FileSource src="/framed/Figure/FigureProse" />
