import { render, screen } from "@testing-library/svelte";
import PresenceMark from "carbon-components-svelte/PresenceMark/PresenceMark.svelte";

describe("PresenceMark", () => {
  it("says who it is once, in words, without announcing a change", async () => {
    const { rerender } = render(PresenceMark, {
      name: "Farid Rahimi",
      "data-testid": "mark",
    });
    const mark = screen.getByTestId("mark");
    const text = () =>
      Array.from(mark.children)
        .filter((node) => node.getAttribute("aria-hidden") !== "true")
        .map((node) => node.textContent)
        .join("");
    expect(text()).toBe("Farid Rahimi is choosing");

    await rerender({ state: "given" });
    expect(text()).toBe("Given by Farid Rahimi");
    expect(mark.closest("[aria-live], [role=status]")).toBeNull();

    await rerender({ stateText: (state, name) => `${name}: ${state}` });
    expect(text()).toBe("Farid Rahimi: given");
  });

  it("has the color the avatar picks from the name, and none offline", async () => {
    const { rerender } = render(PresenceMark, {
      name: "Farid Rahimi",
      "data-testid": "mark",
    });
    const mark = screen.getByTestId("mark");
    const avatarColor = () =>
      mark
        .querySelector(".bx--user-avatar")
        ?.className.match(/bx--user-avatar--(\w{3,})/)?.[1];

    const picked = avatarColor();
    expect(picked).not.toBe("gray");
    expect(mark).toHaveClass(`bx--presence-mark--${picked}`);

    await rerender({ state: "offline" });
    expect(avatarColor()).toBe("gray");
  });
});
