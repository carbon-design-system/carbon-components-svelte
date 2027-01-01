<script>
  /**
   * The pointer of somebody else on a shared canvas. It is hidden from screen
   * readers: list who is here next to the canvas.
   * @restProps {div}
   */

  /** Specify the name of the person or the agent */
  export let name = "";

  /**
   * Specify how far the point is from the left edge of the nearest positioned
   * parent, in pixels, also in right-to-left pages.
   */
  export let x = 0;

  /**
   * Specify how far the point is from the top edge of the nearest positioned
   * parent, in pixels.
   */
  export let y = 0;

  /**
   * Specify the color, the same as on the avatar. `"auto"` picks the one of
   * `owner`, or else of `name`, as the avatars do.
   * @type {"auto" | "red" | "magenta" | "purple" | "blue" | "cyan" | "teal" | "green" | "gray" | "cool-gray" | "warm-gray"}
   */
  export let backgroundColor = "auto";

  /**
   * Set to `"strong"` for a fill that stands further from the page, as on the
   * avatar.
   * @type {"default" | "strong"}
   */
  export let shade = "default";

  /**
   * Specify the creature of an agent, as in `AgentAvatar`. Leave it out for a
   * person.
   * @type {number | undefined}
   */
  export let creature = undefined;

  /**
   * Specify the name of the person who answers for the agent, for the color.
   * @type {string | undefined}
   */
  export let owner = undefined;

  /**
   * Specify a few words on what the person or the agent is doing, such as
   * "opened #2319".
   * @type {string | undefined}
   */
  export let activity = undefined;

  /**
   * Obtain a reference to the HTML element.
   * @bindable readonly
   * @type {null | HTMLDivElement}
   */
  export let ref = null;

  import { onMount } from "svelte";
  import AgentAvatar from "../AgentAvatar/AgentAvatar.svelte";
  import { getAvatarBackgroundColor } from "../utils/avatar-color.js";
  import { observeResize } from "../utils/shared-observer.js";
  import { labelSide } from "./label-side.js";

  /** @type {null | HTMLDivElement} */
  let labelRef = null;
  let label = { width: 0, height: 0 };
  /** @type {null | { width: number; height: number }} */
  let area = null;

  $: isAgent = creature !== undefined && creature !== null;
  $: hue =
    backgroundColor === "auto"
      ? getAvatarBackgroundColor(owner ?? name)
      : backgroundColor;
  // From where the cursor goes, not where it is on the way there, so the
  // label turns once.
  $: side = area && labelSide({ x, y, label, area });

  // Positions come several times a second, so the sizes are only read when
  // they change.
  onMount(() => {
    /** @type {Element | null} */
    let parent = null;
    let stopParent = () => {};
    let frame = 0;

    function watchParent() {
      // There is none while the canvas is hidden.
      const next = ref?.offsetParent ?? null;
      if (!next || next === parent) return;
      stopParent();
      parent = next;
      stopParent = observeResize(next, () => {
        area = { width: next.clientWidth, height: next.clientHeight };
      });
    }

    watchParent();

    const stopLabel = labelRef
      ? observeResize(labelRef, () => {
          if (!labelRef) return;
          label = {
            width: labelRef.offsetWidth,
            height: labelRef.offsetHeight,
          };
          // Observing a parent in here is a ResizeObserver loop.
          cancelAnimationFrame(frame);
          frame = requestAnimationFrame(watchParent);
        })
      : undefined;

    return () => {
      cancelAnimationFrame(frame);
      stopLabel?.();
      stopParent();
    };
  });
</script>

<div
  bind:this={ref}
  {...$$restProps}
  class={[
    "bx--presence-cursor",
    `bx--presence-cursor--${hue}${shade === "strong" ? "-strong" : ""}`,
    isAgent && "bx--presence-cursor--agent",
    $$restProps.class,
  ]
    .filter(Boolean)
    .join(" ")}
  class:bx--presence-cursor--before={side?.before}
  class:bx--presence-cursor--above={side?.above}
  style:transform="translate({x}px, {y}px)"
  aria-hidden="true"
>
  <svg
    class:bx--presence-cursor__arrow={true}
    width="14"
    height="14"
    viewBox="0 0 14 14"
  >
    <path d="M0 0 14 5 7 7.5 4.5 14Z" />
  </svg>
  <div bind:this={labelRef} class:bx--presence-cursor__label={true}>
    {#if isAgent}
      <AgentAvatar size="xs" {creature} {shade} backgroundColor={hue} />
    {/if}
    <bdi class:bx--presence-cursor__name={true}>{name}</bdi>
    {#if activity}
      <bdi class:bx--presence-cursor__activity={true}>{activity}</bdi>
    {/if}
  </div>
</div>
