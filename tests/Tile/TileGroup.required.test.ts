import { render, screen } from "@testing-library/svelte";
import { tick } from "svelte";
import { attemptSubmit } from "../utils/attempt-submit";
import { getForm } from "../utils/get-form";
import { user } from "../utils/user";
import TileGroup from "./TileGroup.form.test.svelte";

describe("TileGroup messages", () => {
  it("shows a message instead of the browser bubble until a tile is selected", async () => {
    render(TileGroup, { props: { required: true } });
    const invalidEvents: Event[] = [];
    getForm().addEventListener("invalid", (e) => invalidEvents.push(e), true);

    expect(await attemptSubmit()).toBe(false);
    await tick();

    expect(invalidEvents.length).toBeGreaterThan(0);
    expect(invalidEvents.every((e) => e.defaultPrevented)).toBe(true);
    const message = screen.getByText("Select an option");
    expect(
      screen.getByRole("radiogroup", { name: "Pick one" }),
    ).toHaveAttribute("aria-describedby", message.id);

    await user.click(screen.getByText("B"));
    expect(screen.queryByText("Select an option")).toBeNull();
  });

  it("shows invalidText over requiredInvalidText", async () => {
    render(TileGroup, {
      props: {
        required: true,
        groupProps: { invalid: true, invalidText: "Choose a plan" },
      },
    });
    expect(await attemptSubmit()).toBe(false);
    await tick();

    expect(screen.getByText("Choose a plan")).toBeInTheDocument();
    expect(screen.queryByText("Select an option")).toBeNull();
  });

  it("shows only the helper text when disabled", () => {
    render(TileGroup, {
      props: {
        groupProps: {
          disabled: true,
          invalid: true,
          invalidText: "Choose a plan",
          helperText: "You can change plans later",
        },
      },
    });

    expect(screen.queryByText("Choose a plan")).toBeNull();
    expect(screen.getByRole("radiogroup")).toHaveAccessibleDescription(
      "You can change plans later",
    );
  });
});
