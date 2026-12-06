<script>
  /**
   * @restProps {span}
   */

  /**
   * Specify the color of the swatch. Ignored when `colorKey` is set.
   * @type {"red" | "magenta" | "purple" | "blue" | "cyan" | "teal" | "green" | "gray"}
   */
  export let color = "blue";

  /**
   * Pick the color from a string: the same string always gives the same
   * color, and matches `getAvatarBackgroundColor` and `UserAvatar`
   * `backgroundColor="auto"`. Wins over `color`. Use it for categories,
   * not for severity.
   * @type {string | undefined}
   */
  export let colorKey = undefined;

  /**
   * Specify any CSS color to paint the swatch with, instead of the palette.
   * Sets the `--ccs-swatch-color` custom property. A 1px edge keeps a
   * color close to the background visible.
   * @type {string | undefined}
   */
  export let cssColor = undefined;

  /**
   * Specify the size of the swatch: 8px or 12px. Unset, it is 12px, or
   * 8px inside an `xs` or `sm` tag.
   * @type {"sm" | "md" | undefined}
   */
  export let size = undefined;

  /**
   * Name the swatch for assistive technologies. Leave empty when the text
   * next to it already names the category, which hides the swatch. An
   * `aria-label` or `aria-labelledby` names it too.
   */
  export let label = "";

  import { getAvatarBackgroundColor } from "../utils/avatar-color.js";

  $: resolvedColor = colorKey ? getAvatarBackgroundColor(colorKey) : color;
  $: named = Boolean(
    label || $$restProps["aria-label"] || $$restProps["aria-labelledby"],
  );
</script>

<span
  role={named ? "img" : undefined}
  aria-label={label || undefined}
  aria-hidden={named ? undefined : "true"}
  class:bx--swatch={true}
  class:bx--swatch--sm={size === "sm"}
  class:bx--swatch--md={size === "md"}
  class:bx--swatch--custom={Boolean(cssColor)}
  class:bx--swatch--red={resolvedColor === "red"}
  class:bx--swatch--magenta={resolvedColor === "magenta"}
  class:bx--swatch--purple={resolvedColor === "purple"}
  class:bx--swatch--blue={resolvedColor === "blue"}
  class:bx--swatch--cyan={resolvedColor === "cyan"}
  class:bx--swatch--teal={resolvedColor === "teal"}
  class:bx--swatch--green={resolvedColor === "green"}
  class:bx--swatch--gray={resolvedColor === "gray"}
  style:--ccs-swatch-color={cssColor}
  {...$$restProps}
></span>
