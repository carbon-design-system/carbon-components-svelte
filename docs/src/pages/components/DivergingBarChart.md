---
components: ["DivergingBarChart"]
description: Diverging bar chart shows to which side people lean, with the answers of a survey on both sides of one line.
keywords: ["agree", "likert", "opinion", "sentiment", "survey"]
---

<script>
  import { DivergingBarChart } from "carbon-components-svelte/viz";

  const answers = ["Strongly disagree", "Disagree", "Neutral", "Agree", "Strongly agree"];
  const survey = Object.entries({
    "Deliveries arrive on time": [4, 11, 15, 46, 24],
    "I can reach a person when something is wrong": [14, 27, 21, 28, 10],
    "Prices are clear": [6, 14, 24, 39, 17],
    "The portal is easy to use": [19, 31, 12, 25, 13],
  }).flatMap(([question, counts]) =>
    counts.map((count, i) => ({ question, answer: answers[i], count })),
  );
  const votes = Object.entries({
    Night: [38, 12],
    Late: [21, 34],
    Early: [9, 47],
  }).flatMap(([shift, counts]) =>
    counts.map((count, i) => ({ shift, vote: ["Against", "For"][i], count })),
  );
</script>

## Basic

Import `DivergingBarChart` from `carbon-components-svelte/viz` and load `carbon-components-svelte/css/viz.css` after `all.css`. With a single-theme stylesheet such as `g100.css`, load the matching `viz-g100.css` instead.

Use it for answers that have two sides, such as disagree and agree. When the parts have no middle, use a [StackedBar](/components/StackedBar).

Pass one row per bar and answer, with the question in `x`, the count in `y` and the answer in `series`. Set `order` to the answers from one end to the other. Half of the `middle` answer lies on each side, so it pushes the bar to neither.

The numbers beside a bar are the sums of its sides, without the middle. Set `sides` to name them.

<DivergingBarChart data={survey} x="question" y="count" series="answer" order={answers} middle="Neutral" sides={["Disagree", "Agree"]} title="Customer survey" subtitle="Share of answers" />

## Amounts

Bars show the shares of their own total. Set `mode` to `"amount"` to compare the amounts, and `hue` for other colors. With one part on each side there are no sums, since the bar says them.

<DivergingBarChart data={votes} x="shift" y="count" series="vote" mode="amount" hue="purple-teal" title="New shift plan, votes" />

## Highlight

Set `highlight` to the bars or the answers to talk about. The rest turn gray.

<DivergingBarChart data={survey} x="question" y="count" series="answer" order={answers} middle="Neutral" highlight={["The portal is easy to use"]} title="Half find the portal hard to use" />

## Accessibility

The chart is a table, with a row per bar. A screen reader reads the name of each part with its number, and the sums of both sides. Numbers show inside the parts that have room for them, and in a tooltip on every part. The two ends differ in lightness from the middle, so the strength of an answer reads without color.
