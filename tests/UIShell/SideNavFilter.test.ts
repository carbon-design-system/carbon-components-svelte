import { fireEvent, render, screen, waitFor } from "@testing-library/svelte";
import { user } from "../utils/user";
import { setViewportWidth } from "../utils/viewport";
import SideNavFilter from "./SideNavFilter.test.svelte";

const field = () => screen.getByRole("searchbox", { name: "Find a page" });
const found = () =>
  screen
    .queryAllByRole("link")
    .map((link) => (link.textContent ?? "").trim().replace(/\s+/g, " "));

describe("SideNavFilter", () => {
  // Beside the page, where choosing a page leaves the nav open.
  beforeEach(() => setViewportWidth(1200));

  it("shows the pages that match as one list, each with its menus", async () => {
    render(SideNavFilter);
    await user.type(field(), "BACK");
    expect(found()).toEqual(["BackupsData / Databases"]);
    expect(screen.queryByRole("button", { name: "Data" })).toBeNull();

    await user.clear(field());
    expect(screen.getByRole("button", { name: "Data" })).toBeVisible();
  });

  it("finds the pages of a menu by its name, and slotted text", async () => {
    render(SideNavFilter);
    await user.type(field(), "data");
    expect(found()).toEqual(["VolumesData", "BackupsData / Databases"]);
    await user.clear(field());
    await user.type(field(), "new");
    expect(found()).toEqual(["Overview new"]);
  });

  it("marks the current page", async () => {
    render(SideNavFilter, { value: "ima" });
    expect(await screen.findByRole("link", { name: /Images/ })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });

  it("offers a similar name, or says that there is none", async () => {
    render(SideNavFilter);
    await user.type(field(), "bakcups");
    expect(found()).toEqual(["BackupsData / Databases"]);
    expect(
      screen.getByText('No match for "bakcups". Similar:'),
    ).toBeInTheDocument();
    await user.clear(field());
    await user.type(field(), "zzzz");
    expect(found()).toEqual([]);
    expect(screen.getByText("No pages")).toBeInTheDocument();
  });

  it("opens a page through the nav's own link", async () => {
    const onOpen = vi.fn();
    render(SideNavFilter, { onOpen });
    await user.type(field(), "back");
    const link = screen.getByRole("link");
    link.focus();
    await user.click(link);

    expect(onOpen).toHaveBeenCalledTimes(1);
    expect(onOpen.mock.calls[0][0].currentTarget).not.toBe(link);
    expect(field()).toHaveValue("");
    await waitFor(() =>
      expect(screen.getByRole("link", { name: "Backups" })).toHaveFocus(),
    );
    for (const name of ["Data", "Databases"]) {
      expect(screen.getByRole("button", { name })).toHaveAttribute(
        "aria-expanded",
        "true",
      );
    }
  });

  it("leaves a click for a new tab to the browser", async () => {
    const onOpen = vi.fn();
    render(SideNavFilter, { onOpen });
    await user.type(field(), "back");
    const link = screen.getByRole("link");
    expect(await fireEvent.click(link, { metaKey: true })).toBe(true);
    expect(onOpen).not.toHaveBeenCalled();
    expect(field()).toHaveValue("back");
  });

  it("goes through the list with the arrow keys, and Enter opens the first", async () => {
    const onOpen = vi.fn();
    render(SideNavFilter, { onOpen });
    await user.type(field(), "data{ArrowDown}");
    const [first, second] = screen.getAllByRole("link");
    expect(first).toHaveFocus();
    await user.keyboard("{ArrowDown}{ArrowDown}");
    expect(second).toHaveFocus();
    await user.keyboard("{ArrowUp}{ArrowUp}");
    expect(field()).toHaveFocus();

    await user.clear(field());
    await user.type(field(), "back{Enter}");
    expect(onOpen).toHaveBeenCalledTimes(1);
    expect(field()).toHaveValue("");
    expect(field()).toHaveFocus();
  });

  it("clears with Escape from the list, and keeps the nav open", async () => {
    render(SideNavFilter);
    await user.type(field(), "data{ArrowDown}{Escape}");
    expect(field()).toHaveFocus();
    expect(field()).toHaveValue("");
    expect(screen.getByRole("navigation")).toHaveAttribute(
      "aria-hidden",
      "false",
    );
  });

  it("follows a page that is added while it shows the list", async () => {
    const { rerender } = render(SideNavFilter, { value: "back" });
    await waitFor(() => expect(found()).toHaveLength(1));
    await rerender({ extra: true });
    await waitFor(() =>
      expect(found()).toEqual(["BackupsData / Databases", "Backup plansData"]),
    );
  });
});
