---
components: ["ProposedChange"]
description: Proposed changes show what an assistant or a colleague would write, in its place, before it holds.
keywords: ["ai", "assistant", "suggestion", "review", "accept"]
---

<script>
  import { ProposedChange, Stack, TextInput } from "carbon-components-svelte";
</script>

## Default

A dashed box stands around a value that doesn't hold yet, with the value of today below it. Once `status` is `"accepted"` or `"dismissed"`, the box is gone and the content looks like any other. The component never changes `status` or the value. The page does.

<div style="inline-size: 20rem">
  <ProposedChange from="Frankfurt">Frankfurt (Oder)</ProposedChange>
</div>

To show how a change reads after it was made, use a [ValueChange](/components/ValueChange) or a [TextChange](/components/TextChange).

## Around a field

Give `describedby` from the slot to the field, so that screen readers read "Proposed, today 15:30" with it. The field stays the same one when the change is accepted, so it keeps the focus.

<Stack gap={6} style="inline-size: 20rem">
  <ProposedChange from="15:30" let:describedby>
    <TextInput labelText="Cut-off" value="15:00" aria-describedby={describedby} />
  </ProposedChange>
  <ProposedChange from="20,000" fromPosition="end" let:describedby>
    <TextInput hideLabel labelText="Payments in a file" value="10,000" aria-describedby={describedby} />
  </ProposedChange>
</Stack>

Set `fromPosition` to `"none"` if the page shows the value of today elsewhere, such as in the next column. Still set `from`, which screen readers read.

## In a table

Set `pressable` for a value that has no control of its own. The box is then a toggle button. Use `selected` for all that share one reason, so people decide once: here one button accepts every town. A proposal with `warn` isn't like the others, and stays behind.

<FileSource src="/framed/ProposedChange/ProposedChangeTable" />

`warnText` is read by screen readers and shows on hover. Write it next to the button that accepts, too.

## In a sentence

Set `inline` for words in a sentence. Without content, the box is empty: what stood there would go.

<p>
  Approval ends at <ProposedChange inline from="15:00">14:30</ProposedChange>. Then lock the file<ProposedChange inline from="twice" />.
</p>

The value of today is hidden by default. Show it in the margin, or set `fromPosition` to `"end"`.

## Rules for the page

- When people type in a field, set `status` to `"dismissed"` for its proposal: the value is now theirs.
- Don't propose anything in a field while somebody types in it.
- Don't move the focus to a proposal.
- Undo everything that was accepted together in one step.

## Translation

Set `descriptionText` to change what screen readers read. `removed` is `true` when the box is empty.

```svelte
<ProposedChange
  from="15:30"
  descriptionText={(from, removed) =>
    removed ? `Entfällt, heute ${from}` : `Vorschlag, heute ${from}`}
>
  15:00
</ProposedChange>
```
