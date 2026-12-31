<script>
  import { Checkbox, DiffViewer } from "carbon-components-svelte";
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
    .replace(
      "/** Sends",
      "/** The bank refuses a sixth attempt. */\nconst MAX_ATTEMPTS = 5;\n\n/** Sends",
    )
    .replace("send, attempts)", "send, attempts = MAX_ATTEMPTS)")
    .replace("wait(200 * attempt)", "wait(200 * 2 ** attempt)");

  let sideBySide = true;
</script>

<DiffViewer
  fileName="src/retry.js"
  {oldText}
  {newText}
  highlight={tokenize}
  language="js"
  {sideBySide}
>
  <div slot="actions">
    <Checkbox labelText="Side by side" bind:checked={sideBySide} />
  </div>
</DiffViewer>

<style>
  /* A narrower diff is always one column. */
  @container (width < 1056px) {
    div {
      display: none;
    }
  }
</style>
