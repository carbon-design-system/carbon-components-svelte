---
components: ["WordCloudChart"]
description: Word cloud chart draws words in the size of their value, for a first look at what a lot of text is about.
keywords: ["tag cloud", "text", "words", "terms", "feedback"]
---

<script>
  import { WordCloudChart } from "carbon-components-svelte/viz";

  /** @type {Array<[string, Record<string, number>]>} */
  const tones = [
    [
      "Good",
      {
        "on time": 148,
        "well packed": 96,
        friendly: 74,
        fast: 118,
        "easy to reach": 41,
        careful: 33,
        clean: 24,
        helpful: 52,
      },
    ],
    [
      "Bad",
      {
        late: 131,
        "no notice": 88,
        "wrong address": 37,
        damaged: 63,
        "wet boxes": 29,
        "missing parts": 57,
        "no answer": 46,
        "twice delivered": 14,
        unlabeled: 21,
        "wrong dock": 26,
        "broken seal": 18,
      },
    ],
    [
      "Other",
      {
        customs: 71,
        invoice: 59,
        pallet: 44,
        ramp: 31,
        evening: 19,
        driver: 66,
        forklift: 23,
        tracking: 82,
        signature: 27,
      },
    ],
  ];
  const words = tones.flatMap(([tone, list]) =>
    Object.entries(list).map(([word, count]) => ({ tone, word, count })),
  );

  let selected = "late";
</script>

## Basic

Import `WordCloudChart` from `carbon-components-svelte/viz` and load `carbon-components-svelte/css/viz.css` after `all.css`. With a single-theme stylesheet such as `g100.css`, load the matching `viz-g100.css` instead.

Use it for a first look at what people write about. A long word looks larger than a short one of the same value, so when the count matters, use [RankBars](/components/RankBars).

Rows of the same word are summed. The area of a word goes with its value, and the largest is in the middle.

<WordCloudChart data={words} word="word" value="count" toolbar title="What customers write" subtitle="Words in 640 reviews" />

## Groups

Set `group` to color the words. The legend hides and shows the groups. The colors are mixed with the color of the text, so that small words can be read.

<WordCloudChart data={words} word="word" value="count" group="tone" toolbar title="What customers write" subtitle="Words in 640 reviews" />

## Room

When a word has no room, all words are drawn smaller. At half of `maxSize`, the smallest are left out instead, and the chart says how many. The data table has them all.

<WordCloudChart data={words} word="word" value="count" height={120} maxSize={72} toolbar title="What customers write" />

Set `maxWords` to draw only the largest words.

<WordCloudChart data={words} word="word" value="count" height={160} maxWords={10} title="The ten most common" />

## Select

Set `selectable` to select a word. The `select` event has the `rows` of the word.

<WordCloudChart data={words} word="word" value="count" group="tone" selectable bind:selected title="What customers write" />

<div>Selected: {selected ?? "none"}</div>

## Loading and empty

<WordCloudChart word="word" value="count" loading title="What customers write" />

<WordCloudChart word="word" value="count" emptyText="No reviews yet" title="What customers write" />

## Accessibility

The chart is one tab stop and works as a slider, with one step per word. The arrow keys go through the words from the largest to the smallest, and each is read with its value and its group, such as "late: 131, Bad". Enter or Space selects. The description names the three largest words and how many are left out. `summary` and `leftOutLabel` change the words.

In high contrast, all words have the color of the text, and a line under each has the color of its group.
