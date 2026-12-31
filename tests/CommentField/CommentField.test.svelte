<script lang="ts">
  import CommentField from "carbon-components-svelte/CommentField/CommentField.svelte";

  export let value = "";
  export let open = false;
  export let refuse = false;
  export let disabled = false;
  export let helperText = "";
  export let withEnd = false;
  export let onSubmit: (detail: unknown) => void = () => {};
  export let onCancel: () => void = () => {};
  export let onOuterKeydown: (key: string) => void = () => {};

  const triggers = [
    { char: "@", items: [{ id: "jw", text: "Jana" }], label: "People" },
  ];
</script>

<!-- svelte-ignore a11y-no-static-element-interactions -->
<div on:keydown={({ key }) => onOuterKeydown(key)}>
  {#if withEnd}
    <CommentField bind:value labelText="Reply">
      <button slot="end" type="button">Done</button>
    </CommentField>
  {:else}
    <CommentField
      bind:value
      {open}
      {disabled}
      {helperText}
      {triggers}
      on:submit={(event) => {
        if (refuse) event.preventDefault();
        onSubmit(event.detail);
      }}
      on:cancel={onCancel}
    />
  {/if}
</div>
