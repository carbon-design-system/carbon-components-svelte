<script lang="ts">
  import { Button, CommentField, Stack } from "carbon-components-svelte";
  import type { Mention } from "carbon-components-svelte/Mentions/Mentions.svelte";

  const params = new URLSearchParams(location.search);
  if (params.has("rtl")) document.documentElement.dir = "rtl";

  const people = [
    { id: "tk", text: "Tobias Kern" },
    { id: "jw", text: "Jana Wendt" },
    { id: "pn", text: "Pavel Novák" },
  ];
  const triggers = [
    { char: "@", items: people, allowSpaces: true, label: "People" },
  ];

  let mentions: Mention[] = [];
  let sent: string[] = [];
  let cancels = 0;

  $: names = mentions.map(({ text }) => text).join(" and ");
</script>

<Stack gap={5} style="max-inline-size: 23.5rem">
  <div data-testid="rest"><CommentField /></div>
  <div data-testid="end">
    <CommentField labelText="Reply">
      <Button slot="end" kind="ghost" size="field">Done</Button>
    </CommentField>
  </div>
  <div data-testid="open">
    <CommentField open on:cancel={() => (cancels += 1)} />
  </div>
  <div data-testid="text">
    <CommentField
      value={"The truck goes on the lift at 11.\nPlease have the discs there."}
      helperText="Message to Tobias Kern and Jana Wendt"
    />
  </div>
  <div data-testid="mentions">
    <CommentField
      labelText="Note"
      {triggers}
      bind:mentions
      helperText={names && `Message to ${names}`}
      on:submit={({ detail }) => (sent = [...sent, detail.text])}
    />
  </div>
  <div data-testid="narrow" style="inline-size: 18rem">
    <CommentField
      open
      labelText="Antworten"
      cancelText="Abbrechen"
      sendText="Senden und wieder öffnen"
    />
  </div>
  <div data-testid="disabled">
    <CommentField disabled value="Closed for comments." />
  </div>
  <output data-testid="log">{sent.join("|")} {cancels}</output>
</Stack>
