import { screen } from "@testing-library/svelte";
import { user } from "../../utils/user";
import { caseRows, field, renderCase } from "./cases";

function menu() {
  return screen.getByRole("listbox");
}

function row() {
  return document.querySelector(".bx--list-box__menu-status");
}

describe.each(caseRows)("%s loading", (_, c) => {
  it("renders a loading row after the options and marks the menu busy", async () => {
    renderCase(c, { loading: true });

    await user.click(field());

    expect(menu()).toHaveAttribute("aria-busy", "true");
    expect(row()).toHaveAttribute("aria-hidden", "true");
    expect(menu().lastElementChild).toBe(row());
    expect(await screen.findByText("Loading...")).toBeInTheDocument();
  });

  it("uses `loadingText` and drops the row once loading ends", async () => {
    const { rerenderField } = renderCase(
      c,
      { loading: true, loadingText: "Fetching" },
      { open: true },
    );
    expect(await screen.findByText("Fetching")).toBeInTheDocument();

    await rerenderField({ loading: false });

    expect(menu()).not.toHaveAttribute("aria-busy");
    expect(row()).toBeNull();
  });

  it("hides the empty state while loading", async () => {
    const { rerenderField } = renderCase(c, { items: [], loading: true });

    await user.click(field());
    expect(await screen.findByText("Loading...")).toBeInTheDocument();
    expect(screen.queryByText(/^No (options|results)$/)).toBeNull();

    await rerenderField({ items: [], loading: false });
    expect(row()).toHaveTextContent(/^No (options|results)$/);
  });

  it("keeps the options selectable while loading", async () => {
    renderCase(c, { loading: true });

    await user.click(field());
    await user.click(screen.getByRole("option", { name: "Email" }));
    if (c.selectCloses) await user.click(field());

    expect(screen.getByRole("option", { name: "Email" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
  });

  describe("loadingDelay", () => {
    beforeEach(() => {
      vi.useFakeTimers();
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    const setup = async () => {
      const result = renderCase(c, { loadingDelay: 300 }, { open: true });
      const setLoading = (loading: boolean) =>
        result.rerenderField({ loadingDelay: 300, loading });
      await setLoading(true);
      return setLoading;
    };

    it("shows the loading row after the delay and holds it for the minimum", async () => {
      const setLoading = await setup();

      expect(menu()).toHaveAttribute("aria-busy", "true");
      expect(row()).toBeNull();

      await vi.advanceTimersByTimeAsync(300);
      expect(row()).toHaveTextContent("Loading...");

      await vi.advanceTimersByTimeAsync(100);
      await setLoading(false);
      expect(menu()).not.toHaveAttribute("aria-busy");
      expect(row()).not.toBeNull();

      // Shown at 300 ms, so the 500 ms minimum ends at 800 ms.
      await vi.advanceTimersByTimeAsync(399);
      expect(row()).not.toBeNull();
      await vi.advanceTimersByTimeAsync(1);
      expect(row()).toBeNull();
    });

    it("never shows the row for loading that ends within the delay", async () => {
      const setLoading = await setup();

      await vi.advanceTimersByTimeAsync(150);
      await setLoading(false);
      await vi.advanceTimersByTimeAsync(1000);

      expect(row()).toBeNull();
    });
  });
});
