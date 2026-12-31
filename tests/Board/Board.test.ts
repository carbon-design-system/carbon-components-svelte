import { render, screen, waitFor, within } from "@testing-library/svelte";
import { user } from "../utils/user";
import Board from "./Board.test.svelte";

const BANKS = [
  { id: "vercors", name: "Banque du Vercors", column: "tests" },
  { id: "ebro", name: "Caja del Ebro", column: "tests" },
  { id: "mosel", name: "Moselbank", column: "rehearse" },
];

const cards = (column: string) =>
  within(screen.getByRole("region", { name: column }))
    .queryAllByRole("listitem")
    .map((card) => card.textContent?.trim());
const handle = (name: string) =>
  screen.getByRole("button", { name: `Move ${name}` });
const pick = async (name: string, item: string | RegExp) => {
  await user.click(handle(name));
  await user.click(await screen.findByRole("menuitem", { name: item }));
};
const said = (text: string) =>
  waitFor(() => expect(screen.getByRole("status")).toHaveTextContent(text));

describe("Board", () => {
  test("moves a card to the end of another column", async () => {
    const onMove = vi.fn();
    render(Board, { onMove });

    await pick("Banque du Vercors", "Move to Rehearsal");

    expect(cards("Tests")).toEqual(["Caja del Ebro"]);
    expect(cards("Rehearsal")).toEqual(["Moselbank", "Banque du Vercors"]);
    expect(onMove).toHaveBeenCalledTimes(1);
    expect(onMove.mock.calls[0][0]).toMatchObject({
      id: "vercors",
      from: "tests",
      to: "rehearse",
      index: 1,
    });
    await waitFor(() => expect(handle("Banque du Vercors")).toHaveFocus());
    await said("Banque du Vercors moved to Rehearsal, 2 of 2");
  });

  test("moves a card up and down in its column", async () => {
    render(Board);

    await user.click(handle("Banque du Vercors"));
    expect(
      await screen.findByRole("menuitem", { name: "Move up" }),
    ).toHaveAttribute("aria-disabled", "true");
    await user.click(screen.getByRole("menuitem", { name: "Move down" }));
    expect(cards("Tests")).toEqual(["Caja del Ebro", "Banque du Vercors"]);
    await waitFor(() => expect(handle("Banque du Vercors")).toHaveFocus());

    await pick("Banque du Vercors", "Move up");
    expect(cards("Tests")).toEqual(["Banque du Vercors", "Caja del Ebro"]);
  });

  test("a column that is full, or that the page refuses, says why", async () => {
    const onMove = vi.fn();
    render(Board, {
      onMove,
      canMove: (_, column) => column.id !== "live" || "One stage at a time",
    });

    await user.click(handle("Moselbank"));
    const full = await screen.findByRole("menuitem", { name: /Tests.*Full/ });
    const refused = screen.getByRole("menuitem", {
      name: /Open.*One stage at a time/,
    });
    expect(full).toHaveAttribute("aria-disabled", "true");
    expect(refused).toHaveAttribute("aria-disabled", "true");
    await user.click(full);
    await user.click(refused);
    expect(onMove).not.toHaveBeenCalled();
    expect(cards("Rehearsal")).toEqual(["Moselbank"]);
  });

  test("`canMove` that returns false has a reason too", async () => {
    render(Board, { canMove: () => false });
    await user.click(handle("Moselbank"));
    expect(
      await screen.findByRole("menuitem", { name: /Open.*Not possible/ }),
    ).toBeInTheDocument();
  });

  test("shows the new place while a move is saved", async () => {
    const { promise, resolve } = Promise.withResolvers<void>();
    const onMove = vi.fn();
    render(Board, { onMove, save: () => promise });

    await pick("Moselbank", "Move to Open");
    expect(cards("Open")).toEqual(["Moselbank"]);
    const card = handle("Moselbank").closest("li");
    expect(card).toHaveAttribute("aria-busy", "true");
    await waitFor(() => expect(handle("Moselbank")).toHaveFocus());

    // One move at a time: another could be refused once this one is saved.
    await user.click(handle("Caja del Ebro"));
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();

    resolve();
    await waitFor(() => expect(card).not.toHaveAttribute("aria-busy"));
    expect(cards("Open")).toEqual(["Moselbank"]);
    await said("Moselbank moved to Open, 1 of 1");
    // The reader has gone on meanwhile.
    expect(handle("Caja del Ebro")).toHaveFocus();
  });

  test("puts a card back when the move isn't saved", async () => {
    const { promise, reject } = Promise.withResolvers<void>();
    render(Board, { save: () => promise });

    await pick("Moselbank", "Move to Open");
    expect(cards("Open")).toEqual(["Moselbank"]);

    reject(new Error("503"));
    await waitFor(() => expect(cards("Rehearsal")).toEqual(["Moselbank"]));
    expect(cards("Open")).toEqual([]);
    await waitFor(() => expect(handle("Moselbank")).toHaveFocus());
    await said("Moselbank couldn't be moved");
    expect(handle("Moselbank")).not.toHaveAttribute("aria-disabled");
  });

  test("shows what the page changes while a move is saved", async () => {
    const { promise, resolve } = Promise.withResolvers<void>();
    const { rerender } = render(Board, { items: BANKS, save: () => promise });
    await pick("Moselbank", "Move to Open");

    const added = { id: "alpen", name: "Alpenkredit", column: "rehearse" };
    await rerender({ items: [...BANKS, added] });
    expect(cards("Rehearsal")).toEqual(["Alpenkredit"]);
    expect(cards("Open")).toEqual(["Moselbank"]);
    resolve();
  });

  test("closes the menu of a card that is gone", async () => {
    const { rerender } = render(Board, { items: BANKS });
    await user.click(handle("Moselbank"));
    expect(await screen.findByRole("menu")).toBeInTheDocument();

    await rerender({ items: BANKS.slice(0, 2) });
    await waitFor(() =>
      expect(screen.queryByRole("menu")).not.toBeInTheDocument(),
    );
  });

  test("draws free places only for a small limit and a card height", () => {
    const places = () => document.querySelectorAll("li[aria-hidden]").length;
    const { unmount } = render(Board, { cardHeight: "5rem" });
    expect(places()).toBe(1);
    unmount();

    render(Board, { columns: [{ id: "tests", title: "Tests", limit: 7 }] });
    expect(places()).toBe(0);
    expect(screen.getByText("2 of 7")).toBeInTheDocument();
  });
});
