<script lang="ts">
  import { CommentField, Stack } from "carbon-components-svelte";

  let comments = [
    { id: 1, text: "The left disc is at 37.8 mm. It won’t last until June." },
  ];

  function add({ detail }: CustomEvent<{ text: string }>) {
    comments = [...comments, { id: comments.length + 1, text: detail.text }];
  }
</script>

<Stack gap={5}>
  {#each comments as comment (comment.id)}
    <p>{comment.text}</p>
  {/each}
  <CommentField on:submit={add} />
</Stack>

<style>
  p {
    overflow-wrap: anywhere;
    white-space: pre-wrap;
  }
</style>
