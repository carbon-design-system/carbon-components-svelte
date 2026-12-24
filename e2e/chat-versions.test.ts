import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

test.describe("ChatVersions", () => {
  test("keeps the focus and the arrows in place while turning", async ({
    page,
  }) => {
    await page.goto("/chat-versions.html");
    const answer = page.getByTestId("answer");
    const back = answer.getByRole("button", { name: "Previous version" });
    const forward = answer.getByRole("button", { name: "Next version" });
    await parity(page).toHold("axe", { include: "#app" });
    const left = async () =>
      [
        (await back.boundingBox())?.x,
        (await forward.boundingBox())?.x,
      ] as const;
    const before = await left();

    await back.focus();
    await page.keyboard.press("Enter");
    await expect(answer).toContainText("2 of 3");
    expect(await left()).toEqual(before);
    await page.keyboard.press("Enter");
    await expect(answer).toContainText("1 of 3");
    await expect(back).toHaveAttribute("aria-disabled", "true");
    await expect(back).toBeFocused();
    expect(await left()).toEqual(before);
    await parity(page).toHold("axe", { include: "#app" });

    // One stop of the bar after the other.
    await page.keyboard.press("ArrowRight");
    await expect(forward).toBeFocused();
  });

  test("the note gives way in a narrow bar, then the other buttons", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto("/chat-versions.html");
    const answer = page.getByTestId("answer");
    const inside = () =>
      answer.evaluate((element) => {
        const bar = element.querySelector(".bx--action-bar");
        const next = element.querySelector('[id][aria-disabled="true"]');
        return (
          !!bar &&
          !!next &&
          next.getBoundingClientRect().right <=
            bar.getBoundingClientRect().right
        );
      });
    await expect(answer.getByRole("button", { name: "Copy" })).toBeVisible();
    expect(await inside()).toBe(true);

    await page.setViewportSize({ width: 240, height: 640 });
    await expect(answer.getByRole("button", { name: "More" })).toBeVisible();
    await expect.poll(inside).toBe(true);
  });
});
