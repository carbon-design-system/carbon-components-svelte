<script lang="ts">
  import { Button, CommentField, Stack } from "carbon-components-svelte";
  import { tick } from "svelte";

  let comment = "Two discs are on shelf B 14.";
  let draft = "";
  let editing = false;
  let field: null | HTMLTextAreaElement = null;
  let button: null | HTMLButtonElement | HTMLAnchorElement = null;

  async function edit() {
    draft = comment;
    editing = true;
    await tick();
    field?.focus();
  }

  async function close() {
    editing = false;
    await tick();
    button?.focus();
  }
</script>

{#if editing}
  <CommentField
    open
    bind:ref={field}
    bind:value={draft}
    sendText="Save"
    on:cancel={close}
    on:submit={({ detail }) => {
      comment = detail.text;
      close();
    }}
  />
{:else}
  <Stack gap={3}>
    <p>{comment}</p>
    <Button bind:ref={button} kind="ghost" size="small" on:click={edit}
      >Edit</Button
    >
  </Stack>
{/if}
