import { fireEvent, render, screen, waitFor } from "@testing-library/svelte";
import type { ComponentProps } from "svelte";
import { user } from "../utils/user";
import TabsReorder from "./TabsReorder.test.svelte";

const tab = (id: string) =>
  screen.getAllByRole("tab").find((node) => node.id === id) as HTMLElement;
const order = () =>
  screen
    .getAllByRole("tab")
    .map((node) => node.id)
    .join("");
const item = (name: string) => screen.getByRole("menuitem", { name });
const statuses = () =>
  screen.getAllByRole("status").map((node) => node.textContent);

// The first import compiles it, which can take longer than `waitFor` waits.
beforeAll(async () => {
  await import("carbon-components-svelte/Tabs/TabsReorder.svelte");
});

async function openMenu(id: string) {
  await waitFor(async () => {
    await fireEvent.contextMenu(tab(id));
    expect(screen.getByRole("menu")).toBeInTheDocument();
  });
}

async function mount(props: Partial<ComponentProps<TabsReorder>> = {}) {
  const onMove = vi.fn();
  const { component } = render(TabsReorder, { props: { onMove, ...props } });
  // The part that moves tabs loads after they show.
  await openMenu("c");
  await user.keyboard("{Escape}");
  tab("c").focus();
  return { component, onMove };
}

describe("Tabs reorderable", () => {
  it("moves a tab from its menu, among those that aren't pinned", async () => {
    const { onMove } = await mount();
    await openMenu("c");
    expect(screen.getByRole("menu")).toHaveAccessibleName("Move c.go");
    expect(item("Move left")).toHaveAttribute("aria-disabled", "true");
    expect(item("Move to start")).toHaveAttribute("aria-disabled", "true");

    await user.click(item("Move to end"));
    await waitFor(() => expect(order()).toBe("abdec"));
    expect(onMove.mock.calls).toEqual([
      [{ id: "c", index: 4, ids: ["a", "b", "d", "e", "c"] }],
    ]);
    await waitFor(() => expect(tab("c")).toHaveFocus());
    expect(tab("c")).toHaveAttribute("aria-selected", "true");
    await waitFor(() => expect(statuses()).toContain("c.go, 5 of 5"));
  });

  it("keeps the last pinned tab before the others", async () => {
    await mount();
    await openMenu("b");
    expect(item("Move right")).toHaveAttribute("aria-disabled", "true");
    expect(item("Move to end")).toHaveAttribute("aria-disabled", "true");
    await user.click(item("Move left"));
    await waitFor(() => expect(order()).toBe("bacde"));
  });

  it.each([
    ["ltr", "abdce", "abdec"],
    ["rtl", "abcde", "abdec"],
  ])("keys follow the screen (%s)", async (dir, right, end) => {
    document.documentElement.dir = dir;
    try {
      await mount();
      await user.keyboard("{Control>}{Shift>}{ArrowRight}{/Shift}{/Control}");
      await waitFor(() => expect(order()).toBe(right));
      await user.keyboard("{Meta>}{Shift>}{End}{/Shift}{/Meta}");
      await waitFor(() => expect(order()).toBe(end));
      await waitFor(() => expect(tab("c")).toHaveFocus());
    } finally {
      document.documentElement.dir = "";
    }
  });

  it("says nothing until the page has moved the tab", async () => {
    const { component, onMove } = await mount({ isSlow: true });
    await user.keyboard("{Control>}{Shift>}{End}{/Shift}{/Control}");
    expect(onMove).toHaveBeenCalledTimes(1);
    expect(order()).toBe("abcde");
    const elsewhere = screen.getByRole("button", { name: "Elsewhere" });
    elsewhere.focus();
    await new Promise((resolve) => setTimeout(resolve, 200));
    expect(statuses().join("")).toBe("");

    component.reorder(["a", "b", "d", "e", "c"]);
    await waitFor(() => expect(statuses()).toContain("c.go, 5 of 5"));
    expect(elsewhere).toHaveFocus();
  });

  it("leaves a link its own menu, and a disabled tab its place", async () => {
    await mount({
      files: [
        { id: "c" },
        { id: "link", href: "/link" },
        { id: "off", disabled: true },
      ],
    });
    expect(tab("link")).not.toHaveAttribute("aria-haspopup");
    // `true` is the browser's own menu.
    expect(await fireEvent.contextMenu(tab("link"))).toBe(true);
    expect(await fireEvent.contextMenu(tab("off"))).toBe(true);
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    tab("link").focus();
    await user.keyboard("{Control>}{Shift>}{Home}{/Shift}{/Control}");
    await waitFor(() => expect(order()).toBe("linkcoff"));
  });

  it("takes other texts", async () => {
    await mount({
      tabsProps: {
        translateWithId: (id, params) => `${id} ${params?.position ?? ""}`,
      },
    });
    await openMenu("c");
    await user.click(item("moveRight"));
    await waitFor(() => expect(statuses()).toContain("tabMoved 4"));
  });

  it("does nothing to links of a navigation", async () => {
    render(TabsReorder, { props: { tabsProps: { navigation: true } } });
    await new Promise((resolve) => setTimeout(resolve, 50));
    const link = screen.getByRole("link", { name: "c.go" });
    expect(await fireEvent.contextMenu(link)).toBe(true);
    expect(link).not.toHaveAttribute("aria-haspopup");
  });
});
