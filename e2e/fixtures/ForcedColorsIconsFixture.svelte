<script lang="ts">
  import {
    Button,
    ContainedList,
    ContainedListItem,
    ContentSwitcher,
    IconIndicator,
    OperationalTag,
    SelectableTag,
    Switch,
    Tag,
    TreeView,
  } from "carbon-components-svelte";
  import Star from "carbon-icons-svelte/lib/Star.svelte";
</script>

<main style="display: grid; gap: 1rem; max-width: 20rem; padding: 1rem;">
  <div style="display: flex; gap: 0.5rem;">
    <SelectableTag selected icon={Star}>Selected</SelectableTag>
    <OperationalTag icon={Star}>Operational</OperationalTag>
  </div>

  <ContentSwitcher>
    <Switch><Star /> Selected</Switch>
    <Switch><Star /> Other</Switch>
  </ContentSwitcher>

  <ContainedList labelText="List">
    <ContainedListItem interactive selected icon={Star}>
      Selected
      <Button slot="action" kind="ghost" icon={Star} iconDescription="Action" />
    </ContainedListItem>
  </ContainedList>

  <TreeView
    labelText="Tree"
    activeId="selected"
    selectedIds={["selected"]}
    nodes={[{ id: "selected", text: "Selected", icon: Star }]}
    let:node
  >
    <IconIndicator kind="pending" label={node.text} />
  </TreeView>

  <TreeView labelText="Tags" nodes={[{ id: "tag", text: "Beta" }]} let:node>
    <Tag>{node.text}</Tag>
  </TreeView>
</main>
