// @vitest-environment node
// @depends-on src/Coachmark/Coachmark.svelte src/ErrorSummary/ErrorSummary.svelte
// @depends-on src/CidrInput/CidrInput.svelte
// @depends-on src/ImageCompare/ImageCompare.svelte
// @depends-on src/ImageLoader/ImageLoader.svelte src/ImageLoader/ImageLoaderFrame.svelte
// @depends-on src/Loading/Loading.svelte src/InlineLoading/InlineLoading.svelte
// @depends-on src/NumberRangeInput/NumberRangeInput.svelte
// @depends-on src/PromptInput/PromptInput.svelte
// @depends-on src/QRCode/QRCode.svelte tests/fixtures/hydrate/QRCode.svelte
// @depends-on src/SavingStatus/SavingStatus.svelte
// @depends-on tests/SelectionBar/SelectionBar.test.svelte
// @depends-on src/Splitter/Splitter.svelte
// @depends-on tests/SurveyScale/SurveyScale.hydrate.test.svelte
// @depends-on tests/Theme/ThemeContentSwitcher.hydrate.test.svelte
// @depends-on src/Timeline/Timeline.svelte
// @depends-on src/TimezonePicker/TimezonePicker.svelte src/IntlPicker/IntlPicker.svelte
import { fileURLToPath } from "node:url";
import {
  type FixtureSpec,
  hydrateFixtures,
  type HydrateResult,
} from "./utils/hydrate";

// Server-renders and hydrates one-off component fixtures. They share one
// Vite build, which costs far more than any of them, so a fixture that needs
// no other setup belongs here, not in a file of its own.

const file = (relative: string) =>
  fileURLToPath(new URL(relative, import.meta.url));
const src = (component: string) => file(`../src/${component}.svelte`);

const IMAGE = "https://example.com/photo.jpg";
const SAVING_STATUSES = [
  "unsaved",
  "saving",
  "saved",
  "error",
  "offline",
] as const;
const TIMELINE_ITEMS = [
  {
    id: "a",
    time: "2026-11-06T14:20:00Z",
    titleText: "Deployed",
    status: "success",
  },
  {
    id: "b",
    time: "2026-11-05T09:00:00Z",
    titleText: "Failed",
    status: "error",
  },
  { id: "c", time: "2026-11-04T09:00:00Z", titleText: "Started" },
  { id: "d", titleText: "Next", status: "pending" },
];

const SPECS = {
  cidrRange: {
    fixture: src("CidrInput/CidrInput"),
    props: { id: "subnet", labelText: "Subnet", value: "10.240.0.0/24" },
  },
  cidrHostBits: {
    fixture: src("CidrInput/CidrInput"),
    props: {
      id: "subnet",
      labelText: "Subnet",
      value: "10.240.0.5/24",
      avoid: [{ id: "prod", value: "10.0.0.0/16", label: "Production" }],
    },
  },
  coachmark: {
    fixture: src("Coachmark/Coachmark"),
    props: { titleText: "Export in bulk", open: true },
  },
  errorSummary: {
    fixture: src("ErrorSummary/ErrorSummary"),
    props: {
      errors: [
        { fieldId: "name", message: "Enter a name" },
        { fieldId: "plan", message: "Choose a plan" },
      ],
    },
  },
  imageCompare: {
    fixture: src("ImageCompare/ImageCompare"),
    props: {
      beforeSrc: "before.png",
      afterSrc: "after.png",
      value: 35,
      labelText: "Denoised photo",
    },
  },
  imagePlain: {
    fixture: src("ImageLoader/ImageLoader"),
    props: { src: IMAGE, alt: "Photo" },
  },
  imagePlaceholder: {
    fixture: src("ImageLoader/ImageLoader"),
    props: {
      src: IMAGE,
      alt: "Photo",
      ratio: "16x9",
      placeholder: "#8d8d8d",
      fit: "cover",
      focalPoint: "30% 20%",
    },
  },
  imageSources: {
    fixture: src("ImageLoader/ImageLoader"),
    props: {
      src: IMAGE,
      alt: "Photo",
      width: 800,
      height: 600,
      srcset: `${IMAGE} 1x, https://example.com/photo@2x.jpg 2x`,
      sources: [
        { srcset: "https://example.com/photo.avif", type: "image/avif" },
      ],
    },
  },
  loading: { fixture: src("Loading/Loading"), props: { delay: 300 } },
  loadingBare: {
    fixture: src("Loading/Loading"),
    props: { delay: 300, withOverlay: false },
  },
  inlineLoading: {
    fixture: src("InlineLoading/InlineLoading"),
    props: { delay: 300, description: "Saving" },
  },
  rangeSlider: {
    fixture: src("NumberRangeInput/NumberRangeInput"),
    props: {
      id: "price",
      labelText: "Price",
      helperText: "In dollars",
      min: 0,
      max: 1000,
      slider: true,
      value: [10, 250],
      minName: "price_min",
      maxName: "price_max",
    },
  },
  rangeOpen: {
    fixture: src("NumberRangeInput/NumberRangeInput"),
    props: { id: "open", labelText: "Price", value: [null, 250] },
  },
  promptInput: {
    fixture: src("PromptInput/PromptInput"),
    props: {
      id: "composer",
      maxCount: 100,
      attachments: [{ id: "1", name: "plan.pdf", size: 4096 }],
    },
  },
  qrCode: {
    fixture: src("QRCode/QRCode"),
    props: { value: "https://example.com/pair?code=123456" },
  },
  qrCodeLogo: { fixture: file("./fixtures/hydrate/QRCode.svelte") },
  selectionBar: {
    fixture: file("./SelectionBar/SelectionBar.test.svelte"),
    props: { count: 2 },
  },
  splitter: {
    fixture: src("Splitter/Splitter"),
    props: { size: "240px", max: 50 },
  },
  surveyScale: {
    fixture: file("./SurveyScale/SurveyScale.hydrate.test.svelte"),
  },
  themeSwitcher: {
    fixture: file("./Theme/ThemeContentSwitcher.hydrate.test.svelte"),
  },
  timeline: {
    fixture: src("Timeline/Timeline"),
    props: {
      "aria-label": "Deploys",
      groupBy: "day",
      order: "desc",
      limit: 2,
      now: Date.parse("2026-11-06T15:00:00Z"),
      locale: "en-US",
      timeZone: "UTC",
      items: TIMELINE_ITEMS,
    },
  },
  // No clock, locale or zone: the server prints "en" and UTC with dates for
  // headings, and the browser's values take over after mount.
  timelineUnpinned: {
    fixture: src("Timeline/Timeline"),
    props: { "aria-label": "Deploys", groupBy: "day", items: TIMELINE_ITEMS },
  },
  timezonePicker: {
    fixture: src("TimezonePicker/TimezonePicker"),
    props: { id: "zone", labelText: "Time zone", name: "zone" },
  },
} satisfies Record<string, FixtureSpec>;

let results: Record<keyof typeof SPECS, HydrateResult>;
let savingStatus: HydrateResult[];

beforeAll(async () => {
  const names = Object.keys(SPECS) as (keyof typeof SPECS)[];
  const list = await hydrateFixtures([
    ...names.map((name): FixtureSpec => SPECS[name]),
    ...SAVING_STATUSES.map((status) => ({
      fixture: src("SavingStatus/SavingStatus"),
      // A save a moment ago, so the client has no age to add.
      props: { status, savedAt: Date.now() },
    })),
  ]);
  results = Object.fromEntries(
    names.map((name, i) => [name, list[i]]),
  ) as typeof results;
  savingStatus = list.slice(names.length);
}, 120_000);

/** Hydration kept every server node, and nothing changed after mount. */
function expectUnchanged(result: HydrateResult) {
  expect(result.hydrateError).toBeUndefined();
  expect(result.identity.pct).toBe(100);
  expect(result.diffIgnoringIds).toEqual([]);
  expect(result.settledDiff).toEqual([]);
}

/** No server or client error or warning. */
function expectClean(result: HydrateResult) {
  expect(result.serverRenderError).toBeUndefined();
  expect(result.hydrateError).toBeUndefined();
  expect(result.warnings).toEqual([]);
  expect(result.errors).toEqual([]);
}

// A first-visit coachmark can render open on the server. Hydration must
// keep its nodes, and the dialog must still be named by its heading.
it("Coachmark keeps the server nodes and the heading that names the dialog", () => {
  const result = results.coachmark;
  expect(result.serverHtml).toContain("Export in bulk");
  expectUnchanged(result);
  expect(result.brokenRefs.settled).toEqual([]);
});

// A form action's failure renders the summary on the server. Hydration
// must keep it, with its heading still naming the group.
it("ErrorSummary keeps the server nodes and the heading that names the group", () => {
  const result = results.errorSummary;
  expect(result.serverHtml).toContain("There is a problem");
  expectUnchanged(result);
  expect(result.brokenRefs.settled).toEqual([]);
});

// The server prints the divider at its value, so the frame does not move
// when the script runs. Hydration must keep those nodes.
it("ImageCompare keeps the server nodes and the divider's position and text", () => {
  const result = results.imageCompare;
  expect(result.serverHtml).toContain('aria-valuenow="35"');
  expectUnchanged(result);
  expect(result.brokenRefs.settled).toEqual([]);
});

describe("ImageLoader hydration", () => {
  // Svelte puts `onload` and `onerror` replay hooks on a server `<img>` and
  // removes them on hydration. They are the one expected difference.
  const withoutReplayHooks = (diff: HydrateResult["diffIgnoringIds"]) =>
    diff.filter(
      (entry) =>
        !(
          entry.kind === "attr-removed" &&
          /^on(load|error)=this\.__e=event$/.test(String(entry.before))
        ),
    );

  // The server renders the loading state and a hidden <img> the browser can
  // start fetching. Hydration must keep those nodes and add nothing, or the
  // page would flash as the component takes over.
  it.each([
    ["a plain image", "imagePlain"],
    ["a placeholder, fit and focal point", "imagePlaceholder"],
    ["an image with srcset, sources and dimensions", "imageSources"],
  ] as const)("hydrates %s without replacing the server markup", (_, name) => {
    const result = results[name];
    expect(result.hydrateError).toBeUndefined();
    expect(result.errors).toEqual([]);
    expect(result.identity.pct).toBe(100);
    expect(withoutReplayHooks(result.diffIgnoringIds)).toEqual([]);
  });
});

// The server renders a waiting spinner, so hydration must keep that node
// and leave it waiting: dropping it would flash the page.
it.each([
  ["Loading", "loading", "bx--loading-overlay--delayed"],
  ["Loading without overlay", "loadingBare", "bx--loading--delayed"],
  ["InlineLoading", "inlineLoading", "bx--inline-loading--delayed"],
] as const)(
  "%s keeps the waiting spinner the server sent",
  (_, name, delayedClass) => {
    const result = results[name];
    expect(result.serverHtml).toContain(delayedClass);
    expectUnchanged(result);
  },
);

// The server prints both fields at their values, the slider at its handles
// and the hidden inputs under their names. Hydration keeps those nodes, and
// every id the fields point at still resolves.
describe("NumberRangeInput hydration", () => {
  it.each([
    ["a range with a slider", "rangeSlider"],
    ["an open end", "rangeOpen"],
  ] as const)("keeps the server nodes for %s", (_, name) => {
    const result = results[name];
    expect(result.hydrateError).toBeUndefined();
    expect(result.identity.pct).toBe(100);
    expect(
      result.diffIgnoringIds.filter(
        ({ kind, before }) =>
          !(kind === "attr-removed" && (before ?? "").startsWith("value=")),
      ),
    ).toEqual([]);
    expect(result.formLoss).toEqual([]);
    expect(result.brokenRefs.settled).toEqual([]);
  });

  it("prints each end under its own name", () => {
    expect(results.rangeSlider.serverHtml).toContain('name="price_min"');
    expect(results.rangeSlider.serverHtml).toContain('name="price_max"');
  });
});

// The server prints the range, or the error for a value set before render,
// and the client paints the same. Svelte 5 drops the `value` attribute that
// `bind:value` printed and keeps the property.
it.each([
  ["the range of a block", "cidrRange"],
  ["the error for host bits", "cidrHostBits"],
] as const)("CidrInput keeps the server nodes for %s", (_, name) => {
  const result = results[name];
  expectClean(result);
  expect(result.identity.pct).toBe(100);
  expect(
    result.diffIgnoringIds.filter(
      ({ kind, before }) =>
        !(kind === "attr-removed" && (before ?? "").startsWith("value=")),
    ),
  ).toEqual([]);
  expect(result.settledDiff).toEqual([]);
  expect(result.formLoss).toEqual([]);
  expect(result.brokenRefs.settled).toEqual([]);
});

it("PromptInput hydrates onto the server markup", () => {
  const result = results.promptInput;
  expectClean(result);
  expect(result.identity.pct).toBe(100);
  expect(result.diffIgnoringIds).toEqual([]);
  // TextArea's `grow` sets the field's height once it can measure; that
  // is the only change after hydration.
  expect(result.settledDiff.map(({ kind, path }) => `${kind} ${path}`)).toEqual(
    ["attr /div[0]/div[1]/div[1]/textarea#composer[0]"],
  );
  expect(result.brokenRefs.settled).toEqual([]);
});

describe("QRCode hydration", () => {
  const svgOf = (html: string) =>
    /<svg\b[^>]*bx--qr-code__svg[^>]*>[\s\S]*?<\/svg>/.exec(html)?.[0] ?? "";
  // The description points at a random id, the only part that may differ.
  const withoutId = (svg: string) => svg.replace(/ccs-[a-z0-9]+/g, "ID");

  it.each([
    ["alone", "qrCode"],
    ["with a logo", "qrCodeLogo"],
  ] as const)(
    "hydrates %s onto the server markup and keeps the same SVG",
    (_, name) => {
      const result = results[name];
      expectClean(result);
      expect(result.identity.pct).toBe(100);
      expect(result.diffIgnoringIds).toEqual([]);
      expect(svgOf(result.serverHtml)).toContain("<path");
      expect(withoutId(svgOf(result.settledHtml))).toBe(
        withoutId(svgOf(result.serverHtml)),
      );
      expect(result.brokenRefs.settled).toEqual([]);
    },
  );
});

// The server renders the status it is given, and the client must start from
// the same one: a spinner that waited for its delay on the client would
// swap the server's nodes out.
it.each(SAVING_STATUSES.map((status, index) => [status, index] as const))(
  "SavingStatus %s hydrates onto the server HTML unchanged",
  (_, index) => {
    expectUnchanged(savingStatus[index]);
  },
);

// A page that loads with a selection renders the bar on the server, with
// the count that names it and the tags in its scope.
it("SelectionBar keeps the server nodes and the count that names the bar", () => {
  const result = results.selectionBar;
  expect(result.serverHtml).toContain("2 selected");
  expectUnchanged(result);
  expect(result.brokenRefs.settled).toEqual([]);
});

it("Splitter hydrates a pixel size onto the server markup unchanged", () => {
  const result = results.splitter;
  expect(result.errors).toEqual([]);
  // The start pane's basis, held by percentage bounds in CSS.
  expect(result.serverHtml).toContain("flex-basis: 240px");
  expect(result.serverHtml).toContain("max-width: 50%");
  // A percentage of an unmeasured splitter would be a guess.
  expect(result.serverHtml).not.toContain("aria-valuenow");
  expect(result.identity.pct).toBe(100);
  expect(result.diffIgnoringIds).toEqual([]);
  expect(result.settledDiff).toEqual([]);
});

it("SurveyScale keeps the server nodes, the ids and the checked option", () => {
  const result = results.surveyScale;
  expect(result.identity.pct).toBe(100);
  // Svelte 5 moves a hydrated input's `checked` attribute to the property;
  // `formLoss` shows the option is still checked.
  expect(result.diffIgnoringIds).toEqual([
    expect.objectContaining({ kind: "attr-removed", before: "checked=" }),
  ]);
  expect(result.formLoss).toEqual([]);
  expect(result.settledDiff).toEqual([]);
  expect(result.brokenRefs.settled).toEqual([]);
});

it("Theme content switcher keeps the server nodes and the selected theme", () => {
  const result = results.themeSwitcher;
  expect(result.identity.pct).toBe(100);
  expect(result.diffIgnoringIds).toEqual([]);
  expect(result.settledDiff).toEqual([]);
  expect(result.brokenRefs.settled).toEqual([]);
});

describe("Timeline hydration", () => {
  // With a fixed clock the server writes the headings, times and statuses
  // and the show-earlier button, so the client takes them over unchanged.
  it("keeps the server's markup and adds nothing after mount", () => {
    const result = results.timeline;
    expect(result.serverHtml).toContain("Show 2 earlier events");
    expectUnchanged(result);
    expect(result.brokenRefs.settled).toEqual([]);
  });

  it("hydrates the unpinned markup unchanged, then reads the browser's clock", () => {
    const unpinned = results.timelineUnpinned;
    expect(unpinned.hydrateError).toBeUndefined();
    expect(unpinned.identity.pct).toBe(100);
    // Only the text of the headings and times changes: no node is replaced.
    expect(unpinned.diffIgnoringIds.every(({ kind }) => kind === "text")).toBe(
      true,
    );
    expect(unpinned.brokenRefs.settled).toEqual([]);
    expect(unpinned.serverHtml).not.toContain(" ago");
  });
});

// With a value, Svelte 5 drops the input's `value` attribute on hydrate and
// keeps the property, as for any ComboBox, so the field starts empty here.
it("TimezonePicker hydrates onto the server markup and fills no zone", () => {
  const result = results.timezonePicker;
  expectClean(result);
  expect(result.identity.pct).toBe(100);
  expect(result.diffIgnoringIds).toEqual([]);
  expect(result.brokenRefs.settled).toEqual([]);
  expect(result.settledHtml).toMatch(/name="zone"[^>]*value=""/);
});
