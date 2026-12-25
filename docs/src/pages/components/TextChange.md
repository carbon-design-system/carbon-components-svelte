---
components: ["TextChange"]
description: Text changes show the new version of a text with its new words tinted, and the text before the change above it on request.
---

<script>
  import { TextChange } from "carbon-components-svelte";
</script>

## Basic

Set `before` and `after` to the two versions. The new text shows alone, with the words that came in tinted green. A text that was rewritten has no tints.

<TextChange
  before="The batch starts at 02:00, and the report arrives two hours later."
  after="The batch starts at 04:00, and the report arrives two hours later."
/>

## Show the text before

Set `showBefore` to `true` to show the whole text before the change above the new one, with the words that went tinted red. Bind it to a button beside the text.

<FileSource src="/framed/TextChange/TextChangeToggle" />

## Heading

Each text is a paragraph. Set `tag` to change its element. The text takes the type style of what is around it.

<TextChange tag="h3" before="Plan for January" after="Plan for February" />

## Translation

Set `beforeText` and `afterText` to translate the captions.

<TextChange
  showBefore
  beforeText="Vorher"
  afterText="Jetzt"
  before="Der Lauf beginnt um 02:00 Uhr."
  after="Der Lauf beginnt um 04:00 Uhr."
/>

## Languages without spaces

Words are compared between spaces. In a language that writes without them, such as Japanese or Thai, the tint covers the whole phrase around a change.
