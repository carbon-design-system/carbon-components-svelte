<script>
  import { PromptInput, Tag } from "carbon-components-svelte";
  import ListBoxes from "carbon-icons-svelte/lib/ListBoxes.svelte";
  import Screen from "carbon-icons-svelte/lib/Screen.svelte";

  let context = [
    { id: "page", text: "This page: granite-inference", icon: Screen },
    { id: "nodes", text: "3 nodes selected", icon: ListBoxes },
  ];
</script>

<PromptInput
  placeholder="Ask about your deployments"
  attachments={[{ id: "1", name: "inference.log", size: 18_300 }]}
>
  <svelte:fragment slot="context">
    {#each context as item (item.id)}
      <Tag
        filter
        type="outline"
        icon={item.icon}
        title="Remove"
        on:close={() => (context = context.filter(({ id }) => id !== item.id))}
      >
        {item.text}
      </Tag>
    {/each}
  </svelte:fragment>
</PromptInput>
