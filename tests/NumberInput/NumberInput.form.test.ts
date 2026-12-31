import { render, screen } from "@testing-library/svelte";
import { attemptSubmit } from "../utils/attempt-submit";
import { getBoundText } from "../utils/get-bound-text";
import { getForm } from "../utils/get-form";
import { resetForm } from "../utils/reset-form";
import { user } from "../utils/user";
import NumberInputForm from "./NumberInput.form.test.svelte";

describe("NumberInput form participation", () => {
  describe("validity", () => {
    it("does not block submission for a decimal value", () => {
      render(NumberInputForm, { props: { allowDecimal: true, value: 1.5 } });

      expect(getForm().checkValidity()).toBe(true);
    });

    it("does not block submission for a locale-formatted value", () => {
      render(NumberInputForm, { props: { locale: "en-US", value: 1234.5 } });

      expect(getForm().checkValidity()).toBe(true);
    });
  });

  it.each([
    [undefined, "Enter a number"],
    ["Zahl wie 1.234,5 eingeben", "Zahl wie 1.234,5 eingeben"],
  ])(
    "blocks the form for a misplaced group separator until it is fixed, with invalidText %s",
    async (invalidText, message) => {
      render(NumberInputForm, {
        props: { locale: "en-US", value: 8, invalidText },
      });

      const input = screen.getByRole<HTMLInputElement>("textbox", {
        name: "Amount",
      });
      await user.clear(input);
      await user.type(input, "0,75");
      expect(await attemptSubmit()).toBe(false);
      expect(input).toHaveFocus();
      expect(input).toHaveAccessibleErrorMessage(message);
      expect(input.validationMessage).toBe(message);

      await user.clear(input);
      await user.type(input, "5");
      expect(await attemptSubmit()).toBe(true);
    },
  );

  describe("submitted value", () => {
    const submitted = () => new FormData(getForm()).getAll("n");

    it("submits the number, not the de-DE display text", () => {
      render(NumberInputForm, { props: { locale: "de-DE", value: 1234.5 } });

      expect(screen.getByRole("textbox", { name: "Amount" })).toHaveValue(
        "1.234,5",
      );
      expect(submitted()).toEqual(["1234.5"]);
    });

    it("submits a plain number for an amount, and none for text that isn't one", async () => {
      render(NumberInputForm, { props: { currency: "EUR", value: 1234.5 } });
      const input = screen.getByRole("textbox", { name: "Amount" });
      expect(submitted()).toEqual(["1234.5"]);

      await user.clear(input);
      await user.type(input, "$5");
      expect(await attemptSubmit()).toBe(false);
      expect(submitted()).toEqual([""]);

      await resetForm();
      expect(input).toBeValid();
      expect(input).toHaveValue("");
    });

    it("submits an empty string when empty", () => {
      render(NumberInputForm, { props: { locale: "en-US" } });

      expect(submitted()).toEqual([""]);
    });

    it("submits 0", () => {
      render(NumberInputForm, { props: { locale: "en-US", value: 0 } });

      expect(submitted()).toEqual(["0"]);
    });

    it("follows typing before blur", async () => {
      render(NumberInputForm, { props: { locale: "de-DE" } });
      const input = screen.getByRole("textbox", { name: "Amount" });

      await user.type(input, "12,5");

      expect(submitted()).toEqual(["12.5"]);
    });

    it("omits the field while disabled", () => {
      render(NumberInputForm, {
        props: { locale: "en-US", value: 3, disabled: true },
      });

      expect(submitted()).toEqual([]);
    });

    it("submits one entry in the default number mode", () => {
      render(NumberInputForm, { props: { value: 7 } });

      expect(submitted()).toEqual(["7"]);
    });
  });

  describe("form reset", () => {
    const setField = async (input: HTMLElement, text: string) => {
      await user.clear(input);
      await user.type(input, text);
    };

    it("keeps the value when the field cannot be empty", async () => {
      render(NumberInputForm, { props: { value: 5 } });
      const input = screen.getByRole("spinbutton", { name: "Amount" });

      await setField(input, "8");
      expect(getBoundText()).toBe("8");

      await resetForm();

      expect(input).toHaveValue(8);
      expect(getBoundText()).toBe("8");
    });

    it("keeps a locale-formatted value in text mode", async () => {
      render(NumberInputForm, { props: { locale: "de-DE", value: 1234.5 } });
      const input = screen.getByRole("textbox", { name: "Amount" });

      await resetForm();

      expect(input).toHaveValue("1.234,5");
      expect(getBoundText()).toBe("1234.5");
      expect(new FormData(getForm()).get("n")).toBe("1234.5");
    });

    it("follows the cleared field with allowEmpty", async () => {
      render(NumberInputForm, { props: { allowEmpty: true, value: 5 } });
      const input = screen.getByRole("spinbutton", { name: "Amount" });

      await setField(input, "8");
      await resetForm();

      expect(input).toHaveValue(null);
      expect(getBoundText()).toBe("null");
    });

    it("follows the cleared field with allowEmpty in text mode", async () => {
      render(NumberInputForm, {
        props: { allowEmpty: true, locale: "en-US", value: 1234.5 },
      });
      const input = screen.getByRole("textbox", { name: "Amount" });

      await resetForm();

      expect(input).toHaveValue("");
      expect(getBoundText()).toBe("null");
      expect(new FormData(getForm()).get("n")).toBe("");
    });

    it("keeps a read-only value with allowEmpty", async () => {
      render(NumberInputForm, {
        props: { allowEmpty: true, readonly: true, value: 5 },
      });
      const input = screen.getByRole("textbox", { name: "Amount" });

      await resetForm();

      expect(input).toHaveValue("5");
      expect(getBoundText()).toBe("5");
    });
  });
});
