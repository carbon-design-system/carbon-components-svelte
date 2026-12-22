<script>
  /** Specify the title of the data table */
  export let title = "";

  /**
   * Specify the heading level of the title, to fit the page outline.
   * Inside a `Section`, defaults to one level below the section's heading;
   * otherwise to 4.
   * @type {1 | 2 | 3 | 4 | 5 | 6 | undefined}
   */
  export let headingLevel = undefined;

  /** Specify the description of the data table */
  export let description = "";

  /** Set to `true` to enable a sticky header */
  export let stickyHeader = false;

  /** Set to `true` to use static width */
  export let useStaticWidth = false;

  /**
   * Set an id for the container element.
   * The title and description ids derive from it as `{id}-title` and
   * `{id}-description`. They are read once when the component is created.
   */
  export let id = useId("table-container");

  import { getContext, setContext } from "svelte";
  import { writable } from "svelte/store";
  import { useId } from "../utils/id-scope.js";

  // Undefined outside a `Section`; `$sectionLevel` is read only when it is set.
  /** @type {import("svelte/store").Readable<1 | 2 | 3 | 4 | 5 | 6>} */
  const sectionLevel = getContext("carbon:Section");

  $: headingTag = `h${
    headingLevel ?? (sectionLevel ? Math.min($sectionLevel + 1, 6) : 4)
  }`;

  const titleId = `${id}-title`;
  const descriptionId = `${id}-description`;
  const hasTitle = writable(!!title);
  const hasDescription = writable(!!description);

  $: hasTitle.set(!!title);
  $: hasDescription.set(!!description);

  setContext("carbon:TableContainer", {
    titleId,
    descriptionId,
    hasTitle,
    hasDescription,
  });
</script>

<div
  {id}
  class:bx--data-table-container={true}
  class:bx--data-table-container--static={useStaticWidth}
  class:bx--data-table--max-width={stickyHeader}
  {...$$restProps}
>
  {#if title || description}
    <div class:bx--data-table-header={true}>
      {#if title}
        <svelte:element
          this={headingTag}
          id={titleId}
          class:bx--data-table-header__title={true}
        >
          {title}
        </svelte:element>
      {/if}
      {#if description}
        <p id={descriptionId} class:bx--data-table-header__description={true}>
          {description}
        </p>
      {/if}
    </div>
  {/if}
  <slot />
</div>
