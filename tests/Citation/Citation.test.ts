import { render, screen } from "@testing-library/svelte";
import { user } from "../utils/user";
import Citation from "./Citation.test.svelte";

const number = (source: number) =>
  screen.getByRole("button", { name: `Source ${source}, runbook` });
const sentence = () => screen.getByText("A pod may use 8 GiB.");
const marked = "bx--citation__text--marked";

describe("Citation", () => {
  it("opens one source at a time and marks the sentence while one is open", async () => {
    render(Citation);
    expect(sentence()).not.toHaveClass(marked);

    await user.click(number(2));
    expect(
      screen.getByRole("dialog", { name: "Source 2, runbook" }),
    ).toHaveTextContent("Text of 2");
    expect(sentence()).toHaveClass(marked);
    expect(screen.getByTestId("active")).toHaveTextContent("2");

    await user.click(number(3));
    expect(screen.getByRole("dialog")).toHaveTextContent("Text of 3");
    expect(sentence()).toHaveClass(marked);
    expect(screen.getByTestId("active")).toHaveTextContent("3");

    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(sentence()).not.toHaveClass(marked);
    expect(screen.getByTestId("active")).toHaveTextContent("none");
  });

  it("is marked by a list of sources, without a card", async () => {
    const { rerender } = render(Citation, { props: { active: 3 } });
    expect(sentence()).toHaveClass(marked);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    await rerender({ active: 1 });
    expect(sentence()).not.toHaveClass(marked);
  });

  it("shows a source that is named twice once", () => {
    render(Citation, { props: { sources: [2, 2, 3] } });
    expect(screen.getAllByRole("button")).toHaveLength(2);
  });
});
