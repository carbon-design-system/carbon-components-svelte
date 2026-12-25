<script>
  /**
   * @restProps {div}
   * @slot {{}}
   * @event {{ error: unknown }} save:error - Dispatched when `save` throws or rejects.
   */

  /**
   * Specify the store, from `createUnsavedChanges()`, whose `guard()` calls
   * this prompt answers. One prompt answers each store; a second prompt for
   * the same store is ignored.
   * @type {import("./unsaved-changes.js").UnsavedChangesStore}
   */
  export let store;

  /** Specify the modal heading */
  export let title = "Discard unsaved changes?";

  /**
   * Specify the body text. Pass the default slot to render richer content.
   */
  export let descriptionText = "Your changes will be lost.";

  /** Specify the discard button text */
  export let confirmText = "Discard";

  /** Specify the keep-editing button text */
  export let cancelText = "Keep editing";

  /**
   * Set the kind of confirmation.
   * @type {"danger" | "warning" | "info"}
   */
  export let kind = "danger";

  /**
   * Specify how to save, to add a button that saves and then leaves.
   * Resolve `true` to leave. With any other value, or when it fails, the
   * prompt closes, the user stays, and the first invalid field gets focus.
   * @type {undefined | (() => boolean | Promise<boolean>)}
   */
  export let save = undefined;

  /** Specify the save button text. Only applies with `save` */
  export let saveText = "Save and leave";

  /** Specify the save button text while `save` runs */
  export let savingText = "Saving";

  import { createEventDispatcher, onMount } from "svelte";
  import ConfirmModal from "../ConfirmModal/ConfirmModal.svelte";
  import { firstInvalidControl } from "./first-invalid-control.js";

  const dispatch = createEventDispatcher();

  let open = false;
  /** Stays true after the first request, so the dialog keeps its DOM. */
  let built = false;
  let saving = false;
  /** Whether the last answer was a save that failed. */
  let failed = false;
  /** @type {null | import("./unsaved-changes.js").UnsavedChangesRequest} */
  let request = null;

  /** @param {boolean} leave */
  function answer(leave) {
    // Confirm, Escape and the X can each fire once; only the first counts.
    const current = request;
    request = null;
    open = false;
    current?.resolve(leave);
  }

  async function saveAndLeave() {
    const current = request;
    let saved = false;
    saving = true;
    try {
      saved = (await save?.()) === true;
    } catch (error) {
      dispatch("save:error", { error });
    }
    saving = false;
    if (saved) store.markSaved();
    if (request !== current) return;
    failed = !saved;
    answer(saved);
  }

  function returnFocusTo() {
    if (!failed) return null;
    const nodes = store.getNodes();
    return firstInvalidControl(nodes.length > 0 ? nodes : [document.body]);
  }

  $: modalProps = save
    ? {
        size: "sm",
        danger: false,
        secondaryButtons: [
          { text: cancelText, kind: "ghost", disabled: saving },
          { text: confirmText, disabled: saving },
        ],
        selectorPrimaryFocus: ".bx--modal-footer .bx--btn",
        loadingDescription: savingText,
        returnFocusTo,
        ...$$restProps,
        class: ["bx--unsaved-changes-prompt--save", $$restProps.class]
          .filter(Boolean)
          .join(" "),
      }
    : $$restProps;

  onMount(() => {
    const unmount = store.mountPrompt();
    if (!unmount) return;
    const unsubscribe = store.prompt.subscribe((next) => {
      request = next;
      if (next) {
        built = true;
        failed = false;
        open = true;
      } else {
        open = false;
      }
    });
    return () => {
      unsubscribe();
      request = null;
      unmount();
    };
  });
</script>

{#if built}
  <ConfirmModal
    bind:open
    {kind}
    {title}
    confirm={save ? saveAndLeave : undefined}
    confirmText={save ? saveText : confirmText}
    {cancelText}
    {...modalProps}
    on:confirm={() => {
      if (!save) answer(true);
    }}
    on:click:button--secondary={(event) => {
      if (save && event.detail.text === confirmText) answer(true);
    }}
    on:cancel={() => answer(false)}
  >
    <slot>{descriptionText}</slot>
  </ConfirmModal>
{/if}
