<script>
  /**
   * @restProps {div}
   * @slot {{}} - The fields.
   * @slot {{}} titleChildren
   * @slot {{}} descriptionChildren
   */

  /**
   * Specify the title. Alternatively, use the named slot "titleChildren".
   */
  export let titleText = "";

  /**
   * Specify a short text under the title.
   * Alternatively, use the named slot "descriptionChildren", such as for a link.
   */
  export let descriptionText = "";

  /**
   * Specify the heading level of the title, to fit the page outline.
   * Inside a `Section`, defaults to one level below the section's heading;
   * otherwise to 2.
   * @type {1 | 2 | 3 | 4 | 5 | 6 | undefined}
   */
  export let headingLevel = undefined;

  /**
   * Set an id for the section. The title's id is `{id}-title`, and the
   * description's is `{id}-description`.
   */
  export let id = useId("form-section");

  import { getContext } from "svelte";
  import { useId } from "../utils/id-scope.js";
  import { messageSpace } from "../utils/message-space.js";

  // Undefined outside a `Section`; `$sectionLevel` is read only when it is set.
  /** @type {import("svelte/store").Readable<1 | 2 | 3 | 4 | 5 | 6>} */
  const sectionLevel = getContext("carbon:Section");

  $: headingTag = `h${
    headingLevel ?? (sectionLevel ? Math.min($sectionLevel + 1, 6) : 2)
  }`;
  $: hasTitle = titleText !== "" || $$slots.titleChildren;
  $: hasDescription = descriptionText !== "" || $$slots.descriptionChildren;
</script>

<div
  {id}
  role={hasTitle || $$restProps["aria-label"] ? "group" : undefined}
  aria-labelledby={hasTitle && $$restProps["aria-label"] === undefined
    ? `${id}-title`
    : undefined}
  aria-describedby={hasDescription ? `${id}-description` : undefined}
  class:bx--form-section={true}
  {...$$restProps}
>
  <div class:bx--form-section__content={true}>
    {#if hasTitle || hasDescription}
      <div class:bx--form-section__header={true}>
        {#if hasTitle}
          <svelte:element
            this={headingTag}
            id="{id}-title"
            class:bx--form-section__title={true}
          >
            <slot name="titleChildren">{titleText}</slot>
          </svelte:element>
        {/if}
        {#if hasDescription}
          <p id="{id}-description" class:bx--form-section__description={true}>
            <slot name="descriptionChildren">{descriptionText}</slot>
          </p>
        {/if}
      </div>
    {/if}
    <div use:messageSpace class:bx--form-section__fields={true}>
      <slot />
    </div>
  </div>
</div>
