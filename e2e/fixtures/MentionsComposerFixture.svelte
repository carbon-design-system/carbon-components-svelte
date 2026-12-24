<script lang="ts">
  import { Mentions, PromptInput } from "carbon-components-svelte";

  const commands = [
    {
      id: "compare",
      text: "compare",
      secondary: "Two periods, nodes or versions side by side",
    },
    {
      id: "explain",
      text: "explain",
      secondary: "What an error means, and what to do",
    },
    {
      id: "draft",
      text: "draft",
      secondary: "An update for your team from this conversation",
    },
  ];
  const nodes = [
    { id: "n3", text: "worker-fra-03", secondary: "16 GiB, 1 restart" },
    { id: "n7", text: "worker-fra-07", secondary: "16 GiB, 1 restart" },
    { id: "n11", text: "worker-fra-11", secondary: "32 GiB, no restarts" },
  ];

  let ref: HTMLTextAreaElement | null = null;
  let sent = "";
</script>

<div style="padding-top: 240px">
  <PromptInput
    bind:ref
    labelText="Message"
    attachable={false}
    placeholder="Ask, or type / for commands and @ to add a node"
    on:submit={({ detail }) => (sent = detail.text)}
  />
  <Mentions
    field={ref}
    placement="field"
    triggers={[
      {
        char: "/",
        items: commands,
        position: "line-start",
        label: "Commands",
      },
      { char: "@", items: nodes, label: "Nodes" },
    ]}
  />
  <p data-testid="sent">{sent}</p>
</div>
