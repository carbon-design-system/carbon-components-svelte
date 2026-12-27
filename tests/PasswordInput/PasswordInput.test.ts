import { fireEvent, render, screen } from "@testing-library/svelte";
import PasswordInputComponent from "carbon-components-svelte/TextInput/PasswordInput.svelte";
import { getBoundText } from "../utils/get-bound-text";
import { getForm } from "../utils/get-form";
import { user } from "../utils/user";
import PasswordInputForm from "./PasswordInput.form.test.svelte";
import PasswordInput from "./PasswordInput.test.svelte";
import PasswordInputInModal from "./PasswordInputInModal.test.svelte";
import PasswordInputTooltipGroup from "./PasswordInputTooltipGroup.test.svelte";

describe("PasswordInput", () => {
  it.each([false, true])(
    "ties the toggle to the label of its field (inline: %s)",
    (inline) => {
      render(PasswordInputComponent, { labelText: "Old password", inline });

      expect(
        screen.getByRole("button", { name: "Show password" }),
      ).toHaveAccessibleDescription("Old password");
    },
  );

  // Shown as text, a password would go to a spelling service otherwise.
  it("turns off spell check and capitals, which a consumer can turn on", async () => {
    const { rerender } = render(PasswordInputComponent, {
      labelText: "Password",
    });
    const input = screen.getByLabelText("Password");
    expect(input).toHaveAttribute("spellcheck", "false");
    expect(input).toHaveAttribute("autocapitalize", "off");
    expect(input).toHaveAttribute("autocorrect", "off");

    await rerender({ spellcheck: "true" });
    expect(input).toHaveAttribute("spellcheck", "true");
  });

  it("shows the toggle tooltip without the fade-in on focus", async () => {
    render(PasswordInputTooltipGroup);
    const toggle = screen.getByRole("button", { name: "Show password" });

    await fireEvent.focus(toggle);
    expect(toggle).toHaveClass("bx--tooltip--instant");

    await fireEvent.blur(toggle);
    expect(toggle).not.toHaveClass("bx--tooltip--instant");
  });

  it("shares the tooltip group's active slot with neighboring tooltips", async () => {
    render(PasswordInputTooltipGroup);

    const edit = screen.getByRole("button", { name: "Edit" });
    const toggle = screen.getByRole("button", { name: "Show password" });

    await fireEvent.mouseEnter(edit);
    await fireEvent.focus(toggle);
    expect(edit).toHaveClass("bx--tooltip--hidden");
    expect(toggle).not.toHaveClass("bx--tooltip--hidden");
    expect(toggle).toHaveClass("bx--tooltip--instant");

    await fireEvent.blur(toggle);
    await fireEvent.mouseLeave(edit);
    await fireEvent.mouseEnter(edit);
    expect(toggle).toHaveClass("bx--tooltip--hidden");
  });

  describe("Default", () => {
    it("should render with a label", () => {
      render(PasswordInput, {
        labelText: "Password",
        placeholder: "Enter password...",
      });

      expect(screen.getByLabelText("Password")).toBeInTheDocument();
      expect(
        screen.getByPlaceholderText("Enter password..."),
      ).toBeInTheDocument();
    });

    it("should toggle password visibility and write it back through bind:type", async () => {
      render(PasswordInput, { labelText: "Password", value: "secret123" });

      const input = screen.getByLabelText("Password");
      const boundType = screen.getByTestId("bound-type");
      expect(input).toHaveAttribute("type", "password");
      expect(boundType).toHaveTextContent("password");

      await user.click(screen.getByRole("button", { name: "Show password" }));
      expect(input).toHaveAttribute("type", "text");
      expect(boundType).toHaveTextContent("text");

      await user.click(screen.getByRole("button", { name: "Hide password" }));
      expect(input).toHaveAttribute("type", "password");
      expect(boundType).toHaveTextContent("password");
    });

    it("labels the toggle Hide password when mounted with type text", () => {
      render(PasswordInput, { labelText: "Password", type: "text" });

      expect(
        screen.getByRole("button", { name: "Hide password" }),
      ).toBeInTheDocument();
    });

    it("does not submit a form when the toggle is clicked", async () => {
      const onSubmit = vi.fn((event: Event) => event.preventDefault());
      render(PasswordInputForm);
      getForm().addEventListener("submit", onSubmit);

      await user.click(screen.getByRole("button", { name: "Show password" }));

      expect(onSubmit).not.toHaveBeenCalled();
    });

    it("should handle custom visibility labels", async () => {
      render(PasswordInput, {
        labelText: "Password",
        hidePasswordLabel: "Custom hide",
        showPasswordLabel: "Custom show",
      });

      expect(screen.getByLabelText("Password")).toBeInTheDocument();
      await user.click(screen.getByRole("button", { name: "Custom show" }));
      expect(screen.getByText("Custom hide")).toBeInTheDocument();
      await user.click(screen.getByRole("button", { name: "Custom hide" }));
      expect(screen.getByText("Custom show")).toBeInTheDocument();
    });
  });

  describe("States", () => {
    it("marks the field wrapper invalid, which the styles read", () => {
      render(PasswordInput, { labelText: "Password", invalid: true });

      const wrapper = screen
        .getByLabelText("Password")
        .closest(".bx--text-input__field-wrapper");
      expect(wrapper).toHaveAttribute("data-invalid");
    });

    it("puts the warning class on the input, which the styles read", () => {
      render(PasswordInput, { labelText: "Password", warn: true });

      expect(screen.getByLabelText("Password")).toHaveClass(
        "bx--text-input--warning",
      );
    });

    it("should handle disabled state", () => {
      render(PasswordInput, {
        labelText: "Password",
        disabled: true,
        value: "disabled-password",
      });

      const input = screen.getByLabelText("Password");
      expect(input).toBeDisabled();
      expect(input).toHaveValue("disabled-password");

      const toggleButton = screen.getByRole("button", {
        name: "Show password",
      });
      expect(toggleButton).toBeDisabled();
      expect(toggleButton).toHaveClass("bx--btn--disabled");
    });

    it("should handle readonly state and allow visibility toggle", async () => {
      render(PasswordInput, {
        labelText: "Password",
        readonly: true,
        value: "readonly-password",
      });

      const input = screen.getByLabelText("Password");
      expect(input).toHaveAttribute("readonly");
      expect(input).toHaveValue("readonly-password");

      const wrapper = input.closest(".bx--text-input-wrapper");
      expect(wrapper).toHaveClass("bx--text-input-wrapper--readonly");

      const fieldWrapper = input.closest(".bx--text-input__field-wrapper");
      // The icon is aria-hidden, so find it by class.
      expect(
        fieldWrapper?.querySelector(".bx--text-input__readonly-icon"),
      ).toBeInTheDocument();

      await user.click(screen.getByRole("button", { name: "Show password" }));
      expect(input).toHaveAttribute("type", "text");
    });
  });

  describe("Variants", () => {
    it("puts the inline label in the same column as TextInput", () => {
      render(PasswordInput, {
        labelText: "Password",
        helperText: "Helper text",
        inline: true,
      });

      const column = screen
        .getByText("Password")
        .closest(".bx--text-input__label-helper-wrapper");
      expect(column).toContainElement(screen.getByText("Helper text"));
      expect(column).not.toHaveClass("bx--visually-hidden");
    });

    it("hides the inline label column when hideLabel leaves it empty", () => {
      render(PasswordInput, {
        labelText: "Password",
        hideLabel: true,
        inline: true,
      });

      expect(
        screen
          .getByText("Password")
          .closest(".bx--text-input__label-helper-wrapper"),
      ).toHaveClass("bx--visually-hidden");
      expect(screen.getByLabelText("Password")).toBeInTheDocument();
    });
  });

  describe("Events", () => {
    it("fires consumer input and change handlers on typing and blur", async () => {
      const onInput = vi.fn();
      const onChange = vi.fn();
      render(PasswordInput, { labelText: "Password", onInput, onChange });

      await user.type(screen.getByLabelText("Password"), "abc");
      expect(getBoundText()).toBe("abc");
      expect(onInput).toHaveBeenCalledTimes(3);
      expect(onChange).not.toHaveBeenCalled();

      await user.tab();
      expect(onChange).toHaveBeenCalledOnce();
    });

    it("should handle focus and blur events", async () => {
      const onFocus = vi.fn();
      const onBlur = vi.fn();
      render(PasswordInput, { labelText: "Password", onFocus, onBlur });

      const input = screen.getByLabelText("Password");
      await user.click(input);
      expect(onFocus).toHaveBeenCalledOnce();
      expect(onBlur).not.toHaveBeenCalled();

      await user.tab();
      expect(onBlur).toHaveBeenCalledOnce();
    });
  });

  describe("Portal tooltip", () => {
    afterEach(() => {
      const existingPortals = document.querySelectorAll(
        "[data-floating-portal]",
      );
      for (const portal of existingPortals) {
        portal.remove();
      }
    });

    it("should render the tooltip in a portal when portalTooltip is true", async () => {
      render(PasswordInput, {
        props: {
          labelText: "Password",
          portalTooltip: true,
        },
      });

      const button = screen.getByRole("button", { name: "Show password" });
      expect(button).toHaveClass("bx--tooltip--portal-active");
      // The position classes would also show the in-place caret.
      expect(button).not.toHaveClass("bx--tooltip--bottom");
      expect(button).not.toHaveClass("bx--tooltip--align-end");

      await user.hover(button);

      const portal = document.querySelector("[data-floating-portal]");
      expect(portal).toBeInTheDocument();
      expect(portal?.parentElement).toBe(document.body);
      expect(
        portal?.querySelector(".bx--tooltip-portal__content"),
      ).toHaveTextContent("Show password");
    });

    it("should use portal when inside Modal (portalTooltip not passed)", async () => {
      render(PasswordInputInModal);

      const button = screen.getByRole("button", { name: "Show password" });
      expect(button).toHaveClass("bx--tooltip--portal-active");

      await user.hover(button);
      const portal = document.querySelector("[data-floating-portal]");
      expect(portal).toBeInTheDocument();
      expect(portal?.parentElement).toBe(document.body);
    });

    it("should not use portal when inside Modal with portalTooltip=false", () => {
      render(PasswordInputInModal, {
        props: { portalTooltip: false },
      });

      const button = screen.getByRole("button", { name: "Show password" });
      expect(button).not.toHaveClass("bx--tooltip--portal-active");
      expect(button).not.toHaveAttribute("aria-label");
      expect(screen.getByText("Show password")).toBeInTheDocument();
    });

    it("should not render portal tooltip when disabled", async () => {
      render(PasswordInput, {
        props: {
          labelText: "Password",
          portalTooltip: true,
          disabled: true,
        },
      });

      const button = screen.getByRole("button");
      expect(button).toBeDisabled();
      expect(button).toHaveClass("bx--tooltip--portal-active");

      await fireEvent.mouseEnter(button);
      expect(
        document.querySelector("[data-floating-portal]"),
      ).not.toBeInTheDocument();
    });
  });

  describe("fluid variant", () => {
    it("keeps the visibility toggle when fluid and invalid", () => {
      render(PasswordInput, {
        fluid: true,
        labelText: "Password",
        invalid: true,
        invalidText: "Invalid password",
      });

      expect(
        document.querySelector(".bx--text-input--password__visibility__toggle"),
      ).toBeInTheDocument();
    });
  });
});
