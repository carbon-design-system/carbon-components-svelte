<script lang="ts">
  import { CodeSnippet } from "carbon-components-svelte";
  import CheckmarkIcon from "./CheckmarkIcon.svelte";

  const shortCode = "const x = 1;";
  const longCode = Array(20)
    .fill("function example() { return 'line'; }")
    .join("\n");
  // 14 lines: at the 16px code-01 line-height this is 224px of text, under the
  // 240px collapsed viewport, so no content is hidden and the expand button
  // must stay hidden even though the <pre>'s bottom padding pushes its raw
  // bounding-box height past the threshold.
  const boundaryCode = Array.from(
    { length: 14 },
    (_, i) => `const line${i + 1} = ${i + 1};`,
  ).join("\n");

  let hiddenShown = false;

  let dynamicExpanded = false;
  let longLine = false;
  const longLineCode = `${"abcdefghij".repeat(18)}END`;
  $: dynamicLines = dynamicExpanded ? 24 : 3;
  $: dynamicCode = Array.from(
    { length: dynamicLines },
    (_, i) => `const line${i + 1} = ${i + 1};`,
  ).join("\n");
</script>

<div data-testid="single-snippet">
  <CodeSnippet type="single" code={shortCode} data-testid="snippet-single" />
</div>

<div data-testid="multi-snippet">
  <CodeSnippet
    type="multi"
    code={longCode}
    data-testid="snippet-multi"
    showMoreText="Show more"
    showLessText="Show less"
  />
</div>

<div data-testid="short-multi-snippet">
  <CodeSnippet
    type="multi"
    code={shortCode}
    data-testid="snippet-multi-short"
  />
</div>

<div data-testid="boundary-multi-snippet">
  <CodeSnippet
    type="multi"
    code={boundaryCode}
    data-testid="snippet-multi-boundary"
  />
</div>

<div data-testid="dynamic-multi-snippet">
  <button
    type="button"
    data-testid="toggle-content-size"
    on:click={() => (dynamicExpanded = !dynamicExpanded)}
  >
    Toggle content size
  </button>
  <CodeSnippet
    type="multi"
    code={dynamicCode}
    data-testid="snippet-multi-dynamic"
  />
</div>

<div data-testid="hidden-multi-snippet">
  <button
    type="button"
    data-testid="toggle-hidden-snippet"
    on:click={() => (hiddenShown = !hiddenShown)}
  >
    Toggle hidden snippet
  </button>
  <div style:display={hiddenShown ? undefined : "none"}>
    <CodeSnippet
      type="multi"
      code={longCode}
      data-testid="snippet-multi-hidden"
    />
  </div>
</div>

<div data-testid="feedback-icon-snippet">
  <CodeSnippet
    type="single"
    code={shortCode}
    data-testid="snippet-feedback-icon"
    copyButtonDescription="Copy with feedback icon"
    feedbackIcon={CheckmarkIcon}
    feedbackTimeout={500}
    copy={() => {}}
  />
</div>
<div data-testid="expanded-snippets">
  <CodeSnippet
    type="multi"
    code={"a\nb\nc"}
    expanded
    data-testid="snippet-multi-short-expanded"
  />
  <CodeSnippet type="multi" code={longCode} wrapText expanded />
  <!-- Few lines that only overflow once they wrap: only a measurement can
    tell. -->
  <div style="width: 15rem">
    <CodeSnippet
      type="multi"
      code={Array(12).fill("function example() { return 'line'; }").join("\n")}
      wrapText
      expanded
      data-testid="snippet-multi-wraps-past-cap"
    />
  </div>
</div>

<div style="inline-size: 600px; max-inline-size: 100%">
  <CodeSnippet
    type="multi"
    code={longLineCode}
    data-testid="snippet-long-line-copy"
  />
  <CodeSnippet
    type="multi"
    hideCopyButton
    code={longLineCode}
    data-testid="snippet-long-line-no-copy"
  />
  <CodeSnippet
    type="multi"
    wrapText
    code={longLineCode}
    data-testid="snippet-long-line-wrapped"
  />
  <CodeSnippet
    type="multi"
    code="Short line"
    data-testid="snippet-no-horizontal-overflow"
  />
  <button
    type="button"
    on:click={() => (longLine = !longLine)}
    data-testid="toggle-long-line">Toggle long line</button
  >
  <CodeSnippet
    type="multi"
    showMoreLess={false}
    hideCopyButton
    code={longLine ? longLineCode : "Short line"}
    data-testid="snippet-dynamic-long-line"
  />
</div>
