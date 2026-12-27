<script lang="ts">
  import Accordion from "carbon-components-svelte/Accordion/Accordion.svelte";
  import AccordionItem from "carbon-components-svelte/Accordion/AccordionItem.svelte";

  export let itemProps: Record<string, unknown> = {};
</script>

<Accordion>
  <AccordionItem title="Section" data-testid="item" {...itemProps}>
    Content
  </AccordionItem>
</Accordion>
