import { render, screen } from "@testing-library/svelte";
import { user } from "../../utils/user";
import SmallMultiples from "./SmallMultiples.test.svelte";

const chart = (name: string) => screen.getByRole("slider", { name });

describe("SmallMultiples", () => {
  it("draws a chart for each facet, in the order of the rows", () => {
    render(SmallMultiples);

    expect(
      screen
        .getAllByRole("slider")
        .map((node) => node.getAttribute("aria-label")),
    ).toEqual(["Dublin", "Paris"]);
    expect(screen.getByText("Load").closest("figure")).toContainElement(
      chart("Paris"),
    );
  });

  it.each([
    [{}, { x: [0, 3], y: [0, 100] }],
    [{ zero: false }, { x: [0, 3], y: [30, 100] }],
    [{ sharedX: false }, { x: undefined, y: [0, 100] }],
    [{ sharedY: false }, { x: [0, 3], y: undefined }],
  ])("with %j, the charts share %j", (options, domains) => {
    const ondomains = vi.fn();
    render(SmallMultiples, { options, ondomains });

    expect(ondomains).toHaveBeenLastCalledWith(domains);
  });

  it("shares no x domain between categories that read as numbers", () => {
    const ondomains = vi.fn();
    const data = ["2024", "2025"].map((day) => ({
      region: "Dublin",
      day,
      load: 40,
    }));
    render(SmallMultiples, { data, ondomains });

    expect(ondomains).toHaveBeenLastCalledWith({ x: undefined, y: [0, 40] });
  });

  it("moves the cursor in all charts, and only the focused one speaks", async () => {
    render(SmallMultiples);

    chart("Dublin").focus();
    await user.keyboard("{Home}");
    expect(screen.getByTestId("Dublin")).toHaveTextContent("32");
    expect(screen.getByTestId("Paris")).toHaveTextContent("61");
    expect(screen.getByTestId("Paris").closest("[aria-live]")).toBeNull();
  });

  it("tells the actions where the cursor is, and keeps it out of the name", async () => {
    render(SmallMultiples);
    expect(screen.getByTestId("at")).toHaveTextContent("null");

    chart("Paris").focus();
    await user.keyboard("{End}");
    expect(screen.getByTestId("at")).toHaveTextContent("3");
    expect(document.querySelector("figcaption")).toHaveTextContent(/^Load$/);

    await user.keyboard("{Escape}");
    expect(screen.getByTestId("at")).toHaveTextContent("null");
  });

  it("keeps the cursor in one chart without syncHover", async () => {
    render(SmallMultiples, { options: { syncHover: false } });

    chart("Dublin").focus();
    await user.keyboard("{Home}");
    expect(screen.getByTestId("Paris")).toHaveTextContent("96");
  });
});

describe("ChartReadout", () => {
  it("has the latest value, and a dash where the cursor finds none", async () => {
    render(SmallMultiples);

    expect(screen.getByTestId("Paris")).toHaveTextContent("96");
    chart("Paris").focus();
    await user.keyboard("{End}");
    expect(screen.getByTestId("Paris")).toHaveTextContent("–");
    await user.keyboard("{Escape}");
    expect(screen.getByTestId("Paris")).toHaveTextContent("96");
  });

  it("writes the value as the chart does", () => {
    render(SmallMultiples, {
      chart: { yFormat: (value: number) => `${value}%` },
    });

    expect(screen.getByTestId("Paris")).toHaveTextContent("96%");
  });

  it("is away while the chart loads", () => {
    render(SmallMultiples, { chart: { loading: true } });

    expect(screen.queryByTestId("Paris")).toBeNull();
  });
});
