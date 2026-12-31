<script>
  /**
   * @typedef {object} PasswordRequirement
   * @property {string} id
   * @property {string} text - Such as "At least 12 characters"
   * @property {(password: string) => boolean} test - Whether a password meets it. An empty one meets none.
   * @restProps {div}
   */

  /** Specify the password to check. It is only read, and never in an event */
  export let value = "";

  /**
   * Specify what a password needs, in order.
   * @type {ReadonlyArray<PasswordRequirement>}
   */
  export let requirements = [];

  /**
   * Set to `true` to show what is missing as errors, such as after a submit
   * that failed
   */
  export let invalid = false;

  /**
   * The requirements that the password doesn't meet, such as for the error of
   * the field.
   * @type {ReadonlyArray<PasswordRequirement>}
   * @bindable readonly
   */
  export let unmet = requirements;

  /** Specify the label text */
  export let labelText = "Password requirements";

  /** Set to `true` to visually hide the label text */
  export let hideLabel = false;

  /** Specify what a screen reader hears after a requirement that is met */
  export let metText = "met";

  /** Specify what a screen reader hears after a requirement that is not met */
  export let unmetText = "not met";

  /**
   * Specify what a screen reader hears when typing pauses and the number of
   * requirements that are met has changed.
   * @type {(met: number, total: number) => string}
   */
  export let statusText = defaultStatusText;

  /**
   * Set an id for the element, for the `aria-describedby` of the field.
   */
  export let id = useId("password-requirements");

  import { onMount } from "svelte";
  import BuiltinCheckmarkFilled from "../icons/CheckmarkFilled.svelte";
  import BuiltinCircleDash from "../icons/CircleDash.svelte";
  import BuiltinErrorFilled from "../icons/ErrorFilled.svelte";
  import { createAnnouncerChannel } from "../utils/announcer.js";
  import { splitAriaNaming } from "../utils/aria-naming.js";
  import { sameArrayItems } from "../utils/array-set-ops.js";
  import { getIconContext } from "../utils/icon-context.js";
  import { useId } from "../utils/id-scope.js";

  /** Speech that starts while people type is cut off by the next key. */
  const ANNOUNCE_DELAY_MS = 1000;

  const {
    CheckmarkFilled = BuiltinCheckmarkFilled,
    CircleDash = BuiltinCircleDash,
    ErrorFilled = BuiltinErrorFilled,
  } = getIconContext();

  /** @type {null | HTMLDivElement} */
  let ref = null;
  /** The number last said, or that the page started with. */
  let saidCount = -1;
  const status = createAnnouncerChannel(() => ref);

  /**
   * @param {number} met
   * @param {number} total
   */
  function defaultStatusText(met, total) {
    return met === total
      ? "All requirements met"
      : `${met} of ${total} requirements met`;
  }

  $: ({
    ariaLabel,
    ariaLabelledBy,
    ariaDescribedBy,
    rest: rootProps,
  } = splitAriaNaming($$restProps));

  $: missing = requirements.filter(({ test }) => !value || !test(value));
  $: if (!sameArrayItems(unmet, missing)) unmet = missing;
  $: metCount = requirements.length - missing.length;
  $: say(metCount);

  /** @param {number} count */
  function say(count) {
    if (saidCount === -1 || count === saidCount) return;
    saidCount = count;
    status.announce(value ? statusText(count, requirements.length) : "", {
      debounce: ANNOUNCE_DELAY_MS,
    });
  }

  onMount(() => {
    saidCount = metCount;
    return status.connect();
  });
</script>

<div bind:this={ref} {id} class:bx--password-requirements={true} {...rootProps}>
  <p
    id="{id}-label"
    class:bx--password-requirements__label={true}
    class:bx--visually-hidden={hideLabel}
  >
    {labelText}
  </p>
  <!-- Safari drops the role of a list without bullets. -->
  <ul
    role="list"
    aria-label={ariaLabel}
    aria-labelledby={ariaLabelledBy ?? (ariaLabel ? undefined : `${id}-label`)}
    aria-describedby={ariaDescribedBy}
    class:bx--password-requirements__list={true}
  >
    {#each requirements as requirement (requirement.id)}
      {@const isMet = !missing.includes(requirement)}
      <li
        class:bx--password-requirements__item={true}
        class:bx--password-requirements__item--met={isMet}
        class:bx--password-requirements__item--invalid={invalid && !isMet}
      >
        {#if isMet}
          <CheckmarkFilled class="bx--password-requirements__icon" />
        {:else if invalid}
          <ErrorFilled class="bx--password-requirements__icon" />
        {:else}
          <CircleDash class="bx--password-requirements__icon" />
        {/if}
        <span
          ><span dir="auto">{requirement.text}</span><span
            class:bx--visually-hidden={true}
            >, {isMet ? metText : unmetText}</span
          ></span
        >
      </li>
    {/each}
  </ul>
</div>
