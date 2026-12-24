import { render, screen } from "@testing-library/svelte";
import { type ComponentProps, tick } from "svelte";
import {
  advance,
  setupUser,
  useTransitionClock,
} from "../utils/transition-clock";
import ShellBanner from "./ShellBanner.test.svelte";
import ShellBannerItems from "./ShellBannerItems.test.svelte";

const OFFSET = "--ccs-shell-offset";
const offset = () => document.documentElement.style.getPropertyValue(OFFSET);
const user = setupUser();

/** Longer than the announcer's wait and the held banner's release. */
const SETTLE = 300;

describe("ShellBanner", () => {
  useTransitionClock();

  afterEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it("renders a named region that is not a live region by default", () => {
    render(ShellBanner, { props: { title: "Staging" } });

    const banner = screen.getByRole("region", { name: "Site announcement" });
    expect(banner).toBe(screen.getByTestId("banner"));
    expect(banner).not.toHaveAttribute("role");
    expect(screen.queryByRole("status")).toBeNull();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("sends its text to the shared announcer when it opens with `announce`", async () => {
    render(ShellBanner, {
      props: { announce: true, kind: "warning", title: "You are offline" },
    });

    const region = () => document.querySelector("[data-announcer]");
    await advance(SETTLE);
    expect(region()?.textContent).toContain("Warning: You are offline");
    expect(screen.getByTestId("banner")).not.toHaveAttribute("role");
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("says nothing without `announce`", async () => {
    render(ShellBanner, { props: { title: "Maintenance tonight" } });

    await advance(SETTLE);
    expect(
      document.querySelector("[data-announcer]")?.textContent ?? "",
    ).not.toContain("Maintenance tonight");
  });

  it("describes its action by the title", () => {
    render(ShellBanner, { props: { title: "Viewing as Jane" } });

    expect(
      screen.getByRole("button", { name: "Exit" }),
    ).toHaveAccessibleDescription("Viewing as Jane");
  });

  describe("dismissing", () => {
    it("has no close button unless dismissible", () => {
      render(ShellBanner);

      expect(
        screen.queryByRole("button", { name: "Dismiss banner" }),
      ).toBeNull();
    });

    it("closes, and binds open", async () => {
      render(ShellBanner, { props: { dismissible: true } });

      screen.getByRole("button", { name: "Dismiss banner" }).focus();
      await user.keyboard("{Enter}");

      expect(screen.queryByTestId("banner")).toBeNull();
      expect(screen.getByTestId("open")).toHaveTextContent("false");
    });

    it("holds its space under the pointer until the pointer leaves", async () => {
      render(ShellBanner, {
        props: { placement: "above-header", dismissible: true },
      });
      await tick();

      await user.click(screen.getByRole("button", { name: "Dismiss banner" }));

      // `open` is false at once; the empty banner keeps the offset.
      expect(screen.getByTestId("open")).toHaveTextContent("false");
      const banner = screen.getByTestId("banner");
      expect(banner).toHaveAttribute("aria-hidden", "true");
      expect(banner).toHaveClass("bx--shell-banner--held");
      expect(offset()).not.toBe("");

      await user.unhover(banner);
      await advance(SETTLE);

      expect(screen.queryByTestId("banner")).toBeNull();
      expect(offset()).toBe("");
    });

    it("keeps the banner open when a close listener cancels", async () => {
      const onclose = vi.fn((event: CustomEvent) => event.preventDefault());
      render(ShellBanner, {
        props: { dismissible: true, dismissId: "notice", onclose },
      });

      await user.click(screen.getByRole("button", { name: "Dismiss banner" }));

      expect(onclose).toHaveBeenCalledTimes(1);
      expect(onclose.mock.calls[0][0].detail).toEqual({ dismissId: "notice" });
      expect(screen.getByTestId("banner")).toBeInTheDocument();
      expect(localStorage.getItem("ccs-shell-banner:notice")).not.toBe("true");
    });

    it("returns focus to where it came from", async () => {
      render(ShellBanner, { props: { dismissible: true } });
      const before = screen.getByRole("button", { name: "Before" });
      before.focus();

      await user.tab();
      await user.tab();
      await user.keyboard("{Enter}");
      await tick();

      expect(screen.queryByTestId("banner")).toBeNull();
      expect(before).toHaveFocus();
    });
  });

  describe("dismissId", () => {
    const props = { dismissible: true, dismissId: "release-2" };

    it("stays dismissed on the next visit", async () => {
      const first = render(ShellBanner, { props });
      await user.click(screen.getByRole("button", { name: "Dismiss banner" }));
      expect(localStorage.getItem("ccs-shell-banner:release-2")).toBe("true");
      first.unmount();

      render(ShellBanner, { props });
      await tick();

      expect(screen.queryByTestId("banner")).toBeNull();
      expect(screen.getByTestId("open")).toHaveTextContent("false");
    });

    it("shows a banner with another id", async () => {
      localStorage.setItem("ccs-shell-banner:release-1", "true");

      render(ShellBanner, { props });
      await tick();

      expect(screen.getByTestId("banner")).toBeInTheDocument();
    });
  });

  describe("items", () => {
    const items: NonNullable<ComponentProps<ShellBannerItems>["items"]> = [
      { kind: "info", title: "New reports", dismissId: "reports" },
      { kind: "warning", title: "Read-only on Saturday" },
      { kind: "error", title: "Frankfurt is slow", subtitle: "We work on it." },
      { kind: "warning-alt", title: "Certificates end soon" },
    ];
    const titles = () =>
      [...document.querySelectorAll(".bx--shell-banner__title")].map((title) =>
        title.textContent?.trim(),
      );
    const close = (title: string) =>
      screen
        .getAllByRole("button", { name: "Dismiss banner" })
        .find((button) => {
          const id = button.getAttribute("aria-describedby");
          return id && document.getElementById(id)?.textContent === title;
        }) as HTMLElement;

    it("shows the worst, and the others in order behind a button", async () => {
      render(ShellBannerItems, { props: { items } });
      expect(titles()).toEqual(["Frankfurt is slow"]);

      await user.click(screen.getByRole("button", { name: "3 more" }));
      expect(titles()).toEqual([
        "Frankfurt is slow",
        "Read-only on Saturday",
        "Certificates end soon",
        "New reports",
      ]);

      const less = screen.getByRole("button", { name: "Show one" });
      expect(less).toHaveAttribute("aria-expanded", "true");
      await user.click(less);
      expect(titles()).toEqual(["Frankfurt is slow"]);
    });

    it("gives the actions slot its item", () => {
      render(ShellBannerItems, { props: { items } });

      const action = screen.getByRole("button", {
        name: "About Frankfurt is slow",
      });
      expect(action).toHaveAccessibleDescription("Frankfurt is slow");
    });

    it("closes one with the keyboard and moves focus to the next", async () => {
      const onclose = vi.fn();
      render(ShellBannerItems, { props: { items, onclose } });
      await user.click(screen.getByRole("button", { name: "3 more" }));

      close("Read-only on Saturday").focus();
      await user.keyboard("{Enter}");
      await tick();

      expect(titles()).not.toContain("Read-only on Saturday");
      expect(close("Certificates end soon")).toHaveFocus();
      expect(onclose.mock.calls[0][0].detail.item).toBe(items[1]);
    });

    it("closes one banner for a double click", async () => {
      render(ShellBannerItems, { props: { items } });

      await user.dblClick(close("Frankfurt is slow"));
      expect(titles()).toEqual(["Read-only on Saturday"]);
    });

    it("returns focus to where it came from after the last one", async () => {
      render(ShellBannerItems, { props: { items: items.slice(1, 3) } });
      const before = screen.getByRole("button", { name: "Before" });
      before.focus();
      await user.tab();
      await user.tab();
      await user.tab();
      expect(close("Frankfurt is slow")).toHaveFocus();

      await user.keyboard("{Enter}");
      await tick();
      expect(close("Read-only on Saturday")).toHaveFocus();
      await user.keyboard("{Enter}");
      await tick();

      expect(screen.queryByTestId("banner")).toBeNull();
      expect(before).toHaveFocus();
    });

    it("remembers a closed item by its dismissId", async () => {
      const first = render(ShellBannerItems, { props: { items } });
      await user.click(screen.getByRole("button", { name: "3 more" }));
      await user.click(close("New reports"));
      await user.click(close("Certificates end soon"));
      expect(localStorage.getItem("ccs-shell-banner:reports")).toBe("true");
      first.unmount();

      render(ShellBannerItems, { props: { items } });
      await tick();
      await user.click(screen.getByRole("button", { name: "2 more" }));
      expect(titles()).toEqual([
        "Frankfurt is slow",
        "Read-only on Saturday",
        "Certificates end soon",
      ]);
    });

    it("announces only the item that is new", async () => {
      const { rerender } = render(ShellBannerItems, {
        props: { items: items.slice(0, 2), announce: true },
      });
      await advance(SETTLE);

      await rerender({ items: items.slice(0, 3) });
      await advance(SETTLE);
      const text = document.querySelector("[data-announcer]")?.textContent;
      expect(text).toContain("Error: Frankfurt is slow We work on it.");
      expect(text).not.toContain("Read-only on Saturday");
    });
  });

  describe("--ccs-shell-offset", () => {
    beforeEach(() => {
      vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({
        height: 40,
      } as DOMRect);
    });

    it("is the height of an above-header banner", async () => {
      render(ShellBanner, { props: { placement: "above-header" } });
      await tick();

      expect(offset()).toBe("40px");
    });

    it("is removed when the banner closes", async () => {
      render(ShellBanner, {
        props: { placement: "above-header", dismissible: true },
      });
      await tick();
      expect(offset()).toBe("40px");

      screen.getByRole("button", { name: "Dismiss banner" }).focus();
      await user.keyboard("{Enter}");

      expect(offset()).toBe("");
    });

    it("is removed when the banner unmounts", async () => {
      const { unmount } = render(ShellBanner, {
        props: { placement: "above-header" },
      });
      await tick();

      unmount();

      expect(offset()).toBe("");
    });

    it("is not set by a content banner", async () => {
      render(ShellBanner, { props: { placement: "content" } });
      await tick();

      expect(offset()).toBe("");
    });
  });

  it("shows only the title of a thin banner", () => {
    render(ShellBanner, {
      props: { thin: true, title: "Staging", subtitle: "Ignored" },
    });

    const banner = screen.getByTestId("banner");
    expect(banner).toHaveClass("bx--shell-banner--thin");
    expect(banner).toHaveTextContent("Staging");
    // The kind shows as its icon too, not only as the strip's color.
    expect(
      banner.querySelector(".bx--inline-notification__icon title"),
    ).toHaveTextContent("Information");
    expect(screen.queryByText("Ignored")).toBeNull();
    expect(screen.queryByTestId("extra")).toBeNull();
    expect(screen.queryByRole("button", { name: "Exit" })).toBeNull();
  });
});
