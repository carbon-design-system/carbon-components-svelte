<script lang="ts">
  import "carbon-components-svelte/css/prose.css";
  import Prose from "carbon-components-svelte/Prose/Prose.svelte";
  import VirtualList from "carbon-components-svelte/VirtualList/VirtualList.svelte";

  const items = Array.from({ length: 100 }, (_, i) => ({ text: `Line ${i}` }));
  const code = "abcdefghij ".repeat(6);
  let scroller: HTMLDivElement | null = null;
  let codeLabelText = "Command";
  let authoredLabel: string | undefined;
  let expanded = false;
</script>

<button type="button" data-testid="before-list">Before list</button>
<VirtualList
  labelText="Events"
  {items}
  itemHeight={24}
  containerHeight={96}
  let:item
>
  <div style:height="24px">{item.text}</div>
</VirtualList>
<button type="button" data-testid="before-rows">Before interactive rows</button>
<VirtualList
  data-testid="interactive-list"
  {items}
  itemHeight={24}
  containerHeight={96}
  let:item
>
  <button type="button">{item.text}</button>
</VirtualList>

<h2 id="records-label">Records</h2>
<VirtualList
  aria-labelledby="records-label"
  {items}
  itemHeight={24}
  containerHeight={96}
  let:item
>
  <div style:height="24px">{item.text}</div>
</VirtualList>
<VirtualList
  data-testid="explicit-list"
  role="group"
  aria-label="Authored list"
  tabindex={-1}
  labelText="Ignored label"
  {items}
  itemHeight={24}
  containerHeight={96}
  let:item
>
  <div style:height="24px">{item.text}</div>
</VirtualList>
<!-- svelte-ignore a11y-no-noninteractive-tabindex (External scroll region.) -->
<div
  bind:this={scroller}
  style="height: 96px; overflow: auto;"
  role="region"
  aria-label="Outer scroll area"
  tabindex="0"
>
  <VirtualList
    data-testid="external-list"
    labelText="Not the scroller"
    scrollElement={scroller}
    {items}
    itemHeight={24}
    containerHeight={96}
    let:item
  >
    <div style:height="24px">{item.text}</div>
  </VirtualList>
</div>

<button type="button" data-testid="before-code">Before code</button>
<Prose maxWidth={220}>
  <pre data-testid="default-code"><code>{code}</code></pre>
</Prose>
<button
  type="button"
  data-testid="change-label"
  on:click={() => (codeLabelText = "Terminal command")}>Change label</button
>
<button
  type="button"
  data-testid="author-label"
  on:click={() => (authoredLabel = "Authored later")}>Author a label</button
>
<button
  type="button"
  data-testid="expand-code"
  on:click={() => (expanded = true)}>Expand code</button
>
<Prose {codeLabelText} maxWidth={expanded ? 1000 : 220}>
  <pre data-testid="custom-code"><code>{code}</code></pre>
  <h3 id="manual-code-name">Manual label</h3>
  <pre
    data-testid="manual-code"
    role="region"
    aria-labelledby="manual-code-name"
    tabindex="-1"><code>{code}</code></pre>
  <pre
    data-testid="custom-role"
    role="note"
    aria-label="Authored role"
    tabindex="-1"><code>{code}</code></pre>
  <pre data-testid="authored-later" aria-label={authoredLabel}><code
      >{code}</code
    ></pre>
  <Prose codeLabelText="Nested command">
    <pre data-testid="nested-code"><code>{code}</code></pre>
  </Prose>
</Prose>
