---
components: ["MessageSequence"]
description: Message sequence shows who said what to whom between people, agents or services, with a column for each and a row for each message.
---

<script>
  import { Stack, UserAvatar } from "carbon-components-svelte";
  import { MessageSequence } from "carbon-components-svelte/viz";
  import Checkmark from "carbon-icons-svelte/lib/Checkmark.svelte";
  import Close from "carbon-icons-svelte/lib/Close.svelte";
  import Help from "carbon-icons-svelte/lib/Help.svelte";

  const at = (time) => Date.parse(`2026-12-27T${time}Z`);

  const services = [
    { id: "web", label: "Web" },
    { id: "auth", label: "Auth" },
    { id: "users", label: "Users" },
    { id: "orders", label: "Orders" },
  ];

  const calls = [
    { id: 1, from: "web", to: "auth", at: at("09:14:01"), label: "Sign in" },
    { id: 2, from: "auth", to: "users", at: at("09:14:01"), label: "Find user" },
    { id: 3, from: "users", to: "auth", at: at("09:14:02"), label: "User 4182" },
    { id: 4, from: "auth", to: "auth", at: at("09:14:02"), label: "Check password" },
    { id: 5, from: "auth", to: "web", at: at("09:14:03"), label: "Token" },
    { id: 6, from: "web", to: "orders", at: at("09:14:04"), label: "Load orders" },
  ];

  const busy = [
    { participant: "auth", start: at("09:14:01"), end: at("09:14:03") },
    { participant: "users", start: at("09:14:01"), end: at("09:14:02") },
    { participant: "orders", start: at("09:14:04") },
  ];

  /** @type {import("carbon-components-svelte/viz").SequenceParticipant[]} */
  const team = [
    { id: "ines", label: "Ines Albrecht", color: "purple" },
    { id: "plan", label: "Planner", color: "blue" },
    { id: "price", label: "Pricing", color: "teal" },
    { id: "legal", label: "Legal", color: "magenta" },
  ];

  const said = [
    { id: 1, from: "ines", to: "plan", at: at("10:02:00"), label: "Offer for Halden" },
    { id: 2, from: "plan", to: "price", at: at("10:03:00"), label: "12 seats, 2 years" },
    { id: 3, from: "price", to: "plan", at: at("10:05:00"), act: "agrees", label: "18% off" },
    { id: 4, from: "plan", to: "legal", at: at("10:06:00"), label: "Draft 1" },
    { id: 5, from: "legal", to: "plan", at: at("10:09:00"), act: "objects", label: "Over 15% needs a reason" },
    { id: 6, from: "plan", to: "ines", at: at("10:10:00"), act: "asks", label: "Which reason?", open: true },
  ];

  const agents = ["Lead", "Copy", "Layout", "Color", "Print", "Proof", "Legal", "Web", "Social"].map(
    (label) => ({ id: label, label }),
  );

  const handed = [
    { id: 1, from: "Lead", to: "Copy", at: at("08:30:00"), label: "Two headlines" },
    { id: 2, from: "Copy", to: "Layout", at: at("08:34:00"), label: "Second one" },
    { id: 3, from: "Layout", to: "Legal", at: at("08:41:00"), label: "Poster 2" },
    { id: 4, from: "Legal", to: "Print", at: at("08:47:00"), label: "Cleared" },
    { id: 5, from: "Layout", to: "Social", at: at("08:52:00"), label: "Three sizes" },
  ];

  const working = [
    { participant: "plan", start: at("10:02:00"), end: at("10:06:00") },
    { participant: "price", start: at("10:03:00"), end: at("10:05:00") },
    { participant: "legal", start: at("10:06:00"), end: at("10:09:00") },
  ];

  const signs = {
    agrees: { icon: Checkmark, title: "Agrees" },
    objects: { icon: Close, title: "Objects" },
    asks: { icon: Help, title: "Asks" },
  };

  /** @type {number | undefined} */
  let selected = 5;
</script>

## Basic

Import `MessageSequence` from `carbon-components-svelte/viz` and load `carbon-components-svelte/css/viz.css` after `all.css`. With a single-theme stylesheet such as `g100.css`, load the matching `viz-g100.css` instead.

Set `participants` to who takes part, and `messages` to what they send, in order. Each message has a row of its own. The line runs from the sender to the arrow at the receiver, and the text stands where the line leaves room. A message from a participant to itself has no line.

Time is a label, not a scale. It is written once for messages of the same time. For messages that are seconds apart, set `timeFormat` to `{ timeStyle: "medium" }`.

<MessageSequence
  label="A sign-in"
  participants={services}
  messages={calls}
  timeFormat={{ timeStyle: "medium" }}
  utc
/>

To show who was busy at the same time, use [ActivityLanes](/components/ActivityLanes). For calls inside calls, with their durations, use [SpanWaterfall](/components/SpanWaterfall).

## Work

Set `work` to draw a bar in a column while that participant is busy. It runs from the message that starts it to the one that ends it. Without an `end` it goes on.

<MessageSequence
  label="A sign-in"
  participants={services}
  messages={calls}
  work={busy}
  timeFormat={{ timeStyle: "medium" }}
  utc
/>

## Open messages

Set `open` on a message that waits for an answer. It turns blue, and its receiver's column stays blue down to `now`. With `now` set, the end stays in view when messages arrive.

The default slot draws what stands above a name. The `sign` slot replaces the arrow, except for a message where it draws no element. It gets `backward` when the line runs to the start. The `message` slot replaces the text, and the columns stop at it as they do at a label. Give a participant the `color` of its [UserAvatar](/components/UserAvatar), so its bars match.

<MessageSequence
  label="An offer"
  participants={team}
  messages={said}
  work={working}
  now={at("10:21:00")}
  utc
  let:participant
>
  <UserAvatar name={participant.label} backgroundColor={participant.color} imageDescription="" />
  <svelte:fragment slot="sign" let:message>
    {#if message.act}
      <svelte:component this={signs[message.act].icon} title={signs[message.act].title} />
    {/if}
  </svelte:fragment>
</MessageSequence>

## Highlight

Set `highlight` to the ids of the messages that count, such as one thread. The rest is set back.

<MessageSequence
  label="An offer"
  participants={team}
  messages={said}
  highlight={[4, 5]}
  utc
/>

## Selectable

Set `selectable` to make the messages buttons. Bind `selected`, or listen for `select`. Pressing the selected message clears the selection.

<MessageSequence
  label="An offer"
  participants={team}
  messages={said}
  selectable
  bind:selected
  utc
/>

## Maximum height

Set `maxHeight` to scroll the messages under the names. In a narrow place the columns scroll sideways, and the times stay.

<MessageSequence
  label="An offer"
  participants={team}
  messages={said}
  now={at("10:21:00")}
  maxHeight={136}
  utc
/>

## Many participants

A column takes at least 128 pixels, and the chart scrolls sideways where they don't fit. Set `minColumnWidth` to fit more of them, for example `72` with an avatar and one word each. A text that has no room beside its line stands on it.

<MessageSequence
  label="A campaign"
  participants={agents}
  messages={handed}
  minColumnWidth={72}
  utc
/>

## Loading, error, and no data

Set `loading` while the messages are on their way, and `error` when they could not load. Write your own text with `errorText` and `emptyText`, or fill the `error` and `empty` slots, for example to add a button that tries again.

<Stack gap={7}>
  <MessageSequence loading label="An offer" />
  <MessageSequence error label="An offer" />
  <MessageSequence label="An offer" />
</Stack>

## Accessibility

Screen readers read a list named by `label`, with a sentence for each message: "10:09, Legal to Planner: Over 15% needs a reason". Give an icon in the `sign` slot a `title` to add what the sender does. Set `translations` to translate the words in between.

With `selectable`, the messages are one tab stop. The up and down arrow keys move between them, and `Home` and `End` go to the first and last.
