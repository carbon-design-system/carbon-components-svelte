import { render, screen } from "@testing-library/svelte";
import {
  advance,
  FRAME,
  setupUser,
  useTransitionClock,
} from "../utils/transition-clock";
import MenuButtonTransition from "./MenuButtonTransition.test.svelte";

const DURATION = 40;
const user = setupUser();
const trigger = () => screen.getByRole("button", { name: "Actions" });
const menu = () => screen.queryByRole("menu");

useTransitionClock();

describe("MenuButton transition prop", () => {
  it("removes the menu at once on close when unset", async () => {
    render(MenuButtonTransition);
    await user.click(trigger());
    expect(menu()).toBeInTheDocument();

    await user.click(trigger());

    expect(menu()).not.toBeInTheDocument();
  });

  it("keeps the menu until the exit ends, with the trigger already closed", async () => {
    render(MenuButtonTransition, {
      transition: { duration: DURATION * 4 },
    });
    await user.click(trigger());
    await advance(DURATION * 8);

    await user.keyboard("{Escape}");

    expect(trigger()).toHaveAttribute("aria-expanded", "false");
    expect(trigger()).toHaveFocus();
    expect(menu()).toBeInTheDocument();
    await advance(DURATION * 4 + FRAME * 2);
    expect(menu()).not.toBeInTheDocument();
  });

  it("a click on the trigger during the exit opens the menu again", async () => {
    render(MenuButtonTransition, {
      transition: { duration: DURATION * 4 },
    });
    await user.click(trigger());
    await advance(DURATION * 8);
    await user.click(trigger());
    const leaving = menu();

    await user.click(trigger());
    await advance(DURATION * 8);

    expect(trigger()).toHaveAttribute("aria-expanded", "true");
    expect(menu()).toBe(leaving);
  });

  it("forwards outroend after the menu has left", async () => {
    const onOutroEnd = vi.fn();
    render(MenuButtonTransition, {
      transition: { duration: DURATION },
      onOutroEnd,
    });
    await user.click(trigger());
    await advance(DURATION * 4);

    await user.click(trigger());
    expect(onOutroEnd).not.toHaveBeenCalled();

    await advance(DURATION + FRAME * 2);
    expect(menu()).not.toBeInTheDocument();
    expect(onOutroEnd).toHaveBeenCalledTimes(1);
  });
});
