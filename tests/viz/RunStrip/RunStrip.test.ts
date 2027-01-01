import { render, screen } from "@testing-library/svelte";
import RunStrip from "carbon-components-svelte/viz/RunStrip/RunStrip.svelte";

const at = (hour: number, minute = 0) => Date.UTC(2027, 0, 1, hour, minute);
const props = {
  domain: [at(0), at(24)] as const,
  label: "Index",
  locale: "en-GB",
  utc: true,
};
const name = () => screen.getByRole("img").getAttribute("aria-label");

describe("RunStrip", () => {
  it("names the runs, the last one, and what it waits for", async () => {
    const { rerender } = render(RunStrip, {
      ...props,
      runs: [
        { start: at(13, 10), end: at(14) },
        { start: at(9), end: at(10) },
      ],
      waits: [{ start: at(14), kind: "error" as const }],
      now: at(15),
    });
    expect(name()).toBe(
      "Index: 2 runs, last 13:10 to 14:00. Stuck since 14:00",
    );

    await rerender({
      runs: [{ start: at(13, 10) }],
      waits: [
        { start: at(13, 50) },
        { start: at(11), end: at(12), kind: "error" as const },
      ],
    });
    expect(name()).toBe("Index: 1 run, since 13:10. Waiting since 13:50");

    await rerender({ runs: [], waits: [{ start: at(11), end: at(12) }] });
    expect(name()).toBe("Index: No runs. Waiting 11:00 to 12:00");
  });

  it("draws a stuck wait over a later one", () => {
    const { container } = render(RunStrip, {
      ...props,
      waits: [
        { start: at(12), kind: "error" as const },
        { start: at(13), kind: "info" as const },
      ],
      now: at(15),
    });
    const waits = [...container.querySelectorAll(".bx--viz-run-strip__wait")];
    expect(
      waits.map((wait) =>
        wait.classList.contains("bx--viz-run-strip__wait--error"),
      ),
    ).toEqual([false, true]);
    expect(name()).toBe(
      "Index: No runs. Stuck since 12:00. Waiting since 13:00",
    );
  });

  it("names in other words", () => {
    render(RunStrip, {
      ...props,
      runs: [{ start: at(9), end: at(10) }, { start: at(13) }],
      waits: [{ start: at(14), kind: "info" as const }],
      translations: {
        runs: (count: number) => `${count} Läufe`,
        last: "zuletzt",
        since: "seit",
        waiting: "Wartet",
      },
    });
    expect(name()).toBe(
      "Index: 2 Läufe, zuletzt seit 13:00. Wartet seit 14:00",
    );
  });

  it("is decorative without a label", () => {
    const { container } = render(RunStrip, { ...props, label: "" });
    expect(container.querySelector(".bx--viz-run-strip")).toHaveAttribute(
      "aria-hidden",
      "true",
    );
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
  });
});
