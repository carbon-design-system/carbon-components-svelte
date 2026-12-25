import { render, screen } from "@testing-library/svelte";
import { user } from "../utils/user";
import TextChange from "./TextChange.test.svelte";

const headings = () =>
  screen.getAllByRole("heading").map((heading) => heading.textContent);

describe("TextChange", () => {
  it("shows the new text alone, and the whole text before on request", async () => {
    render(TextChange);
    expect(headings()).toEqual(["The batch starts at 04:00."]);
    expect(screen.queryByText("Now")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Before" }));
    expect(headings()).toEqual([
      "The batch starts at 02:00.",
      "The batch starts at 04:00.",
    ]);
    expect(screen.getByText("Now")).toBeInTheDocument();
    expect(screen.getByText("02:00").tagName).toBe("DEL");
    expect(screen.getByText("04:00").tagName).toBe("INS");
  });

  it("compares again when the text changes", async () => {
    const { rerender } = render(TextChange);
    await rerender({ after: "The report starts at 02:00." });
    expect(screen.getByText("report").tagName).toBe("INS");
    expect(headings()).toEqual(["The report starts at 02:00."]);
  });
});
