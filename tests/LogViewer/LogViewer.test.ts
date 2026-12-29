import { render, screen } from "@testing-library/svelte";
import LogViewer from "carbon-components-svelte/LogViewer/LogViewer.svelte";
import type { ComponentProps } from "svelte";

type Props = ComponentProps<LogViewer>;

const setup = (props: Partial<Props>) => {
  render(LogViewer, { props: { followEnd: false, ...props } });
  return screen.getByRole("log");
};

const texts = (log: HTMLElement) =>
  [...log.querySelectorAll(".bx--log-viewer__row")].map((row) =>
    row.textContent?.trim().replaceAll(/\s+/g, " "),
  );

const TIME = "2026-12-03T10:47:11.204+01:00";

describe("LogViewer", () => {
  it("shows the time, level, source and text of a line", () => {
    const log = setup({
      items: [
        { time: TIME, level: "warn", source: "api", text: "slow" },
        { time: Date.parse(TIME), level: "error", source: "db", text: "gone" },
      ],
    });
    expect(texts(log)).toEqual([
      "09:47:11.204 Warn api slow",
      "09:47:11.204 Error db gone",
    ]);
  });

  it.each([
    ["Asia/Kolkata", "15:17:11.204 a"],
    ["Mars/Olympus", "09:47:11.204 a"],
  ])("shows the times in %s, or in UTC when it's unknown", (timeZone, text) => {
    const items = [{ time: TIME, text: "a" }];
    expect(texts(setup({ items, timeZone }))).toEqual([text]);
  });

  it("leaves out what a line doesn't have", () => {
    const log = setup({
      items: [
        { text: "plain" },
        { time: "yesterday", text: "bad time" },
        { level: "notice", text: "unknown level" },
        { level: "info", text: "known" },
      ],
      levelText: (level) => (level === "info" ? "INF" : level),
    });
    expect(texts(log)).toEqual([
      "plain",
      "bad time",
      "unknown level",
      "INF known",
    ]);
  });

  it("is a named log that the keyboard can scroll and that isn't read out", () => {
    const log = setup({ labelText: "Build output" });
    expect(log).toHaveAccessibleName("Build output");
    expect(log).toHaveAttribute("tabindex", "0");
    expect(log).toHaveAttribute("aria-live", "off");
    expect(screen.getByText("No lines")).toBeInTheDocument();
  });
});
