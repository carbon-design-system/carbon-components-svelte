<script>
  import Prose from "../../src/Prose/Prose.svelte";
  import VirtualList from "../../src/VirtualList/VirtualList.svelte";
</script>

<VirtualList labelText="Events" items={[{ text: "Event" }]} let:item>
  {item.text}
</VirtualList>
<Prose codeLabelText="Command">
  <pre><code>Example command</code></pre>
  <pre role="region" aria-label="Authored command" tabindex="-1"><code
      >Another command</code
    ></pre>
</Prose>
