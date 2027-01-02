---
title: Cost beside a form
layout: guide
description: "A recipe for a form whose choices cost money: each choice has its price, a panel beside the form adds them up, and the total is compared with a budget."
keywords: ["cost", "estimate", "price", "pricing", "calculator", "budget", "total", "approval"]
---

## Try it

What does a copy in another zone cost, and does the database still fit the budget?

<FileSource src="/framed/CostEstimate/CostEstimate" app />

| State | How to see it |
| --- | --- |
| Over the budget | Choose "1 copy" |
| A field that can't be read | Empty "Storage", or enter 9000 |
| A price that changed | Choose "Dublin", enter a name, then press "Create database" |
| A failed request | Enter a name, turn off the network in your browser's developer tools, then press "Create database" |
| A slow answer | Run `sessionStorage.delay = 3000` in the console of the example, then reload it |
| No prices | Open the example in a new tab, run `sessionStorage.delay = 9000` in its console, reload it, and turn off the network before the prices come |

## The parts

| On the page | Made with |
| --- | --- |
| The form | [createForm](/components/Form), with the prices in the labels of a [Dropdown](/components/Dropdown), [RadioTiles](/components/RadioTile) and [RadioButtons](/components/RadioButton) |
| The costs | [DescriptionList](/components/DescriptionList#summary) with `layout="summary"`, in a [Tile](/components/Tile) |
| Old and new total | [ValueChange](/components/ValueChange) |
| The total for a screen reader | [announce](/components/Announcer) with a `channel` and a `debounce` |
| The panel that stays in view | `position: sticky` in the page's own CSS |

There is no `CostEstimate` component. The prices, the budget and the requests come from your app, so copy the example and edit it.

## The prices

| Case | Rule |
| --- | --- |
| A choice | It has its price or its difference in its label, before anyone tries it. The panel only adds up. |
| A line | Each is rounded to cents by itself, so that the lines add up to the total. |
| A month | 730 hours. Say so once, beside the price for an hour, and say once whether VAT is in it. |
| Something without a cost | "Included", not €0.00. |

## The panel

| Case | Rule |
| --- | --- |
| A change | The numbers change. Nothing moves or lights up. |
| A field that can't be read | The total says what it leaves out: "€103.95 without storage". The budget waits for the whole sum. |
| A screen reader | It hears the total one second after the last change, and nothing when the page opens. |
| A panel higher than the window | It scrolls with the page, so that the total can always be reached. |
| A phone | The panel stands right above the button, and doesn't stick. |
| No prices | The form still works. The panel says that the costs are missing, with "Try again". |

## The button

| Case | Rule |
| --- | --- |
| Over the budget | The panel says by how much, and who approves it. The button says "Ask for approval", as that is what it does. |
| The price changed since the page opened | The server compares it with the total on the page, and creates nothing. Both totals are shown, the form stays as it is, and the focus stays on the button. |
| A failed request | The form stays as it is, with the error above the button. |
