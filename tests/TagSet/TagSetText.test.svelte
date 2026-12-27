<script lang="ts">
  import OperationalTag from "carbon-components-svelte/Tag/OperationalTag.svelte";
  import SelectableTag from "carbon-components-svelte/Tag/SelectableTag.svelte";
  import Tag from "carbon-components-svelte/Tag/Tag.svelte";
  import TagSet from "carbon-components-svelte/TagSet/TagSet.svelte";

  export let count = 1;
</script>

<TagSet maxVisible={1}>
  <Tag>First</Tag>
  <Tag>Tag {count}</Tag>
  <SelectableTag>Selectable {count}</SelectableTag>
  <OperationalTag>Operational {count}</OperationalTag>
</TagSet>
