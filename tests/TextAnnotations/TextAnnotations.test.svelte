<script lang="ts">
  import CommentThread from "carbon-components-svelte/CommentThread/CommentThread.svelte";
  import TextAnnotations, {
    type TextAnnotation,
    type TextAnnotationChange,
  } from "carbon-components-svelte/TextAnnotations/TextAnnotations.svelte";

  export let text = "";
  export let annotations: ReadonlyArray<TextAnnotation> = [];
  export let activeId: TextAnnotation["id"] | null = null;
  export let open = false;
  export let stores = true;
  export let refuse = false;
  export let value = "";
  export let onReanchor: (changes: TextAnnotationChange[]) => void = () => {};
  export let onComment: (detail: unknown) => void = () => {};

  const comment = (id: TextAnnotation["id"]) => ({
    id,
    author: { id: "lena", name: "Lena Vogt" },
    date: "2026-12-29T09:20:00Z",
    text: `About ${id}`,
  });
</script>

<button type="button">Before</button>
<TextAnnotations
  {annotations}
  bind:activeId
  bind:open
  bind:value
  on:comment={(event) => {
    const { text: said, mentions, ...anchor } = event.detail;
    onComment(event.detail);
    if (refuse) event.preventDefault();
    else annotations = [...annotations, { id: said, ...anchor }];
  }}
  on:reanchor={({ detail }) => {
    onReanchor(detail.changes);
    if (!stores) return;
    annotations = annotations.map((annotation) => ({
      ...annotation,
      ...detail.changes.find(({ id }) => id === annotation.id),
    }));
  }}
>
  <p>{text}</p>
  <svelte:fragment slot="thread" let:annotation let:active>
    <CommentThread
      comments={[comment(annotation.id)]}
      hideReply={!active}
      now={new Date("2026-12-29T10:42:00Z")}
      locale="en-GB"
      timeZone="UTC"
    />
  </svelte:fragment>
</TextAnnotations>
<output data-testid="state">{JSON.stringify({ activeId, open, value })}</output>
