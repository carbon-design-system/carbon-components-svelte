// @vitest-environment node
import { parseRules, type Rule } from "crassus";
import { compileEntry } from "./compile";

// Forced colors (Windows High Contrast) drop backgrounds and shadows, and
// let a `forced-color-adjust: none` rule paint its own.

const isForced = ({ context }: Rule) => /forced-colors: ?active/.test(context);

/** Classes that say an item is the chosen one of its set. */
const STATE =
  /\.bx--[\w-]+--(?:selected|active|current|checked|highlighted)(?![\w-])/g;
const DROPPED = /^(?:background(?:-color|-image)?|box-shadow)$/;
/** What still tells the item apart once its background is gone. */
const KEPT = /^(?:border|outline|font-weight|text-decoration|content|display)/;

/** Shown some other way, or by an element the class doesn't name. */
const SHOWN_ELSEWHERE: Record<string, string> = {
  ".bx--code-editor__match--current":
    "the text over the field has the fill in its place",
  ".bx--data-grid__cell--active": "the active cell has the focus outline",
  ".bx--menu-option--active": "its submenu is open beside it",
  ".bx--progress-step--current": "its icon is the current step's",
};

const PAINTS = /(?:^|,\s*)(?:all|color|background(?:-color)?)\b/;

let rules: Rule[];

beforeAll(async () => {
  rules = parseRules(await compileEntry("all.scss"));
}, 60_000);

it("a state drawn only with a background has a forced-colors rule", () => {
  const states = new Map<string, { dropped: boolean; shown: boolean }>();
  for (const rule of rules) {
    for (const [name] of rule.selector.matchAll(STATE)) {
      const state = states.get(name) ?? { dropped: false, shown: false };
      const props = [...rule.decls.keys()];
      if (isForced(rule) || props.some((prop) => KEPT.test(prop)))
        state.shown = true;
      if (props.some((prop) => DROPPED.test(prop))) state.dropped = true;
      states.set(name, state);
    }
  }
  // The pattern still matches.
  expect(states.size).toBeGreaterThan(40);

  const lost = [...states]
    .filter(([, { dropped, shown }]) => dropped && !shown)
    .map(([name]) => name);
  expect(lost.sort()).toEqual(Object.keys(SHOWN_ELSEWHERE).sort());
});

// A transition starts from the forced colors, so the first frames show the
// new text color on the old background: white on white.
it("a forced-colors fill has no transition to start from", () => {
  const within = (a: Rule, b: Rule) =>
    a.subject.pseudoElement === b.subject.pseudoElement &&
    a.subject.classes.size > 0 &&
    [...a.subject.classes].every((name) => b.subject.classes.has(name));
  const transitions = rules.filter(({ decls }) => decls.has("transition"));
  const fading = rules
    .filter(
      (rule) =>
        isForced(rule) &&
        rule.decls.get("forced-color-adjust") === "none" &&
        rule.decls.has("background-color") &&
        rule.decls.has("color"),
    )
    .filter((fill) => {
      const applied = transitions.filter((rule) => within(rule, fill));
      return (
        applied.some(
          (r) => !isForced(r) && PAINTS.test(r.decls.get("transition") ?? ""),
        ) &&
        !applied.some(
          (r) => isForced(r) && r.decls.get("transition") === "none",
        )
      );
    })
    .map(({ selector }) => selector);
  expect(fading).toEqual([]);
});
