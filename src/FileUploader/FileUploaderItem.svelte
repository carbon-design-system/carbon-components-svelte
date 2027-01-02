<script>
  /**
   * @event {string} delete - Dispatched when the remove button is clicked, with the item's `id`.
   */

  /**
   * Set to `true` for the item to fill the container instead of
   * stopping at 20rem.
   */
  export let fullWidth = false;

  /**
   * Set to `true` to remove the bottom margin, such as for an item in a
   * flex or grid layout that sets its own spacing.
   */
  export let noMargin = false;

  /**
   * Specify the file uploader status.
   * @type {"uploading" | "edit" | "complete"}
   */
  export let status = "uploading";

  /**
   * Specify the size of the file item.
   * Inherits the height of the parent `Form` size when unset,
   * and is `"default"` (48px) outside a sized `Form`.
   * Also accepts Carbon v11's `"sm"` (`"small"`), `"md"` (`"field"`) and
   * `"lg"` (`"default"`).
   * @type {"default" | "field" | "small" | "xs" | "sm" | "md" | "lg" | undefined}
   */
  export let size = undefined;

  /**
   * Accessible label for the status icons. Forwarded to `Filename`.
   * Use a string, or a function with `{ file, fileName, status, invalid }` (`file` is always `undefined` here).
   * When omitted or the resolved value is blank after trim, `Filename` applies defaults.
   * @type {string | undefined | ((ctx: { file?: File; fileName: string; status: "uploading" | "edit" | "complete"; invalid: boolean }) => string | undefined)}
   */
  export let iconDescription = undefined;

  /** Set to `true` to indicate an invalid state */
  export let invalid = false;

  /** Set to `true` to disable the remove button */
  export let disabled = false;

  /**
   * Specify the error subject text.
   * When `invalid`, the error is announced with `role="alert"` and
   * describes the remove button.
   */
  export let errorSubject = "";

  /** Specify the error body text */
  export let errorBody = "";

  /** Set an id for the top-level element */
  export let id = useId("file-uploader-item");

  /** Specify the file uploader name */
  export let name = "";

  /**
   * File size to show under the name.
   * A number is bytes, formatted with decimal units (1000 bytes = 1 kB)
   * in the locale of `setLocaleContext`.
   * A string is shown as-is; use `formatFileSize(bytes, { units: "binary" })`
   * for binary units or a localized size.
   * Omit to show the name only.
   * @type {number | string | undefined}
   */
  export let fileSize = undefined;

  import { createEventDispatcher, getContext } from "svelte";
  import { FORM_BUTTON_SIZE_CONTEXT_KEY } from "../constants/context-keys.js";
  import { clampMiddle } from "../utils/clamp-middle.js";
  import { formatFileSize } from "../utils/format-file-size.js";
  import { useId } from "../utils/id-scope.js";
  import { getLocaleContext } from "../utils/locale-context.js";
  import { overflowTitle } from "../utils/overflow-title.js";
  import { normalizeFileItemSize } from "../utils/size-aliases.js";
  import Filename from "./Filename.svelte";

  const dispatch = createEventDispatcher();
  const localeContext = getLocaleContext();

  $: errorId = invalid && errorSubject ? `${id}-error` : undefined;
  $: fileSizeText =
    typeof fileSize === "number"
      ? formatFileSize(fileSize, { locale: $localeContext.locale })
      : (fileSize ?? "");

  /**
   * The file item size whose height matches the `Form` size. An `if`
   * chain, so a build that knows the form size can drop the other classes.
   * @param {undefined | "xs" | "sm" | "md" | "xl"} formSize
   */
  function fileItemSizeForForm(formSize) {
    if (formSize === "xs") return "xs";
    if (formSize === "sm") return "small";
    if (formSize === "md") return "field";
    return "default";
  }

  /** @type {undefined | import("svelte/store").Readable<undefined | "xs" | "sm" | "md" | "xl">} */
  const formSize = getContext(FORM_BUTTON_SIZE_CONTEXT_KEY);

  $: effectiveSize =
    normalizeFileItemSize(size) ?? fileItemSizeForForm($formSize);
</script>

<span
  {id}
  class:bx--file__selected-file={true}
  class:bx--file__selected-file--full-width={fullWidth}
  class:bx--file__selected-file--no-margin={noMargin}
  class:bx--file__selected-file--invalid={invalid}
  class:bx--file__selected-file--disabled={disabled}
  class:bx--file__selected-file--md={effectiveSize === "field"}
  class:bx--file__selected-file--sm={effectiveSize === "small"}
  class:bx--file__selected-file--xs={effectiveSize === "xs"}
  {...$$restProps}
  on:mouseover
  on:mouseenter
  on:mouseleave
>
  <span class:bx--file-filename-group={true}>
    <p
      class:bx--file-filename={true}
      dir="auto"
      use:overflowTitle
      use:clampMiddle
    >
      {name}
    </p>
    {#if fileSizeText}
      <p class:bx--file-size={true}><bdi>{fileSizeText}</bdi></p>
    {/if}
  </span>
  <span class:bx--file__state-container={true}>
    <Filename
      fileName={name}
      on:click={() => {
        dispatch("delete", id);
      }}
      {iconDescription}
      {status}
      {invalid}
      {disabled}
      aria-describedby={errorId}
    />
  </span>
  {#if errorId}
    <div id={errorId} class:bx--form-requirement={true} role="alert">
      <div class:bx--form-requirement__title={true}>{errorSubject}</div>
      {#if errorBody}
        <p class:bx--form-requirement__supplement={true}>{errorBody}</p>
      {/if}
    </div>
  {/if}
</span>
