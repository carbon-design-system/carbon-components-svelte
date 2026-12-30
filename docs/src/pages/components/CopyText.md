---
components: ["CopyText"]
description: Copy text renders a value inline with a compact copy button beside it, for endpoints, IDs, and other single values in a sentence or list.
---

<script>
  import { CopyText, DataTable, DescriptionList, DescriptionListItem, Text } from "carbon-components-svelte";
</script>

## Basic

Pass the value as the default slot. By default, the button copies the rendered text at click time using the native [Clipboard API](https://developer.mozilla.org/en-US/docs/Web/API/Clipboard/writeText), with a `document.execCommand("copy")` fallback when that API is unavailable or rejects. For a standalone icon button, use [CopyButton](/components/CopyButton); for a labeled, editable-looking field, use [CopyInput](/components/CopyInput).

<CopyText>postgres-prod-01.acme.io:5432</CopyText>

## Text

Set `text` to the string to copy. Use it when the copied value differs from what is displayed, such as a truncated URL. When the default slot is empty, `text` is also rendered as the value.

<CopyText text="https://api.acme.io/webhooks/incoming/f8a2c91d">https://api.acme.io/…/f8a2c91d</CopyText>

<CopyText text="f8a2c91d" />

## Short form

Set `short` to the number of characters to show of an id that is too long, such as a commit, an image digest or a trace. The button copies all of `text`. All of it is also in a tooltip on hover and focus, and screen readers hear it as the description of the short form. The value is set in monospace.

<CopyText text="697189126cdfeb13f6f5f31f462ba2ff366cbe66" short={7} feedback="All 40 copied" />

Count the part that says what kind of id it is, so that enough of the id shows.

<CopyText text="sha256:6e1f3ab07c91d2e84f5b60a7c3d9184e2b7f05a6c8d1e39f42b07a5c6d8e9f10" short={19} />

## Link

Set `href` to make the value a link. With `short`, the tooltip belongs to the link.

<CopyText text="697189126cdfeb13f6f5f31f462ba2ff366cbe66" short={7} href="#/commit" feedback="All 40 copied" />

## Masked value

Show a masked value in the slot and set `text` to the secret. The button copies the full value, and the page shows only the mask.

<CopyText text="acme_live_4f9e2b7c1d8a3f9a">acme_live_••••••••3f9a</CopyText>

## Monospace

Use the monospace family for ids, hashes and keys. Wrap the value in `Text` with `family="mono"`, and set `tag="span"` to keep it inline.

<CopyText text="7c4f2e1a9b3d"><Text tag="span" type="code-02" family="mono">7c4f2e1a9b3d</Text></CopyText>

## Inline in text

The value and button flow inline, so `CopyText` sits inside a sentence. Long values wrap, and the button stays on the last line of the value.

<Text>Send requests to <CopyText>https://api.acme.io/v1</CopyText> with your API token in the <code>Authorization</code> header.</Text>

## Custom feedback

Set `feedback` to customize the message shown after copying. Set `errorFeedback` to customize the message shown when copying fails (default `"Failed to copy"`). Set `feedbackTimeout` to change how long feedback stays visible, in milliseconds (default `2000`).

<CopyText text="f8a2c91d" feedback="Webhook ID copied" feedbackTimeout={4000} />

## Icon description

Set `iconDescription` to change the button's accessible name and hover tooltip. The value describes the button, so screen readers announce "Copy to clipboard" followed by the value. Each button on a page stays distinct with the default name.

<CopyText text="postgres-prod-01.acme.io:5432" iconDescription="Copy endpoint" />

## Copy behavior

Pass a function to `copy` to replace the default clipboard behavior. It receives the resolved text. On failure it should reject, so the button shows `errorFeedback` and dispatches `copy:error`. The component dispatches `copy` after a successful copy.

<CopyText text="f8a2c91d" copy={(text) => navigator.clipboard.writeText(text.toUpperCase())} />

## Tooltip

The button shows a portalled tooltip on hover and focus, and the same surface shows the feedback after copying. Set `tooltipAlign` to place it, with Popover's `align` names; see [CopyButton](/components/CopyButton#hover-tooltip) for the full behavior.

<CopyText text="f8a2c91d" tooltipAlign="right" />

## Description list

Place `CopyText` in a `DescriptionListItem` to make one value copyable. The value is copied as rendered, or set `text` to copy something different from what is displayed.

<DescriptionList>
  <DescriptionListItem term="Name">postgres-prod-01</DescriptionListItem>
  <DescriptionListItem term="Endpoint"><CopyText>postgres-prod-01.acme.io:5432</CopyText></DescriptionListItem>
  <DescriptionListItem term="Webhook"><CopyText text="https://api.acme.io/webhooks/incoming/f8a2c91d">https://api.acme.io/…/f8a2c91d</CopyText></DescriptionListItem>
  <DescriptionListItem term="Region">us-east-1</DescriptionListItem>
</DescriptionList>

## Data table

Render `CopyText` in the `cell` slot to make a column copyable. A long value wraps in a narrow cell, and the button stays at the end of its last line.

<DataTable
  headers={[
    { key: "name", value: "Name" },
    { key: "id", value: "Instance ID" },
    { key: "region", value: "Region" },
  ]}
  rows={[
    { id: "i-0a4f2e1c9b3d7e601", name: "web-01", region: "us-east-1" },
    { id: "i-0b8c3d5e7f9a1b246", name: "web-02", region: "us-east-1" },
    { id: "i-0c1d2e3f4a5b6c789", name: "worker-01", region: "eu-west-1" },
  ]}
>
  <svelte:fragment slot="cell" let:cell>
    {#if cell.key === "id"}
      <CopyText><Text tag="span" type="inherit" family="mono">{cell.value}</Text></CopyText>
    {:else}
      {cell.value}
    {/if}
  </svelte:fragment>
</DataTable>
