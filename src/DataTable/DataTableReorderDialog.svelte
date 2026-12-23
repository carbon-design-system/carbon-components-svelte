<script>
  /**
   * Asks for the position that a row of a `DataTable` moves to.
   * @event {number} move
   */

  export let open = false;

  /** The name of the row, or how many there are. */
  export let name = "";

  /** Where it is now. The first position is 1. */
  export let current = 1;

  /** The last position it can go to. */
  export let total = 1;

  /** @type {(id: any, params: { name?: string; position?: number; total?: number }) => string} */
  export let text;

  import { createEventDispatcher } from "svelte";
  import Modal from "../Modal/Modal.svelte";
  import NumberInput from "../NumberInput/NumberInput.svelte";

  const dispatch = createEventDispatcher();

  /** @type {number | null} */
  let value = current;
  let wasOpen = false;

  /** @param {boolean} isOpen */
  function reset(isOpen) {
    if (isOpen && !wasOpen) value = current;
    wasOpen = isOpen;
  }

  $: reset(open);
  $: invalid =
    value === null || !Number.isInteger(value) || value < 1 || value > total;
</script>

<Modal
  bind:open
  size="xs"
  modalHeading={text("moveHeading", { name })}
  primaryButtonText={text("moveSubmit", {})}
  primaryButtonDisabled={invalid}
  secondaryButtonText={text("moveCancelButton", {})}
  selectorPrimaryFocus="input"
  on:click:button--secondary={() => {
    open = false;
  }}
  on:submit={() => {
    if (!invalid) dispatch("move", value);
  }}
>
  <NumberInput
    labelText={text("movePosition", {})}
    helperText={text("movePositionHint", { total, position: current })}
    {invalid}
    invalidText={text("movePositionInvalid", { total })}
    min={1}
    max={total}
    allowEmpty
    bind:value
  />
</Modal>
