import { render, screen } from "@testing-library/svelte";
import { userEvent } from "@testing-library/user-event";
import ChatVersions from "./ChatVersions.test.svelte";

const back = () => screen.getByRole("button", { name: "Previous version" });
const forward = () => screen.getByRole("button", { name: "Next version" });

describe("ChatVersions", () => {
  it("shows nothing for one version", async () => {
    const { rerender } = render(ChatVersions);
    expect(screen.queryByRole("group")).not.toBeInTheDocument();
    await rerender({ count: 2 });
    expect(screen.getByRole("group", { name: "Versions" })).toBeInTheDocument();
  });

  it("turns, and stops at the ends without losing the focus", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(ChatVersions, { props: { page: 2, count: 3, onChange } });
    await user.click(forward());
    expect(screen.getByRole("status")).toHaveTextContent("3 of 3");
    expect(onChange).toHaveBeenLastCalledWith({ page: 3 });
    expect(screen.getByTestId("page")).toHaveTextContent("3");
    expect(forward()).toHaveFocus();
    expect(forward()).toHaveAttribute("aria-disabled", "true");

    await user.click(forward());
    expect(onChange).toHaveBeenCalledTimes(1);
    await user.click(back());
    expect(onChange).toHaveBeenLastCalledWith({ page: 2 });
  });

  it("shows the last version when there are fewer than the page", async () => {
    const user = userEvent.setup();
    render(ChatVersions, { props: { page: 5, count: 3 } });
    expect(screen.getByRole("status")).toHaveTextContent("3 of 3");
    await user.click(back());
    expect(screen.getByRole("status")).toHaveTextContent("2 of 3");
  });
});
