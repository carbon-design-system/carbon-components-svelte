/**
 * The in-page half of the WebView harness: resolves locator steps to
 * elements, checks actionability and evaluates assertions, each in one
 * `Runtime.evaluate` round trip. `page.ts` bundles this file for the browser
 * and installs it as `window.__wv`.
 */
import {
  computeAccessibleDescription,
  computeAccessibleName,
  getRole,
  isInaccessible,
} from "dom-accessibility-api";

export type TextMatch = string | { source: string; flags: string };

export type Step =
  | { kind: "css"; selector: string }
  | { kind: "testid"; id: TextMatch }
  | {
      kind: "role";
      role: string;
      name?: TextMatch;
      exact?: boolean;
      checked?: boolean;
      pressed?: boolean;
      selected?: boolean;
      expanded?: boolean;
      disabled?: boolean;
      level?: number;
      includeHidden?: boolean;
    }
  | { kind: "text"; text: TextMatch; exact?: boolean }
  | { kind: "label"; text: TextMatch; exact?: boolean }
  | { kind: "placeholder"; text: TextMatch; exact?: boolean }
  | { kind: "alt"; text: TextMatch; exact?: boolean }
  | { kind: "title"; text: TextMatch; exact?: boolean }
  | { kind: "nth"; n: number }
  | {
      kind: "filter";
      hasText?: TextMatch;
      hasNotText?: TextMatch;
      has?: Step[];
      hasNot?: Step[];
      visible?: boolean;
    }
  | { kind: "and"; steps: Step[] }
  | { kind: "or"; steps: Step[] }
  // Into the documents of same-origin iframes: those `selector` matches,
  // or the current elements when it has none.
  | { kind: "frame"; selector?: string };

const WHITESPACE = /\s+/;
const HEADING_TAG = /^H(\d)$/;
const XPATH_PREFIX = /^xpath=/;

// Elements in an iframe come from its window, so `instanceof` against this
// window's classes fails for them: compare node types and tag names.
const isElement = (node: unknown): node is Element =>
  (node as Node | null)?.nodeType === Node.ELEMENT_NODE;
const isTag = <T extends Element>(node: unknown, tag: string): node is T =>
  isElement(node) && node.tagName === tag;

const normalize = (s: string) => s.replace(/\s+/g, " ").trim();

function matches(
  value: string,
  expected: TextMatch,
  exact = false,
  ignoreCase?: boolean,
) {
  if (typeof expected !== "string")
    return new RegExp(expected.source, expected.flags).test(value);
  const v = normalize(value);
  const e = normalize(expected);
  if (exact) return ignoreCase ? v.toLowerCase() === e.toLowerCase() : v === e;
  return v.toLowerCase().includes(e.toLowerCase());
}

/** toContainText: a substring, case-sensitive unless `ignoreCase`, as Playwright. */
function contains(value: string, expected: TextMatch, ignoreCase?: boolean) {
  if (typeof expected !== "string") return matches(value, expected);
  const v = normalize(value);
  const e = normalize(expected);
  return ignoreCase ? v.toLowerCase().includes(e.toLowerCase()) : v.includes(e);
}

function descendants(root: Element | Document): Element[] {
  return [...root.querySelectorAll("*")];
}

/** Playwright's visibility: styled visible with a non-empty box. */
export function isVisible(el: Element): boolean {
  const style = getComputedStyle(el);
  if (style.display === "contents") {
    for (const child of el.children) if (isVisible(child)) return true;
    return false;
  }
  if (!el.checkVisibility({ visibilityProperty: true } as never)) return false;
  const rect = el.getBoundingClientRect();
  return rect.width > 0 && rect.height > 0;
}

function elementText(el: Element): string {
  if (
    isTag<HTMLInputElement>(el, "INPUT") &&
    ["button", "submit", "reset"].includes(el.type)
  )
    return el.value;
  return el.textContent ?? "";
}

const SKIP_TEXT = new Set(["SCRIPT", "STYLE", "NOSCRIPT", "HEAD", "TEMPLATE"]);

function byText(root: Element | Document, text: TextMatch, exact?: boolean) {
  const out: Element[] = [];
  for (const el of descendants(root)) {
    if (SKIP_TEXT.has(el.tagName)) continue;
    if (!matches(elementText(el), text, exact)) continue;
    // The smallest element holding the text, as Playwright picks.
    let childMatches = false;
    for (const child of el.children)
      if (
        !SKIP_TEXT.has(child.tagName) &&
        matches(elementText(child), text, exact)
      ) {
        childMatches = true;
        break;
      }
    if (!childMatches) out.push(el);
  }
  return out;
}

function labelTexts(el: Element): string[] {
  const texts: string[] = [];
  const aria = el.getAttribute("aria-label");
  if (aria) texts.push(aria);
  const ids = el.getAttribute("aria-labelledby");
  if (ids)
    for (const id of ids.split(WHITESPACE)) {
      const ref = document.getElementById(id);
      if (ref) texts.push(ref.textContent ?? "");
    }
  const labels = (el as HTMLInputElement).labels;
  if (labels) for (const label of labels) texts.push(label.textContent ?? "");
  return texts;
}

// Playwright's accname rules for a name taken from content: the roles that
// always may, and the descendant roles whose content counts (a nested
// treeitem's \`group\` does not).
const NAME_FROM_CONTENT = new Set([
  "button",
  "cell",
  "checkbox",
  "columnheader",
  "gridcell",
  "heading",
  "link",
  "menuitem",
  "menuitemcheckbox",
  "menuitemradio",
  "option",
  "radio",
  "row",
  "rowheader",
  "switch",
  "tab",
  "tooltip",
  "treeitem",
]);
const DESCENDANT_CONTENT = new Set([
  "",
  "caption",
  "code",
  "contentinfo",
  "definition",
  "deletion",
  "emphasis",
  "insertion",
  "list",
  "listitem",
  "mark",
  "none",
  "paragraph",
  "presentation",
  "region",
  "row",
  "rowgroup",
  "section",
  "strong",
  "subscript",
  "superscript",
  "table",
  "term",
  "time",
  "generic",
]);

function roleOf(el: Element) {
  return (
    el.getAttribute("role")?.trim().split(WHITESPACE)[0] || getRole(el) || ""
  );
}

function contentText(el: Element): string {
  let out = "";
  for (const node of el.childNodes) {
    if (node.nodeType === Node.TEXT_NODE) {
      out += node.textContent ?? "";
      continue;
    }
    if (!isElement(node) || isInaccessible(node)) continue;
    const block = getComputedStyle(node).display !== "inline";
    // The role decides first: a descendant whose role adds no content (a
    // nested treeitem's labelled `group`) adds nothing, label or not.
    const role = roleOf(node);
    let text: string;
    if (isTag<HTMLImageElement>(node, "IMG") || role === "img")
      text = computeAccessibleName(node);
    else if (!NAME_FROM_CONTENT.has(role) && !DESCENDANT_CONTENT.has(role))
      text = "";
    else if (node.getAttribute("aria-label")?.trim())
      text = computeAccessibleName(node);
    else text = contentText(node);
    out += block ? ` ${text} ` : text;
  }
  return out;
}

/** The accessible name, with Playwright's rule for which content counts. */
export function accessibleName(el: Element): string {
  const fromContent =
    !el.hasAttribute("aria-labelledby") &&
    !el.getAttribute("aria-label")?.trim() &&
    !(
      isTag<HTMLInputElement>(el, "INPUT") ||
      isTag<HTMLSelectElement>(el, "SELECT") ||
      isTag<HTMLTextAreaElement>(el, "TEXTAREA") ||
      isTag<HTMLImageElement>(el, "IMG")
    ) &&
    NAME_FROM_CONTENT.has(roleOf(el));
  if (!fromContent) return computeAccessibleName(el);
  const text = normalize(contentText(el));
  return text || normalize(el.getAttribute("title") ?? "");
}

function errorMessage(el: Element): string {
  const invalid =
    el.getAttribute("aria-invalid") === "true" ||
    ((el as HTMLInputElement).validity &&
      !(el as HTMLInputElement).validity.valid);
  if (!invalid) return "";
  const ids = el.getAttribute("aria-errormessage");
  if (!ids) return "";
  return normalize(
    ids
      .split(WHITESPACE)
      .map((id) => document.getElementById(id)?.textContent ?? "")
      .join(" "),
  );
}

function hasRole(el: Element, role: string) {
  const explicit = el.getAttribute("role")?.trim().split(WHITESPACE)[0];
  if (explicit) return explicit === role;
  return getRole(el) === role;
}

function ariaState(el: Element, name: string): boolean | "mixed" | undefined {
  const attr = el.getAttribute(`aria-${name}`);
  if (attr === "true") return true;
  if (attr === "false") return false;
  if (attr === "mixed") return "mixed";
  return undefined;
}

export function checkedState(el: Element): boolean | "mixed" {
  if (
    isTag<HTMLInputElement>(el, "INPUT") &&
    (el.type === "checkbox" || el.type === "radio")
  ) {
    if (el.indeterminate) return "mixed";
    return el.checked;
  }
  return ariaState(el, "checked") ?? false;
}

export function isDisabled(el: Element): boolean {
  if ((el as HTMLElement).matches?.(":disabled")) return true;
  return el.closest('[aria-disabled="true"]') !== null;
}

function byRole(
  root: Element | Document,
  step: Extract<Step, { kind: "role" }>,
) {
  return descendants(root).filter((el) => {
    if (!hasRole(el, step.role)) return false;
    if (!step.includeHidden && isInaccessible(el)) return false;
    if (step.checked !== undefined && checkedState(el) !== step.checked)
      return false;
    if (
      step.pressed !== undefined &&
      (ariaState(el, "pressed") ?? false) !== step.pressed
    )
      return false;
    if (step.selected !== undefined) {
      const selected = isTag<HTMLOptionElement>(el, "OPTION")
        ? el.selected
        : (ariaState(el, "selected") ?? false);
      if (selected !== step.selected) return false;
    }
    if (
      step.expanded !== undefined &&
      (ariaState(el, "expanded") ?? false) !== step.expanded
    )
      return false;
    if (step.disabled !== undefined && isDisabled(el) !== step.disabled)
      return false;
    if (step.level !== undefined) {
      const level =
        Number(el.getAttribute("aria-level")) ||
        Number(HEADING_TAG.exec(el.tagName)?.[1]);
      if (level !== step.level) return false;
    }
    if (step.name !== undefined) {
      const name = accessibleName(el);
      if (!matches(name, step.name, step.exact)) return false;
    }
    return true;
  });
}

function unique(elements: Element[]) {
  const set = new Set(elements);
  return [...set].sort((a, b) =>
    a === b
      ? 0
      : a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING
        ? -1
        : 1,
  );
}

function applyStep(roots: (Element | Document)[], step: Step): Element[] {
  switch (step.kind) {
    case "nth": {
      const list = roots as Element[];
      const el = step.n < 0 ? list[list.length + step.n] : list[step.n];
      return el ? [el] : [];
    }
    case "filter":
      return (roots as Element[]).filter((el) => {
        if (
          step.hasText !== undefined &&
          !matches(elementText(el), step.hasText)
        )
          return false;
        if (
          step.hasNotText !== undefined &&
          matches(elementText(el), step.hasNotText)
        )
          return false;
        if (step.has && resolve(step.has, el).length === 0) return false;
        if (step.hasNot && resolve(step.hasNot, el).length > 0) return false;
        if (step.visible !== undefined && isVisible(el) !== step.visible)
          return false;
        return true;
      });
    case "and": {
      const other = new Set(resolve(step.steps));
      return (roots as Element[]).filter((el) => other.has(el));
    }
    case "or":
      return unique([...(roots as Element[]), ...resolve(step.steps)]);
    case "frame": {
      const frames = step.selector
        ? roots.flatMap((root) => cssQuery(root, step.selector as string))
        : (roots as Element[]);
      return frames.flatMap((frame) => {
        const doc = (frame as HTMLIFrameElement).contentDocument;
        return doc ? [doc as unknown as Element] : [];
      });
    }
    default:
      break;
  }
  const out: Element[] = [];
  for (const root of roots) {
    switch (step.kind) {
      case "css":
        out.push(...cssQuery(root, step.selector));
        break;
      case "testid":
        out.push(
          ...descendants(root).filter((el) => {
            const id = el.getAttribute("data-testid");
            return id !== null && matches(id, step.id, true);
          }),
        );
        break;
      case "role":
        out.push(...byRole(root, step));
        break;
      case "text":
        out.push(...byText(root, step.text, step.exact));
        break;
      case "label":
        out.push(
          ...descendants(root).filter((el) =>
            labelTexts(el).some((t) => matches(t, step.text, step.exact)),
          ),
        );
        break;
      case "placeholder":
        out.push(
          ...descendants(root).filter((el) => {
            const p = el.getAttribute("placeholder");
            return p !== null && matches(p, step.text, step.exact);
          }),
        );
        break;
      case "alt":
        out.push(
          ...descendants(root).filter((el) => {
            const p = el.getAttribute("alt");
            return p !== null && matches(p, step.text, step.exact);
          }),
        );
        break;
      case "title":
        out.push(
          ...descendants(root).filter((el) => {
            const p = el.getAttribute("title");
            return p !== null && matches(p, step.text, step.exact);
          }),
        );
        break;
    }
  }
  return roots.length > 1 ? unique(out) : out;
}

const CSS_VISIBLE = /:visible\b/g;
const NTH_ENGINE = /^nth=(-?\d+)$/;

/** CSS with the Playwright extensions the suite uses: `>>`, `:visible`, `xpath=`. */
function cssQuery(root: Element | Document, query: string): Element[] {
  const raw = query.startsWith("css=") ? query.slice(4) : query;
  // Playwright reads `..` as XPath and a leading `>` as relative to the
  // scope, which querySelectorAll rejects.
  if (raw === "..")
    return isElement(root) && root.parentElement ? [root.parentElement] : [];
  const selector = raw.trimStart().startsWith(">") ? `:scope ${raw}` : raw;
  if (selector.includes(">>")) {
    let roots: (Element | Document)[] = [root];
    for (const raw of selector.split(">>")) {
      const part = raw.trim();
      const nth = NTH_ENGINE.exec(part);
      if (nth) {
        const n = Number(nth[1]);
        const el = n < 0 ? roots[roots.length + n] : roots[n];
        roots = el ? [el] : [];
      } else roots = unique(roots.flatMap((r) => cssQuery(r, part)));
    }
    return roots as Element[];
  }
  if (selector.startsWith("xpath=") || selector.startsWith("//")) {
    const expr = selector.replace(XPATH_PREFIX, "");
    const result = document.evaluate(
      expr,
      root,
      null,
      XPathResult.ORDERED_NODE_SNAPSHOT_TYPE,
    );
    const out: Element[] = [];
    for (let i = 0; i < result.snapshotLength; i++)
      out.push(result.snapshotItem(i) as Element);
    return out;
  }
  if (CSS_VISIBLE.test(selector)) {
    CSS_VISIBLE.lastIndex = 0;
    return [...root.querySelectorAll(selector.replace(CSS_VISIBLE, ""))].filter(
      isVisible,
    );
  }
  return [...root.querySelectorAll(selector)];
}

export function resolve(steps: Step[], scope: Element | Document = document) {
  let current: (Element | Document)[] = [scope];
  for (const step of steps) current = applyStep(current, step);
  return current as Element[];
}

export function resolveOne(steps: Step[], describe: string): Element | null {
  const found = resolve(steps);
  if (found.length > 1)
    throw new Error(
      `strict mode violation: ${describe} resolved to ${found.length} elements`,
    );
  return found[0] ?? null;
}

function deepActiveElement(): Element | null {
  let el = document.activeElement;
  while (el?.shadowRoot?.activeElement) el = el.shadowRoot.activeElement;
  return el;
}

// Quiet-page tracking, installed at document start (Page.addScriptToEvaluate
// OnNewDocument): what could still move an element before the next input
// event lands. Playwright instead waits two frames before every action.
const nativeRaf = window.requestAnimationFrame.bind(window);
const nativeCancelRaf = window.cancelAnimationFrame.bind(window);
const pendingFrames = new Set<number>();
let mutatedSinceFrame = false;
let lastScroll = Number.NEGATIVE_INFINITY;
// Observers that call back after the next layout, so a DOM change can still
// move things a frame later. Counted per instance observing anything.
const observing = new Set<object>();

function countObservers<
  T extends { new (...args: never[]): ResizeObserver | IntersectionObserver },
>(Native: T): T {
  return class extends (Native as unknown as new (
    ...args: unknown[]
  ) => ResizeObserver) {
    observe(...args: Parameters<ResizeObserver["observe"]>) {
      observing.add(this);
      super.observe(...args);
    }
    disconnect() {
      observing.delete(this);
      super.disconnect();
    }
  } as unknown as T;
}

if (!(window as unknown as { __wv?: unknown }).__wv) {
  window.requestAnimationFrame = (callback) => {
    const id = nativeRaf((time) => {
      pendingFrames.delete(id);
      callback(time);
    });
    pendingFrames.add(id);
    return id;
  };
  window.cancelAnimationFrame = (id) => {
    pendingFrames.delete(id);
    nativeCancelRaf(id);
  };
  new MutationObserver(() => {
    if (mutatedSinceFrame) return;
    mutatedSinceFrame = true;
    nativeRaf(() => nativeRaf(() => (mutatedSinceFrame = false)));
  }).observe(document, {
    subtree: true,
    childList: true,
    attributes: true,
    characterData: true,
  });
  window.ResizeObserver = countObservers(ResizeObserver);
  window.IntersectionObserver = countObservers(IntersectionObserver);
  addEventListener("scroll", () => (lastScroll = performance.now()), {
    capture: true,
    passive: true,
  });
}

/**
 * Nothing can move an element before the next input event: no frame
 * callback pending, no DOM change since the last frame that an observer
 * could answer, no scroll (smooth scrolling isn't an animation) and no
 * animation running. A layout read is current on its own.
 */
function pageIsQuiet() {
  return (
    pendingFrames.size === 0 &&
    !(mutatedSinceFrame && observing.size > 0) &&
    performance.now() - lastScroll > 100 &&
    !document
      .getAnimations()
      .some((a) => a.playState === "running" && hasEnd(a))
  );
}

async function nextFrame() {
  await new Promise((r) => nativeRaf(() => r(null)));
}

function hasEnd(animation: Animation) {
  const end = animation.effect?.getComputedTiming().endTime;
  return typeof end === "number" && Number.isFinite(end);
}

/** A finite animation still to play on `el` or an ancestor of it. */
function movingAnimation(el: Element) {
  return document.getAnimations().some((animation) => {
    if (animation.playState !== "running" || !hasEnd(animation)) return false;
    const target = (animation.effect as KeyframeEffect | null)?.target;
    return isElement(target) && target.contains(el);
  });
}

/**
 * Runs `read` once per animation frame until `done` holds or `timeout` ms
 * pass, and returns the last read: one round trip for a whole wait, with no
 * frame skipped between reads, where polling from Bun lands between frames.
 */
async function until<T>(
  read: () => T | Promise<T>,
  done: (result: T) => boolean,
  timeout: number,
): Promise<T | { error: string }> {
  const deadline = performance.now() + timeout;
  let last: T | { error: string } = { error: "no read" };
  for (;;) {
    try {
      const result = await read();
      if (done(result)) return result;
      last = result;
    } catch (e) {
      // A strict-mode violation fails only if it lasts to the deadline:
      // reading every frame catches a portal's one-frame duplicate, which
      // Playwright's 100 ms polling steps over.
      last = { error: String(e) };
    }
    if (performance.now() >= deadline) return last;
    await nextFrame();
  }
}

export function assertUntil(
  steps: Step[],
  describe: string,
  matcher: string,
  expected: Expected,
  options: Record<string, unknown>,
  isNot: boolean,
  timeout: number,
) {
  return until(
    () => assert(steps, describe, matcher, expected, options),
    (r) => r.pass !== isNot,
    timeout,
  );
}

export function actionPointUntil(
  steps: Step[],
  describe: string,
  opts: Parameters<typeof actionPoint>[2],
  timeout: number,
) {
  return until(
    () => actionPoint(steps, describe, opts),
    (r) => r.ok,
    timeout,
  );
}

type Actionable =
  { ok: true; x: number; y: number } | { ok: false; reason: string };

/**
 * Playwright's checks before a pointer action: attached, visible, stable for
 * a frame, enabled, scrolled into view and not covered at the point.
 */
export async function actionPoint(
  steps: Step[],
  describe: string,
  opts: {
    force?: boolean;
    position?: { x: number; y: number };
    enabled?: boolean;
    quiet?: boolean;
  },
): Promise<Actionable> {
  const el = resolveOne(steps, describe);
  if (!el) return { ok: false, reason: "no element" };
  if (!opts.force) {
    if (!isVisible(el)) return { ok: false, reason: "not visible" };
    if (opts.enabled && isDisabled(el))
      return { ok: false, reason: "disabled" };
    // Moving: a finite animation on the element or an ancestor will carry it
    // from where the pointer lands. It shows before the first moved frame,
    // which a box comparison misses (a panel that waits frames, then slides).
    if (movingAnimation(el)) return { ok: false, reason: "animating" };
    // Stable: the same box over two animation frames, as Playwright checks,
    // unless the page is quiet and nothing could move it.
    const boxes = [el.getBoundingClientRect()];
    const frames = opts.quiet !== false && pageIsQuiet() ? 0 : 2;
    for (let i = 0; i < frames; i++) {
      await nextFrame();
      boxes.push(el.getBoundingClientRect());
    }
    const [a] = boxes;
    if (
      boxes.some(
        (b) =>
          b.x !== a.x ||
          b.y !== a.y ||
          b.width !== a.width ||
          b.height !== a.height,
      )
    )
      return { ok: false, reason: "not stable" };
  }
  (
    el as HTMLElement & { scrollIntoViewIfNeeded?: (c: boolean) => void }
  ).scrollIntoViewIfNeeded?.(true);
  const rect = el.getBoundingClientRect();
  const x = rect.x + (opts.position ? opts.position.x : rect.width / 2);
  const y = rect.y + (opts.position ? opts.position.y : rect.height / 2);
  // In an iframe the box is in the frame's viewport; the pointer event
  // goes to the top page's, offset by each enclosing frame's content box.
  let offsetX = 0;
  let offsetY = 0;
  for (
    let frame = el.ownerDocument.defaultView?.frameElement;
    frame;
    frame = frame.ownerDocument.defaultView?.frameElement
  ) {
    const box = frame.getBoundingClientRect();
    offsetX += box.x + frame.clientLeft;
    offsetY += box.y + frame.clientTop;
  }
  if (!opts.force) {
    let hit = el.ownerDocument.elementFromPoint(x, y);
    while (hit?.shadowRoot) {
      const inner = hit.shadowRoot.elementFromPoint(x, y);
      if (!inner || inner === hit) break;
      hit = inner;
    }
    const label = hit?.closest("label");
    const viaLabel =
      label && (label as HTMLLabelElement).control === el ? true : false;
    if (!hit || (!el.contains(hit) && !viaLabel))
      return {
        ok: false,
        reason: `${hit ? describeElement(hit) : "nothing"} intercepts pointer events`,
      };
  }
  return { ok: true, x: x + offsetX, y: y + offsetY };
}

function describeElement(el: Element) {
  const id = el.id ? `#${el.id}` : "";
  const cls =
    typeof el.className === "string" && el.className
      ? `.${el.className.trim().split(WHITESPACE).join(".")}`
      : "";
  return `<${el.tagName.toLowerCase()}${id}${cls}>`;
}

type Expected = TextMatch | TextMatch[] | number | boolean | null | undefined;

const fail = (actual: unknown) => ({ pass: false, actual });
const ok = (actual: unknown) => ({ pass: true, actual });

/** One assertion read; the caller retries until it passes or times out. */
export function assert(
  steps: Step[],
  describe: string,
  matcher: string,
  expected: Expected,
  options: Record<string, unknown> = {},
): { pass: boolean; actual: unknown } {
  if (matcher === "toHaveCount") {
    const n = resolve(steps).length;
    return { pass: n === expected, actual: n };
  }
  if (
    (matcher === "toHaveText" ||
      matcher === "toContainText" ||
      matcher === "toHaveClass") &&
    Array.isArray(expected)
  ) {
    const all = resolve(steps);
    const texts = all.map((el) =>
      matcher === "toHaveClass"
        ? (el.getAttribute("class") ?? "")
        : options.useInnerText
          ? (el as HTMLElement).innerText
          : elementText(el),
    );
    const exact = matcher !== "toContainText";
    if (matcher === "toContainText") {
      let i = 0;
      for (const t of texts)
        if (
          i < expected.length &&
          contains(t, expected[i], options.ignoreCase as boolean)
        )
          i++;
      return { pass: i === expected.length, actual: texts };
    }
    const pass =
      texts.length === expected.length &&
      texts.every((t, i) =>
        matcher === "toHaveClass" && typeof expected[i] === "string"
          ? normalize(t) === normalize(expected[i] as string)
          : matches(t, expected[i], exact, options.ignoreCase as boolean),
      );
    return { pass, actual: texts };
  }
  const el = resolveOne(steps, describe);
  switch (matcher) {
    case "toBeAttached":
      return { pass: !!el === (options.attached ?? true), actual: !!el };
    case "toBeVisible": {
      const v = !!el && isVisible(el);
      return { pass: v === (options.visible ?? true), actual: v };
    }
    case "toBeHidden":
      return { pass: !el || !isVisible(el), actual: !el || !isVisible(el) };
    default:
      break;
  }
  if (!el) return fail("<element not found>");
  switch (matcher) {
    case "toHaveText":
    case "toContainText": {
      const text = options.useInnerText
        ? (el as HTMLElement).innerText
        : elementText(el);
      return {
        pass:
          matcher === "toHaveText"
            ? matches(
                text,
                expected as TextMatch,
                true,
                options.ignoreCase as boolean,
              )
            : contains(
                text,
                expected as TextMatch,
                options.ignoreCase as boolean,
              ),
        actual: normalize(text),
      };
    }
    case "toHaveAttribute": {
      const value = el.getAttribute(options.name as string);
      // JSON turns a missing expected value into null.
      if (expected == null) return { pass: value !== null, actual: value };
      if (value === null) return fail(null);
      return {
        pass: matches(
          value,
          expected as TextMatch,
          true,
          options.ignoreCase as boolean,
        ),
        actual: value,
      };
    }
    case "toHaveCSS": {
      const name = options.name as string;
      const style = getComputedStyle(el);
      const value = name.includes("-")
        ? style.getPropertyValue(name)
        : (style as unknown as Record<string, string>)[name];
      return {
        pass: matches(value, expected as TextMatch, true),
        actual: value,
      };
    }
    case "toBeFocused": {
      const f = deepActiveElement() === el;
      return { pass: f, actual: f };
    }
    case "toBeChecked": {
      const state = checkedState(el);
      const want = options.indeterminate ? "mixed" : (options.checked ?? true);
      return { pass: state === want, actual: state };
    }
    case "toHaveValue": {
      const value = (el as HTMLInputElement).value;
      return {
        pass: matches(value, expected as TextMatch, true),
        actual: value,
      };
    }
    case "toHaveValues": {
      const values = [...(el as HTMLSelectElement).selectedOptions].map(
        (o) => o.value,
      );
      const exp = expected as TextMatch[];
      return {
        pass:
          values.length === exp.length &&
          values.every((v, i) => matches(v, exp[i], true)),
        actual: values,
      };
    }
    case "toBeDisabled":
      return { pass: isDisabled(el), actual: isDisabled(el) };
    case "toBeEnabled":
      return {
        pass: !isDisabled(el) === (options.enabled ?? true),
        actual: !isDisabled(el),
      };
    case "toBeEditable": {
      const editable =
        !isDisabled(el) &&
        !(el as HTMLInputElement).readOnly &&
        el.getAttribute("aria-readonly") !== "true";
      return {
        pass: editable === (options.editable ?? true),
        actual: editable,
      };
    }
    case "toBeEmpty": {
      const empty =
        isTag<HTMLInputElement>(el, "INPUT") ||
        isTag<HTMLTextAreaElement>(el, "TEXTAREA")
          ? el.value === ""
          : normalize(el.textContent ?? "") === "";
      return { pass: empty, actual: empty };
    }
    case "toHaveClass": {
      const cls = el.getAttribute("class") ?? "";
      if (typeof expected === "string")
        return { pass: normalize(cls) === normalize(expected), actual: cls };
      return { pass: matches(cls, expected as TextMatch), actual: cls };
    }
    case "toContainClass": {
      const have = new Set(el.classList);
      const want = (expected as string).split(WHITESPACE).filter(Boolean);
      return {
        pass: want.every((c) => have.has(c)),
        actual: [...have].join(" "),
      };
    }
    case "toHaveId":
      return {
        pass: matches(el.id, expected as TextMatch, true),
        actual: el.id,
      };
    case "toHaveJSProperty": {
      const value = (el as unknown as Record<string, unknown>)[
        options.name as string
      ];
      return {
        pass: JSON.stringify(value) === JSON.stringify(expected),
        actual: value,
      };
    }
    case "toHaveAccessibleName": {
      const name = accessibleName(el);
      return { pass: matches(name, expected as TextMatch, true), actual: name };
    }
    case "toHaveAccessibleErrorMessage": {
      const m = errorMessage(el);
      return { pass: matches(m, expected as TextMatch, true), actual: m };
    }
    case "toHaveAccessibleDescription": {
      const d = computeAccessibleDescription(el);
      return { pass: matches(d, expected as TextMatch, true), actual: d };
    }
    case "toMatchAriaSnapshot": {
      const pass = matchesAriaTemplate(el, expected as string);
      return { pass, actual: ariaSnapshot(el) };
    }
    case "toHaveRole": {
      const role = el.getAttribute("role") ?? getRole(el);
      return { pass: role === expected, actual: role };
    }
    case "toBeInViewport": {
      const rect = el.getBoundingClientRect();
      const w = Math.max(
        0,
        Math.min(rect.right, innerWidth) - Math.max(rect.left, 0),
      );
      const h = Math.max(
        0,
        Math.min(rect.bottom, innerHeight) - Math.max(rect.top, 0),
      );
      const area = rect.width * rect.height;
      const ratio = area > 0 ? (w * h) / area : 0;
      const min = (options.ratio as number | undefined) ?? 0;
      const pass = min > 0 ? ratio >= min : ratio > 0;
      return pass ? ok(ratio) : fail(ratio);
    }
    default:
      throw new Error(`unsupported matcher in the WebView harness: ${matcher}`);
  }
}

export function boundingBox(el: Element) {
  if (el.getClientRects().length === 0) return null;
  const r = el.getBoundingClientRect();
  return { x: r.x, y: r.y, width: r.width, height: r.height };
}

export { deepActiveElement, elementText, isInaccessible };

// Aria snapshots, in Playwright's YAML shape: `- role "name" [attr]:` with
// children indented under it. Generic containers are left out and their
// children lifted; text shows only where no name already covers it.
type AriaNode = {
  role: string;
  name: string;
  attrs: Record<string, string | true>;
  children: (AriaNode | string)[];
};

const UNNAMED_CONTAINERS = new Set(["", "generic", "none", "presentation"]);

function ariaAttrs(el: Element, role: string) {
  const attrs: Record<string, string | true> = {};
  if (
    [
      "checkbox",
      "radio",
      "switch",
      "menuitemcheckbox",
      "menuitemradio",
    ].includes(role)
  ) {
    const state = checkedState(el);
    if (state === "mixed") attrs.checked = "mixed";
    else if (state) attrs.checked = true;
  }
  if (isDisabled(el)) attrs.disabled = true;
  if (el.getAttribute("aria-expanded") === "true") attrs.expanded = true;
  const level =
    Number(el.getAttribute("aria-level")) ||
    Number(HEADING_TAG.exec(el.tagName)?.[1]);
  if (level) attrs.level = String(level);
  if (el.getAttribute("aria-pressed") === "true") attrs.pressed = true;
  if (
    el.getAttribute("aria-selected") === "true" ||
    (isTag<HTMLOptionElement>(el, "OPTION") && el.selected)
  )
    attrs.selected = true;
  return attrs;
}

function ariaChildren(el: Element): (AriaNode | string)[] {
  const out: (AriaNode | string)[] = [];
  for (const node of el.childNodes) {
    if (node.nodeType === Node.TEXT_NODE) {
      const text = normalize(node.textContent ?? "");
      if (text) out.push(text);
      continue;
    }
    if (!isElement(node) || isInaccessible(node)) continue;
    const role = roleOf(node);
    if (UNNAMED_CONTAINERS.has(role)) out.push(...ariaChildren(node));
    else out.push(ariaNode(node, role));
  }
  // Neighbouring text joins into one line, as Playwright prints it.
  const merged: (AriaNode | string)[] = [];
  for (const item of out) {
    const last = merged[merged.length - 1];
    if (typeof item === "string" && typeof last === "string")
      merged[merged.length - 1] = `${last} ${item}`;
    else merged.push(item);
  }
  return merged;
}

function ariaNode(el: Element, role = roleOf(el)): AriaNode {
  const name = accessibleName(el);
  const children = ariaChildren(el).filter(
    (child) =>
      !(typeof child === "string" && name && normalize(child) === name),
  );
  return { role, name, attrs: ariaAttrs(el, role), children };
}

function ariaRoots(el: Element) {
  const role = roleOf(el);
  return UNNAMED_CONTAINERS.has(role) ? ariaChildren(el) : [ariaNode(el, role)];
}

function ariaYaml(items: (AriaNode | string)[], indent = ""): string {
  return items
    .map((item) => {
      if (typeof item === "string")
        return `${indent}- text: ${JSON.stringify(item)}`;
      const attrs = Object.entries(item.attrs)
        .map(([k, v]) => (v === true ? ` [${k}]` : ` [${k}=${v}]`))
        .join("");
      const head = `${indent}- ${item.role}${item.name ? ` ${JSON.stringify(item.name)}` : ""}${attrs}`;
      return item.children.length
        ? `${head}:\n${ariaYaml(item.children, `${indent}  `)}`
        : head;
    })
    .join("\n");
}

export function ariaSnapshot(el: Element) {
  return ariaYaml(ariaRoots(el));
}

type Template = {
  role?: string;
  name?: TextMatch;
  text?: TextMatch;
  attrs: Record<string, string | true>;
  children: Template[];
};

const TEMPLATE_LINE =
  /^- (?:(text): (.*)|([a-z]+)(?: ("(?:[^"\\]|\\.)*"|\/(?:[^/\\]|\\.)*\/[a-z]*))?((?: \[[^\]]+\])*)):?$/;
const TEMPLATE_ATTR = /\[([a-z]+)(?:=([^\]]+))?\]/g;
const REGEX_LITERAL = /^\/(.*)\/([a-z]*)$/;

function templateMatch(raw: string): TextMatch {
  const regex = REGEX_LITERAL.exec(raw);
  if (regex) return { source: regex[1], flags: regex[2] };
  return raw.startsWith('"') ? (JSON.parse(raw) as string) : raw;
}

/** Playwright's YAML template, by indentation. */
function parseTemplate(source: string): Template[] {
  const lines = source.split("\n").filter((l) => l.trim());
  const base = Math.min(...lines.map((l) => l.length - l.trimStart().length));
  const root: Template = { attrs: {}, children: [] };
  const stack: { indent: number; node: Template }[] = [
    { indent: -1, node: root },
  ];
  for (const line of lines) {
    const indent = line.length - line.trimStart().length - base;
    const m = TEMPLATE_LINE.exec(line.trim());
    if (!m) throw new Error(`unsupported aria template line: ${line.trim()}`);
    const node: Template = { attrs: {}, children: [] };
    if (m[1]) node.text = templateMatch(m[2]);
    else {
      node.role = m[3];
      if (m[4]) node.name = templateMatch(m[4]);
      for (const a of (m[5] ?? "").matchAll(TEMPLATE_ATTR))
        node.attrs[a[1]] = a[2] ?? true;
    }
    while (stack[stack.length - 1].indent >= indent) stack.pop();
    stack[stack.length - 1].node.children.push(node);
    stack.push({ indent, node });
  }
  return root.children;
}

function nodeMatches(t: Template, actual: AriaNode | string): boolean {
  if (t.text !== undefined)
    return (
      typeof actual === "string" &&
      matches(actual, t.text, typeof t.text === "string")
    );
  if (typeof actual === "string" || actual.role !== t.role) return false;
  if (
    t.name !== undefined &&
    !matches(actual.name, t.name, typeof t.name === "string")
  )
    return false;
  for (const [k, v] of Object.entries(t.attrs))
    if (
      String(actual.attrs[k] ?? (v === true ? "" : "false")) !==
      String(v === true ? true : v)
    )
      return false;
  return childrenMatch(t.children, actual.children);
}

/** The template's children appear in order among the actual ones. */
function childrenMatch(templates: Template[], actual: (AriaNode | string)[]) {
  let i = 0;
  for (const t of templates) {
    while (i < actual.length && !nodeMatches(t, actual[i])) i++;
    if (i === actual.length) return false;
    i++;
  }
  return true;
}

export function matchesAriaTemplate(el: Element, template: string) {
  return childrenMatch(parseTemplate(template), ariaRoots(el));
}

// Playwright's page.clock: fake timers, Date and performance.now that move
// only when a test runs the clock. The harness's own waits keep the real
// timers captured above.
const nativeSetTimeout = window.setTimeout.bind(window);

type FakeTimer = {
  id: number;
  at: number;
  fn: (...args: unknown[]) => void;
  args: unknown[];
  every?: number;
};

let clock: {
  now: number;
  timers: Map<number, FakeTimer>;
  nextId: number;
} | null = null;

export function installClock(time?: number) {
  if (clock) return;
  const NativeDate = Date;
  const c = {
    now: time ?? NativeDate.now(),
    timers: new Map<number, FakeTimer>(),
    nextId: 1,
  };
  clock = c;
  const perfStart = performance.now();
  const wallStart = c.now;
  const add = (fn: unknown, ms: unknown, args: unknown[], every?: number) => {
    const id = c.nextId++;
    const callback =
      typeof fn === "function"
        ? (fn as FakeTimer["fn"])
        : () => (0, eval)(String(fn));
    c.timers.set(id, {
      id,
      at: c.now + Math.max(0, Number(ms) || 0),
      fn: callback,
      args,
      every,
    });
    return id;
  };
  const clear = (id?: number) => {
    if (id !== undefined) c.timers.delete(id);
  };
  const w = window as unknown as Record<string, unknown>;
  w.setTimeout = (fn: unknown, ms?: unknown, ...args: unknown[]) =>
    add(fn, ms, args);
  w.setInterval = (fn: unknown, ms?: unknown, ...args: unknown[]) =>
    add(fn, ms, args, Math.max(1, Number(ms) || 0));
  w.clearTimeout = clear;
  w.clearInterval = clear;
  w.requestAnimationFrame = (callback: FrameRequestCallback) =>
    add(() => callback(performance.now()), 16, []);
  w.cancelAnimationFrame = clear;
  w.requestIdleCallback = (callback: IdleRequestCallback) =>
    add(() => callback({ didTimeout: false, timeRemaining: () => 50 }), 1, []);
  w.cancelIdleCallback = clear;
  class FakeDate extends NativeDate {
    constructor(...args: unknown[]) {
      if (args.length === 0) super(c.now);
      else super(...(args as [number]));
    }
    static now() {
      return c.now;
    }
  }
  w.Date = FakeDate;
  performance.now = () => perfStart + (c.now - wallStart);
}

/**
 * Moves the clock `ms` ahead, firing each timer that comes due in time
 * order, and lets the promises a timer starts settle before the next one,
 * as they would in real time.
 */
export async function runClock(ms: number) {
  const c = clock;
  if (!c) throw new Error("call page.clock.install() before running the clock");
  const target = c.now + ms;
  for (;;) {
    let next: FakeTimer | undefined;
    for (const t of c.timers.values())
      if (
        t.at <= target &&
        (!next || t.at < next.at || (t.at === next.at && t.id < next.id))
      )
        next = t;
    if (!next) break;
    c.now = next.at;
    if (next.every) next.at += next.every;
    else c.timers.delete(next.id);
    try {
      next.fn(...next.args);
    } catch (error) {
      reportError(error);
    }
    await new Promise((r) => nativeSetTimeout(r, 0));
  }
  c.now = target;
}

export function setClockTime(time: number) {
  if (!clock)
    throw new Error("call page.clock.install() before setting its time");
  clock.now = time;
}

(window as unknown as { __wv: unknown }).__wv = {
  actionPoint,
  actionPointUntil,
  ariaSnapshot,
  assert,
  assertUntil,
  boundingBox,
  checkedState,
  deepActiveElement,
  installClock,
  isDisabled,
  isVisible,
  resolve,
  resolveOne,
  runClock,
  setClockTime,
};
