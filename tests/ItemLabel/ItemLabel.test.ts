import { fireEvent, render, screen } from "@testing-library/svelte";
import ItemLabelComponent from "carbon-components-svelte/ItemLabel/ItemLabel.svelte";
import { user } from "../utils/user";
import ItemLabelSlots from "./ItemLabel.test.svelte";
import ItemLabelLink from "./ItemLabelLink.test.svelte";

/** Makes an element's text wider than its box; jsdom has no layout. */
function overflow(element: HTMLElement) {
  Object.defineProperty(element, "offsetWidth", { value: 100 });
  Object.defineProperty(element, "scrollWidth", { value: 200 });
}

describe("ItemLabel", () => {
  it("renders both lines, with no link unless it has an href", () => {
    render(ItemLabelComponent, {
      props: { titleText: "Ada Lovelace", subtitleText: "ada@example.com" },
    });

    expect(screen.getByText("Ada Lovelace")).toBeVisible();
    expect(screen.getByText("ada@example.com")).toBeVisible();
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });

  it("links only the title and forwards its click", async () => {
    const click = vi.fn((event: MouseEvent) => event.preventDefault());
    render(ItemLabelLink, { props: { onClick: click } });

    const link = screen.getByRole("link", { name: "Ada Lovelace" });
    expect(link).toHaveAttribute("href", "/people/ada");

    await user.click(screen.getByText("ada@example.com"));
    expect(click).not.toHaveBeenCalled();
    await user.click(link);
    expect(click).toHaveBeenCalledTimes(1);
  });

  it("replaces the text with slots", () => {
    render(ItemLabelSlots);

    const label = screen.getByTestId("slots");
    expect(label).toHaveTextContent(/^Quarterly report Edited today Draft$/);
    expect(label.firstElementChild).toContainElement(
      screen.getByTestId("start"),
    );
  });

  it.each([
    ["text", undefined],
    ["a link", "/people/ada"],
  ])(
    "shows a cut off title that is %s in a native tooltip",
    async (_, href) => {
      render(ItemLabelComponent, {
        props: { titleText: "Ada Lovelace", truncate: true, href },
      });

      const text = screen.getByText("Ada Lovelace");
      const title = text.closest<HTMLElement>(".bx--item-label__title");
      if (!title) throw new Error("missing title");
      await fireEvent.pointerEnter(title);
      expect(title).not.toHaveAttribute("title");

      overflow(text);
      await fireEvent.pointerEnter(title);
      expect(title).toHaveAttribute("title", "Ada Lovelace");
    },
  );
});
