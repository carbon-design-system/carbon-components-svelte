<script>
  /**
   * Internal. The `listbox` root of a `ListBoxMenu`, shared by its in-place
   * and portal renders. It carries the transition directive only when the
   * menu animates, because Svelte 3 and 4 remove an element with any
   * transition one frame late.
   * @restProps {div}
   * @event {CustomEvent<null>} introstart
   * @event {CustomEvent<null>} introend
   * @event {CustomEvent<null>} outrostart
   * @event {CustomEvent<null>} outroend
   */

  /** @type {string} */
  export let id;

  /** @type {null | HTMLDivElement} */
  export let ref = null;

  /**
   * Set to `true` to put the `search` slot above the options, in a dialog
   * around both: a `listbox` can't hold a text field.
   * @type {boolean}
   */
  export let search = false;

  /**
   * Set to `true` to put the `footer` slot below the options, in an element
   * around both: a `listbox` holds only options.
   * @type {boolean}
   */
  export let footer = false;

  /**
   * With `search` or `footer`, the style of the options. `style` goes on the
   * element around them.
   * @type {string | undefined}
   */
  export let optionsStyle = undefined;

  /** @type {boolean} */
  export let alignEnd = false;

  /** @type {boolean} */
  export let wrapOptions = false;

  /**
   * Set to `true` when an option has a second line, which gives every option
   * the height of two.
   * @type {boolean}
   */
  export let twoLine = false;

  /**
   * Set to `true` when the menu ends with a `ListBoxMenuSummary`.
   * @type {boolean}
   */
  export let summary = false;

  /**
   * The menu sits in a portal host that positions it, so it is not
   * positioned itself.
   * @type {boolean}
   */
  export let positionStatic = false;

  /** @type {boolean} */
  export let animated = false;

  /** @type {import("../motion/resolve-transition.js").TransitionFunction} */
  export let transitionFn;

  /** @type {object} */
  export let transitionParams = {};

  $: hasPanel = search || footer;

  $: style = positionStatic
    ? `position: static; ${$$restProps.style || ""}`
    : $$restProps.style;

  // Svelte 5 makes an element inert while it leaves; Svelte 3 and 4 do not.
  // A leaving menu takes no clicks, and a close reversed mid-exit makes it
  // live again.
  /** @param {Event} event */
  function handleOutroStart(event) {
    /** @type {HTMLElement} */ (event.currentTarget).inert = true;
  }

  /** @param {Event} event */
  function handleIntroStart(event) {
    /** @type {HTMLElement} */ (event.currentTarget).inert = false;
  }
</script>

{#if animated && !hasPanel}
  <div
    bind:this={ref}
    role="listbox"
    id="menu-{id}"
    class:bx--list-box__menu={true}
    class:bx--list-box__menu--align-end={alignEnd}
    class:bx--list-box__menu--wrap-options={wrapOptions}
    class:bx--list-box__menu--two-line={twoLine}
    class:bx--list-box__menu--summary={summary}
    {...$$restProps}
    {style}
    transition:transitionFn|global={transitionParams}
    on:scroll
    on:mouseleave
    on:introstart
    on:introstart={handleIntroStart}
    on:introend
    on:outrostart
    on:outrostart={handleOutroStart}
    on:outroend
  >
    <slot />
  </div>
{:else if animated}
  <div
    id="panel-{id}"
    role={search ? "dialog" : undefined}
    aria-label={search ? $$restProps["aria-label"] : undefined}
    class:bx--list-box__menu={true}
    class:bx--list-box__menu--panel={true}
    class:bx--list-box__menu--align-end={alignEnd}
    class:bx--list-box__menu--wrap-options={wrapOptions}
    class:bx--list-box__menu--two-line={twoLine}
    {style}
    transition:transitionFn|global={transitionParams}
    on:introstart
    on:introstart={handleIntroStart}
    on:introend
    on:outrostart
    on:outrostart={handleOutroStart}
    on:outroend
  >
    <slot name="search" />
    <div
      bind:this={ref}
      role="listbox"
      id="menu-{id}"
      class:bx--list-box__menu-options={true}
      {...$$restProps}
      style={optionsStyle}
      on:scroll
      on:mouseleave
    >
      <slot />
    </div>
    <slot name="footer" />
  </div>
{:else if hasPanel}
  <div
    id="panel-{id}"
    role={search ? "dialog" : undefined}
    aria-label={search ? $$restProps["aria-label"] : undefined}
    class:bx--list-box__menu={true}
    class:bx--list-box__menu--panel={true}
    class:bx--list-box__menu--align-end={alignEnd}
    class:bx--list-box__menu--wrap-options={wrapOptions}
    class:bx--list-box__menu--two-line={twoLine}
    {style}
  >
    <slot name="search" />
    <div
      bind:this={ref}
      role="listbox"
      id="menu-{id}"
      class:bx--list-box__menu-options={true}
      {...$$restProps}
      style={optionsStyle}
      on:scroll
      on:mouseleave
    >
      <slot />
    </div>
    <slot name="footer" />
  </div>
{:else}
  <div
    bind:this={ref}
    role="listbox"
    id="menu-{id}"
    class:bx--list-box__menu={true}
    class:bx--list-box__menu--align-end={alignEnd}
    class:bx--list-box__menu--wrap-options={wrapOptions}
    class:bx--list-box__menu--two-line={twoLine}
    class:bx--list-box__menu--summary={summary}
    {...$$restProps}
    {style}
    on:scroll
    on:mouseleave
  >
    <slot />
  </div>
{/if}
