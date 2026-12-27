import { render, screen } from "@testing-library/svelte";
import ToastNotification from "carbon-components-svelte/Notification/ToastNotification.svelte";
import ToastNotificationTest from "./ToastNotification.test.svelte";
import ToastNotificationActionsTest from "./ToastNotificationActions.test.svelte";
import ToastNotificationSlotsTest from "./ToastNotificationSlots.test.svelte";

describe("ToastNotification", () => {
  it("keeps the title out of the page's headings", () => {
    render(ToastNotification, { props: { title: "Saved" } });

    expect(screen.getByText("Saved")).toBeInTheDocument();
    expect(screen.queryByRole("heading")).not.toBeInTheDocument();
  });

  it.each([
    ["title", "Slot title"],
    ["subtitle", "Slot subtitle"],
    ["caption", "Slot caption"],
  ])("should render %s element when slot is used", (part, text) => {
    render(ToastNotificationSlotsTest);

    expect(
      document.querySelector(`.bx--toast-notification__${part}`),
    ).toHaveTextContent(text);
  });

  it("renders the actions slot as a tertiary button under the text", () => {
    render(ToastNotificationActionsTest);

    const button = screen.getByRole("button", { name: "Retry" });
    const actions = button.parentElement;
    expect(actions).toHaveClass("bx--toast-notification__actions");
    expect(actions?.previousElementSibling).toHaveClass(
      "bx--toast-notification__caption",
    );
    expect(button).toHaveClass(
      "bx--toast-notification__action-button",
      "bx--btn--tertiary",
      "bx--btn--sm",
    );
    expect(button).not.toHaveClass(
      "bx--inline-notification__action-button",
      "bx--btn--ghost",
    );
  });

  it("renders an action with href as a tertiary link", () => {
    render(ToastNotificationActionsTest, {
      props: { href: "https://example.com/uploads" },
    });

    const link = screen.getByRole("link", { name: "Retry" });
    expect(link).toHaveAttribute("href", "https://example.com/uploads");
    expect(link).toHaveClass(
      "bx--toast-notification__action-button",
      "bx--btn--tertiary",
    );
  });

  it("describes the action by the title", () => {
    render(ToastNotificationActionsTest);

    expect(
      screen.getByRole("button", {
        name: "Retry",
        description: "Upload failed",
      }),
    ).toBeInTheDocument();
  });

  it("renders no actions wrapper without the actions slot", () => {
    render(ToastNotificationTest, { props: { title: "Saved" } });

    expect(
      document.querySelector(".bx--toast-notification__actions"),
    ).not.toBeInTheDocument();
  });

  it("should render with full width", () => {
    render(ToastNotificationTest, {
      props: { fullWidth: true },
    });

    const notification = document.querySelector(".bx--toast-notification");
    expect(notification).toHaveStyle({ width: "100%" });
  });
});
