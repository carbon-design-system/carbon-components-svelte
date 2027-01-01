<script lang="ts">
  import "carbon-components-svelte/css/viz.css";
  import { Stack, Tile, UserAvatar } from "carbon-components-svelte";
  import { MessageSequence } from "carbon-components-svelte/viz";
  import Checkmark from "carbon-icons-svelte/lib/Checkmark.svelte";
  import Close from "carbon-icons-svelte/lib/Close.svelte";
  import Help from "carbon-icons-svelte/lib/Help.svelte";

  const at = (minute: number, second = 0) =>
    Date.UTC(2026, 0, 14, 14, minute, second);

  const team = [
    { id: "hana", label: "Hana Mori", color: "blue" as const },
    { id: "release", label: "Release", color: "blue" as const },
    { id: "layout", label: "Layout", color: "teal" as const },
    { id: "color", label: "Color", color: "magenta" as const },
    { id: "review", label: "Review", color: "purple" as const },
    { id: "files", label: "Files", color: "teal" as const },
  ];
  type Act = "agrees" | "objects" | "asks";
  const said = (
    id: number,
    minute: number,
    from: string,
    to: string,
    label = "",
    act?: Act,
    open = false,
  ) => ({ id, at: at(minute), from, to, label, act, open });
  const messages = [
    said(1, 16, "layout", "review", "Poster 2"),
    said(2, 17, "review", "layout", "Poster 2", "agrees"),
    said(3, 17, "layout", "color", "Poster 3"),
    said(4, 18, "review", "files", "Poster 2"),
    said(5, 19, "color", "layout", "Too bright behind glass", "objects"),
    said(6, 20, "layout", "color", "Yellow was decided on 12 Jan", "objects"),
    said(7, 22, "color", "layout", "The list is from 14 Jan", "objects"),
    said(8, 23, "layout", "release", "Yellow or blue?", "asks", true),
    said(9, 23, "release", "hana", "Yellow or blue?", "asks", true),
  ];
  const work = [
    { participant: "layout", start: at(10), end: at(16) },
    { participant: "review", start: at(16), end: at(17) },
    { participant: "color", start: at(17), end: at(19) },
    { participant: "files", start: at(18), end: at(22) },
    { participant: "color", start: at(20), end: at(22) },
    { participant: "review", start: at(23) },
  ];
  const signs = { agrees: Checkmark, objects: Close, asks: Help };

  const services = [
    { id: "web", label: "Web" },
    { id: "auth", label: "Auth" },
    { id: "db", label: "Database" },
  ];
  const calls = [
    { id: 1, from: "web", to: "auth", at: at(0, 1), label: "Sign in" },
    { id: 2, from: "auth", to: "db", at: at(0, 1), label: "Find user" },
    { id: 3, from: "db", to: "auth", at: at(0, 3), label: "User 4182" },
    { id: 4, from: "auth", to: "auth", at: at(0, 3), label: "Check password" },
    { id: 5, from: "auth", to: "web", at: at(0, 4), label: "Token" },
    { id: 6, from: "web", to: "db", at: at(0, 5), label: "Load orders" },
  ];
  const calling = [
    { participant: "auth", start: at(0, 1), end: at(0, 4) },
    { participant: "db", start: at(0, 1), end: at(0, 3) },
  ];

  const paid = calls.slice(0, 5).map((call, i) => ({
    ...call,
    at: at(0, i < 3 ? 1 : 12),
    status: i === 2 ? "Received, not read" : "Sent",
    ms: 40 * (i + 1),
  }));

  const agents = [
    "Lead",
    "Copy",
    "Layout",
    "Color",
    "Type",
    "Print",
    "Proof",
    "Legal",
    "Web",
    "Social",
    "Files",
  ].map((label, id) => ({ id, label }));
  const handed = [
    { id: 1, from: 0, to: 2, at: at(16), label: "Poster 2" },
    { id: 2, from: 2, to: 7, at: at(17), label: "Three sizes" },
    { id: 3, from: 9, to: 8, at: at(18), label: "Too wide for the page" },
  ];

  let selected: number | undefined = 9;
</script>

<main style="padding: 1rem;">
  <h1 class="bx--visually-hidden">Messages</h1>
  <Stack gap={7}>
    <MessageSequence
      participants={team}
      {messages}
      {work}
      now={at(31)}
      label="Poster for the lobby"
      locale="en-GB"
      utc
      selectable
      bind:selected
      data-testid="team"
      let:participant
    >
      <UserAvatar
        size="md"
        name={participant.label}
        backgroundColor={participant.color}
        imageDescription=""
      />
      <svelte:fragment slot="sign" let:message>
        {#if message.act}
          <svelte:component this={signs[message.act]} />
        {/if}
      </svelte:fragment>
    </MessageSequence>
    <MessageSequence
      participants={services}
      messages={calls}
      work={calling}
      label="A sign-in"
      locale="en-GB"
      timeFormat={{ timeStyle: "medium" }}
      utc
      data-testid="calls"
    />
    <Tile>
      <MessageSequence
        participants={team}
        {messages}
        highlight={[3, 5, 6, 7]}
        maxHeight={160}
        now={at(31)}
        label="One thread"
        locale="en-GB"
        utc
        data-testid="short"
      />
    </Tile>
    <div data-testid="columns">
      <MessageSequence
        participants={services}
        messages={paid}
        work={[{ participant: "auth", start: at(0, 1), end: at(0, 12) }]}
        columns={[
          { key: "label", header: "Message", place: "start" },
          { key: "status", header: "Status" },
          { key: "ms", header: "Took", align: "end" },
        ]}
        labels={false}
        gapAfter={5000}
        selectable
        selected={3}
        label="Calls with their status"
        locale="en-GB"
        timeFormat={{ timeStyle: "medium" }}
        utc
      >
        <svelte:fragment slot="cell" let:column let:formattedValue>
          {#if column.key === "status"}<Checkmark />{/if}
          {formattedValue}
        </svelte:fragment>
      </MessageSequence>
    </div>
    <div style="max-width: 30rem;">
      <MessageSequence
        participants={services.slice(0, 2)}
        messages={[calls[0], calls[4]]}
        label="Two services"
        locale="en-GB"
        utc
      />
    </div>
    <MessageSequence
      participants={agents}
      messages={handed}
      minColumnWidth={72}
      label="Eleven agents"
      locale="en-GB"
      utc
      data-testid="agents"
    >
      <svelte:fragment slot="message" let:message>
        <Help />
        <span>{message.label}</span>
      </svelte:fragment>
    </MessageSequence>
    <MessageSequence label="Loading" loading />
    <MessageSequence label="Failed" error />
    <MessageSequence label="Empty" />
  </Stack>
</main>
