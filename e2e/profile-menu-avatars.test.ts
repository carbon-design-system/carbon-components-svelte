import { expect, test } from "./helpers/host";

// The frame's clip cut the status mark, and its gray showed as a ring around
// a smaller avatar (#6686).
test("ProfileMenu shows a UserAvatar whole", async ({ page }) => {
  await page.goto("/profile-menu-avatars.html");
  const parts = (testId: string) =>
    page.getByTestId(testId).evaluate((root) => {
      const frame = root.querySelector<HTMLElement>(
        ".bx--profile-menu__avatar",
      );
      const avatar = root.querySelector(".bx--user-avatar, img, svg");
      if (!frame || !avatar) throw new Error("no avatar");
      const { overflow, backgroundColor } = getComputedStyle(frame);
      const { width } = avatar.getBoundingClientRect();
      return {
        clips: overflow !== "visible",
        filled: backgroundColor !== "rgba(0, 0, 0, 0)",
        width,
      };
    });
  const whole = { clips: false, filled: false };
  await expect.poll(() => parts("sm")).toEqual({ ...whole, width: 24 });
  expect(await parts("md")).toEqual({ ...whole, width: 32 });
  expect(await parts("lg")).toEqual({ ...whole, width: 32 });
  expect(await parts("card")).toEqual({ ...whole, width: 40 });

  const framed = { clips: true, filled: true };
  expect(await parts("photo")).toEqual({ ...framed, width: 32 });
  expect(await parts("icon")).toEqual({ ...framed, width: 32 });
  expect(await parts("card-photo")).toEqual({ ...framed, width: 40 });
});
