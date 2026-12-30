import { render, screen } from "@testing-library/svelte";
import { user } from "../../utils/user";
import WordCloudChart from "./WordCloudChart.test.svelte";

const slider = () => screen.getByRole("slider", { name: "Reviews" });
const said = () => slider().getAttribute("aria-valuetext");
const drawn = () =>
  Array.from(document.querySelectorAll(".bx--viz-cloud__word"))
    .map((word) => word.textContent)
    .filter(Boolean);
const cells = () =>
  Array.from(screen.getByRole("table").querySelectorAll("tr")).map((row) =>
    Array.from(row.children).map((cell) => cell.textContent?.trim()),
  );

describe("WordCloudChart", () => {
  it("goes through the words, the largest first", async () => {
    const onhover = vi.fn();
    render(WordCloudChart, { onhover });
    expect(said()).toBe("3 words.");
    expect(slider()).toHaveAccessibleDescription(
      "3 words. Largest: on time 12, late 9, fast 4.",
    );

    slider().focus();
    await user.keyboard("{ArrowRight}");
    expect(said()).toBe("on time: 12, Good");
    expect(onhover.mock.lastCall?.[0]).toMatchObject({
      text: "on time",
      value: 12,
      group: "Good",
      rows: [{ word: "on time" }],
    });
    await user.keyboard("{End}");
    expect(said()).toBe("fast: 4, Good");
    await user.tab({ shift: true });
    expect(onhover).toHaveBeenLastCalledWith(null);
  });

  it("selects a word with Enter when `selectable`", async () => {
    const onselect = vi.fn();
    const { rerender } = render(WordCloudChart, { onselect });
    slider().focus();
    await user.keyboard("{ArrowRight}{Enter}");
    expect(onselect).not.toHaveBeenCalled();

    await rerender({ options: { selectable: true } });
    await user.keyboard("{Enter}");
    expect(onselect).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId("selected")).toHaveTextContent("on time");
    expect(said()).toBe("on time: 12, Good, selected");
    await user.keyboard("{Enter}");
    expect(screen.getByTestId("selected").textContent).toBe("");
  });

  it("says how many words it left out, and lists them in the table", async () => {
    const { rerender } = render(WordCloudChart, { options: { maxWords: 2 } });
    expect(drawn()).toEqual(["on time", "late"]);
    expect(slider()).toHaveAccessibleDescription(/ 1 word not shown\.$/);
    const note = () => document.querySelector(".bx--viz-chart__note");
    expect(note()).toHaveTextContent("1 word not shown");

    await rerender({ options: { maxWords: 2, view: "table" } });
    expect(note()).toBeNull();
    expect(cells()).toEqual([
      ["Word", "Group", "Value"],
      ["on time", "Good", "12"],
      ["late", "Bad", "9"],
      ["fast", "Good", "4"],
    ]);
  });

  it("leaves the words of a hidden group out of the cloud and the table", async () => {
    render(WordCloudChart);
    await user.click(screen.getByRole("button", { name: /Good/ }));
    expect(drawn()).toEqual(["late"]);
    expect(said()).toBe("1 word.");
  });

  it("has no legend and no groups without `group`", () => {
    render(WordCloudChart, { options: { group: undefined, view: "table" } });
    expect(screen.queryByRole("button")).toBeNull();
    expect(cells()[0]).toEqual(["Word", "Value"]);
  });
});
