import { render, screen } from "@testing-library/svelte";
import AgentAvatar from "carbon-components-svelte/AgentAvatar/AgentAvatar.svelte";
import PresenceCursor from "carbon-components-svelte/PresenceCursor/PresenceCursor.svelte";

const FILL = /bx--user-avatar--([a-z-]+)/;
const fillOf = (root: Element) =>
  root.querySelector(".bx--agent-avatar__face")?.className.match(FILL)?.[1];

describe("PresenceCursor", () => {
  it("has the color and the creature of the agent's avatar", () => {
    const agent = {
      name: "Code Engineer",
      owner: "Mei Tanaka",
      creature: 0,
      shade: "strong" as const,
    };
    const avatar = render(AgentAvatar, { ...agent, backgroundColor: "auto" });
    render(PresenceCursor, { ...agent, "data-testid": "cursor" });
    const cursor = screen.getByTestId("cursor");

    const fill = fillOf(avatar.container);
    expect(fillOf(cursor)).toBe(fill);
    expect(cursor).toHaveClass(`bx--presence-cursor--${fill}`);
    expect(cursor.querySelector("path[d^='M']")).toBeInTheDocument();
  });

  it("turns from an agent into a person without a creature", async () => {
    const { rerender } = render(PresenceCursor, {
      name: "Mei Tanaka",
      creature: 0,
      "data-testid": "cursor",
    });
    const cursor = screen.getByTestId("cursor");
    expect(cursor.querySelector(".bx--agent-avatar")).toBeInTheDocument();
    await rerender({ creature: undefined });
    expect(cursor.querySelector(".bx--agent-avatar")).not.toBeInTheDocument();
    expect(cursor).toHaveTextContent("Mei Tanaka");
  });
});
