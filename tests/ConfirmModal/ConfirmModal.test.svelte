<script lang="ts">
  import ConfirmModal from "carbon-components-svelte/ConfirmModal/ConfirmModal.svelte";
  import type { ComponentProps } from "svelte";

  export let id: ComponentProps<ConfirmModal>["id"] = undefined;
  export let open = false;
  export let kind: ComponentProps<ConfirmModal>["kind"] = undefined;
  export let title = "Delete this item?";
  export let confirmText = "Confirm";
  export let cancelText = "Cancel";
  export let confirmationPhrase: ComponentProps<ConfirmModal>["confirmationPhrase"] =
    undefined;
  export let loading = false;
  export let confirm: ComponentProps<ConfirmModal>["confirm"] = undefined;
  export let preventCloseOnClickOutside: ComponentProps<ConfirmModal>["preventCloseOnClickOutside"] =
    undefined;
  export let onconfirm: (() => void) | undefined = undefined;
  export let oncancel: ((event: CustomEvent) => void) | undefined = undefined;
  export let onclose: ((event: CustomEvent) => void) | undefined = undefined;
  export let onconfirmerror: ((event: CustomEvent) => void) | undefined =
    undefined;
</script>

<ConfirmModal
  bind:open
  {...id === undefined ? {} : { id }}
  {kind}
  {title}
  {confirmText}
  {cancelText}
  {confirmationPhrase}
  {loading}
  {confirm}
  {preventCloseOnClickOutside}
  on:confirm={() => onconfirm?.()}
  on:cancel={(e) => oncancel?.(e)}
  on:close={(e) => onclose?.(e)}
  on:confirm:error={(e) => onconfirmerror?.(e)}
/>
