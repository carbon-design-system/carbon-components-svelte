<script>
  // Internal: the close button, which closes the modal around it as a
  // `ModalHeader` does. Not part of the public API, so no `index.js` export.

  /** Specify the text of the button */
  export let text = "";

  import { getContext } from "svelte";
  import Button from "../Button/Button.svelte";
  import BuiltinClose from "../icons/Close.svelte";
  import { getIconContext } from "../utils/icon-context.js";

  const { Close = BuiltinClose } = getIconContext();
  const { closeModal } = getContext("carbon:ComposedModal");
</script>

<Button
  kind="ghost"
  icon={Close}
  iconDescription={text}
  tooltipPosition="bottom"
  tooltipAlignment="end"
  class="bx--command-palette__close"
  on:click={closeModal}
/>
