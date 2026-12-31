import { fireEvent, render, screen, within } from "@testing-library/svelte";
import { tick } from "svelte";
import { user } from "../utils/user";
import TabsFiles from "./TabsFiles.test.svelte";
import TabsListFooter from "./TabsListFooter.test.svelte";
import { mockScrollMetrics } from "./helpers";

const tab = (id: string) =>
  screen.getAllByRole("tab").find((node) => node.id === id) as HTMLElement;

const middleClick = (node: HTMLElement) =>
  fireEvent(
    node,
    new MouseEvent("auxclick", { button: 1, bubbles: true, cancelable: true }),
  );

describe("Tabs for open files", () => {
  const tabsProps = {
    dismissible: true,
    secondaryLabelPosition: "end",
  } as const;

  it("puts the folder, the problems and the state in the tab's name", async () => {
    render(TabsFiles, { props: { tabsProps } });
    await tick();

    expect(tab("ci")).toHaveAccessibleName("ci.yml , pinned");
    expect(tab("check")).toHaveAccessibleName(
      "check.ts src 2 problems , not saved",
    );
    expect(tab("check-test")).toHaveAccessibleName("check.ts tests");
  });

  it("dismisses with the middle button", async () => {
    const onDismiss = vi.fn();
    render(TabsFiles, { props: { tabsProps, onDismiss } });
    await tick();

    await middleClick(tab("check-test"));

    expect(onDismiss.mock.calls).toEqual([["check-test"]]);
  });

  it("keeps a pinned tab", async () => {
    const onDismiss = vi.fn();
    render(TabsFiles, { props: { tabsProps, onDismiss } });
    await tick();

    expect(
      within(tab("ci").parentElement as HTMLElement).queryByRole("button", {
        hidden: true,
      }),
    ).not.toBeInTheDocument();
    await middleClick(tab("ci"));
    tab("ci").focus();
    await user.keyboard("{Delete}");

    expect(onDismiss).not.toHaveBeenCalled();
  });

  it("leaves the middle button to a link, and to tabs that can't be dismissed", async () => {
    const onDismiss = vi.fn();
    const files = [
      { id: "link", name: "Link", href: "/link" },
      { id: "off", name: "Off", disabled: true },
    ];
    const { rerender } = render(TabsFiles, {
      props: { tabsProps, files, onDismiss },
    });
    await tick();

    // `fireEvent` returns `false` when the default action is prevented.
    expect(await middleClick(tab("link"))).toBe(true);
    await middleClick(tab("off"));
    await rerender({ tabsProps: {}, files: [{ id: "plain", name: "Plain" }] });
    await tick();
    await middleClick(tab("plain"));

    expect(onDismiss).not.toHaveBeenCalled();
  });

  it("ignores the states in vertical tabs", async () => {
    render(TabsFiles, { props: { vertical: true } });
    await tick();

    expect(tab("ci")).toHaveAccessibleName("ci.yml");
  });

  describe('overflow="list"', () => {
    const listTabs = { ...tabsProps, overflow: "list" } as const;

    async function overflow(scrollWidth = 300) {
      const nav = screen.getByRole("tablist");
      mockScrollMetrics(nav, { scrollWidth, clientWidth: 100, scrollLeft: 0 });
      await fireEvent.scroll(nav);
    }

    it("shows the list only when the tabs overflow", async () => {
      const { container } = render(TabsFiles, {
        props: { tabsProps: listTabs },
      });
      expect(screen.queryByRole("combobox")).not.toBeInTheDocument();

      await overflow();

      expect(
        await screen.findByRole("combobox", { name: "All tabs" }),
      ).toHaveTextContent("3");
      expect(
        container.querySelector(".bx--tab--overflow-nav-button"),
      ).not.toBeInTheDocument();

      await overflow(100);
      expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
    });

    it("finds a tab by its folder and selects it", async () => {
      render(TabsFiles, { props: { tabsProps: listTabs } });
      await overflow();

      await user.click(await screen.findByRole("combobox"));
      await user.keyboard("check test");

      const [option, ...rest] = screen.getAllByRole("option");
      expect(rest).toEqual([]);
      expect(option).toHaveAccessibleName("check.ts tests");
      await user.click(option);

      expect(tab("check-test")).toHaveAttribute("aria-selected", "true");
    });

    it("follows the state of a tab", async () => {
      const files = [
        { id: "a", name: "a.ts" },
        { id: "b", name: "b.ts" },
      ];
      const { rerender } = render(TabsFiles, {
        props: { tabsProps: listTabs, files },
      });
      await overflow();
      await user.click(await screen.findByRole("combobox"));
      expect(screen.getByRole("option", { name: "a.ts" })).toBeInTheDocument();

      await rerender({ files: [{ ...files[0], unsaved: true }, files[1]] });

      expect(
        await screen.findByRole("option", { name: /^a\.ts\s?, not saved$/ }),
      ).toBeInTheDocument();
    });

    it("shows in the list that a pinned tab isn't saved", async () => {
      const files = [
        { id: "a", name: "a.ts", pinned: true, unsaved: true },
        { id: "b", name: "b.ts" },
      ];
      render(TabsFiles, { props: { tabsProps: listTabs, files } });
      await overflow();
      await user.click(await screen.findByRole("combobox"));

      const [option] = screen.getAllByRole("option");
      expect(
        option.querySelector(".bx--tabs__unsaved-dot"),
      ).toBeInTheDocument();
      expect(option.querySelector("svg")).toBeInTheDocument();
    });

    it.each([
      [undefined, "bx--list-box--sm"],
      ["lg", "bx--list-box--lg"],
    ] as const)(
      "has the size of the tabs, or %s from `listProps`",
      async (size, name) => {
        render(TabsFiles, {
          props: {
            tabsProps: {
              ...listTabs,
              size: "sm",
              listProps: size && { size },
            },
          },
        });
        await overflow();

        const field = await screen.findByRole("combobox");
        expect(field.closest(".bx--list-box")).toHaveClass(name);
      },
    );

    it("has no footer without `listFooter`", async () => {
      render(TabsFiles, { props: { tabsProps: listTabs } });
      await overflow();
      await user.click(await screen.findByRole("combobox"));

      expect(
        document.querySelector(".bx--list-box__menu-footer"),
      ).not.toBeInTheDocument();
    });

    it("closes from `listFooter`, and returns focus to its button", async () => {
      render(TabsListFooter, { props: { keep: ["b", "c"] } });
      await overflow();
      const field = await screen.findByRole("combobox");
      await user.click(field);

      await user.click(screen.getByRole("button", { name: "Close others" }));

      expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
      expect(field).toHaveTextContent("2");
      expect(field).toHaveFocus();
    });

    it("moves focus to the selected tab when the list goes away", async () => {
      render(TabsListFooter);
      await overflow();
      await user.click(await screen.findByRole("combobox"));
      await user.click(screen.getByRole("button", { name: "Close others" }));

      await overflow(100);

      expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
      expect(tab("b")).toHaveFocus();
    });

    it("passes `listProps` to the list", async () => {
      render(TabsFiles, {
        props: {
          tabsProps: { ...listTabs, listProps: { labelText: "Alle Tabs" } },
        },
      });
      await overflow();

      expect(
        await screen.findByRole("combobox", { name: "Alle Tabs" }),
      ).toBeInTheDocument();
    });
  });
});
