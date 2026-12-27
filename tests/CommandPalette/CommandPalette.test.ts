import { render, screen, waitFor, within } from "@testing-library/svelte";
import { user } from "../utils/user";
import CommandPalette from "./CommandPalette.test.svelte";

const pages = [
  "Instances",
  "Images",
  "SSH keys",
  "Databases",
  "Buckets",
  "Backups",
  "Invoices",
].map((text) => ({ id: text, text }));

const commands = [
  { id: "create", text: "Create an instance" },
  {
    id: "restart",
    text: "Restart an instance",
    step: {
      label: "Restart",
      placeholder: "Name of an instance",
      items: ["worker-1", "worker-2"].map((text) => ({ id: text, text })),
    },
  },
  { id: "theme", text: "Use the dark theme", keywords: "night" },
];

const groups = [
  { id: "pages", label: "Pages", items: pages },
  { id: "commands", label: "Commands", items: commands, prefix: ">" },
];

const field = () => screen.getByRole("combobox");
const options = () =>
  screen
    .queryAllByRole("option")
    .map((option) => option.textContent?.trim().replace(/\s+/g, " "));
const active = () =>
  screen.getByRole("option", { selected: true }).textContent?.trim();

describe("CommandPalette", () => {
  it("lists the recent items, then the start of each group", () => {
    render(CommandPalette, { groups, recent: [pages[6], commands[2]] });

    const recent = screen.getByRole("group", { name: "Recent" });
    expect(within(recent).getAllByRole("option")).toHaveLength(2);
    expect(options()).toEqual([
      "Invoices",
      "Use the dark theme",
      "Instances",
      "Images",
      "SSH keys",
      "Databases",
      "Buckets",
      "All 7 pages",
      "Create an instance",
      "Restart an instance…",
    ]);
  });

  it("finds items by their name and their keywords", async () => {
    render(CommandPalette, { groups });

    await user.type(field(), "inst");
    expect(options()).toEqual([
      "Instances",
      "Create an instance",
      "Restart an instance…",
    ]);

    await user.clear(field());
    await user.type(field(), "night");
    expect(options()).toEqual(["Use the dark theme"]);
  });

  it("lists one whole group after its prefix", async () => {
    render(CommandPalette, { groups });

    await user.type(field(), ">");
    expect(options()).toHaveLength(3);

    await user.type(field(), "dark");
    expect(options()).toEqual(["Use the dark theme"]);
  });

  it("offers similar names only when no group has a match", async () => {
    render(CommandPalette, { groups });

    await user.type(field(), "instnaces");
    expect(
      screen.getByText('No match for "instnaces". Similar:'),
    ).toBeInTheDocument();
    expect(options()).toContain("Instances");

    await user.clear(field());
    await user.type(field(), "zzzz");
    expect(options()).toEqual([]);
    expect(screen.getByText('Nothing found for "zzzz".')).toBeInTheDocument();
    expect(field()).toHaveAttribute("aria-expanded", "false");
  });

  it("moves with the arrow keys and runs with Enter", async () => {
    const onSelect = vi.fn();
    render(CommandPalette, { groups, onSelect });

    await user.type(field(), "inst");
    expect(active()).toBe("Instances");
    await user.keyboard("{ArrowUp}");
    expect(active()).toBe("Instances");
    await user.keyboard("{ArrowDown}");
    expect(active()).toBe("Create an instance");
    expect(field()).toHaveAttribute(
      "aria-activedescendant",
      screen.getByRole("option", { selected: true }).id,
    );

    await user.keyboard("{Enter}");
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(onSelect.mock.calls[0][0].detail).toEqual({
      item: commands[0],
      step: undefined,
      group: "commands",
      query: "inst",
    });
    await waitFor(() => expect(screen.queryByRole("option")).toBeNull());
    expect(field()).toHaveValue("");
  });

  it("stays open when the page prevents select", async () => {
    render(CommandPalette, {
      groups,
      onSelect: (event) => event.preventDefault(),
    });

    await user.click(screen.getByRole("option", { name: "Instances" }));
    expect(options()).toContain("Instances");
  });

  it("asks for the step of a command", async () => {
    const onSelect = vi.fn();
    render(CommandPalette, { groups, onSelect });

    await user.type(field(), "restart{Enter}");
    expect(field()).toHaveAccessibleName("Name of an instance");
    expect(field()).toHaveFocus();
    expect(options()).toEqual(["worker-1", "worker-2"]);

    await user.type(field(), "2{Enter}");
    expect(onSelect.mock.calls[0][0].detail).toEqual({
      item: commands[1],
      step: { id: "worker-2", text: "worker-2" },
      group: "commands",
      query: "2",
    });
  });

  it("goes back from a step to what was typed", async () => {
    const onClose = vi.fn();
    render(CommandPalette, { groups, onClose });

    await user.type(field(), "inst{ArrowDown}{ArrowDown}{Enter}");
    await user.keyboard("{Backspace}");
    expect(field()).toHaveValue("inst");
    expect(active()).toBe("Restart an instance…");

    await user.keyboard("{Enter}{Escape}");
    expect(field()).toHaveValue("inst");
    expect(onClose).not.toHaveBeenCalled();

    await user.keyboard("{Escape}");
    expect(onClose.mock.calls[0][0].detail).toEqual({ trigger: "escape-key" });
  });

  it("keeps the choices of an open step up to date", async () => {
    const { rerender } = render(CommandPalette, { groups });
    await user.type(field(), "restart{Enter}");

    const items = [{ id: "worker-3", text: "worker-3" }];
    await rerender({
      groups: [
        groups[0],
        {
          ...groups[1],
          items: [{ ...commands[1], step: { ...commands[1].step, items } }],
        },
      ],
    });
    expect(options()).toEqual(["worker-3"]);
  });

  it("keeps Ctrl on the click of a link that Enter makes", async () => {
    const onSelect = vi.fn();
    render(CommandPalette, {
      onSelect,
      groups: [
        {
          id: "pages",
          label: "Pages",
          items: [{ id: "keys", text: "SSH keys", href: "#keys" }],
        },
      ],
    });
    const clicks: boolean[] = [];
    screen.getByRole("option").addEventListener("click", (event) => {
      clicks.push(event.ctrlKey);
      event.preventDefault();
    });

    await user.keyboard("{Control>}{Enter}{/Control}");
    expect(clicks).toEqual([true]);
    expect(onSelect).not.toHaveBeenCalled();
  });

  it("leads to all results of a group", async () => {
    const onViewAll = vi.fn();
    render(CommandPalette, { groups, onViewAll });

    await user.type(field(), "s");
    await user.click(screen.getByRole("option", { name: "All 7 pages" }));
    expect(onViewAll.mock.calls[0][0].detail).toEqual({
      group: "pages",
      query: "s",
    });
  });

  it("opens and closes with its shortcut", async () => {
    render(CommandPalette, { open: false, groups, shortcut: "ctrl+k" });
    const dialog = screen.getByRole("dialog", { hidden: true });
    const opener = screen.getByRole("button", { name: "Opener" });
    opener.focus();

    await user.keyboard("{Control>}k{/Control}");
    await waitFor(() => expect(field()).toHaveFocus());

    await user.keyboard("{Control>}k{/Control}");
    await waitFor(() => expect(opener).toHaveFocus());
    expect(dialog.closest("[inert]")).not.toBeNull();
  });

  describe("load", () => {
    const resource = (text: string) => ({ id: `r-${text}`, text });

    it("keeps the place of the rows, and stops an older search", async () => {
      const calls: {
        query: string;
        signal: AbortSignal;
        resolve: (value: ReturnType<typeof resource>[]) => void;
      }[] = [];
      render(CommandPalette, {
        groups: [
          groups[0],
          {
            id: "resources",
            label: "Resources",
            load: (query: string, { signal }: { signal: AbortSignal }) =>
              new Promise<ReturnType<typeof resource>[]>((resolve) => {
                calls.push({ query, signal, resolve });
              }),
          },
          groups[1],
        ],
      });
      expect(calls).toHaveLength(0);

      await user.type(field(), "inst");
      const waiting = screen.getByRole("group", { name: "Resources" });
      expect(waiting.querySelectorAll(".bx--skeleton__text")).toHaveLength(3);
      // The commands are below, so they wait too.
      expect(options()).toEqual(["Instances"]);

      await waitFor(() => expect(calls).toHaveLength(1));
      expect(calls[0].query).toBe("inst");
      await user.type(field(), "a");
      await waitFor(() => expect(calls).toHaveLength(2));
      expect(calls[0].signal.aborted).toBe(true);

      calls[1].resolve([resource("install-01")]);
      await waitFor(() =>
        expect(options()).toEqual([
          "Instances",
          "install-01",
          "Create an instance",
          "Restart an instance…",
        ]),
      );
    });

    it("doesn't run a row of an older search on Enter", async () => {
      const onSelect = vi.fn();
      const load = vi
        .fn()
        .mockResolvedValueOnce([resource("prod-us")])
        .mockResolvedValueOnce([resource("prod-eu")]);
      render(CommandPalette, {
        onSelect,
        groups: [{ id: "resources", label: "Resources", load }],
      });

      await user.type(field(), "prod");
      await waitFor(() => expect(options()).toEqual(["prod-us"]));
      await user.type(field(), "-eu{Enter}");
      expect(onSelect).not.toHaveBeenCalled();
      await waitFor(() => expect(options()).toEqual(["prod-eu"]));
    });

    it("says that a search failed, and tries again", async () => {
      const load = vi
        .fn()
        .mockRejectedValueOnce(new Error("offline"))
        .mockResolvedValue({ items: [resource("worker-1")], total: 12 });
      render(CommandPalette, {
        groups: [{ id: "resources", label: "Resources", load }],
      });

      await user.type(field(), "worker");
      const retry = await screen.findByRole("option", {
        name: "Resources couldn't be searched. Try again",
      });
      await user.click(retry);
      await waitFor(() =>
        expect(options()).toEqual(["worker-1", "All 12 resources"]),
      );
    });
  });
});
