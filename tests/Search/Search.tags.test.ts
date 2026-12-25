import { render, screen } from "@testing-library/svelte";
import { user } from "../utils/user";
import Search from "./Search.tags.test.svelte";

const field = () => screen.getByRole("searchbox");
const remove = (name: string) => screen.getByRole("button", { name });

describe("Search with tags", () => {
  it("shows the values, and names each filter for screen readers", () => {
    render(Search);
    expect(
      [...document.querySelectorAll(".bx--tag__label [aria-hidden]")].map(
        (value) => value.textContent,
      ),
    ).toEqual(["Held", "from 50"]);
    expect(remove("Remove filter Status: Held")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Clear all" })).toBeNull();
  });

  it("moves the focus to the next tag, then to the field", async () => {
    render(Search);
    await user.click(remove("Remove filter Status: Held"));
    expect(remove("Remove filter Amount: from 50")).toHaveFocus();
    await user.keyboard("{Enter}");
    expect(field()).toHaveFocus();
  });

  it("focuses the field from the room around the tags", async () => {
    render(Search);
    await user.click(screen.getByRole("group", { name: "Active filters" }));
    expect(field()).toHaveFocus();
  });

  it.each([{ fluid: true }, { expandable: true, expanded: true }])(
    "leaves the tags out with %o",
    (props) => {
      render(Search, { props: { props } });
      expect(field()).toBeInTheDocument();
      expect(screen.queryByRole("group")).toBeNull();
    },
  );
});
