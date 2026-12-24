import { fireEvent, render, screen, waitFor } from "@testing-library/svelte";
import { createAsyncSource } from "carbon-components-svelte/utils/async-source.js";
import { flushMacrotask } from "../utils/flush-macrotask";
import { resetForm } from "../utils/reset-form";
import { user } from "../utils/user";
import PeoplePicker from "./PeoplePicker.test.svelte";

const ada = {
  id: 1,
  name: "Ada Lovelace",
  email: "ada@x.com",
  description: "Engineer, Berlin",
};
const grace = { id: 2, name: "Grace Hopper", email: "grace@x.com" };
const alan = { id: 3, name: "Alan Turing", email: "alan@x.com" };
const people = [ada, grace, alan];
const billing = {
  id: 1,
  type: "group" as const,
  name: "Billing",
  memberCount: 34,
  disabled: true,
  disabledReason: "Has access already",
};
const design = {
  id: 2,
  type: "group" as const,
  name: "Design",
  memberCount: 2,
};

const input = () => screen.getByRole("combobox", { name: "Assignees" });
const options = () => screen.queryAllByRole("option");
const picked = () => screen.getByTestId("value").textContent;
const status = () =>
  screen
    .getAllByRole("status")
    .map((node) => node.textContent)
    .join(" ");
const paste = (text: string) =>
  fireEvent.paste(input(), { clipboardData: { getData: () => text } });

describe("PeoplePicker", () => {
  describe("choosing", () => {
    it("adds the first person found on Enter, then clears and closes", async () => {
      const onAdd = vi.fn();
      const onChange = vi.fn();
      render(PeoplePicker, { config: { items: people }, onAdd, onChange });

      await user.type(input(), "ada");
      expect(input()).toHaveAttribute("aria-activedescendant", options()[0].id);
      await user.keyboard("{Enter}");

      expect(picked()).toBe("Ada Lovelace");
      expect(input()).toHaveValue("");
      expect(input()).toHaveAttribute("aria-expanded", "false");
      expect(onAdd).toHaveBeenCalledExactlyOnceWith({
        person: ada,
        source: "menu",
      });
      expect(onChange).toHaveBeenCalledExactlyOnceWith([ada]);
      expect(status()).toContain("Ada Lovelace added. 1 picked.");
    });

    it("finds a person by the words of the address and the description", async () => {
      render(PeoplePicker, { config: { items: people } });
      await user.type(input(), "berlin ada");
      expect(options()).toHaveLength(1);
      await user.clear(input());
      await user.type(input(), "grace@");
      expect(options()).toHaveLength(1);
    });

    it("highlights nobody whose name is only similar", async () => {
      render(PeoplePicker, { config: { items: people } });
      await user.type(input(), "hoppre");
      expect(options()).toHaveLength(1);
      expect(input()).not.toHaveAttribute("aria-activedescendant");
      await user.keyboard("{Enter}");
      expect(picked()).toBe("");
    });

    it("keeps the picked in the list, and a second pick removes one", async () => {
      const onRemove = vi.fn();
      render(PeoplePicker, {
        value: [ada],
        config: { items: people },
        onRemove,
      });
      await user.click(input());
      expect(options()[0]).toHaveAttribute("aria-selected", "true");
      expect(options()[1]).toHaveAttribute("aria-selected", "false");

      await user.click(options()[0]);
      expect(picked()).toBe("");
      expect(onRemove).toHaveBeenCalledExactlyOnceWith({
        person: ada,
        index: 0,
      });
      expect(options()).toHaveLength(3);
    });

    it("shows who can't be picked and says why", async () => {
      render(PeoplePicker, { config: { items: [billing, ...people] } });
      await user.type(input(), "bill");
      expect(options()[0]).toHaveTextContent("Has access already");
      expect(options()[0]).toHaveAttribute("aria-disabled", "true");

      await user.keyboard("{ArrowDown}{Enter}");
      expect(picked()).toBe("");
      expect(status()).toContain("Has access already");
    });

    it("offers suggestions before anything is typed", async () => {
      render(PeoplePicker, { config: { items: people, suggestions: [alan] } });
      await user.click(input());
      expect(options()).toHaveLength(1);
      expect(screen.getByRole("listbox")).toHaveAccessibleName("Suggested");
      await user.keyboard("gr");
      expect(options()).toHaveLength(1);
      expect(options()[0]).toHaveTextContent("Grace Hopper");
    });

    it("replaces the person with multiple={false}", async () => {
      render(PeoplePicker, {
        value: [ada],
        config: { items: people, multiple: false },
      });
      await user.type(input(), "grace{Enter}");
      expect(picked()).toBe("Grace Hopper");
    });

    it("keeps a person out when the add event is canceled", async () => {
      const onChange = vi.fn();
      render(PeoplePicker, {
        config: { items: people },
        cancelAdd: true,
        onChange,
      });
      await user.type(input(), "ada{Enter}");
      expect(picked()).toBe("");
      expect(onChange).not.toHaveBeenCalled();
    });

    it("stops at max with a message", async () => {
      render(PeoplePicker, { value: [ada], config: { items: people, max: 1 } });
      await user.type(input(), "grace{Enter}");
      expect(picked()).toBe("Ada Lovelace");
      expect(screen.getByRole("alert")).toHaveTextContent(
        "No more people can be added",
      );
    });

    it("closes with Escape first and clears the text second", async () => {
      render(PeoplePicker, { config: { items: people } });
      await user.type(input(), "ada{Escape}");
      expect(options()).toHaveLength(0);
      expect(input()).toHaveValue("ada");
      await user.keyboard("{Escape}");
      expect(input()).toHaveValue("");
    });

    it("moves to the tags with Backspace, and removes one with Delete", async () => {
      render(PeoplePicker, {
        value: [ada, grace],
        config: { items: people },
      });
      await user.click(input());
      await user.keyboard("{Backspace}");
      expect(picked()).toBe("Ada Lovelace|Grace Hopper");
      await user.keyboard("{Delete}");
      expect(picked()).toBe("Ada Lovelace");
      expect(status()).toContain("Grace Hopper removed. 1 picked.");
    });

    it("collapses past maxVisible until the field has focus", async () => {
      render(PeoplePicker, {
        value: people,
        config: { items: people, maxVisible: 1 },
      });
      expect(screen.queryByText("Grace Hopper")).not.toBeInTheDocument();
      await user.click(screen.getByRole("button", { name: "Show 2 more" }));
      expect(input()).toHaveFocus();
      expect(screen.getAllByText("Grace Hopper")[0]).toBeInTheDocument();
      expect(screen.queryByText("+2")).not.toBeInTheDocument();
    });
  });

  describe("invitations", () => {
    it("invites a whole address only, and says what happens", async () => {
      render(PeoplePicker, {
        config: { items: people, allowEmail: true, helperText: "Who?" },
      });
      await user.type(input(), "lee@y");
      expect(options()).toHaveLength(0);
      expect(
        screen.getByText(
          "No results. Type a whole email address to invite somebody.",
        ),
      ).toBeInTheDocument();
      await user.type(input(), ".com");
      expect(options()[0]).toHaveTextContent("Invite “lee@y.com”");
      await user.keyboard("{Enter}");

      expect(picked()).toBe("lee@y.com");
      expect(input()).toHaveAccessibleDescription(
        /lee@y\.com gets an invitation by email\./,
      );
      expect(screen.queryByText("Who?")).not.toBeInTheDocument();
    });

    it("doesn't invite somebody who is in the list", async () => {
      render(PeoplePicker, { config: { items: people, allowEmail: true } });
      await user.type(input(), "ADA@x.com");
      expect(options()).toHaveLength(1);
      await user.keyboard("{Enter}");
      expect(picked()).toBe("Ada Lovelace");
    });

    it("adds a whole address on a comma", async () => {
      render(PeoplePicker, { config: { items: people, allowEmail: true } });
      await user.type(input(), "ada@x.com,lee@y.com;");
      expect(picked()).toBe("Ada Lovelace|lee@y.com");
      expect(input()).toHaveValue("");
    });

    it("says why validateEmail refuses an address", async () => {
      render(PeoplePicker, {
        config: {
          items: people,
          allowEmail: true,
          validateEmail: () => "Only @x.com",
        },
      });
      await user.type(input(), "lee@y.com{Enter}");
      expect(picked()).toBe("");
      expect(screen.getByRole("alert")).toHaveTextContent("Only @x.com");
      expect(input()).toHaveValue("lee@y.com");
    });
  });

  describe("pasting", () => {
    it("adds the ones it finds and keeps the rest with a likely answer", async () => {
      render(PeoplePicker, { config: { items: people } });
      await paste("ada@x.com; grce@x.com\nBob Nobody");

      expect(picked()).toBe("Ada Lovelace");
      expect(screen.getByTestId("unresolved")).toHaveTextContent(
        "grce@x.com|Bob Nobody",
      );
      expect(screen.getByText("Did you mean grace@x.com?")).toBeInTheDocument();
      expect(status()).toContain("2 weren't found");

      await user.click(
        screen.getByRole("button", { name: "Use it: grace@x.com" }),
      );
      expect(picked()).toBe("Ada Lovelace|Grace Hopper");
      const leaveOut = screen.getByRole("button", {
        name: "Leave out: Bob Nobody",
      });
      expect(leaveOut).toHaveFocus();
      await user.click(leaveOut);
      expect(screen.getByTestId("unresolved").textContent).toBe("");
      expect(input()).toHaveFocus();
    });

    it("invites the addresses it doesn't know with allowEmail", async () => {
      render(PeoplePicker, { config: { items: people, allowEmail: true } });
      await paste("Lee Park <lee@y.com>, ada@x.com");
      expect(picked()).toBe("Lee Park|Ada Lovelace");
    });

    it("keeps out who can't be picked, with the reason", async () => {
      render(PeoplePicker, { config: { items: [billing, ...people] } });
      await paste("Billing, Alan Turing");
      expect(picked()).toBe("Alan Turing");
      expect(screen.getByText("Has access already")).toBeInTheDocument();
    });

    it("asks findPeople for the ones that aren't in the list", async () => {
      const findPeople = vi.fn(() =>
        Promise.resolve([grace, { similar: ada }]),
      );
      render(PeoplePicker, { config: { items: [alan], findPeople } });
      await paste("alan@x.com, grace@x.com, zzz");

      await waitFor(() => expect(picked()).toBe("Alan Turing|Grace Hopper"));
      expect(findPeople).toHaveBeenCalledExactlyOnceWith(
        ["grace@x.com", "zzz"],
        { signal: expect.any(AbortSignal) },
      );
      expect(screen.getByText("Did you mean ada@x.com?")).toBeInTheDocument();
    });

    it("announces only the people it added", async () => {
      render(PeoplePicker, { value: [ada], config: { items: people } });
      await paste("ada@x.com, grace@x.com, zzz");
      expect(status()).toContain("Grace Hopper added. 2 picked.");
    });

    it("drops a paste that is still loading when the form resets", async () => {
      let answer: (list: (typeof grace)[]) => void = () => {};
      const findPeople = () =>
        new Promise<(typeof grace)[]>((resolve) => {
          answer = resolve;
        });
      render(PeoplePicker, { config: { items: people, findPeople } });
      await paste("ada@x.com, lee@y.com");
      await resetForm();
      expect(screen.queryByText("Loading")).not.toBeInTheDocument();
      answer([grace]);
      await flushMacrotask();
      expect(picked()).toBe("");
    });

    it("leaves one pasted name to the field", async () => {
      render(PeoplePicker, { config: { items: people } });
      await paste("Ada Lovelace");
      expect(picked()).toBe("");
    });
  });

  describe("groups", () => {
    it("picks a group as one, with its number of people", async () => {
      render(PeoplePicker, { config: { items: [design, ...people] } });
      await user.type(input(), "design");
      expect(options()[0]).toHaveTextContent("2 people");
      await user.keyboard("{Enter}");
      expect(picked()).toBe("Design");
    });

    it("adds the people of a group with groups='expand'", async () => {
      const loadMembers = vi.fn(() => Promise.resolve([ada, grace]));
      render(PeoplePicker, {
        value: [ada],
        config: { items: [design, ...people], groups: "expand", loadMembers },
      });
      await user.type(input(), "design{Enter}");
      await waitFor(() => expect(picked()).toBe("Ada Lovelace|Grace Hopper"));
    });

    it("says that the people of a group couldn't be loaded", async () => {
      const error = new Error("offline");
      const onError = vi.fn();
      render(PeoplePicker, {
        config: {
          items: [design],
          groups: "expand",
          loadMembers: () => Promise.reject(error),
        },
        onError,
      });
      await user.type(input(), "design{Enter}");
      expect(await screen.findByRole("alert")).toHaveTextContent(
        "Could not load the people in this group",
      );
      expect(onError).toHaveBeenCalledExactlyOnceWith({ error });
      expect(picked()).toBe("");
    });
  });

  it("picks a listed person who was invited before", async () => {
    const lee = { id: 9, name: "Lee Park", email: "lee@y.com", invited: true };
    render(PeoplePicker, { config: { items: [lee, ...people] } });
    await user.type(input(), "lee{Enter}");
    expect(picked()).toBe("Lee Park");
    await user.click(input());
    expect(options()[0]).toHaveAttribute("aria-selected", "true");
  });

  it("keeps a group whole with multiple={false}", async () => {
    render(PeoplePicker, {
      config: {
        items: [{ ...design, members: [ada, grace] }],
        groups: "expand",
        multiple: false,
      },
    });
    await user.type(input(), "design{Enter}");
    expect(picked()).toBe("Design");
  });

  describe("source", () => {
    it("lists what the source answers, and says when it fails", async () => {
      const load = vi.fn((query: string) =>
        query === "bad"
          ? Promise.reject(new Error("offline"))
          : Promise.resolve([grace]),
      );
      const source = createAsyncSource(load, { retry: 0 });
      render(PeoplePicker, { config: { source } });

      await user.type(input(), "g");
      await waitFor(() => expect(options()).toHaveLength(1));
      await user.keyboard("{Enter}");
      expect(picked()).toBe("Grace Hopper");

      await user.type(input(), "bad");
      expect(
        (await screen.findAllByText("Could not load results"))[0],
      ).toBeInTheDocument();
    });

    it("doesn't pick from an older answer while the next one loads", async () => {
      const source = createAsyncSource((query: string) =>
        query === "g"
          ? Promise.resolve([grace])
          : new Promise<(typeof grace)[]>(() => {}),
      );
      render(PeoplePicker, { config: { source } });
      await user.type(input(), "g");
      await waitFor(() => expect(options()).toHaveLength(1));
      await user.type(input(), "u{Enter}");
      expect(options()).toHaveLength(1);
      expect(picked()).toBe("");
    });
  });

  describe("form", () => {
    it("submits each pick, and resets to the first value", async () => {
      render(PeoplePicker, {
        value: [ada],
        config: { items: people, allowEmail: true, name: "who" },
      });
      await user.type(input(), "lee@y.com{Enter}");
      const form = screen.getByTestId<HTMLFormElement>("form");
      expect(new FormData(form).getAll("who")).toEqual(["1", "lee@y.com"]);

      await resetForm();
      expect(picked()).toBe("Ada Lovelace");
    });

    it("blocks a form without a person when required", async () => {
      render(PeoplePicker, { config: { items: people, required: true } });
      const form = screen.getByTestId<HTMLFormElement>("form");
      await user.type(input(), "nobody");
      expect(form.checkValidity()).toBe(false);
      await user.clear(input());
      await user.type(input(), "ada{Enter}");
      expect(form.checkValidity()).toBe(true);
    });

    it("can't be changed while it is read-only", async () => {
      render(PeoplePicker, {
        value: [ada],
        config: { items: people, readonly: true },
      });
      await user.click(input());
      expect(options()).toHaveLength(0);
      await paste("grace@x.com, alan@x.com");
      expect(picked()).toBe("Ada Lovelace");
      expect(
        screen.queryByRole("button", { name: /Remove/ }),
      ).not.toBeInTheDocument();
    });
  });
});
