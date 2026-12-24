<script>
  // Internal: the field where the user types a phrase to confirm, shared by
  // ConfirmModal and ChatApproval.

  /** The phrase to type. */
  export let phrase = "";

  export let labelText = "";

  export let value = "";

  /** Whether `value` is the phrase. */
  export let matches = false;

  /** @type {string | undefined} */
  export let id = undefined;

  /** @type {null | HTMLInputElement} */
  export let ref = null;

  import TextInput from "../TextInput/TextInput.svelte";

  // A pasted phrase often brings a trailing space, and the same accented
  // text can arrive in a different Unicode form.
  /** @param {string} text */
  const canonical = (text) => text.trim().normalize("NFC");
  $: matches = canonical(value) === canonical(phrase);

  // Page translators would translate the phrase too, so the user would type
  // a word that never matches; the phrase is marked not to translate.
  $: phraseAt = labelText.indexOf(phrase);
</script>

<TextInput
  bind:ref
  {id}
  bind:value
  autocomplete="off"
  autocapitalize="off"
  autocorrect="off"
  spellcheck="false"
  data-1p-ignore
  data-lpignore="true"
  data-bwignore
  data-form-type="other"
>
  <svelte:fragment slot="labelChildren">
    {#if phraseAt === -1}
      {labelText}
    {:else}
      {labelText.slice(0, phraseAt)}<span
        class="bx--confirm-modal__phrase-text notranslate"
        translate="no">{phrase}</span
      >{labelText.slice(phraseAt + phrase.length)}
    {/if}
  </svelte:fragment>
</TextInput>
