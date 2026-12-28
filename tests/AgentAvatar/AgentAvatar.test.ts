import { render, screen } from "@testing-library/svelte";
import AgentAvatar from "carbon-components-svelte/AgentAvatar/AgentAvatar.svelte";
import { creaturePath } from "carbon-components-svelte/AgentAvatar/creature-path.js";
import AgentAvatarGroup from "./AgentAvatarGroup.test.svelte";

describe("AgentAvatar", () => {
  it.each([
    [{ name: "Tax" }, "Tax"],
    [
      { name: "Tax", status: "asking", owner: "Noor" },
      "Tax, has a question, for Noor",
    ],
    [{ status: "error", owner: "Noor" }, "stuck, for Noor"],
  ] as const)("names %j", (props, name) => {
    render(AgentAvatar, props);
    expect(screen.getByRole("img")).toHaveAccessibleName(name);
  });

  it("takes other words for the status and the owner", () => {
    render(AgentAvatar, {
      name: "Steuer",
      status: "paused",
      owner: "Noor",
      statusText: (status) => (status === "paused" ? "angehalten" : ""),
      ownerText: (owner) => `von ${owner}`,
    });
    expect(screen.getByRole("img")).toHaveAccessibleName(
      "Steuer, angehalten, von Noor",
    );
  });

  it("is hidden from screen readers with nothing to say", () => {
    const { container } = render(AgentAvatar, {
      status: "active",
      statusText: () => "",
    });
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
    expect(container.querySelector("[aria-hidden]")).toBeInTheDocument();
  });

  it("counts toward the max of a UserAvatarGroup", async () => {
    render(AgentAvatarGroup);
    expect(await screen.findByText("+2")).toBeInTheDocument();
    expect(
      Array.from(document.querySelectorAll("[data-overflow=true]"), (el) =>
        el.getAttribute("aria-label"),
      ),
    ).toEqual(["Bank, at work", "Hours"]);
  });
});

describe("creaturePath", () => {
  it("draws 35 creatures, each with an idle one of its own", () => {
    const all = Array.from({ length: 35 }, (_, index) => index);
    expect(new Set(all.map((index) => creaturePath(index, false))).size).toBe(
      35,
    );
    for (const index of all) {
      expect(creaturePath(index, false), `${index}`).not.toContain("M0 2h5v");
      expect(creaturePath(index, true), `${index}`).toContain("M0 2h5v");
    }
  });

  it("shuts a hole in the forehead with the eyes", () => {
    expect(creaturePath(4, false)).toContain("M0 1h2v1h-2zM3 1h2v");
    expect(creaturePath(4, true)).toContain("M0 1h5v");
  });

  it("starts over past the last creature", () => {
    expect(creaturePath(35, false)).toBe(creaturePath(0, false));
    expect(creaturePath(-1, false)).toBe(creaturePath(34, false));
  });
});
