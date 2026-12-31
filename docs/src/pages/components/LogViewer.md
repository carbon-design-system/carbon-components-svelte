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

The match closest to where the reader is becomes `currentMatch`, and the log stops following. `matches` has all of them: a match is an item, however often it has the text. Call `nextMatch` and `previousMatch` to go through them, which also announces the line. Announce the count yourself, as the example does with `role="status"`.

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

## A complete log

Set `followEnd` to `false` for a log that is complete, so it starts at the oldest line.

<LogViewer labelText="Build output" height="6rem" followEnd={false} items={build} />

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
