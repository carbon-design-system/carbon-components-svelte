import { render, screen, waitFor } from "@testing-library/svelte";
import { user } from "../utils/user";
import PopconfirmTest from "./Popconfirm.test.svelte";
import PopconfirmTriggers from "./PopconfirmTriggers.test.svelte";

const trigger = () => screen.getByRole("button", { name: "Remove" });

describe("Popconfirm closing", () => {
  it("cancels from the Cancel button and from the trigger, returning focus", async () => {
    const oncancel = vi.fn();
    const onclose = vi.fn();
    render(PopconfirmTest, { props: { oncancel, onclose } });

    await user.click(trigger());
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(trigger()).toHaveAttribute("aria-expanded", "false");
    await waitFor(() => expect(trigger()).toHaveFocus());

    await user.click(trigger());
    expect(trigger()).toHaveAttribute("aria-expanded", "true");
    await user.click(trigger());
    expect(trigger()).toHaveAttribute("aria-expanded", "false");

    expect(oncancel.mock.calls.map(([event]) => event.detail)).toEqual([
      { trigger: "cancel-button" },
      { trigger: "trigger" },
    ]);
    expect(onclose).toHaveBeenCalledTimes(2);
  });

  it("returns focus to the trigger after an async confirm, and keeps it on Confirm after a failure", async () => {
    const confirm = vi
      .fn()
      .mockRejectedValueOnce(new Error("nope"))
      .mockResolvedValueOnce(undefined);
    render(PopconfirmTest, { props: { confirm } });
    await user.click(trigger());
    const confirmButton = screen.getByRole("button", { name: "Delete" });

    await user.click(confirmButton);
    await screen.findByRole("alert");
    await waitFor(() => expect(confirmButton).toHaveFocus());

    await user.click(confirmButton);
    await waitFor(() =>
      expect(trigger()).toHaveAttribute("aria-expanded", "false"),
    );
    await waitFor(() => expect(trigger()).toHaveFocus());
  });
});

describe("Popconfirm triggers", () => {
  it("opens from a Tag, and its confirm can remove the Tag", async () => {
    render(PopconfirmTriggers);
    await user.click(screen.getByText("beta"));
    const dialog = screen.getByRole("alertdialog", { name: "Remove beta?" });
    await user.click(
      screen
        .getAllByRole("button", { name: "Remove" })
        .find((button) => dialog.contains(button)) as HTMLElement,
    );
    await waitFor(() => expect(screen.queryByText("beta")).toBeNull());
    expect(screen.getByText("alpha")).toBeInTheDocument();
  });

  it("opens from a filterable Tag's close button, by click and by keyboard", async () => {
    render(PopconfirmTriggers);
    const close = screen
      .getByText("qa")
      .closest(".bx--tag")
      ?.querySelector("button") as HTMLButtonElement;
    expect(close).toHaveAttribute("aria-haspopup", "dialog");

    await user.click(close);
    expect(close).toHaveAttribute("aria-expanded", "true");
    expect(
      screen.getByRole("alertdialog", { name: "Remove qa?" }),
    ).toBeInTheDocument();

    await user.keyboard("{Escape}");
    await waitFor(() => expect(close).toHaveFocus());
    expect(close).toHaveAttribute("aria-expanded", "false");

    await user.keyboard("{Enter}");
    const dialog = screen.getByRole("alertdialog", { name: "Remove qa?" });
    await user.click(
      screen
        .getAllByRole("button", { name: "Remove" })
        .find((button) => dialog.contains(button)) as HTMLElement,
    );
    await waitFor(() => expect(screen.queryByText("qa")).toBeNull());
  });

  it("opens through bind:open from a button outside, and closes on Escape", async () => {
    render(PopconfirmTriggers);
    await user.click(screen.getByRole("button", { name: "Open from outside" }));
    const dialog = await screen.findByRole("alertdialog", {
      name: "Controlled",
    });
    expect(dialog).toBeVisible();
    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: "Controlled" }),
      ).toHaveAttribute("aria-expanded", "true"),
    );

    await waitFor(() =>
      expect(dialog).toContainElement(document.activeElement as HTMLElement),
    );
    await user.keyboard("{Escape}");
    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: "Controlled" }),
      ).toHaveAttribute("aria-expanded", "false"),
    );
  });
});
