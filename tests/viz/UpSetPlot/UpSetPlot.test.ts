import { render, screen } from "@testing-library/svelte";
import { user } from "../../utils/user";
import { showTable } from "../table-view";
import UpSetPlot from "./UpSetPlot.test.svelte";

const rows = () =>
  Array.from(
    screen.getByRole("table", { name: "Late" }).querySelectorAll("tr"),
  ).map((row) =>
    Array.from(row.children)
      .filter((cell) => cell.getAttribute("aria-hidden") !== "true")
      .map((cell) => cell.textContent?.replace(/\s+/g, " ").trim()),
  );
const button = (name: string) => screen.getByRole("button", { name });

describe("UpSetPlot", () => {
  it("is a table that names each combination", () => {
    render(UpSetPlot);

    expect(rows()).toEqual([
      ["Combination", "Customs 6", "Weather 3", "Packed late 1", "Size"],
      ["Customs only", "Yes", "No", "No", "3"],
      ["Customs and Weather", "Yes", "Yes", "No", "2"],
      ["Customs, Weather, and Packed late", "Yes", "Yes", "Yes", "1"],
    ]);
  });

  it("lists the others in one row, and writes percents", () => {
    render(UpSetPlot, {
      options: { top: 1, valueType: "percent", totals: false },
    });

    expect(rows().slice(1)).toEqual([
      ["Customs only", "Yes", "No", "No", "50%"],
      ["2 others", "50%"],
    ]);
  });

  it("writes the same percent for equal sizes", () => {
    render(UpSetPlot, {
      options: {
        data: ["ab", "ab", "a", "b", "c", "bc"].map((ids) => ({
          why: ids.split(""),
        })),
        sets: [{ id: "a" }, { id: "b" }, { id: "c" }],
        valueType: "percent",
      },
    });

    expect(
      rows()
        .slice(1)
        .map((row) => row.at(-1)),
    ).toEqual(["33%", "17%", "17%", "17%", "17%"]);
  });

  it("selects a row once, with the pointer or a key, and again to clear it", async () => {
    const onselect = vi.fn();
    render(UpSetPlot, { options: { selectable: true }, onselect });

    await user.click(screen.getByRole("cell", { name: "2" }));
    expect(onselect).toHaveBeenCalledTimes(1);
    expect(onselect.mock.lastCall?.[0]).toMatchObject({
      key: "customs+weather",
      ids: ["customs", "weather"],
      size: 2,
      rows: [{ why: ["customs", "weather"] }, { why: ["weather", "customs"] }],
    });
    expect(screen.getByTestId("selected")).toHaveTextContent("customs+weather");
    expect(button("Customs and Weather")).toHaveAttribute(
      "aria-pressed",
      "true",
    );

    button("Customs and Weather").focus();
    await user.keyboard("{Enter}");
    expect(onselect).toHaveBeenCalledTimes(2);
    expect(screen.getByTestId("selected").textContent).toBe("");
    await user.keyboard(" ");
    expect(onselect).toHaveBeenCalledTimes(3);
  });

  it("is one tab stop, on the selected row", async () => {
    const onhover = vi.fn();
    render(UpSetPlot, {
      options: { selectable: true },
      selected: "customs+weather",
      onhover,
    });

    await user.tab();
    expect(button("Customs and Weather")).toHaveFocus();
    await user.keyboard("{ArrowUp}");
    expect(button("Customs only")).toHaveFocus();
    expect(onhover.mock.lastCall?.[0]).toMatchObject({ key: "customs" });
    await user.tab();
    expect(document.body).toHaveFocus();
    expect(onhover).toHaveBeenLastCalledWith(null);
  });

  it("copies the sets of each combination", async () => {
    const writeText = vi
      .spyOn(navigator.clipboard, "writeText")
      .mockResolvedValue();
    render(UpSetPlot, { options: { toolbar: { copy: true }, top: 2 } });

    await user.click(button("Copy data"));
    expect(writeText).toHaveBeenCalledWith(
      "Combination\tCustoms\tWeather\tPacked late\tSize\r\nCustoms only\t1\t0\t0\t3\r\nCustoms and Weather\t1\t1\t0\t2\r\n",
    );
  });

  it("says in a table which sets a combination has", async () => {
    render(UpSetPlot, { options: { toolbar: true, top: 2 } });

    expect(await showTable()).toEqual([
      ["Combination", "Customs", "Weather", "Packed late", "Size"],
      ["Customs only", "Yes", "No", "No", "3"],
      ["Customs and Weather", "Yes", "Yes", "No", "2"],
    ]);
  });
});
