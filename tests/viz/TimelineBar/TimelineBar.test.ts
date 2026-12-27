import { render } from "@testing-library/svelte";
import TimelineAxis from "carbon-components-svelte/viz/TimelineBar/TimelineAxis.svelte";
import TimelineBar from "carbon-components-svelte/viz/TimelineBar/TimelineBar.svelte";
import { timelineSpan } from "carbon-components-svelte/viz/TimelineBar/timeline.js";

const span = timelineSpan(["2026-02-09", "2027-02-26"], {
  zoom: "quarters",
  today: "2026-06-17",
});

describe("TimelineBar", () => {
  it.each([
    ["Apr 20 to Aug 14", { start: "2026-04-20", end: "2026-08-14" }],
    ["Sep 14 to Feb 26, 2027", { start: "2026-09-14", end: "2027-02-26" }],
    ["Jun 24", { start: "2026-06-24", end: "2026-06-24" }],
    ["From Mar 2, no end date", { start: "2026-03-02" }],
    ["No dates", {}],
    [
      "Feb 9 to May 29, 19 days late",
      { start: "2026-02-09", end: "2026-05-29" },
    ],
    ["Jun 16, 1 day late", { start: "2026-06-16", end: "2026-06-16" }],
  ])("writes %s", (text, props) => {
    const { container } = render(TimelineBar, {
      props: { span, locale: "en-US", ...props },
    });
    expect(container.textContent?.trim()).toBe(text);
  });

  it("translates the texts with their dates", () => {
    const { container } = render(TimelineBar, {
      props: {
        span,
        locale: "de-DE",
        start: "2026-02-09",
        end: "2026-05-29",
        translateWithId: (id, { from, to, dates, days }) =>
          id === "range"
            ? `${from} bis ${to}`
            : `${dates}, ${days} Tage zu spät`,
      },
    });
    expect(container.textContent?.trim()).toBe(
      "9. Feb. bis 29. Mai, 19 Tage zu spät",
    );
  });
});

describe("TimelineAxis", () => {
  it("translates the quarters and today", () => {
    const { container } = render(TimelineAxis, {
      props: {
        span,
        translateWithId: (id, { quarter }) =>
          id === "quarter" ? `T${quarter}` : "Aujourd’hui",
      },
    });
    expect(container).toHaveTextContent("T1T2T3T4T1T2T3 Aujourd’hui");
  });
});
