import { render, screen } from "@testing-library/svelte";
import RunStrip from "carbon-components-svelte/viz/RunStrip/RunStrip.svelte";
import { type ComponentType, tick } from "svelte";
import LocaleContext from "../locale-context/LocaleContext.test.svelte";
import { user } from "../utils/user";
import AlluvialChart from "./AlluvialChart/AlluvialChart.test.svelte";
import ArcDiagram from "./ArcDiagram/ArcDiagram.test.svelte";
import BreakdownTree from "./BreakdownTree/BreakdownTree.test.svelte";
import CandlestickChart from "./CandlestickChart/CandlestickChart.test.svelte";
import ChordDiagram from "./ChordDiagram/ChordDiagram.test.svelte";
import ChoroplethChart from "./ChoroplethChart/ChoroplethChart.test.svelte";
import CirclePackChart from "./CirclePackChart/CirclePackChart.test.svelte";
import GraphCanvas from "./GraphCanvas/GraphCanvas.test.svelte";
import HivePlot from "./HivePlot/HivePlot.test.svelte";
import HorizonChart from "./HorizonChart/HorizonChart.test.svelte";
import IcicleChart from "./IcicleChart/IcicleChart.test.svelte";
import LineChart from "./LineChart/LineChart.test.svelte";
import OrgChart from "./OrgChart/OrgChart.test.svelte";
import ParallelCoordinates from "./ParallelCoordinates/ParallelCoordinates.test.svelte";
import SequenceSunburst from "./SequenceSunburst/SequenceSunburst.test.svelte";
import StockChart from "./StockChart/StockChart.test.svelte";
import SunburstChart from "./SunburstChart/SunburstChart.test.svelte";
import TreeChart from "./TreeChart/TreeChart.test.svelte";
import TreemapChart from "./TreemapChart/TreemapChart.test.svelte";
import WordCloudChart from "./WordCloudChart/WordCloudChart.test.svelte";

type Props = Record<string, unknown>;

/** With the digits of Egypt, a count without the locale shows. */
const ARABIC = "ar-EG";
const own = { options: { locale: ARABIC } };

const SAID: [string, ComponentType, Props, string][] = [
  ["AlluvialChart", AlluvialChart, {}, "٤ names, ٣ links."],
  ["ArcDiagram", ArcDiagram, {}, "٣ names, ٣ links."],
  ["CandlestickChart", CandlestickChart, own, "٤ periods, "],
  ["ChordDiagram", ChordDiagram, {}, "٣ names, ٣ links."],
  ["ChoroplethChart", ChoroplethChart, {}, "٣ regions, ٢ with a value."],
  ["CirclePackChart", CirclePackChart, own, "٤ parts, "],
  ["GraphCanvas", GraphCanvas, {}, "٥ names, ٤ links."],
  ["HivePlot", HivePlot, {}, "٣ names, ٢ links."],
  ["HorizonChart", HorizonChart, own, "٢ series, ٣ points, "],
  ["IcicleChart", IcicleChart, own, "٨ parts, "],
  ["LineChart", LineChart, {}, "٢ series, ٣ points, "],
  ["OrgChart", OrgChart, {}, "٤ names in ٣ levels."],
  ["ParallelCoordinates", ParallelCoordinates, {}, "٤ rows, ٢ measures."],
  ["SequenceSunburst", SequenceSunburst, own, "٥ steps, "],
  ["StockChart", StockChart, own, "٤٠ periods, "],
  ["SunburstChart", SunburstChart, own, "٧ parts, "],
  ["TreeChart", TreeChart, {}, "٥ names in ٣ levels."],
  ["TreemapChart", TreemapChart, own, "٤ parts, "],
  ["WordCloudChart", WordCloudChart, {}, "٣ words."],
];

async function renderInArabic(component: ComponentType, props: Props) {
  const { container } = render(LocaleContext, {
    props: { component, settings: { locale: ARABIC }, props },
  });
  await tick();
  return container;
}

describe("counts of the charts in the locale", () => {
  it.each(SAID)("%s says its size", async (_, component, props, text) => {
    const container = await renderInArabic(component, props);
    expect(container).toHaveTextContent(text);
  });

  it("writes thousands as the language does", async () => {
    const at = (minute: number) => Date.UTC(2027, 0, 1, 0, minute);
    const runs = Array.from({ length: 1204 }, (_, i) => ({
      start: at(i),
      end: at(i + 0.5),
    }));
    const props = { label: "Index", domain: [at(0), at(1440)] as const, runs };
    const { rerender } = render(RunStrip, { ...props, locale: "de" });
    const strip = screen.getByRole("img");
    expect(strip).toHaveAccessibleName(/^Index: 1\.204 runs, last /);
    await rerender({ locale: "en" });
    expect(strip).toHaveAccessibleName(/^Index: 1,204 runs, last /);
  });

  it("BreakdownTree counts the other groups", async () => {
    await renderInArabic(BreakdownTree, { limit: 1 });
    expect(screen.getByRole("button", { name: /^٣ others/ })).toBeVisible();
  });

  it("OrgChart counts reports", async () => {
    await renderInArabic(OrgChart, {});
    screen.getByRole("slider").focus();
    await user.keyboard("{ArrowRight}");
    expect(screen.getByRole("slider")).toHaveAttribute(
      "aria-valuetext",
      expect.stringContaining("٢ reports"),
    );
  });

  it("GraphCanvas counts the links of a node, and what is folded", async () => {
    await renderInArabic(GraphCanvas, {});
    const canvas = screen.getByRole("slider");
    canvas.focus();
    await user.keyboard("{Home}{ArrowRight}{ArrowRight}{ArrowLeft}");
    expect(canvas).toHaveAttribute(
      "aria-valuetext",
      expect.stringMatching(/^Plan, .*٢ links.* Collapsed, ١ hidden$/),
    );
  });

  it("WordCloudChart counts the words without room", async () => {
    const container = await renderInArabic(WordCloudChart, {
      options: { maxWords: 1 },
    });
    expect(container).toHaveTextContent("٢ words not shown");
  });

  it("ParallelCoordinates counts the rows in range", async () => {
    await renderInArabic(ParallelCoordinates, {
      brushes: { price: [0, 12] },
      options: { brushable: true },
    });
    for (const end of screen.getAllByRole("slider", { name: /^Price, / }))
      expect(end).toHaveAttribute(
        "aria-valuetext",
        expect.stringContaining("٣ of ٤ rows in range."),
      );
  });
});
