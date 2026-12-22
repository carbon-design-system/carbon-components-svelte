<script lang="ts">
  import ItemLabel from "carbon-components-svelte/ItemLabel/ItemLabel.svelte";
  import Tag from "carbon-components-svelte/Tag/Tag.svelte";
</script>

<ItemLabel
  data-testid="slots"
  titleText="Not shown"
  subtitleText="Not shown either"
>
  <svg slot="start" data-testid="start"></svg>
  <strong slot="titleChildren">Quarterly report</strong>
  <em slot="subtitleChildren">Edited today</em>
  <Tag slot="end">Draft</Tag>
</ItemLabel>
