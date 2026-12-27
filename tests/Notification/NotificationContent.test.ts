import { render, screen } from "@testing-library/svelte";
import InlineNotification from "carbon-components-svelte/Notification/InlineNotification.svelte";
import ToastNotification from "carbon-components-svelte/Notification/ToastNotification.svelte";
import { tick } from "svelte";
import InlineNotificationTest from "../InlineNotification/InlineNotification.test.svelte";
import InlineNotificationCustomTest from "../InlineNotification/InlineNotificationCustom.test.svelte";
import ToastNotificationTest from "../ToastNotification/ToastNotification.test.svelte";
import ToastNotificationActionsTest from "../ToastNotification/ToastNotificationActions.test.svelte";

describe.each([
  {
    name: "ToastNotification",
    Component: ToastNotification,
    Fixture: ToastNotificationTest,
    ActionsFixture: ToastNotificationActionsTest,
    action: "Retry",
    root: "bx--toast-notification",
    noCloseButtonClass: "bx--toast-notification",
    parts: ["title", "subtitle", "caption"],
  },
  {
    name: "InlineNotification",
    Component: InlineNotification,
    Fixture: InlineNotificationTest,
    ActionsFixture: InlineNotificationCustomTest,
    action: "Learn more",
    root: "bx--inline-notification",
    noCloseButtonClass: "bx--inline-notification--hide-close-button",
    parts: ["title", "subtitle"],
  },
])(
  "$name content",
  ({
    Component,
    Fixture,
    ActionsFixture,
    action,
    root,
    noCloseButtonClass,
    parts,
  }) => {
    beforeEach(() => {
      vi.useFakeTimers();
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it("defaults to role status, which screen readers announce politely", () => {
      render(Component, { props: { title: "Saved" } });

      expect(screen.getByRole("status")).toHaveClass(root);
      expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    });

    it("uses role alert when set, for urgent errors", () => {
      render(Fixture, { props: { role: "alert" } });

      expect(screen.getByRole("alert")).toHaveClass(root);
      expect(screen.queryByRole("status")).not.toBeInTheDocument();
    });

    it("does not listen for visibilitychange with the default timeout", () => {
      const add = vi.spyOn(document, "addEventListener");
      render(Component);

      expect(
        add.mock.calls.filter(([type]) => type === "visibilitychange"),
      ).toHaveLength(0);
      add.mockRestore();
    });

    it.each(parts)("renders the %s only when it is set", async (part) => {
      const { rerender } = render(Fixture, { props: { [part]: "Test text" } });
      expect(document.querySelector(`.${root}__${part}`)).toHaveTextContent(
        "Test text",
      );

      await rerender({ [part]: "" });
      expect(
        document.querySelector(`.${root}__${part}`),
      ).not.toBeInTheDocument();
    });

    it("should hide close button when hideCloseButton is true", () => {
      render(Fixture, { props: { hideCloseButton: true } });

      expect(
        screen.queryByLabelText("Close notification"),
      ).not.toBeInTheDocument();
      expect(document.querySelector(`.${root}`)).toHaveClass(
        noCloseButtonClass,
      );
    });

    it("names the status icon after its kind", () => {
      render(Fixture, { props: { kind: "warning-alt" } });

      expect(screen.getByRole("img", { name: "Warning" })).toHaveClass(
        `${root}__icon`,
      );
    });

    it("names the status icon with statusIconDescription", () => {
      render(Fixture, {
        props: { kind: "warning", statusIconDescription: "Avertissement" },
      });

      expect(
        screen.getByRole("img", { name: "Avertissement" }),
      ).toBeInTheDocument();
      expect(screen.queryByRole("img", { name: "Warning" })).toBeNull();
    });

    it("ignores timeout when it holds an action", async () => {
      const onclose = vi.fn();
      render(ActionsFixture, { props: { timeout: 1000, onclose } });

      vi.advanceTimersByTime(10_000);
      await tick();

      expect(onclose).not.toHaveBeenCalled();
      expect(screen.getByRole("button", { name: action })).toBeInTheDocument();
    });

    it("ignores timeout while actionable", async () => {
      const onclose = vi.fn();
      const { rerender } = render(Fixture, {
        props: {
          title: "Record deleted",
          timeout: 1000,
          actionable: true,
          onclose,
        },
      });

      vi.advanceTimersByTime(10_000);
      await tick();
      expect(onclose).not.toHaveBeenCalled();

      await rerender({ actionable: false });
      vi.advanceTimersByTime(1000);
      await tick();
      expect(onclose).toHaveBeenCalledTimes(1);
      expect(onclose.mock.calls[0][0].detail).toEqual({
        timeout: true,
        trigger: "timeout",
      });
    });
  },
);
