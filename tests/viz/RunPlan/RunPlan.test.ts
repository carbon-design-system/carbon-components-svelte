import { render, screen, within } from "@testing-library/svelte";
import { user } from "../../utils/user";
import RunPlan from "./RunPlan.test.svelte";

const text = (node: Element) => node.textContent?.replace(/\s+/g, " ").trim();

describe("RunPlan", () => {
  it("reads as nested lists that name what runs at the same time and the round", () => {
    render(RunPlan);

    const plan = screen.getByRole("group", { name: "Release" });
    const branches = within(plan).getByRole("list", {
      name: "At the same time",
    });
    expect(within(branches).getByText("Unit tests").closest("li")).toBe(
      branches.firstElementChild,
    );
    const site = within(branches).getByRole("group", { name: "Site" });
    expect(text(within(site).getByRole("listitem"))).toBe(
      "Docs, Incomplete 2 min",
    );
    const round = within(plan).getByRole("list", { name: "Round 2 of 3" });
    expect(within(round).getAllByRole("listitem").map(text)).toEqual([
      "Fix, Incomplete",
      "Check, Incomplete",
    ]);
  });

  it("marks the steps that run now", () => {
    render(RunPlan);
    expect(
      screen.getByText("Unit tests").closest("[aria-current=step]"),
    ).toBeInTheDocument();
    expect(document.querySelectorAll("[aria-current]")).toHaveLength(1);
  });

  it("names a step that waits, which doesn't run now", () => {
    render(RunPlan, {
      plan: { id: "proof", label: "Proof", status: "waiting" },
    });
    const plan = screen.getByRole("group", { name: "Release" });
    expect(text(plan)).toBe("Proof, Waiting");
    expect(plan.querySelector("[aria-current]")).toBeNull();
  });

  it("selects with one tab stop and the arrow keys", async () => {
    const onselect = vi.fn();
    render(RunPlan, { onselect, options: { selectable: true } });

    await user.tab();
    expect(screen.getByRole("button", { name: /Build/ })).toHaveFocus();
    await user.keyboard("{ArrowRight}{ArrowRight}{Enter}");
    const docs = screen.getByRole("button", { name: /Docs/ });
    expect(docs).toHaveFocus();
    expect(docs).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByTestId("selected")).toHaveTextContent("docs");
    expect(onselect.mock.calls[0][0]).toMatchObject({ step: { id: "docs" } });

    await user.click(docs);
    expect(screen.getByTestId("selected")).toHaveTextContent("");
  });

  it("passes every step and group to the slots", () => {
    render(RunPlan, { slotted: true });

    for (const id of ["build", "unit", "docs", "fix", "check"])
      expect(screen.getByText(id)).toBeVisible();
    expect(screen.getByText("1 step")).toBeVisible();
  });

  it("says when there are no steps", () => {
    render(RunPlan, { plan: { type: "sequence", children: [] } });
    expect(screen.getByRole("group", { name: "Release" })).toHaveTextContent(
      "No steps",
    );
  });
});
