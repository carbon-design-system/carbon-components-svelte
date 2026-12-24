<script lang="ts">
  import { CodeSnippet } from "carbon-components-svelte";
  import CodeSnippetPreviewContents from "./CodeSnippetPreviewContents.svelte";
</script>

<div data-testid="alone" class="bx--snippet__preview" style="max-width: 30rem">
  <CodeSnippetPreviewContents />
</div>

<CodeSnippet type="multi" title="Example.svelte" code="<Example />" wrapText>
  <div slot="preview" data-testid="preview" style="max-width: 30rem">
    <CodeSnippetPreviewContents />
  </div>
</CodeSnippet>
