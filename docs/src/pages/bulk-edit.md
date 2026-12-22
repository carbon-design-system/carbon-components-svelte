---
title: Bulk edit
layout: guide
description: "A recipe for changing one value on many rows of a table: preview the change, say which rows can't take it, and offer Undo afterwards."
---

## Try it

Select a few people, press "Change role", and choose "Administrator". The dialog counts what will change and names the people who keep their role.

<FileSource src="/framed/BulkEdit/BulkEdit" />

The flow is a [DataTable](/components/DataTable#actions-toolbar) with batch actions, a [Modal](/components/Modal) with a [RadioButtonGroup](/components/RadioButtonGroup), and an [InlineNotification](/components/InlineNotification). The `save` function stands in for your request, and the checkbox under the table makes it fail once.

## A recipe, not a component

The library has the parts but no `BulkEdit` component. The field, the reasons a row can't change, and the words for both come from your app, so copy the example and edit it.

## In the dialog

| Moment | Rule |
| --- | --- |
| Before a choice | The button says "Change role". Don't disable it. Pressing it without a choice shows the error on the field. |
| After a choice | Count the rows by the value they have now. The table has at most one row per role, however many people are selected. |
| Rows that can't change | Give the reason, with up to three names and then "and 10 more". Change the other rows. |
| Rows that already match | Count them apart, so the numbers add up to the selection. |
| The button | Name the action and the number of rows that change: "Change role for 5 people" when 8 are selected and 3 stay as they are. |

## Saving

| Moment | Rule |
| --- | --- |
| While the request runs | Set `loadingStatus` on the Modal to `"active"`. |
| The request fails | Keep the dialog open with the choice in place, and show the error at the top. |
| The request succeeds | Close the dialog. Keep the rows selected, so the next action can use them. Focus returns to "Change role". |
| Undo | Offer it in a notification that stays until it is closed. Undo removes the button that has focus, so move focus back to "Change role". |

Check every rule on the server too. The page's copy of the rows can be out of date, so send the ids and the new value, and let the server refuse a row.

## Spacing

| Part | Size | Set with |
| --- | --- | --- |
| Dialog | Small | `size="sm"` on the Modal |
| Between the field, the preview, and the warning | 32px | `<Stack gap={7}>` |
| Between a heading and its table | 16px | `<Stack gap={5}>` |
| Preview rows | 32px | `size="short"` on the DataTable |
| "What changes" | 14px, semibold | `<Text type="heading-compact-01">` |
| Between the notification and the table on the page | 16px | `<Stack gap={5}>` |
