<script>
  import { LikertMatrix, Stack } from "carbon-components-svelte";

  const statements = [
    { id: "signup", text: "Creating my account was quick." },
    { id: "invite", text: "Inviting my team was easy." },
    { id: "import", text: "Importing my data worked the first time." },
  ];

  let value = {};
  let last = null;
</script>

<Stack gap={5}>
  <LikertMatrix
    legendText="How much do you agree with each statement about setting up?"
    {statements}
    bind:value
    on:change={(event) => (last = event.detail)}
  />
  <p>value: {JSON.stringify(value)}</p>
  {#if last}
    <p>Last change: {last.id} is {last.value}</p>
  {/if}
</Stack>
