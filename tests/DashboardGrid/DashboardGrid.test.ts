import { render, screen, waitFor } from "@testing-library/svelte";
import { user } from "../utils/user";
import DashboardGrid from "./DashboardGrid.test.svelte";

const names = () =>
  screen
    .queryAllByRole("heading", { hidden: true })
    .map((title) => title.textContent);
const handle = (name: string) =>
  screen.getByRole("button", { name: `Change ${name}` });
const pick = async (name: string, role: string, item: string) => {
  await user.click(handle(name));
  await user.click(await screen.findByRole(role, { name: item }));
};
const status = () => screen.getByRole("status");

describe("DashboardGrid", () => {
  let columns: HTMLStyleElement;
  beforeEach(() => {
    columns = document.createElement("style");
    columns.textContent =
      ".bx--dashboard-grid__list { grid-template-columns: 1px 1px 1px 1px; }";
    document.head.append(columns);
  });
  afterEach(() => columns.remove());

  test("moves a tile one place with the menu", async () => {
    const onChange = vi.fn();
    render(DashboardGrid, { onChange });

    await user.click(handle("Payments"));
    expect(
      await screen.findByRole("menuitem", { name: "Move earlier" }),
    ).toHaveAttribute("aria-disabled", "true");
    await user.click(screen.getByRole("menuitem", { name: "Move later" }));

    expect(names()).toEqual(["Value", "Payments", "Flow"]);
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange.mock.calls[0][0]).toMatchObject({
      id: "all",
      action: "move",
    });
    await waitFor(() => expect(handle("Payments")).toHaveFocus());
    await waitFor(() =>
      expect(status()).toHaveTextContent("Payments moved, 2 of 3"),
    );
  });

  test("sets a width, but not the one it has", async () => {
    const onChange = vi.fn();
    render(DashboardGrid, { onChange });

    await user.click(handle("Flow"));
    const own = await screen.findByRole("menuitemradio", {
      name: "Three quarters",
    });
    expect(own).toHaveAttribute("aria-checked", "true");
    await user.click(own);
    expect(onChange).not.toHaveBeenCalled();

    await pick("Flow", "menuitemradio", "Half");
    expect(onChange.mock.calls[0][0]).toEqual({
      id: "flow",
      action: "width",
      tiles: [
        { id: "all", name: "Payments", width: 1 },
        { id: "value", name: "Value", width: 1 },
        { id: "flow", name: "Flow", width: 2 },
      ],
    });
    await waitFor(() => expect(handle("Flow")).toHaveFocus());
    await waitFor(() => expect(status()).toHaveTextContent("Flow, half"));
  });

  test("focuses the tile that takes the place of a removed one", async () => {
    render(DashboardGrid);

    await pick("Value", "menuitem", "Remove");
    expect(names()).toEqual(["Payments", "Flow"]);
    await waitFor(() => expect(handle("Flow")).toHaveFocus());
    await waitFor(() => expect(status()).toHaveTextContent("Value removed"));

    await pick("Flow", "menuitem", "Remove");
    await waitFor(() => expect(handle("Payments")).toHaveFocus());
  });

  test("says nothing when the page leaves a tile where it was", async () => {
    render(DashboardGrid, { accepts: false });
    await pick("Payments", "menuitem", "Move later");
    await waitFor(() => expect(handle("Payments")).toHaveFocus());
    expect(names()).toEqual(["Payments", "Value", "Flow"]);
    expect(screen.queryByText("Payments moved, 1 of 3")).toBeNull();
  });

  test("closes the menu when editing ends", async () => {
    const { rerender } = render(DashboardGrid);
    await user.click(handle("Value"));
    expect(await screen.findByRole("menu")).toBeInTheDocument();

    await rerender({ editing: false });
    await waitFor(() =>
      expect(screen.queryByRole("menu")).not.toBeInTheDocument(),
    );
    expect(screen.queryByRole("button", { name: "Change Value" })).toBeNull();
    expect(screen.getAllByRole("button", { name: "Open" })).toHaveLength(3);
  });

  test("`focusTile` focuses the handle of a tile", async () => {
    render(DashboardGrid);
    await user.click(screen.getByRole("button", { name: "Find" }));
    await waitFor(() => expect(handle("Flow")).toHaveFocus());
  });
});
