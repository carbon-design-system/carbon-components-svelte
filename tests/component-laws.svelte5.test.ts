// @depends-on-each src/**/*.svelte
/* eslint-disable no-await-in-loop -- the mounts share one page */

// What every component owes its user, whatever it does. Each public component
// is mounted with the data of the prop sweep and used as a person would use
// it. Svelte 5 only, as that sweep is: one check of the components' logic.
import { render } from "@testing-library/svelte";
import { tick } from "svelte";
import { KNOWN } from "./component-laws.data";
import { SETUPS } from "./prop-changes.data";
import { stubIntersectionObserver } from "./utils/intersection-observer-mock";
import { publicComponents, sweptComponents } from "./utils/public-components";

type Component = (typeof publicComponents)[number];
type Props = Record<string, unknown>;

const CONTROL =
  "a[href], button, input:not([type=hidden]), select, textarea, [tabindex]";
/** Where text is typed, so an arrow key moves the caret. */
const TEXT_ENTRY =
  "textarea, [contenteditable], input:not([type=checkbox], [type=radio], [type=range], [type=file], [type=button])";
/** Controls the browser presses on Space. */
const PRESSED_BY_SPACE = "a, button, input, select, summary";
/** Long lists repeat one control. */
const MOST_CONTROLS = 12;
const ARROWS = ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"];
const STATES = [
  "aria-activedescendant",
  "aria-checked",
  "aria-current",
  "aria-expanded",
  "aria-pressed",
  "aria-selected",
  "aria-valuenow",
];
/** A changed value or choice, as opposed to a menu that opens. */
const EDIT = /^(change|input|select|clear|update|add|remove|delete)$/;
const RANDOM_ID = /(ccs|panel-group)-[a-z0-9.]+/g;

/** The types of the custom events fired since the last mount or press. */
let fired: string[] = [];
/** The browser's events that reached a listener on the component. */
let forwarded: Event[] = [];
const listeners = new Proxy(
  {},
  {
    has: () => true,
    get: (_, type) => (event: Event) => {
      if (event instanceof CustomEvent) fired.push(String(type));
      else forwarded.push(event);
    },
  },
);

const settle = async () => {
  await tick();
  await new Promise((resolve) => setTimeout(resolve));
};

async function mount(
  { name, load }: Component,
  props?: Props,
  target?: Element,
) {
  const component = await load();
  fired = [];
  const { unmount } = render(component, {
    props: { ...SETUPS[name]?.props, ...props },
    events: listeners,
    ...(target && { target }),
  } as never);
  await settle();
  return () => {
    unmount();
    document.body.replaceChildren();
  };
}

const has = ({ source }: Component, prop: string) =>
  new RegExp(`export let ${prop}\\b`).test(source);

const query = (selector: string) =>
  [...document.querySelectorAll<HTMLElement>(selector)]
    .filter((element) => !element.closest("[data-announcer]"))
    .slice(0, MOST_CONTROLS);

const usable = () =>
  query(CONTROL).filter(
    (element) =>
      !element.closest("[inert], [hidden]") &&
      !element.matches(":disabled, [tabindex='-1']"),
  );

const nameOf = ({ localName, classList }: Element) =>
  classList.length > 0 ? `${localName}.${classList[0]}` : localName;

const nameOfKey = ({ key }: KeyboardEventInit) => (key === " " ? "Space" : key);

/** What a press can change: states, values, the focus and what is shown. */
function state() {
  const lines = [...document.body.querySelectorAll("*")].map((element) => {
    if (element.closest("[data-announcer]")) return "";
    const { value = null, checked } = element as HTMLInputElement;
    const states = STATES.map((name) => element.getAttribute(name));
    const focused = element === document.activeElement;
    const classes = element.getAttribute("class");
    return `${element.localName} ${classes} ${focused} ${value} ${checked} ${states}\n`;
  });
  return lines.join("").replace(RANDOM_ID, "$1-#");
}

type Pressed = { acted: boolean; prevented: boolean; reached: boolean };

async function press(
  element: HTMLElement,
  init: KeyboardEventInit,
): Promise<Pressed> {
  element.focus();
  await settle();
  const before = state();
  fired = [];
  let reached = false;
  const onReach = () => {
    reached = true;
  };
  const event = new KeyboardEvent("keydown", {
    bubbles: true,
    cancelable: true,
    ...init,
  });
  document.addEventListener("keydown", onReach);
  element.dispatchEvent(event);
  document.removeEventListener("keydown", onReach);
  await settle();
  return {
    acted: fired.length > 0 || state() !== before,
    prevented: event.defaultPrevented,
    reached,
  };
}

/**
 * Presses each control with each of its `keys`, mounting again once a press
 * did something. Returns the presses that `breaks` is true for.
 */
async function pressAll(
  component: Component,
  keys: (element: HTMLElement) => KeyboardEventInit[],
  breaks: (pressed: Pressed) => boolean,
  props?: Props,
) {
  const found = new Set<string>();
  let unmount = await mount(component, props);
  for (let index = 0; index < usable().length; index++) {
    for (const init of keys(usable()[index])) {
      const element = usable()[index];
      if (!element) break;
      const pressed = await press(element, init);
      if (breaks(pressed))
        found.add(`${nameOfKey(init)} on ${nameOf(element)}`);
      if (pressed.acted) {
        unmount();
        unmount = await mount(component, props);
      }
    }
  }
  unmount();
  return [...found];
}

/** Clicks and presses everything with `prop` set, and returns what gets by. */
async function useWhile(
  component: Component,
  prop: "disabled" | "readonly",
  props?: Props,
) {
  if (!has(component, prop)) return [];
  const disabled = prop === "disabled";
  const everything = () => query(`${CONTROL}, [role]:not(svg)`);
  const read = () =>
    disabled
      ? state()
      : query("input, select, textarea")
          .map((field) => {
            const { value, checked } = field as HTMLInputElement;
            return `${value} ${checked}`;
          })
          .join();
  const opened = () =>
    props?.open === false && query("[aria-expanded='true']").length > 0;
  const found = new Set<string>();
  let unmount = await mount(component, { ...props, [prop]: true });
  for (let index = 0; index < everything().length; index++) {
    for (const action of ["click", "Enter", " ", "ArrowDown", "Delete"]) {
      const element = everything()[index];
      if (!element) break;
      const before = read();
      fired = [];
      if (action === "click") element.click();
      // The browser sends no key to a disabled control.
      else if (!element.matches(":disabled"))
        for (const type of ["keydown", "keyup"])
          element.dispatchEvent(
            new KeyboardEvent(type, {
              key: action,
              bubbles: true,
              cancelable: true,
            }),
          );
      await settle();
      const edited = fired.some((type) => disabled || EDIT.test(type));
      if (!edited && !opened() && read() === before) continue;
      found.add(`${nameOfKey({ key: action })} on ${nameOf(element)}`);
      unmount();
      unmount = await mount(component, { ...props, [prop]: true });
    }
  }
  unmount();
  return [...found];
}

const LAWS: Record<string, (component: Component) => Promise<string[]>> = {
  // A listener that saves on `change` would save what it just loaded.
  "fires no event on mount": async (component) => {
    const unmount = await mount(component);
    const found = [...new Set(fired)];
    unmount();
    return found;
  },

  // There, Enter picks a candidate, an arrow moves to one and Escape drops
  // them.
  "leaves the keys of an IME composition alone": (component) =>
    pressAll(
      component,
      (element) =>
        element.matches(TEXT_ENTRY)
          ? ["Enter", "Escape", "ArrowDown", "Backspace"].map((key) => ({
              key,
              isComposing: true,
            }))
          : [],
      ({ acted, prevented }) => acted || prevented,
    ),

  // Alt+Left is Back, and Ctrl or Cmd with an arrow scrolls or moves by
  // word. Alt+Down and Alt+Up open and close a list, as in a native select.
  "leaves arrow keys with a modifier to the browser": (component) =>
    pressAll(
      component,
      () => [
        { key: "ArrowLeft", altKey: true },
        { key: "ArrowRight", altKey: true },
        ...ARROWS.flatMap((key) => [
          { key, ctrlKey: true },
          { key, metaKey: true },
        ]),
      ],
      ({ acted, prevented }) => acted || prevented,
    ),

  // A key held down repeats, and would turn a choice on and off.
  "acts once while Enter or Space is held down": (component) =>
    pressAll(
      component,
      (element) =>
        element.matches(TEXT_ENTRY)
          ? []
          : ["Enter", " "].map((key) => ({ key, repeat: true })),
      ({ acted }) => acted,
    ),

  "fires each event once for a click": async (component) => {
    const found = new Set<string>();
    let unmount = await mount(component);
    for (let index = 0; index < usable().length; index++) {
      const element = usable()[index];
      const before = state();
      fired = [];
      forwarded = [];
      for (const type of ["mousedown", "mouseup"])
        element.dispatchEvent(new MouseEvent(type, { bubbles: true }));
      element.click();
      await settle();
      const events = [...fired, ...forwarded];
      const twice = events.filter((event, at) => events.indexOf(event) !== at);
      for (const event of twice)
        found.add(
          `${typeof event === "string" ? event : event.type} on ${nameOf(element)}`,
        );
      if (events.length === 0 && state() === before) continue;
      unmount();
      unmount = await mount(component);
    }
    unmount();
    return [...found];
  },

  "keeps a key it uses from scrolling the page": (component) =>
    pressAll(
      component,
      (element) => {
        if (element.matches(TEXT_ENTRY)) return [];
        const keys = [...ARROWS, "Home", "End", "PageUp", "PageDown"];
        if (!element.matches(PRESSED_BY_SPACE)) keys.push(" ");
        return keys.map((key) => ({ key }));
      },
      ({ acted, prevented }) => acted && !prevented,
    ),

  // A native `<dialog>` closes on an Escape no one prevents, and a Modal on
  // one that reaches it.
  "uses up an Escape or passes it on": async (component) => {
    const breaks = ({ acted, prevented, reached }: Pressed) =>
      acted ? !prevented : prevented || !reached;
    const keys = () => [{ key: "Escape" }];
    const found = await pressAll(component, keys, breaks);
    if (!has(component, "open")) return found;
    const closed = await pressAll(component, keys, breaks, { open: false });
    return [...found, ...closed.map((pressed) => `closed: ${pressed}`)];
  },

  "swaps Left and Right in RTL": async (component) => {
    const { style } = document.documentElement;
    async function pressIn(direction: string, index: number, key: string) {
      style.direction = direction;
      const unmount = await mount(component);
      const element = usable()[index];
      const name = element && nameOf(element);
      const acted =
        element &&
        !element.matches(TEXT_ENTRY) &&
        (await press(element, { key })).acted;
      const shown = state();
      unmount();
      style.removeProperty("direction");
      return { name, acted, shown };
    }

    const unmount = await mount(component);
    const { length } = usable();
    unmount();
    const found = new Set<string>();
    for (let index = 0; index < length; index++) {
      const right = await pressIn("ltr", index, "ArrowRight");
      const left = await pressIn("ltr", index, "ArrowLeft");
      if (!right.acted && !left.acted) continue;
      const mirrored = await pressIn("rtl", index, "ArrowLeft");
      if (mirrored.shown !== right.shown) found.add(right.name ?? "");
    }
    return [...found];
  },

  "does nothing while disabled": (component) => useWhile(component, "disabled"),

  "edits and opens nothing while read-only": async (component) => {
    const found = await useWhile(component, "readonly");
    if (!has(component, "open")) return found;
    const closed = await useWhile(component, "readonly", { open: false });
    return [...found, ...closed.map((used) => `closed: ${used}`)];
  },

  // A field may sit outside the form it belongs to.
  "gives each field its form": async (component) => {
    if (!has(component, "name")) return [];
    const unmount = await mount(component, { name: "field", form: "form-id" });
    const found = query("input[name], select[name], textarea[name]")
      .filter((field) => field.getAttribute("form") !== "form-id")
      .map(nameOf);
    unmount();
    return [...new Set(found)];
  },

  // It stands in for what is still loading, so there is nothing to use, and
  // no name or landmark for a screen reader to stop at.
  "offers nothing in a skeleton": async (component) => {
    if (!component.name.includes("Skeleton")) return [];
    const flags = component.source.matchAll(/export let (\w+) = false;/g);
    const unmount = await mount(
      component,
      Object.fromEntries([...flags].map(([, flag]) => [flag, true])),
    );
    const found = query(`${CONTROL}, [role], [aria-label], section, nav`)
      .filter((element) => !element.closest("[inert]"))
      .map(nameOf);
    unmount();
    return found;
  },

  "looks disabled in a disabled fieldset": async (component) => {
    if (!has(component, "disabled") || !has(component, "name")) return [];
    const looks = () =>
      [...document.body.querySelectorAll("[class], [aria-disabled]")]
        .filter((element) => !element.matches("fieldset, [data-announcer]"))
        .map((element) =>
          `${[...element.classList].sort().join(".")} ${element.getAttribute("aria-disabled")}`.replace(
            RANDOM_ID,
            "$1-#",
          ),
        );
    let unmount = await mount(component, { disabled: true });
    const disabled = looks();
    unmount();

    const fieldset = document.createElement("fieldset");
    fieldset.disabled = true;
    document.body.append(fieldset);
    unmount = await mount(component, {}, fieldset);
    const inFieldset = looks();
    unmount();
    return disabled.filter((look) => !inFieldset.includes(look));
  },
};

describe("component laws", () => {
  beforeAll(() => {
    stubIntersectionObserver();
  });

  it("knows each component it lists", () => {
    const names = publicComponents.map(({ name }) => name);
    const listed = Object.values(KNOWN).flatMap(Object.keys);
    expect(listed.filter((name) => !names.includes(name))).toEqual([]);
    expect(Object.keys(LAWS)).toEqual(
      expect.arrayContaining(Object.keys(KNOWN)),
    );
  });

  describe.each(Object.entries(LAWS))("%s", (law, check) => {
    it.each(sweptComponents("tests/component-laws.svelte5.test.ts"))(
      "$name",
      async (component) => {
        expect(await check(component)).toEqual(
          KNOWN[law]?.[component.name] ?? [],
        );
      },
      30_000,
    );
  });
});
