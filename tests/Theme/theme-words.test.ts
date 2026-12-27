// @vitest-environment node
import { createTheme } from "carbon-components-svelte/Theme/create-theme.js";

type Options = Omit<Parameters<typeof createTheme>[0], "brand">;
type Warning = ReturnType<typeof createTheme>["warnings"][number];

const make = (options: Options = {}) =>
  createTheme({ brand: "#0f62fe", ...options });

describe("createTheme words", () => {
  it("changes nothing with the words of today", () => {
    expect(make({ size: "roomy" }).tokens).not.toEqual(make().tokens);
    expect(
      make({
        corners: "square",
        size: "usual",
        fields: "filled",
        buttons: "spread",
        depth: "filled",
        tabs: "line",
        switcher: "inverse",
        choices: "neutral",
        tags: "filled",
        header: "page",
        motion: "quick",
      }).tokens,
    ).toEqual(make().tokens);
  });

  it("gives a block an edge once its fill is nearly the page's color", () => {
    const edge = (tokens: Options["tokens"]) =>
      make({ tokens }).tokens["--ccs-highlight-edge"];
    expect(edge({ highlight: "#ffffff", background: "#f0f2ef" })).toBe(
      "var(--cds-border-interactive)",
    );
    expect(edge({ highlight: "#d0e2ff" })).toBeUndefined();
    expect(edge({ highlight: "#fff", "--ccs-highlight-edge": "red" })).toBe(
      "red",
    );
  });

  it.each([
    [{ corners: "circle" }, /corners must be one of square, soft/],
    [{ size: "toString" }, /size must be one of usual/],
    [{ depth: "deep" }, /depth must be one of filled/],
  ])("throws a TypeError for %o", (options, message) => {
    expect(() => make(options as Options)).toThrow(TypeError);
    expect(() => make(options as Options)).toThrow(message);
  });

  it("outlines filled fields once a line below can't follow the corner", () => {
    expect(make({ corners: "soft" }).tokens).not.toHaveProperty(
      "--ccs-field-edge",
    );
    expect(make({ corners: "round" }).tokens).toMatchObject({
      "--ccs-field-edge": "1px",
      field: "#ffffff",
      "field-01": "#ffffff",
    });
    expect(
      make({ corners: "round", fields: "underlined" }).tokens,
    ).not.toHaveProperty("--ccs-field-edge");
  });

  it("gives buttons one radius and fields the whole list", () => {
    expect(make({ corners: { control: "0 0.875rem" } }).tokens).toMatchObject({
      "--ccs-field-radius": "0 0.875rem",
      "--ccs-radius-control": "14px",
      "--ccs-field-edge": "1px",
    });
  });

  it("cuts the corners of buttons on their own", () => {
    const { tokens } = make({ corners: { control: 2, button: "14px 0" } });
    expect(tokens).toMatchObject({
      "--ccs-radius-control": "2px",
      "--ccs-button-corners": "14px 0",
      "--ccs-footer-inset": "1rem",
    });
    expect(tokens).not.toHaveProperty("--ccs-field-edge");
    expect(make({ corners: { button: 3 } }).tokens).toHaveProperty(
      "--ccs-button-radius",
      "3px",
    );
  });

  it("opens a table with a length, which `border` needs", () => {
    expect(make({ table: "open" }).tokens).toMatchObject({
      "--ccs-table-edge": "0px solid",
      "--ccs-table-line": "transparent",
    });
    expect(
      make({
        table: { edge: "#1f424d", pad: 8 },
        size: { header: 32, mark: 12 },
      }).tokens,
    ).toMatchObject({
      "--ccs-table-edge": "1px solid #1f424d",
      "--ccs-table-pad": "0.5rem",
      "--ccs-header-height": "2rem",
      "--ccs-mark-size": "0.75rem",
    });
  });

  it("draws the bars of a chart", () => {
    expect(make({ chart: "flat" }).tokens).toEqual(make().tokens);
    expect(
      make({ chart: { radius: "0 6px", edge: "currentcolor" } }).tokens,
    ).toMatchObject({
      "--ccs-chart-bar-radius": "0 6px",
      "--ccs-chart-bar-edge": "1px solid currentcolor",
    });
  });

  it("colors a switch and what is checked with a mark that reads on both", () => {
    const words = { switcher: "brand", choices: "brand" } as const;
    expect(make({ mark: "#17594a", ...words }).tokens).toMatchObject({
      "--ccs-switcher-selected": "#17594a",
      "--ccs-switcher-text": "#ffffff",
      "--ccs-choice-color": "#17594a",
      "--ccs-choice-mark": "#ffffff",
    });
    expect(
      make({ theme: "g100", mark: "#4ff0ff", ...words }).tokens,
    ).toMatchObject({
      "--ccs-switcher-text": "#161616",
      "--ccs-choice-mark": "#161616",
    });
    expect(
      make({ switcher: { selected: "#1f3a8f", line: "#b9c5de" } }).tokens,
    ).toMatchObject({
      "--ccs-switcher-selected": "#1f3a8f",
      "--ccs-switcher-line": "#b9c5de",
    });
  });

  it("sets the line, corners and colors of tags", () => {
    expect(make({ tags: "outlined" }).tokens).toHaveProperty("--ccs-tag-edge");
    expect(
      make({
        corners: { tag: 3 },
        tags: { edge: "none", red: { fill: "#fde2dc", text: "#8f1d16" } },
      }).tokens,
    ).toMatchObject({
      "--ccs-radius-tag": "3px",
      "--ccs-tag-edge": "none",
      "tag-background-red": "#fde2dc",
      "tag-color-red": "#8f1d16",
    });
  });

  it("keeps the second layer when lines replace the fill", () => {
    const { tokens } = make({ theme: "g100", depth: "lines" });
    expect(tokens["layer-01"]).toBe("#161616");
    expect(tokens).not.toHaveProperty("layer-02");
    expect(tokens).not.toHaveProperty("layer-03");
  });

  it("lets tokens win over a word", () => {
    const { tokens } = make({
      corners: "round",
      depth: "lines",
      tokens: {
        "--ccs-radius-control": "2px",
        "--ccs-panel-shadow": undefined,
        "layer-01": "#fdfbf6",
      },
    });
    expect(tokens["--ccs-radius-control"]).toBe("2px");
    expect(tokens).toHaveProperty("--ccs-radius-container", "12px");
    expect(tokens["layer-01"]).toBe("#fdfbf6");
    expect(tokens).not.toHaveProperty("layer", "#ffffff");
  });

  it.each(["#0f62fe", "#ffc400"])(
    "writes readable text on a header of %s",
    (brand) => {
      const { tokens, warnings } = createTheme({
        brand,
        mark: "#161616",
        header: "brand",
      });
      expect(tokens["--ccs-bar-fill"]).toBe(brand);
      expect(tokens["--ccs-header-text-quiet"]).not.toBe(
        tokens["--ccs-header-text"],
      );
      expect(warnings).toEqual([]);
    },
  );

  it("quotes a font name and leaves lists and generic names", () => {
    expect(
      make({
        font: {
          sans: "Source Serif 4",
          heading: "Georgia, serif",
          mono: "ui-monospace",
        },
      }).tokens,
    ).toMatchObject({
      "--ccs-font-sans": '"Source Serif 4", sans-serif',
      "--ccs-font-heading": "Georgia, serif",
      "--ccs-font-mono": "ui-monospace",
      "body-compact-01-letter-spacing": "0",
    });
  });
});

describe("createTheme surfaces", () => {
  it("sets a fill, an edge and a shadow", () => {
    const { tokens } = make({
      theme: "g100",
      gap: 0,
      surfaces: {
        page: "#05090c",
        panel: {
          fill: "linear-gradient(#0b181e, #070f13)",
          edge: "rgb(31 66 77 / 0.5)",
        },
        selected: { edge: "2px dashed #e6f53c", shadow: "0 0 18px #e6f53c33" },
      },
    });
    expect(tokens).toMatchObject({
      "--ccs-page-fill": "#05090c",
      "--ccs-panel-edge": "1px solid rgb(31 66 77 / 0.5)",
      "--ccs-panel-color": "#070f13",
      "--ccs-panel-gap": "0px",
      "--ccs-selected-edge": "2px dashed #e6f53c",
      "--ccs-selected-shadow": "0 0 18px #e6f53c33",
    });
  });

  it("warns with the color of a gradient that is hardest to read on", () => {
    const { warnings } = make({
      theme: "g100",
      surfaces: { "button-primary": "linear-gradient(#0043ce, #78a9ff)" },
    });
    expect(warnings).toEqual([
      expect.objectContaining({
        foreground: "text-on-color",
        background: "--ccs-button-primary-fill",
        minimum: 4.5,
        message: expect.stringContaining("(#78a9ff)"),
      }),
    ]);
  });

  it("checks the text of a selected surface in place of the theme's", () => {
    const fill = "linear-gradient(#ffe4b5, #ffb648)";
    const selected = (text?: string, tokens = {}) =>
      make({ theme: "g100", surfaces: { selected: { fill, text } }, tokens });
    const faults = ({ warnings }: { warnings: Warning[] }) =>
      warnings
        .filter(({ background }) => background?.startsWith("--ccs-selected"))
        .map(({ foreground }) => foreground);
    expect(faults(selected())).toContain("text-primary");

    const dark = selected("#140a02");
    expect(dark.tokens).toMatchObject({
      "--ccs-selected-text": "#140a02",
      "--ccs-selected-color": "#ffb648",
    });
    expect(faults(dark)).toEqual(["focus"]);
    expect(
      faults(selected("#140a02", { "--ccs-focus-offset": "3px" })),
    ).toEqual([]);
    expect(faults(selected("#dc9839"))).toContain("--ccs-selected-text");
  });

  it("warns about a control below 24px", () => {
    expect(make({ size: "compact" }).warnings).toEqual([]);
    expect(make({ size: { sizes: [20, 24, 32, 40, 48] } }).warnings).toEqual([
      expect.objectContaining({ size: "size-xsmall", height: 20, minimum: 24 }),
    ]);
  });

  it("writes whole property names to the CSS", () => {
    const css = make({ corners: "soft" }).css();
    expect(css).toContain("  --ccs-radius-control: 4px;");
    expect(css).toContain("  --cds-button-primary: #0f62fe;");
  });
});
