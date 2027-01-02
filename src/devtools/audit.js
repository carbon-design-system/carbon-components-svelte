// @ts-check
import { spacingTokens } from "../tokens/index.js";
import {
  backgroundOf,
  contrast,
  formatColor,
  nearestColor,
  parseColor,
  traceColors,
} from "./color.js";
import { currentRules } from "./css-rules.js";
import { hasOwnText, ownerOf, selectorOf } from "./element.js";
import {
  formatPx,
  nearestSpacing,
  nearestType,
  rootSize,
  typeScale,
} from "./scale.js";
import { crowdedTargets } from "./targets.js";
import {
  colorRule,
  isDisabled,
  neededContrast,
  sideProperties,
  SIDES,
  traceLength,
  traceType,
} from "./trace.js";

/**
 * @typedef {import("./audit.js").AuditFinding} Finding
 * @typedef {import("./audit.js").AuditCheck} Check
 * @typedef {import("./color.js").ColorUse} ColorUse
 * @typedef {{ element: Element; style: CSSStyleDeclaration; rect: DOMRect; owner: "app" | "carbon" }} Seen
 * @typedef {import("./trace.js").TracedLength & { rule: string; whose: "app" | "carbon"; px: number; nearest: { token: string; value: string } }} Misfit
 */

/** Each shorthand after the ones that it joins. */
const SHORTHANDS = [
  ["gap", "row-gap", "column-gap"],
  ...["margin", "padding"].flatMap((box) => [
    [
      box,
      ...["top", "right", "bottom", "left"].map((side) => `${box}-${side}`),
    ],
    [`${box}-block`, `${box}-block-start`, `${box}-block-end`],
    [`${box}-inline`, `${box}-inline-start`, `${box}-inline-end`],
    [box, `${box}-block`, `${box}-inline`],
  ]),
];

/** @type {Check[]} */
const CHECKS = ["contrast", "target", "overflow", "spacing", "type", "color"];

const PICTURE = "svg, canvas, [role='img']";
const ONE_LENGTH = /^-?[\d.]+(?:px|rem)$/;
const WIDTHS = [["width"], ["inline-size"], ["min-width"], ["min-inline-size"]];
// A share of what is around it is not the reason.
const WIDTH = /^[\d.]+[a-z]+$/;
const CLIPS = new Set(["hidden", "clip"]);
// How text for screen readers, or a closed tooltip, is kept out of sight.
const CLIPPED_AWAY = /^(?:rect\((?:0px,? ?){4}\)|inset\((?:50|100)%\))$/;

/**
 * The elements that show, from the top of the page to its end.
 * @param {Element} root
 * @param {string} ignore
 * @returns {Seen[]}
 */
function visibleElements(root, ignore) {
  /** @type {Seen[]} */
  const seen = [];
  /** @type {Map<Element, "app" | "carbon">} */
  const owners = new Map();
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT, {
    acceptNode(node) {
      const element = /** @type {Element} */ (node);
      if (ignore && element.matches(ignore)) return NodeFilter.FILTER_REJECT;
      if (getComputedStyle(element).display === "none") {
        return NodeFilter.FILTER_REJECT;
      }
      return NodeFilter.FILTER_ACCEPT;
    },
  });
  /** @type {Element | null} */
  let next = root;
  while (next) {
    const element = next;
    next = /** @type {Element | null} */ (walker.nextNode());
    const style = getComputedStyle(element);
    const rect = element.getBoundingClientRect();
    // Text for screen readers only is in a box of 1px.
    if (rect.width <= 1 || rect.height <= 1) continue;
    if (style.visibility !== "visible") continue;
    seen.push({ element, style, rect, owner: ownerOf(element, owners) });
  }
  return seen;
}

/** @type {typeof import("./audit.js").audit} */
export function audit(options = {}) {
  const {
    checks = CHECKS,
    scope = document.body,
    ignore = "",
    carbon = false,
    targetSize = 24,
  } = options;
  const seen = visibleElements(scope, ignore);
  const rules = currentRules();
  const rem = rootSize();
  /** @type {Finding[]} */
  const findings = [];
  /** @type {Map<string, Finding>} */
  const causes = new Map();
  /** @type {Map<string, import("./audit.js").AuditSkipped>} */
  const skipped = new Map();
  /** @type {Map<Element, number>} */
  const opacities = new Map();
  const shown = seen.filter(({ element }) => opacityOf(element) > 0);

  /**
   * @param {Partial<Finding> & Pick<Finding, "check" | "severity" | "element" | "message" | "value" | "expected">} finding
   */
  function report(finding) {
    const { check, severity, element, message, value, expected } = finding;
    const { token = null, fix = null, rule = null, related = null } = finding;
    // The cells of a table share one cause, which is one thing to fix.
    const cause =
      check === "target" || check === "overflow"
        ? null
        : [check, rule, value, message].join("|");
    const known = cause && causes.get(cause);
    if (known) {
      known.count++;
      return;
    }
    const full = /** @type {Finding} */ ({
      check,
      severity,
      selector: selectorOf(element),
      message,
      value,
      expected,
      token,
      fix,
      rule,
      related,
      count: 1,
    });
    // Not in JSON: what Svelte keeps on an element in development is circular.
    Object.defineProperty(full, "element", { value: element });
    if (cause) causes.set(cause, full);
    findings.push(full);
  }

  /**
   * @param {Check[]} names
   * @param {import("./audit.js").AuditSkipped["reason"]} reason
   * @param {number} [count]
   */
  function skip(names, reason, count = 1) {
    const known = skipped.get(reason);
    if (known) known.count += count;
    else if (count) {
      const asked = names.filter((name) => checks.includes(name));
      if (asked.length) skipped.set(reason, { checks: asked, reason, count });
    }
  }

  /** @param {"app" | "carbon"} owner */
  const severityOf = (owner) => (owner === "carbon" ? "info" : "warning");

  /** @param {string} token */
  function variable(token) {
    const name = `--cds-${token}`;
    return getComputedStyle(scope).getPropertyValue(name)
      ? `var(${name})`
      : null;
  }

  /**
   * How much of an element shows through all that is around it, and nothing
   * of one that is clipped away.
   * @param {Element} element
   * @returns {number}
   */
  function opacityOf(element) {
    const hit = opacities.get(element);
    if (hit !== undefined) return hit;
    const { opacity: text, clip, clipPath } = getComputedStyle(element);
    const own =
      CLIPPED_AWAY.test(clip) || CLIPPED_AWAY.test(clipPath) ? 0 : Number(text);
    const parent = element.parentElement;
    const opacity = parent ? own * opacityOf(parent) : own;
    opacities.set(element, opacity);
    return opacity;
  }

  const run = {
    contrast() {
      /** @type {Parameters<typeof backgroundOf>[1]} */
      const backgrounds = new Map();
      for (const { element, style, owner } of shown) {
        if (!hasOwnText(element) || element.closest("svg")) continue;
        const text = parseColor(style.color);
        if (!text?.[3] || isDisabled(element)) continue;
        const opacity = opacityOf(element);
        const behind = backgroundOf(element, backgrounds);
        const ratio = contrast(text, behind.color);
        const needed = neededContrast(style);
        // To find the rule takes longer than all the rest.
        if (!behind.image && opacity === 1 && ratio >= needed) continue;
        const color = colorRule(rules, element, null, "color");
        if (!carbon && owner === "carbon") {
          // The app chose the text, or what it is on.
          const surface =
            behind.own &&
            colorRule(rules, behind.element, behind.pseudo, "background-color");
          if (color?.owner !== "app" && surface?.owner !== "app") continue;
        }
        if (behind.image) {
          skip(["contrast"], "picture");
          continue;
        }
        if (opacity < 1) {
          skip(["contrast"], "opacity");
          continue;
        }
        const better = nearestColor(
          element,
          text,
          "text",
          (value) => contrast(value, behind.color) >= needed,
        );
        const use = better && !better.rivals && variable(better.token);
        report({
          check: "contrast",
          severity: "error",
          element,
          message: `The contrast of ${formatColor(text)} on ${formatColor(behind.color)} is too low.`,
          value: `${Math.floor(ratio * 100) / 100}:1`,
          expected: `${needed}:1`,
          token: better?.token ?? null,
          fix: use ? `color: ${use}` : null,
          rule: color?.rule ?? null,
        });
      }
    },

    target() {
      const found = crowdedTargets(
        seen.map(({ element }) => element),
        targetSize,
      );
      for (const { element, rect, by, overlap } of found) {
        if (!carbon && ownerOf(element) === "carbon") continue;
        report({
          check: "target",
          severity: "error",
          element,
          message: `The target is ${formatPx(overlap)} too close to another one for its size.`,
          value: `${formatPx(rect.width)} × ${formatPx(rect.height)}`,
          expected: `${targetSize}px × ${targetSize}px`,
          related: selectorOf(by),
        });
      }
    },

    overflow() {
      for (const { element, over, rule } of widerThanPage(seen, rules)) {
        report({
          check: "overflow",
          severity: "error",
          element,
          message: "The page scrolls sideways because of this element.",
          value: `${formatPx(over)} past the page`,
          expected: "0px",
          rule,
        });
      }
      for (const { element, style, owner } of shown) {
        if (!carbon && owner === "carbon") continue;
        const hidden = hiddenText(element, style);
        if (!hidden) continue;
        report({
          check: "overflow",
          severity: severityOf(owner),
          element,
          message: `The text is cut off ${hidden.across ? "at the end" : "at the bottom"}.`,
          value: `${formatPx(hidden.size)} hidden`,
          expected: "0px",
        });
      }
    },

    spacing() {
      // Room for a menu or a picture isn't a step between two parts.
      const longest = Number.parseFloat(spacingTokens["spacing-13"]) * rem;
      for (const { element, style, owner } of shown) {
        /** @type {Map<string, Misfit>} */
        const misfits = new Map();
        /**
         * @param {string} name
         * @param {string[][]} properties
         * @param {number} border
         */
        const check = (name, properties, border) => {
          const px = Number.parseFloat(style.getPropertyValue(name)) || 0;
          const nearest = nearestSpacing(px);
          if (!nearest || nearest.exact || Math.abs(px) > longest) return;
          // Carbon measures the padding of a control from its outer edge.
          if (border && nearestSpacing(px + border)?.exact) return;
          const traced = traceLength(
            rules,
            element,
            properties,
            px,
            () => -1,
            Number.NaN,
          );
          const { rule, property, text } = traced;
          // A share of the page, `auto` or the browser's own margin isn't a
          // step that somebody chose.
          if (!rule || !ONE_LENGTH.test(text)) return;
          const whose = traced.owner ?? owner;
          if (!carbon && whose === "carbon") return;
          misfits.set(property, { ...traced, rule, whose, px, nearest });
        };
        for (const side of SIDES) {
          check(`margin-${side}`, sideProperties(style, "margin", side), 0);
          check(
            `padding-${side}`,
            sideProperties(style, "padding", side),
            Number.parseFloat(style.getPropertyValue(`border-${side}-width`)),
          );
        }
        if (style.display.includes("flex") || style.display.includes("grid")) {
          check("row-gap", [["row-gap", "gap"]], 0);
          check("column-gap", [["column-gap", "gap"]], 0);
        }
        joinSides(misfits);
        for (const [property, misfit] of misfits) {
          const { px, rule, nearest, whose, alone } = misfit;
          const use = variable(nearest.token) ?? nearest.value;
          report({
            check: "spacing",
            severity: severityOf(whose),
            element,
            message: `The ${property} isn't on the spacing scale.`,
            value: formatPx(px),
            expected: nearest.value,
            token: nearest.token,
            fix: px > 0 && alone ? `${property}: ${use}` : null,
            rule,
          });
        }
      }
    },

    type() {
      const scale = typeScale();
      for (const { element, style, owner } of shown) {
        if (!hasOwnText(element) || element.closest("svg")) continue;
        const size = Number.parseFloat(style.fontSize);
        const line = Number.parseFloat(style.lineHeight);
        const near = nearestType(scale, size, line, style.fontWeight);
        if (near.exact) continue;
        const {
          rule,
          owner: ruleOwner,
          node,
        } = traceType(rules, element, () => -1);
        const around = element.parentElement;
        // The text around it has the same fault.
        if (
          node !== element &&
          around &&
          hasOwnText(around) &&
          sameType(style, getComputedStyle(around))
        ) {
          continue;
        }
        // Text with the type of the page is text that the app gave none.
        const isPage = !node || node === document.body || !node.parentElement;
        const whose =
          ruleOwner === "app" || (isPage && owner === "app") ? "app" : "carbon";
        if (!carbon && whose === "carbon") continue;
        report({
          check: "type",
          severity: severityOf(whose),
          element,
          message: isPage
            ? "The text has no type style."
            : "The size and the line height aren't a type style.",
          value: `${formatPx(size)}/${Number.isNaN(line) ? "normal" : formatPx(line)}`,
          expected: `${formatPx(near.size)}/${formatPx(near.line)}`,
          token: near.token,
          rule: isPage ? null : rule,
        });
      }
    },

    color() {
      if (matchMedia("(forced-colors: active)").matches) {
        skip(["color"], "forced-colors", seen.length);
        return;
      }
      /** @type {(ColorUse & { owner: "app" | "carbon"; role: "text" | "background" | "border" })[]} */
      const uses = [];
      /** The elements with lines of different colors. @type {Set<Element>} */
      const mixed = new Set();
      for (const { element, style, owner } of shown) {
        if (element.closest(PICTURE)) continue;
        const use = { element, pseudo: null, owner };
        uses.push({ ...use, property: "color", role: "text" });
        uses.push({ ...use, property: "background-color", role: "background" });
        /** @type {Set<string>} */
        const lines = new Set();
        for (const side of SIDES) {
          if (
            !Number.parseFloat(style.getPropertyValue(`border-${side}-width`))
          )
            continue;
          const property = /** @type {const} */ (`border-${side}-color`);
          const color = style.getPropertyValue(property);
          if (!lines.has(color))
            uses.push({ ...use, property, role: "border" });
          lines.add(color);
        }
        if (lines.size > 1) mixed.add(element);
      }
      const traced = traceColors(uses);
      uses.forEach(({ element, property, owner, role }, i) => {
        if (traced[i].follows) return;
        const text = getComputedStyle(element).getPropertyValue(property);
        const color = parseColor(text);
        if (!color?.[3]) return;
        const found = colorRule(rules, element, null, property, false);
        if (!found) return;
        const whose = found.owner ?? owner;
        if (whose === "carbon" && !carbon) return;
        const nearest = nearestColor(element, color, role);
        const use =
          nearest?.exact && !nearest.rivals && variable(nearest.token);
        const name =
          role === "border" && !mixed.has(element) ? "border-color" : property;
        report({
          check: "color",
          severity: severityOf(whose),
          element,
          message: `The ${role} color doesn't follow the theme.`,
          value: formatColor(color),
          expected: nearest?.value ?? "",
          token: nearest?.token ?? null,
          fix: use ? `${name}: ${use}` : null,
          rule: found.rule,
        });
      });
    },
  };

  for (const check of CHECKS) if (checks.includes(check)) run[check]();
  skip(["spacing", "type", "color"], "stylesheet", rules.unread);
  skip(
    CHECKS,
    "shadow",
    seen.filter(({ element }) => element.shadowRoot).length,
  );
  skip(
    CHECKS,
    "frame",
    seen.filter(({ element }) => element.matches("iframe, frame")).length,
  );
  const rank = { error: 0, warning: 1, info: 2 };
  return {
    findings: findings.sort((a, b) => rank[a.severity] - rank[b.severity]),
    notChecked: [...skipped.values()],
  };
}

/**
 * Put one shorthand in the place of the sides that a rule gives the same
 * length.
 * @param {Map<string, Misfit>} misfits
 */
function joinSides(misfits) {
  for (const [shorthand, ...parts] of SHORTHANDS) {
    const found = parts.map((name) => misfits.get(name));
    const [first] = found;
    if (
      !first ||
      !found.every((each) => each?.rule === first.rule && each.px === first.px)
    ) {
      continue;
    }
    for (const name of parts) misfits.delete(name);
    misfits.set(shorthand, first);
  }
}

/**
 * @param {CSSStyleDeclaration} a
 * @param {CSSStyleDeclaration} b
 */
function sameType(a, b) {
  return a.fontSize === b.fontSize && a.lineHeight === b.lineHeight;
}

/**
 * Whether a box around the element scrolls or clips it.
 * @param {Element} element
 */
function isContained(element) {
  for (
    let up = element.parentElement;
    up && up !== document.body;
    up = up.parentElement
  ) {
    if (getComputedStyle(up).overflowX !== "visible") return true;
  }
  return false;
}

/**
 * How far an element, or a text that leaves its box, sticks out of the page.
 * @param {Seen} seen
 */
function overPage({ element, style, rect }) {
  const { clientWidth, scrollLeft } = document.documentElement;
  const isRtl = style.direction === "rtl";
  const spill =
    style.overflowX === "visible" && hasOwnText(element)
      ? Math.max(0, element.scrollWidth - element.clientWidth)
      : 0;
  return Math.max(
    rect.right + (isRtl ? 0 : spill) + scrollLeft - clientWidth,
    (isRtl ? spill : 0) - rect.left - scrollLeft,
  );
}

/**
 * The elements that make the page scroll sideways. Others grow with such a
 * one, so of all that end at the same edge it is the one with a width.
 * @param {Seen[]} seen
 * @param {import("./css-rules.js").RuleSet} rules
 */
function widerThanPage(seen, rules) {
  const { clientWidth, scrollWidth } = document.documentElement;
  /** @type {Map<number, { element: Element; over: number; width: number; rule: string | null }>} */
  const edges = new Map();
  if (scrollWidth <= clientWidth + 1) return [];
  /** @type {Map<Element | null, number>} */
  const past = new Map();
  for (const each of seen) {
    const { element, style, rect } = each;
    if (style.position === "fixed" || isContained(element)) continue;
    const over = overPage(each);
    if (over <= 0.5) continue;
    past.set(element, over);
    const edge = Math.round(over);
    const known = edges.get(edge);
    if (!known && over <= (past.get(element.parentElement) ?? 0) + 0.5)
      continue;
    // A narrower one is only carried along.
    if (known && (known.rule || rect.width < known.width - 1)) continue;
    const traced = traceLength(
      rules,
      element,
      WIDTHS,
      rect.width,
      () => -1,
      Number.NaN,
    );
    const rule = WIDTH.test(traced.text) ? traced.rule : null;
    if (!known || rule) {
      edges.set(edge, { element, over, width: rect.width, rule });
    }
  }
  return [...edges.values()];
}

/**
 * How much of an element's own text it cuts off. An ellipsis is a choice, if
 * the whole text can be read elsewhere.
 * @param {Element} element
 * @param {CSSStyleDeclaration} style
 */
function hiddenText(element, style) {
  if (!hasOwnText(element) || element.matches("input, textarea, select")) {
    return null;
  }
  const across = CLIPS.has(style.overflowX)
    ? element.scrollWidth - element.clientWidth
    : 0;
  const down = CLIPS.has(style.overflowY)
    ? element.scrollHeight - element.clientHeight
    : 0;
  if (across <= 1 && down <= 1) return null;
  if (style.textOverflow === "ellipsis" && element.closest("[title]")) {
    return null;
  }
  return across > 1
    ? { across: true, size: across }
    : { across: false, size: down };
}
