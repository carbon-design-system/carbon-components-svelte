---
components: ["ConditionBuilder"]
description: Conditions in groups, for the rules, alerts, segments and saved filters that people write themselves.
keywords: ["query builder", "rule", "filter", "segment", "all of", "any of"]
---

## Basic

Describe what a condition can ask about in `fields`, and bind `value`. It is plain JSON that you can store: a group has `match` and `items`, and a condition has a field, an operator and a value.

The component never evaluates the conditions. A new condition starts without a value, so check that each one has a value before you save the rule.

<FileSource src="/framed/ConditionBuilder/ConditionBuilderBasic" />

Another field starts the comparison and the value over, since the old ones rarely fit. A group goes with its last condition.

## Fields

The `type` of a field decides its comparisons and its input. The first comparison is the one a new condition has. Set `operators` on the field to offer fewer of them, or another one first.

| `type` | `operators` | Value |
| :--- | :--- | :--- |
| `"number"` | `gte`, `lte`, `eq` | A number, or `null` while it is empty |
| `"date"` | `gte`, `lte`, `eq` | A day such as `"2026-12-18"` |
| `"timeRange"` | `between`, `notBetween` | Two times such as `["22:00", "06:00"]` |
| `"select"` | `in`, `notIn` | A list of item ids |
| `"select"` | `eq`, `neq`, when you set them | One item id |

A number can have a `unit`: a text, or a function of the number for the plural. A currency symbol stands on the side where the `locale` puts it. Set `defaultValue` to give a new condition a value.

<FileSource src="/framed/ConditionBuilder/ConditionBuilderFields" />

Dates and times are shown as the `locale` writes them, such as `01/12/2026` and `06:00` in British English. The value stays the same in every locale.

Wrap the fields in `defineConditionFields` in TypeScript, which keeps each `type` as its literal.

## Notes

Use the `note` slot for a short text at the end of each line, such as the number of results without that condition. `path` says where the condition stands: `[2, 0]` is the first one in the third item. Name the texts in the `noteHeader` slot, and set `noteWidth` when they need more room.

<FileSource src="/framed/ConditionBuilder/ConditionBuilderNotes" />

## Small screens

Where the component itself is less than 576 px wide, a condition takes two lines: field and comparison, then the value and the note. With a `noteWidth` over `9rem`, or with times in a 12-hour `locale`, this starts earlier, so the values keep their room. The heading over the notes has no room there, so a note that has to stand alone names its number.

<FileSource src="/framed/ConditionBuilder/ConditionBuilderNarrow" />

## Levels

A group in a group can't be read at a glance, so people can make two levels. Set `maxDepth` to `1` for a flat list.

<FileSource src="/framed/ConditionBuilder/ConditionBuilderFlat" />

## States

### Disabled

Set `disabled` to `true` to prevent interaction.

<FileSource src="/framed/ConditionBuilder/ConditionBuilderDisabled" />

### Read-only

Set `readonly` to `true` for people who can see a rule but not change it.

<FileSource src="/framed/ConditionBuilder/ConditionBuilderReadonly" />

## Keyboard

Every control is a tab stop, in reading order. After a condition is removed, the focus goes to the next one in its group, else to the button that adds one. Adding a condition with the keyboard moves the focus to the new line.
