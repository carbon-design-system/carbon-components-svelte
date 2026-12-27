import { render, screen } from "@testing-library/svelte";
import InlineNotificationActionHrefTest from "./InlineNotificationActionHref.test.svelte";
import InlineNotificationSlotsTest from "./InlineNotificationSlots.test.svelte";

describe("InlineNotification", () => {
  it.each([
    ["title", "Slot title"],
    ["subtitle", "Slot subtitle"],
  ])("should render %s element when slot is used", (part, text) => {
    render(InlineNotificationSlotsTest);

    expect(
      document.querySelector(`.bx--inline-notification__${part}`),
    ).toHaveTextContent(text);
  });

  it("should render action button with href", () => {
    render(InlineNotificationActionHrefTest);

    const link = screen.getByRole("link", { name: "View release notes" });
    expect(link).toHaveAttribute("href", "https://example.com/releases");
    expect(link).toHaveAttribute("target", "_blank");
  });
});
