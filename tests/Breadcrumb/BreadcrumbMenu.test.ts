import { render, screen } from "@testing-library/svelte";
import { user } from "../utils/user";
import BreadcrumbMenu from "./BreadcrumbMenu.test.svelte";

const files = ["batch.go", "pool.go"].map((text) => ({ id: text, text }));

describe("BreadcrumbItem menu", () => {
  it("lists the neighbors as links and marks the item itself", async () => {
    render(BreadcrumbMenu);
    expect(screen.getByRole("link", { name: "services" })).toHaveAttribute(
      "href",
      "#/services",
    );

    await user.click(screen.getByRole("button", { name: "Beside services" }));
    const items = screen.getAllByRole("menuitem");
    expect(items.map((item) => item.getAttribute("href"))).toEqual([
      "#/docs",
      "#/platform",
      "#/services",
    ]);
    expect(items.map((item) => item.getAttribute("aria-current"))).toEqual([
      null,
      null,
      "page",
    ]);
    expect(items[2]).toHaveFocus();
  });

  it("opens with Arrow Down and gives the focus back on Escape", async () => {
    render(BreadcrumbMenu);
    const button = screen.getByRole("button", { name: "Beside services" });
    button.focus();
    await user.keyboard("{ArrowDown}");
    expect(screen.getByRole("menu", { name: "Beside services" })).toBeVisible();

    await user.keyboard("{Escape}");
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    expect(button).toHaveFocus();
  });

  it("names the arrow after a text that changes", async () => {
    const { rerender } = render(BreadcrumbMenu, {
      props: { menuText: (text: string) => `Neben ${text}` },
    });
    await rerender({ text: "platform" });
    expect(
      await screen.findByRole("button", { name: "Neben platform" }),
    ).toBeInTheDocument();
  });

  it("has the text as the button without a link", async () => {
    const onselect = vi.fn();
    render(BreadcrumbMenu, {
      props: {
        href: "",
        menu: files,
        selectedId: "pool.go",
        text: "pool.go",
        onselect: (event: CustomEvent) => onselect(event.detail),
      },
    });
    const button = screen.getByRole("button", { name: "pool.go" });
    expect(button).toHaveAttribute("aria-current", "page");

    await user.click(button);
    await user.click(screen.getByRole("menuitem", { name: "batch.go" }));
    expect(onselect.mock.calls).toEqual([
      [{ selectedId: "batch.go", selectedItem: files[0] }],
    ]);
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
  });

  it("leaves the link to the app when select is prevented", async () => {
    render(BreadcrumbMenu, {
      props: { onselect: (event: CustomEvent) => event.preventDefault() },
    });
    await user.click(screen.getByRole("button", { name: "Beside services" }));
    const docs = screen.getByRole("menuitem", { name: "docs" });

    const event = new MouseEvent("click", { bubbles: true, cancelable: true });
    docs.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
  });

  it("has no button for an empty menu", () => {
    render(BreadcrumbMenu, { props: { menu: [] } });
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});
