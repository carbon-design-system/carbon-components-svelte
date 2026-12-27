import { screen } from "@testing-library/svelte";
import { attemptSubmit } from "./attempt-submit";
import { getForm } from "./get-form";
import { resetForm } from "./reset-form";
import { user } from "./user";

/**
 * Required contract for a radio group inside `<form data-testid="form">`:
 * a blocked submit shows the group's own message, not the browser bubble,
 * and an answer or a form reset clears it.
 */
export function describeRequiredGroup(
  name: string,
  renderRequired: () => void,
  message: string,
) {
  describe(`${name} required`, () => {
    it("shows the group's invalid state instead of the browser bubble", async () => {
      renderRequired();
      const invalidEvents: Event[] = [];
      getForm().addEventListener("invalid", (e) => invalidEvents.push(e), true);

      expect(await attemptSubmit()).toBe(false);

      expect(invalidEvents.length).toBeGreaterThan(0);
      expect(invalidEvents.every((e) => e.defaultPrevented)).toBe(true);
      expect(screen.getByText(message)).toBeInTheDocument();
      expect(screen.getByRole("radiogroup")).toHaveAttribute(
        "aria-invalid",
        "true",
      );
      expect(screen.getAllByRole("radio")[0]).toHaveFocus();
    });

    it("clears the state on an answer and on form reset", async () => {
      renderRequired();
      await attemptSubmit();

      await user.click(screen.getAllByRole("radio")[1]);
      expect(screen.queryByText(message)).toBeNull();

      await resetForm();
      await attemptSubmit();
      expect(screen.getByText(message)).toBeInTheDocument();

      await resetForm();
      expect(screen.queryByText(message)).toBeNull();
    });
  });
}
