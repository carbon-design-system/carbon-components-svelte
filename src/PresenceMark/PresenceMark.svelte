<script>
  /**
   * @typedef {"choosing" | "given" | "conflict" | "offline"} PresenceMarkState
   * @restProps {span}
   * @slot {{}} - What the cell holds, beside the avatar.
   */

  /** Specify the full name of the person. The avatar shows its initials. */
  export let name = "";

  /**
   * Specify what the person does here.
   *
   * - `"choosing"`: a ring. Nothing is decided yet.
   * - `"given"`: a filled bar. This person did it.
   * - `"conflict"`: both, for each of two answers that didn't see each other.
   * - `"offline"`: a dashed ring. The place is free again.
   * @type {PresenceMarkState}
   */
  export let state = "choosing";

  /**
   * Specify the background color, the same as on the person's `UserAvatar`.
   * `"auto"` picks one from `name`.
   * @type {"auto" | "red" | "magenta" | "purple" | "blue" | "cyan" | "teal" | "green" | "gray" | "cool-gray" | "warm-gray"}
   */
  export let backgroundColor = "auto";

  /**
   * Specify the initials. Defaults to those of `name`.
   * @type {string | undefined}
   */
  export let initials = undefined;

  /**
   * Specify the source of a photo.
   * @type {string | undefined}
   */
  export let image = undefined;

  /**
   * Override what screen readers read. It isn't announced when it changes.
   * @type {(state: PresenceMarkState, name: string) => string}
   */
  export let stateText = (state, name) =>
    ({
      choosing: `${name} is choosing`,
      given: `Given by ${name}`,
      conflict: `Given by ${name}, at the same time as someone else`,
      offline: `${name} lost the connection`,
    })[state];

  import UserAvatar from "../UserAvatar/UserAvatar.svelte";
  import { getAvatarBackgroundColor } from "../utils/avatar-color.js";

  $: hue =
    state === "offline"
      ? "gray"
      : backgroundColor === "auto"
        ? getAvatarBackgroundColor(name)
        : backgroundColor;
  $: text = stateText(state, name);
  $: rootClass = [
    "bx--presence-mark",
    `bx--presence-mark--${hue}`,
    `bx--presence-mark--${state}`,
    $$slots.default && "bx--presence-mark--content",
    $$restProps.class,
  ]
    .filter(Boolean)
    .join(" ");
</script>

<span
  title={text}
  {...$$restProps}
  class={rootClass}
  on:click
  on:mouseover
  on:mouseenter
  on:mouseleave
>
  <slot />
  <span class:bx--presence-mark__avatar={true} aria-hidden="true">
    <UserAvatar size="sm" {name} {initials} {image} backgroundColor={hue} />
  </span>
  <span class:bx--visually-hidden={true}>{text}</span>
</span>
