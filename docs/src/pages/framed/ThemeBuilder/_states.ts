const IS_STATE = /:(hover|active|focus-visible|focus)(?![-\w])/g;

/** `:where` keeps the weight of the rule that the pseudo-class has. */
const SHOWN: Record<string, string> = {
  hover: ':is([data-state="hover"], [data-state="pressed"]) *',
  active: '[data-state="pressed"] *',
  // Pressing a button also focuses it.
  focus: ':is([data-state="focus"], [data-state="pressed"]) :is(button, input)',
  "focus-visible": '[data-state="focus"] :is(button, input)',
};

function show(rules: CSSRuleList) {
  for (const rule of Array.from(rules)) {
    if (
      rule instanceof CSSStyleRule &&
      /--(btn|tile)/.test(rule.selectorText)
    ) {
      const selector = rule.selectorText.replace(
        IS_STATE,
        (state, name) => `:is(${state}, :where(${SHOWN[name]}))`,
      );
      if (selector !== rule.selectorText) rule.selectorText = selector;
    }
    if ("cssRules" in rule) show(rule.cssRules as CSSRuleList);
  }
}

/**
 * Shows buttons and tiles inside `data-state="hover"`, `"pressed"` or
 * `"focus"` with the rules for that state, which no script can set.
 */
export function showStates() {
  for (const sheet of Array.from(document.styleSheets)) {
    if (!sheet.href || sheet.href.startsWith(location.origin)) {
      show(sheet.cssRules);
    }
  }
}
