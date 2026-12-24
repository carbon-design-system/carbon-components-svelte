---
components: ["Citation"]
description: A citation is a sentence and the numbers of the sources it stands on, each of which opens a card with that source.
keywords: ["source", "reference", "footnote", "AI", "chat"]
---

<script>
  import { Citation } from "carbon-components-svelte";
</script>

## Basic

Wrap a sentence in Citation and pass the numbers of its `sources`. Each number opens a card on hover, on keyboard focus and with a tap, and the sentence is marked while its card is open. What the card shows is up to you: the `card` slot gets the `source`. Show the words that were read, so a reader can check the sentence without leaving the page.

Set `labelText` to name each number with the title of its source. Without it, a screen reader says only "Source 2".

The numbers stay with the last word of the sentence, and are left out when somebody copies the text.

<FileSource src="/framed/Citation/Citation" />

## A source that can't be opened

For a page that was moved or deleted, show the words that were read then, with their date and no link. For a page that the reader may not open, name only the place and give a way to ask for access. Its title and text stay hidden, also in `labelText`.

<FileSource src="/framed/Citation/CitationStates" />

## With a list of sources

Bind one `active` to every Citation of a text, and set it from a list of the sources. Every sentence that stands on that source is marked. `active` is also the number of the source whose card is open.

<FileSource src="/framed/Citation/CitationList" />

## Accessibility

Each number is a button that says whether its card is open. <DocKbd label="Tab" /> goes from the number into the card, and <DocKbd label="Escape" /> closes it and returns to the number. The box is 18px high, and takes a press in 24px. In high contrast mode, the marked sentence has the system's highlight colors.

The card is a [HoverCard](/components/HoverCard) with `openOnTap`.
