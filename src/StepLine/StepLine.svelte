<script>
  /**
   * @typedef {"complete" | "current" | "incomplete" | "success" | "error"} StepLineState
   * @typedef {object} StepLinePerson
   * @property {string} name
   * @property {string} [initials]
   * @property {string} [image]
   * @property {import("svelte").ComponentProps<import("../UserAvatar/UserAvatar.svelte").default>["backgroundColor"]} [backgroundColor] - Defaults to a color picked from the name
   * @typedef {object} StepLineStep
   * @property {StepLineState} state - `"success"` and `"error"` are for a step that ended it
   * @property {string} [text] - What stands beside the mark, such as a time or a count
   * @property {StepLinePerson} [person] - An avatar in place of the mark
   * @property {any} [icon] - An icon in place of the mark
   * @restProps {div}
   */

  /**
   * Specify the steps, in order.
   * @type {ReadonlyArray<StepLineStep>}
   */
  export let steps = [];

  /**
   * Specify all of it in words, such as "Waiting for the bank for 15 days,
   * step 4 of 5". Screen readers read this in place of the steps. Leave empty
   * when a text beside the line says the same.
   */
  export let labelText = "";

  /**
   * Set to `true` to put the steps close together, for a line without a
   * `StepLineHeader`. By default, the steps share the width.
   */
  export let compact = false;

  import UserAvatar from "../UserAvatar/UserAvatar.svelte";
  import BuiltinCheckmarkFilled from "../icons/CheckmarkFilled.svelte";
  import BuiltinCheckmarkOutline from "../icons/CheckmarkOutline.svelte";
  import BuiltinCircleDash from "../icons/CircleDash.svelte";
  import BuiltinErrorFilled from "../icons/ErrorFilled.svelte";
  import BuiltinIncomplete from "../icons/Incomplete.svelte";
  import { getIconContext } from "../utils/icon-context.js";
  import { titleWhenTruncated } from "../utils/title-when-truncated.js";

  const {
    CheckmarkFilled = BuiltinCheckmarkFilled,
    CheckmarkOutline = BuiltinCheckmarkOutline,
    CircleDash = BuiltinCircleDash,
    ErrorFilled = BuiltinErrorFilled,
    Incomplete = BuiltinIncomplete,
  } = getIconContext();

  const ICONS = {
    complete: CheckmarkOutline,
    current: Incomplete,
    incomplete: CircleDash,
    success: CheckmarkFilled,
    error: ErrorFilled,
  };

  const RINGS = new Set(["current", "success", "error"]);

  /**
   * How far an avatar and its ring stand out from the place of a mark.
   *
   * @param {StepLineStep | undefined} step
   * @returns {"ring" | "avatar" | undefined}
   */
  function overhang(step) {
    if (!step?.person) return undefined;
    return RINGS.has(step.state) ? "ring" : "avatar";
  }
</script>

<div
  role={labelText ? "img" : undefined}
  aria-label={labelText || undefined}
  aria-hidden={labelText ||
  $$restProps["aria-label"] ||
  $$restProps["aria-labelledby"]
    ? undefined
    : "true"}
  class:bx--step-line={true}
  class:bx--step-line--compact={compact}
  style:--ccs-step-line-steps={steps.length}
  {...$$restProps}
>
  <!-- eslint-disable-next-line svelte/no-index-key -- a step is its place in the line -->
  {#each steps as step, index (index)}
    {@const next = steps[index + 1]}
    <span
      class:bx--step-line__step={true}
      class:bx--step-line__step--current={step.state === "current"}
      class:bx--step-line__step--success={step.state === "success"}
      class:bx--step-line__step--error={step.state === "error"}
      class:bx--step-line__step--incomplete={step.state === "incomplete"}
    >
      <span
        class:bx--step-line__mark={true}
        class:bx--step-line__mark--ring={overhang(step) === "ring"}
      >
        {#if step.person}
          <UserAvatar
            size="sm"
            name={step.person.name}
            initials={step.person.initials}
            image={step.person.image}
            backgroundColor={step.person.backgroundColor ?? "auto"}
          />
        {:else}
          <svelte:component this={step.icon ?? ICONS[step.state]} />
        {/if}
      </span>
      {#if step.text}
        <bdi class:bx--step-line__text={true} use:titleWhenTruncated
          >{step.text}</bdi
        >
      {/if}
      {#if next}
        <span
          class:bx--step-line__line={true}
          class:bx--step-line__line--complete={step.state === "complete"}
          class:bx--step-line__line--after-avatar={!step.text &&
            overhang(step) === "avatar"}
          class:bx--step-line__line--after-ring={!step.text &&
            overhang(step) === "ring"}
          class:bx--step-line__line--before-avatar={overhang(next) === "avatar"}
          class:bx--step-line__line--before-ring={overhang(next) === "ring"}
        ></span>
      {/if}
    </span>
  {/each}
</div>
