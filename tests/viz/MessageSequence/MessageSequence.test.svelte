<script lang="ts">
  import MessageSequence from "carbon-components-svelte/viz/MessageSequence/MessageSequence.svelte";
  import type { ComponentProps } from "svelte";

  const at = (minute: number) => Date.UTC(2026, 0, 14, 14, minute);
  const participants = [
    { id: "web", label: "Web" },
    { id: "auth", label: "Auth" },
    { id: "db", label: "Database" },
  ];

  export let messages: ReadonlyArray<
    import("carbon-components-svelte/viz").SequenceMessage & { ms?: number }
  > = [
    { id: 1, from: "web", to: "auth", at: at(16), label: "Sign in" },
    { id: 2, from: "auth", to: "db", at: at(16), label: "Find user" },
    { id: 3, from: "db", to: "auth", at: at(19), label: "Timeout", open: true },
  ];
  export let options: Partial<ComponentProps<MessageSequence>> = {};
  export let selected: string | number | undefined = undefined;
  export let onselect: (detail: unknown) => void = () => {};
  export let slotted = false;
</script>

{#if slotted}
  <MessageSequence {participants} {messages} label="Sign in" let:participant>
    <b>{participant.id}</b>
    <svelte:fragment slot="sign" let:message let:backward>
      <i>{message.id}{backward ? " back" : ""}</i>
    </svelte:fragment>
    <a slot="message" let:message href="/{message.id}">{message.label}</a>
  </MessageSequence>
{:else}
  <MessageSequence
    {participants}
    {messages}
    label="Sign in"
    locale="en-GB"
    utc
    bind:selected
    on:select={(e) => onselect(e.detail)}
    {...options}
  />
{/if}
<output data-testid="selected">{selected ?? ""}</output>
