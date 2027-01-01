---
title: Report
layout: guide
description: "A recipe for a page of numbers: facts, a chart that sets the period, a table of totals that open, and rules for when these get in each other's way."
---

## Try it

Drag a handle of the chart to change the months of the page. Show the change instead of the cost, and open an amount to see its charges.

<FileSource src="/framed/Report/Report" />

The months, what is shown and the open amount are in the address, so a link opens the report as its sender saw it. The sample data stands in for your server.

## The parts

| On the page | Made with |
| --- | --- |
| The facts | [KpiCard](/components/KpiCard) |
| The chart that sets the months | [BarChart](/components/BarChart#range) with `brushable` |
| The steps of color and their legend | [HeatCell](/components/HeatCell) and `HeatLegend` |
| The line for twelve months | [Sparkline](/components/Sparkline), in a column with a [`priority`](/components/DataTable#priority-by-width) so that it leaves on a phone |
| Marks for missing, estimated and unusual amounts | [Toggletip](/components/Toggletip), see [Missing and estimated values](/components/DataTable#missing-and-estimated-values) |
| Amounts that open | [Link](/components/Link) and `queryParam`, see [Totals that open](/components/DataTable#totals-that-open) |
| Small bars over the charges | [ColumnProfile](/components/ColumnProfile) |
| The terms of the commitments | [TimelineBar](/components/TimelineBar) |

There is no `Report` component. What to count, compare and mark comes from your app, so copy the example and edit it.

## Numbers that agree

| Case | Rule |
| --- | --- |
| The same sum in several places | The facts, the chart, the total row and the charges come from one function. |
| A month is missing | Show a dash for its change. Leave that service and region out of the change of every total too, or it looks like a drop. |
| The line for twelve months | Leave out a month that misses something, for the same reason. |
| No earlier months to compare with | Disable "Change" and say why. |
| A filter on the charges | The count and the sum follow it: "3 of 12 charges, $34,045". |

## Colors that don't compete

| Case | Rule |
| --- | --- |
| Blue in the chart means picked | Use `scale="teal"` in the table, where blue would mean high. |
| Steps of color and small graphics in one table | Color the columns that share a measure. Put a graphic only in a column outside of them. |
| A link or a mark on a colored cell | Both take the text color of the cell. |
| The edges of the steps | Use round numbers that follow the choice, not the rows: 2K a month for cost, 0.5% for share, 2% for change. Say them in the legend. Color the number people read: 3.97% shown as 4.0% gets the color of 4%. |
