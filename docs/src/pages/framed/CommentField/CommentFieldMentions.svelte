<script>
  import { CommentField } from "carbon-components-svelte";

  const people = [
    { id: "tk", text: "Tobias Kern", secondary: "Workshop" },
    { id: "jw", text: "Jana Wendt", secondary: "Parts" },
    { id: "pn", text: "Pavel Novák", secondary: "Fleet" },
  ];
  const triggers = [
    { char: "@", items: people, allowSpaces: true, label: "People" },
  ];
  const list = new Intl.ListFormat("en");

  let mentions = [];

  $: names = [...new Set(mentions.map(({ text }) => text))];
</script>

<CommentField
  {triggers}
  bind:mentions
  helperText={names.length > 0 ? `Message to ${list.format(names)}` : ""}
/>
