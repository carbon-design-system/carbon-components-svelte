import { render, screen } from "@testing-library/svelte";
import JoinTagSetProbe from "./JoinTagSetProbe.test.svelte";

describe("joinTagSet", () => {
  it("is inert outside a TagSet", () => {
    render(JoinTagSetProbe);
    const probe = screen.getByRole("button", { name: "Probe" });

    expect(probe).toHaveAttribute("data-navigation", "tab");
    expect(probe).toHaveAttribute("data-overflow", "false");
    expect(probe).not.toHaveAttribute("tabindex");
  });
});
