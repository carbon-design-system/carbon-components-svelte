<script lang="ts">
  import ComposedModal from "carbon-components-svelte/ComposedModal/ComposedModal.svelte";
  import ModalBody from "carbon-components-svelte/ComposedModal/ModalBody.svelte";
  import ModalFooter from "carbon-components-svelte/ComposedModal/ModalFooter.svelte";
  import ModalHeader from "carbon-components-svelte/ComposedModal/ModalHeader.svelte";
  import type { ComponentProps } from "svelte";

  export let open: ComponentProps<ComposedModal>["open"] = false;
  export let danger: ComponentProps<ComposedModal>["danger"] = false;
  export let preventCloseOnClickOutside: ComponentProps<ComposedModal>["preventCloseOnClickOutside"] =
    undefined;
  export let selectorPrimaryFocus: ComponentProps<ComposedModal>["selectorPrimaryFocus"] =
    "[data-modal-primary-focus]";

  export let headerTitle = "";
  export let headerLabel = "";
  export let bodyHasScrollingContent = false;
  export let footerPrimaryButtonText = "";
  export let footerSecondaryButtonText = "";
  export let footerDanger = false;
  export let onopen: ((event: CustomEvent) => void) | undefined = undefined;
  export let onclose: ((event: CustomEvent) => void) | undefined = undefined;
  export let ontransitionend: ((event: CustomEvent) => void) | undefined =
    undefined;
  export let includeInput = true;
  export let includeBody = true;
</script>

<ComposedModal
  bind:open
  {danger}
  {preventCloseOnClickOutside}
  {selectorPrimaryFocus}
  on:open={(e) => onopen?.(e)}
  on:close={(e) => onclose?.(e)}
  on:transitionend={(e) => ontransitionend?.(e)}
  {...$$restProps}
>
  {#if headerTitle || headerLabel}
    <ModalHeader title={headerTitle} label={headerLabel} />
  {/if}
  {#if includeBody}
    <ModalBody hasScrollingContent={bodyHasScrollingContent}>
      {#if includeInput}
        <input id="test-focus" data-testid="test-focus" />
      {/if}
    </ModalBody>
  {/if}
  {#if footerPrimaryButtonText || footerSecondaryButtonText}
    <ModalFooter
      primaryButtonText={footerPrimaryButtonText}
      secondaryButtonText={footerSecondaryButtonText}
      danger={footerDanger}
    />
  {/if}
</ComposedModal>
