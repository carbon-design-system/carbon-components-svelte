import type { Page } from "statius/test";

type Options = {
  /** Only animations on an element this selector matches, or inside it. */
  within?: string;
  /** Skip CSS transitions and animations, such as a button's hover color. */
  script?: boolean;
};

/** The properties the running animations set, without keyframe metadata. */
export const animatedProperties = (
  page: Page,
  { within, script = false }: Options = {},
) =>
  page.evaluate(
    ({ within, script }) => {
      const metadata = ["offset", "computedOffset", "easing", "composite"];
      const properties = new Set<string>();
      for (const animation of document.getAnimations()) {
        const isCss =
          animation instanceof CSSTransition ||
          animation instanceof CSSAnimation;
        if (script && isCss) continue;
        const effect = animation.effect as KeyframeEffect | null;
        if (!effect || (within && !effect.target?.closest(within))) continue;
        for (const key of effect.getKeyframes().flatMap(Object.keys)) {
          if (!metadata.includes(key)) properties.add(key);
        }
      }
      return [...properties];
    },
    { within, script },
  );
