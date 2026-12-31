<script>
  import { CodeEditor, CodeHint } from "carbon-components-svelte";

  const columns = [
    { text: "account_id", secondary: "uuid" },
    { text: "amount", secondary: "numeric" },
    { text: "created_at", secondary: "timestamptz" },
    { text: "currency", secondary: "char(3)" },
    { text: "region", secondary: "text" },
    { text: "status", secondary: "text" },
  ];

  let field = null;
  let value = "select region, sum(amount)\nfrom payments\nwhere ";

  // For demo purposes only: swap the body for a real `fetch(url, { signal })`.
  function suggest({ signal }) {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => resolve(columns), 300);
      signal.addEventListener("abort", () => {
        clearTimeout(timer);
        reject(signal.reason);
      });
    });
  }
</script>

<CodeEditor
  bind:value
  bind:ref={field}
  flush
  hideLabel
  labelText="Query"
  height="12rem"
/>
<CodeHint {field} items={suggest} labelText="Columns" />
