---
description: LogViewer shows a log of any length as lines with a time, a level and a source, and follows it as more arrives.
keywords: ["logs", "console", "terminal", "tail", "stream", "stack trace", "observability"]
---

<script>
  import { LogViewer } from "carbon-components-svelte";

  const items = [
    { time: "2026-12-03T09:46:58.120Z", level: "info", source: "payments-api", text: "POST /v1/payments 201 in 118 ms" },
    { time: "2026-12-03T09:46:58.557Z", level: "info", source: "ledger-writer", text: "posted batch=88213 entries=412" },
    { time: "2026-12-03T09:46:59.431Z", level: "warn", source: "ledger-writer", text: "pool size=20 idle=0 waiting=14" },
    {
      time: "2026-12-03T09:46:59.868Z",
      level: "error",
      source: "ledger-writer",
      text: `could not post batch=88214: connection refused by ledger-db-2.internal:5432
Error: connect ECONNREFUSED 10.40.2.17:5432
    at TCPConnectWrap.afterConnect (node:net:1606:16)
    at postBatch (batch.ts:118:22)`,
    },
    { time: "2026-12-03T09:47:00.305Z", level: "info", source: "settlement-router", text: "retrying batch=88214 attempt=2 in 400 ms" },
    {
      time: "2026-12-03T09:47:00.742Z",
      level: "warn",
      source: "settlement-router",
      text: "queue settlement.outgoing is 1,204 messages behind; the consumer group rebalanced twice in the last minute and partition 7 has no owner",
    },
    { time: "2026-12-03T09:47:01.179Z", level: "info", source: "payments-api", text: "GET /v1/payments/pay_7731 200 in 21 ms" },
  ];

  const build = [
    { text: "bun install v1.5.0" },
    { text: "Resolved 1,204 packages in 2.1 s" },
    { text: "Compiled 214 modules in 1.8 s" },
  ];
</script>

## Basic

Give each item in `items` a `text`, oldest first. Its `time`, `level` and `source` are optional, and a column shows only when an item has it. A text with several lines, such as an error with its stack trace, stays one item. A source longer than 18 characters is cut in the middle, since names often differ at the end.

The `level` is `"error"`, `"warn"`, `"info"` or `"debug"`. An item with another level shows no word, so map your own levels to these four.

<LogViewer labelText="Payments, all services" height="16rem" {items} />

Set `labelText` to say which log it is. Only the lines in view are in the page, so a log can have many thousands. For the same reason, the browser's own search finds only those. Add a [search](#search-and-levels) of your own.

## As it arrives

Assign a longer `items` array to add lines. The log starts at the newest line and follows it. When the reader scrolls up it stays where they are and counts what comes, and the button goes back to the end. Bind to `atEnd` to know whether the newest line is in view.

Drop the oldest items to keep the array short. What the reader sees stays in place. Keep the objects of the other items, because the log tells items apart by identity.

<FileSource src="/framed/LogViewer/LogViewerStream" />

New lines aren't read out to screen readers, since a busy log would never stop. Announce what matters, such as a build that failed, with an [Announcer](/components/Announcer).

## Search and levels

Set `searchText` to mark a text in the log. Nothing is hidden, so readers see what came before and after. Case and accents don't matter. The search looks at the `text` of the items, not at their `source`.

The match closest to where the reader is becomes `currentMatch`, and the log stops following. `matches` has all of them: a match is an item, however often it has the text. Call `nextMatch` and `previousMatch` to go through them, which also announces the line. [SearchMatches](/components/SearchMatches) shows the count and has the buttons, as in the example.

`minLevel` shows a level and the more severe ones, each item with all of its lines. `levelCounts` has the number of items of each level, also of the levels that are hidden. Set `matchesOnly` to show only the matches. What the reader looks at stays in place when one of them changes.

<FileSource src="/framed/LogViewer/LogViewerSearch" />

| `minLevel` | Shows |
| --- | --- |
| `"error"` | Errors |
| `"warn"` | Warnings and errors |
| `"info"` | All but debug lines. An item without one of the four levels shows too |
| `"debug"` or none | Everything |

## Filter

Set `filter` to a function that returns `true` for the items to show, such as those of one service. `matches` and `levelCounts` then go by those items, so a menu of levels says what each choice gives.

The log filters again when it gets another function, not when a variable in the function changes. Make the function in a reactive statement, as the example does.

<FileSource src="/framed/LogViewer/LogViewerFilter" />

## Equal lines

Set `collapseRepeats` to `true` to show equal items after each other as one row, with their number before the text. They have the same `text`, `level` and `source`. Their `id`, `number` and `time` can differ: the row has those of the first one, and the tooltip of the number says when the last one came. Press the number to show each of them.

<FileSource src="/framed/LogViewer/LogViewerRepeats" />

Only what shows counts, so lines that a `filter` or `minLevel` brings together can become one row. All the lines still count in `levelCounts`, `selectedItems`, `getText` and the button with the number of new lines. In `matches`, a closed row is one match. A `selection` or `currentMatch` that is one of its later lines opens it.

## Link, range and copy

Give an item an `id`, and its `number` or its `time` becomes a button that marks it. A press with <DocKbd label="Shift" /> marks from the entry pressed first up to there, and a press on a marked entry takes the mark away. The `number` stays with its item when older ones are dropped. An item with an `id` and neither a `number` nor a `time` has no button, so only the page can mark it.

Bind to `selection`, the `id` of the first and the last marked item. Set it to go there, such as from the address of the page: the log goes to the item once it is in `items`. Only the reader and the page change `selection`, never the log. So it can name an item that hasn't arrived, was dropped or is hidden by a filter. `selectedItems` has those that show, and is empty for a link to a line that isn't kept. When a link can meet a filter, clear the filter as you set `selection`.

Use the `details` slot for more about an item, such as its fields. While one item is marked, it is open, with its full time and the slot below it. A range isn't open.

<FileSource src="/framed/LogViewer/LogViewerSelection" />

Call `getText` for the text of the marked items that show, or of all that show without a `selection`. Pass `{ columns: true }` to start each with its full time, level and source. <DocKbd label="⌘" />+<DocKbd label="C" /> or <DocKbd label="Ctrl" />+<DocKbd label="C" /> in the log copies the marked items, unless some text is selected.

The buttons are one tab stop. The arrow keys go from entry to entry, <DocKbd label="Page Up" /> and <DocKbd label="Page Down" /> by ten, and <DocKbd label="Home" /> and <DocKbd label="End" /> to the ends. <DocKbd label="Enter" /> marks, and <DocKbd label="Escape" /> takes the mark away. In a log narrower than 672px, a tap anywhere on the first line of an entry marks it, and the number gives way to the time.

## A complete log

Set `followEnd` to `false` for a log that is complete, so it starts at the oldest line.

<LogViewer labelText="Build output" height="6rem" followEnd={false} items={build} />

## Colors of a terminal

Many programs write codes into their output that color it in a terminal. Pass the text as it is: the log shows its red, green, yellow, blue, purple and cyan, bold and dim. It leaves out backgrounds, other colors and the codes that move the cursor. Of a link, the text stays.

<FileSource src="/framed/LogViewer/LogViewerColors" />

A color goes on over the lines of an item, but not into the next item. Lines that belong together are one item.

`searchText`, `getText` and copied text go by what the reader sees, without the codes. `filter` gets the item with its codes.

## Wrap long lines

Long lines are cut at the end. Set `wrapText` to `true` to wrap them. In a log narrower than 672px they always wrap, below the time, the level and the source.

<LogViewer labelText="Payments, wrapped" height="16rem" wrapText followEnd={false} {items} />

## Time zone

Times are shown in UTC. Set `timeZone` to another IANA time zone, and name it near the log.

<LogViewer labelText="Payments, times in Berlin" height="12rem" timeZone="Europe/Berlin" followEnd={false} {items} />

## Height

The log is `24rem` high. Set `height` to another CSS length, or to `"100%"` to fill a parent that has a height.

## Empty

Set `emptyText` to say why there are no lines, or use the `empty` slot for more than text.

<LogViewer labelText="Canary" height="6rem" emptyText="No lines in the last 15 minutes" />
