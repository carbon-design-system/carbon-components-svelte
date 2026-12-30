import { fireEvent, render, screen } from "@testing-library/svelte";
import { user } from "../../utils/user";
import DivergingBarChart from "./DivergingBarChart.test.svelte";

const row = (name: string) =>
  screen.getByRole("row", { name: new RegExp(`^${name} `) });
const parts = (name: string) =>
  Array.from(
    row(name).querySelectorAll<HTMLElement>(".bx--viz-diverging__part"),
  );
const gray = (name: string) =>
  parts(name).map((part) =>
    part.classList.contains("bx--viz-diverging__part--context"),
  );

describe("DivergingBarChart", () => {
  it("is a table with the sum of each side, without the middle", () => {
    render(DivergingBarChart, { options: { sides: ["Against", "For"] } });

    expect(screen.getByRole("table", { name: "Survey" })).toBeInTheDocument();
    expect(
      screen.getByRole("columnheader", { name: "Against" }),
    ).toBeInTheDocument();
    expect(
      Array.from(row("On time").querySelectorAll("td")).map((cell) =>
        cell.textContent?.replace(/\s+/g, " ").trim(),
      ),
    ).toEqual([
      "15%",
      "No 5% Rather no 10% Neutral 20% Rather yes 40% Yes 25%",
      "65%",
    ]);
  });

  it("leaves out the sums when each side has one part", () => {
    render(DivergingBarChart, {
      data: [
        { question: "Night", answer: "Against", count: 38 },
        { question: "Night", answer: "For", count: 12 },
      ],
      options: { order: undefined, middle: undefined, mode: "amount" },
    });

    expect(row("Night").querySelectorAll("td")).toHaveLength(1);
    expect(
      parts("Night").map((part) =>
        part.textContent?.replace(/\s+/g, " ").trim(),
      ),
    ).toEqual(["Against 38", "For 12"]);
  });

  it("grays the other bars, or the other parts", async () => {
    const { rerender } = render(DivergingBarChart, {
      options: { highlight: ["Clear"] },
    });
    expect(gray("Clear")).toEqual([false, false, false, false, false]);
    expect(gray("On time")).toEqual([true, true, true, true, true]);

    await rerender({ options: { highlight: ["Yes"] } });
    expect(gray("Clear")).toEqual([true, true, true, true, false]);
  });

  it("names the part under the pointer, which may be too narrow for its number", async () => {
    render(DivergingBarChart);
    const tooltip = () => document.querySelector(".bx--viz-chart-tooltip");

    await fireEvent.mouseEnter(parts("On time")[0]);
    await vi.waitFor(() => expect(tooltip()).toHaveTextContent("On time"));
    expect(tooltip()).toHaveTextContent(/No\s*5%/);

    await fireEvent.mouseLeave(parts("On time")[0]);
    expect(tooltip()).not.toBeInTheDocument();
  });

  it("copies the amounts behind the shares", async () => {
    const writeText = vi
      .spyOn(navigator.clipboard, "writeText")
      .mockResolvedValue();
    render(DivergingBarChart, { options: { toolbar: { copy: true } } });

    await user.click(screen.getByRole("button", { name: "Copy data" }));
    expect(writeText).toHaveBeenCalledWith(
      "Question\tNo\tRather no\tNeutral\tRather yes\tYes\r\nOn time\t5\t10\t20\t40\t25\r\nClear\t10\t40\t20\t20\t10\r\n",
    );
    expect(
      screen.queryByRole("button", { name: "Show as table" }),
    ).not.toBeInTheDocument();
  });
});
