<script lang="ts">
  import { DiffViewer } from "carbon-components-svelte";

  const params = new URLSearchParams(location.search);
  const isShort = params.has("short");
  const count = Number(params.get("lines") ?? (isShort ? 8_200 : 3_000));

  /** Every eighth line is long enough to wrap, by a different length. */
  const before = Array.from({ length: count }, (_, i) => {
    const more = i % 8 === 3 ? ` // ${"because ".repeat(8 + (i % 40))}` : "";
    return `${"  ".repeat(i % 3)}const value${i} = read(${i});${more}`;
  });
  const isChanged = (i: number) =>
    isShort ? i === 90 || i === count - 20 : i % 50 > 44;
  const after = before.flatMap((text, i) => {
    if (!isChanged(i)) return [text];
    const changed = text.replace("read", "load");
    return i % 50 === 49 ? [changed, `// added after ${i}`] : [changed];
  });
  // One change of more than a thousand lines.
  if (params.has("block")) {
    for (let i = 1_200; i < 2_600; i++) after[i] = `block ${i}`;
  }

  let notes = params.has("details")
    ? [
        { side: "new" as const, number: 46, id: 1 },
        { side: "new" as const, number: 1_500, id: 2 },
        { side: "old" as const, number: 2_950, id: 3 },
      ]
    : [];
  const maxHeight = params.get("height") ?? "30rem";
</script>

<button
  type="button"
  on:click={() => {
    notes = [...notes, { side: "new", number: 60, id: notes.length + 1 }];
  }}>Add a note</button
>
<DiffViewer
  data-testid="diff"
  fileName="src/generated/values.ts"
  oldText={before.join("\n")}
  newText={after.join("\n")}
  details={notes}
  maxHeight={maxHeight === "none" ? undefined : maxHeight}
  contextLines={Number(params.get("context") ?? (isShort ? 60 : Infinity))}
  wrapText={params.has("wrap")}
  sideBySide={params.has("split")}
>
  <svelte:fragment slot="details" let:item>
    <textarea aria-label="Note {item.id}" rows="3"></textarea>
  </svelte:fragment>
</DiffViewer>
