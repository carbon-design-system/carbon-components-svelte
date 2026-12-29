<script>
  import { DiffViewer } from "carbon-components-svelte";
  import { tokenize } from "carbon-components-svelte/syntax";

  const oldText = `import { wait } from "./wait.js";

/** Sends a payment again until it goes through. */
export async function retry(send, attempts) {
  for (let attempt = 1; attempt <= attempts; attempt++) {
    if (await send()) return true;
    await wait(200 * attempt);
  }
  return false;
}
`;
  const newText = oldText
    .replace("send, attempts)", "send, attempts = 5)")
    .replace("wait(200 * attempt)", "wait(200 * 2 ** attempt)");
</script>

<DiffViewer
  fileName="src/retry.js"
  {oldText}
  {newText}
  highlight={tokenize}
  language="js"
/>
