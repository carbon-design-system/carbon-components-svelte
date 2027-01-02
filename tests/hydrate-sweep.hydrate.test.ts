// @vitest-environment node
// @depends-on-each src/**/*.svelte
import { fileURLToPath } from "node:url";
import { SETUPS } from "./prop-changes.data";
import type { Diff } from "./utils/dom-diff";
import { hydrateFixtures, type HydrateResult } from "./utils/hydrate";
import { sweptComponents } from "./utils/public-components";

// The server's markup is what the page shows, and what a screen reader
// reads, until the script loads. Each public component renders on the server
// with the data of the prop sweep, then hydrates: the markup stays as it was
// written, and no element is built again.

/** jsdom draws no canvas. */
const NO_CANVAS = /^Not implemented: HTMLCanvasElement/;

/** Svelte moves these from the attribute to the property as it hydrates. */
const isNoise = ({ kind, before, after }: Diff) =>
  (kind === "attr-removed" && /^(value|checked)=/.test(before ?? "")) ||
  (kind === "attr" && before?.endsWith("=") && after === `${before}true`) ||
  (kind === "attr-added" && /^\w+=(false)?$/.test(after ?? ""));

const MEASURED = "sizes itself to the page, which the server has not seen";
const LISTED = "the options that mount set it";
const STICKS = "adds the marker that tells when it sticks";

/** Why a component's markup changes as it hydrates. */
const KNOWN: Record<string, string> = {
  AddressForm: LISTED,
  AreaChart: MEASURED,
  Carousel: "stacks its slides until the script can turn them",
  Citation: "its button opens nothing without the script",
  CommandPalette: "adds its live region",
  CodeEditor: "Svelte moves the text of a textarea to its value",
  ComposedModal: "loses its label until the header mounts",
  DateTimePicker: "puts an element around its input for the calendar",
  DiffViewer: STICKS,
  Dropdown: "highlights the selected item of an open menu",
  LineChart: MEASURED,
  LogViewer: MEASURED,
  RetentionChart: MEASURED,
  Masonry: MEASURED,
  MergeView: STICKS,
  MonthCalendar: "lists the entries of a day below it only in a narrow place",
  Pagination: LISTED,
  RecurrencePicker: LISTED,
  ScatterChart: "learns its groups from the points that mount",
  SideNav: MEASURED,
  SubHeader: STICKS,
  ThemeSelect: LISTED,
  TokenSearch: "colors the tokens over the plain text",
  TreeSelect: MEASURED,
  VirtualList: MEASURED,
};

const components = sweptComponents("tests/hydrate-sweep.hydrate.test.ts");
let results: Map<string, HydrateResult>;

beforeAll(async () => {
  const list = await hydrateFixtures(
    components.map(({ name, file }) => ({
      fixture: fileURLToPath(new URL(`../${file}`, import.meta.url)),
      props: SETUPS[name]?.props,
    })),
  );
  results = new Map(components.map(({ name }, i) => [name, list[i]]));
}, 120_000);

describe("hydration", () => {
  it.each(components)("keeps the server markup of $name", ({ name }) => {
    const result = results.get(name);
    assert(result);
    const found = {
      errors: [
        result.serverRenderError,
        result.hydrateError,
        ...result.warnings,
        ...result.errors.filter((error) => !NO_CANVAS.test(error)),
      ].filter(Boolean),
      rebuilt: result.recovered,
      changed: result.diffIgnoringIds
        .filter((diff) => !isNoise(diff))
        .map(
          ({ kind, before, after }) =>
            `${kind}: ${before ?? ""} -> ${after ?? ""}`,
        ),
      brokenRefs: result.brokenRefs.settled,
      lost: result.formLoss,
    };
    const same = {
      errors: [],
      rebuilt: false,
      changed: [],
      brokenRefs: [],
      lost: [],
    };
    // An entry that no longer changes comes out of `KNOWN`.
    if (name in KNOWN) {
      expect(found).not.toEqual(same);
      expect(found.errors).toEqual([]);
    } else {
      expect(found).toEqual(same);
    }
  });
});
