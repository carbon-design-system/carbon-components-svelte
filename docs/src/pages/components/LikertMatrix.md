---
components: ["LikertMatrix"]
description: Likert matrices ask several statements on the same scale, as a grid of radios that stacks into one card per statement in a narrow container.
keywords: ["likert", "matrix", "grid", "survey", "questionnaire", "agreement", "rating"]
---

<script>
  import { Box, LayoutDirection, LikertMatrix } from "carbon-components-svelte";

  const statements = [
    { id: "signup", text: "Creating my account was quick." },
    { id: "invite", text: "Inviting my team was easy." },
    { id: "import", text: "Importing my data worked the first time." },
  ];
</script>

## Basic

Pass `statements`, one row each with a unique id and its text, and set `legendText` to what they are about. Each point of the scale is a column. A row is one native radio group, a fieldset named by its statement, so arrow keys move the answer within a row and <DocKbd label="Tab" /> moves to the next statement. A screen reader announces the statement as it enters the group, then each radio by its point, such as "Agree".

<LikertMatrix legendText="How much do you agree with each statement about setting up?" {statements} />

## Hidden legend

Hide the legend visually by setting `hideLegend` to `true`. The legend remains available to screen readers.

<LikertMatrix hideLegend legendText="How much do you agree with each statement about setting up?" {statements} />

## Custom legend

Use the `legendChildren` slot to provide custom legend content.

<LikertMatrix {statements}>
  <svelte:fragment slot="legendChildren">
    How much do you agree with each statement about setting up <strong>Acme Billing</strong>?
  </svelte:fragment>
</LikertMatrix>

## Presets

Set `preset` to start from a common scale. `"likert"` is the default; set `levels` to `7` for the longer scale.

<LikertMatrix levels={7} legendText="How much do you agree with each statement about your first week?" {statements} />

### CSAT

Set `preset` to `"csat"` for satisfaction, from "Very dissatisfied" to "Very satisfied".

<LikertMatrix
  preset="csat"
  legendText="How satisfied were you with each step?"
  statements={[
    { id: "plan", text: "Choosing a plan" },
    { id: "pay", text: "Entering payment details" },
  ]}
/>

## Custom points

Set `points` to use your own scale, lowest first. A point takes a `value` (a number or a string) and a `label`, which is the column heading and the name of each radio.

<LikertMatrix
  legendText="How often do you use each feature?"
  points={[
    { value: "never", label: "Never" },
    { value: "monthly", label: "Monthly" },
    { value: "weekly", label: "Weekly" },
    { value: "daily", label: "Daily" },
  ]}
  statements={[
    { id: "reports", text: "Scheduled reports" },
    { id: "alerts", text: "Budget alerts" },
    { id: "exports", text: "CSV exports" },
  ]}
/>

## Translated labels

Set `labels` to replace the preset's headings, lowest first. A missing entry keeps its default. To translate the presets across an app, return their text from `setTranslateContext`; the ids, such as `stronglyAgree`, are in `i18n/strings.json`.

<LikertMatrix
  labels={["Muy en desacuerdo", "En desacuerdo", "Ni de acuerdo ni en desacuerdo", "De acuerdo", "Muy de acuerdo"]}
  legendText="¿Qué tan de acuerdo está con cada afirmación sobre la configuración?"
  statements={[
    { id: "signup", text: "Crear mi cuenta fue rápido." },
    { id: "invite", text: "Invitar a mi equipo fue fácil." },
  ]}
/>

## Narrow containers

The matrix measures its own container, not the window. While the statements column and a 72px column for each point fit, it is a grid with the headings above the radios. Below that, each statement becomes a card with its own labeled options, so a 7-point matrix of ten statements stays usable on a phone. The groups and names are the same in both layouts.

<Box maxWidth="20rem">
  <LikertMatrix legendText="How much do you agree with each statement about setting up?" {statements} />
</Box>

## Small size

Set `size` to `"sm"` for a grid of settings in a side panel. Rows are 32px, each point takes 56px, and `legendText` shares the row of the headings, so three points stay a grid down to 320px. A point's label wraps when it is wider than its column, so keep labels to a word. Content in the `legendChildren` slot stays above the grid.

<Box maxWidth="24rem">
  <LikertMatrix
    size="sm"
    legendText="May"
    statements={[
      { id: "draw", text: "Change a drawing" },
      { id: "size", text: "Add a size" },
      { id: "file", text: "Make a file" },
    ]}
    points={[
      { value: "alone", label: "Alone" },
      { value: "asks", label: "Asks" },
      { value: "never", label: "Never" },
    ]}
    value={{ draw: "asks", size: "alone", file: "never" }}
  />
</Box>

## Value

Bind `value` to read the answers as a record keyed by statement `id`. A statement with no answer has no key. The `change` event carries the statement's `id` and the value just chosen.

<FileSource src="/framed/LikertMatrix/LikertMatrixValue" />

## Form submission

Each row submits under its own name: `name` and the statement `id` joined with a hyphen, or the statement's own `name`. Without a `name`, the prefix is the matrix `id`, so two matrices never share a group. A form reset clears the answers. Set `form` to the id of a form the matrix sits outside of.

Set `required` to block a submit until every statement is answered. When a submit is blocked, the matrix shows its invalid state instead of the browser's error bubble, flags each unanswered row, and moves focus to the first one. The state clears once every statement is answered or the form resets.

Set `requiredInvalidText` to change the message, which defaults to "Select an option for each statement". Your own `invalid` and `invalidText` take precedence, as in [Onboarding survey](#onboarding-survey), which counts the rows left.

<LikertMatrix
  legendText="How much do you agree with each statement about setting up?"
  name="onboarding"
  required
  {statements}
/>

## Helper text

Add helper text below the matrix with `helperText`.

<LikertMatrix legendText="How much do you agree with each statement about setting up?" helperText="Answer every statement. It takes about a minute." {statements} />

## States

Reflect validation and interaction states.

### Invalid

Indicate an invalid state with an error message by setting `invalid` and providing `invalidText`. Mark each unanswered statement with `invalid: true` to flag its row.

<LikertMatrix
  legendText="How much do you agree with each statement about setting up?"
  invalid
  invalidText="Answer every statement."
  value={{ signup: 4 }}
  statements={[
    { id: "signup", text: "Creating my account was quick." },
    { id: "invite", text: "Inviting my team was easy.", invalid: true },
  ]}
/>

### Warning

Indicate a warning state with a message by setting `warn` and providing `warnText`.

<LikertMatrix
  legendText="How much do you agree with each statement about setting up?"
  warn
  warnText="Most of your answers are below Neutral."
  value={{ signup: 1, invite: 2, import: 2 }}
  {statements}
/>

### Disabled

Set `disabled` to `true` to prevent user interaction.

<LikertMatrix legendText="How much do you agree with each statement about setting up?" disabled value={{ signup: 5 }} {statements} />

### Read-only

Display answers that can't change with `readonly`. Screen readers hear "Read-only" with the matrix; set `readonlyText` to change it.

<LikertMatrix legendText="How much do you agree with each statement about setting up?" readonly value={{ signup: 4, invite: 5, import: 2 }} {statements} />

## Right-to-left

Columns follow the reading direction: under `dir="rtl"` the lowest point is the first column at the right, and the arrow keys follow it in every browser. Set the direction with [LayoutDirection](/components/LayoutDirection).

<LayoutDirection dir="rtl">
  <LikertMatrix
    labels={["أعارض بشدة", "أعارض", "محايد", "أوافق", "أوافق بشدة"]}
    legendText="ما مدى موافقتك على كل عبارة حول الإعداد؟"
    statements={[
      { id: "signup", text: "كان إنشاء حسابي سريعًا." },
      { id: "invite", text: "كانت دعوة فريقي سهلة." },
    ]}
  />
</LayoutDirection>

## Patterns

### Onboarding survey

Validate on submit, flag each unanswered row, and say how many are left.

<FileSource src="/framed/LikertMatrix/OnboardingSurvey" />

## Usage

| Do | Why |
| --- | --- |
| Use a matrix only when the statements share one scale and one subject. | A grid of radios is hard to scan once the columns mean different things. |
| Keep the list to about ten statements. | A long matrix reads as a chore and invites the same answer down a column. |
| Write each statement so it makes sense with every column heading. | The heading is the only label above a radio. |
| Pass a `legendText` that says what the statements are about. | It names the matrix; each statement then names its own group. |
| Set `required`, or flag unanswered rows with `invalid: true` after a failed submit. | The message says what is missing, and the row marker shows where. |
| Use a single [SurveyScale](/components/SurveyScale) when you ask one question. | It has end labels and presets for NPS and CSAT that a matrix does not need. |
