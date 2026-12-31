import { pixels } from "plautus";
import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

test("has no detectable accessibility violations", async ({ page }) => {
  await page.goto("/comment-field.html");
  await expect(page.getByTestId("rest").getByRole("textbox")).toBeVisible();

  await parity(page).toHold("axe", { include: "#app" });
});

test("a line is as high as the button at its end, and what stands below it doesn't move the text", async ({
  page,
}) => {
  await page.goto("/comment-field.html");
  const end = page.getByTestId("end");
  const field = end.getByRole("textbox");
  const button = await end.getByRole("button", { name: "Done" }).boundingBox();
  const before = await field.boundingBox();
  expect(before?.height).toBe(button?.height);

  await field.fill("a");
  await expect(end.getByRole("button", { name: "Send" })).toBeVisible();
  const after = await field.boundingBox();
  expect([after?.x, after?.y, after?.height]).toEqual([
    before?.x,
    before?.y,
    before?.height,
  ]);
});

test("its line goes on under the button at its end without a gap", async ({
  page,
}) => {
  await page.goto("/comment-field.html");
  const part = page.getByTestId("end");
  await expect(part.getByRole("button", { name: "Done" })).toBeVisible();

  const image = await pixels(part);
  const colors = (y: number) =>
    new Set(Array.from({ length: image.width }, (_, x) => image.at(x, y)));
  const line = colors(image.height - 1);
  expect(line.size).toBe(1);
  expect(line).not.toContain(image.at(2, 2));
});

test("buttons with long words stand below each other where they don't fit", async ({
  page,
}) => {
  await page.goto("/comment-field.html");
  const part = page.getByTestId("narrow");
  const field = await part.getByRole("textbox").boundingBox();
  const cancel = await part
    .getByRole("button", { name: "Abbrechen" })
    .boundingBox();
  const send = await part
    .getByRole("button", { name: "Senden und wieder öffnen" })
    .boundingBox();
  if (!field || !cancel || !send) throw new Error("not shown");
  expect(cancel.x).toBeGreaterThanOrEqual(field.x);
  expect(send.y).toBeGreaterThanOrEqual(cancel.y + cancel.height);
});

test("mentions a person, says so and sends @webkit", async ({ page }) => {
  await page.goto("/comment-field.html");
  const part = page.getByTestId("mentions");
  const field = part.getByRole("textbox");
  await field.click();
  await page.keyboard.type("@Pa");
  await expect(page.getByRole("option", { name: "Pavel Novák" })).toBeVisible();
  await page.keyboard.press("Enter");
  await page.keyboard.type("ask them");
  await expect(part.getByText("Message to Pavel Novák")).toBeVisible();

  await page.keyboard.press("ControlOrMeta+Enter");
  await expect(page.getByTestId("log")).toContainText("@Pavel Novák ask them");
  await expect(field).toHaveValue("");
  await expect(field).toBeFocused();
});
