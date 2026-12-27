import { render, screen } from "@testing-library/svelte";
import { user } from "../utils/user";
import ProposedChange from "./ProposedChange.test.svelte";

describe("ProposedChange", () => {
  it("describes a field, and keeps it when the change is accepted", async () => {
    const { rerender } = render(ProposedChange, { warn: true });
    const field = screen.getByRole("textbox", { name: "Cut-off" });
    expect(field).toHaveAccessibleDescription(
      "Proposed, today 15:30. Later than the others",
    );
    await user.click(field);

    await rerender({ status: "accepted" });
    expect(screen.getByRole("textbox", { name: "Cut-off" })).toBe(field);
    expect(field).toHaveFocus();
    expect(field).not.toHaveAccessibleDescription();
  });

  it("is a toggle button until the change is accepted", async () => {
    const onClick = vi.fn();
    const { rerender } = render(ProposedChange, {
      onClick,
    });
    const box = screen.getByRole("button", {
      name: /^Köln ?Proposed, today Koeln$/,
      pressed: false,
    });
    await user.click(box);
    expect(onClick).toHaveBeenCalledTimes(1);
    await rerender({ selected: true });
    expect(box).toHaveAttribute("aria-pressed", "true");

    await rerender({ status: "accepted" });
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.getByText("Köln")).toBeInTheDocument();
  });

  it("says that words would go", async () => {
    const { rerender } = render(ProposedChange);
    const text = () => screen.getByRole("paragraph").textContent;
    expect(text()).toBe("Lock the file Proposed to remove, today  twice.");
    await rerender({ status: "accepted" });
    expect(text()).toBe("Lock the file.");
  });
});
