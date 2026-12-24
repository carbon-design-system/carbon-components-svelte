import { render, screen } from "@testing-library/svelte";
import NumberInput from "carbon-components-svelte/NumberInput/NumberInput.svelte";
import TextInput from "carbon-components-svelte/TextInput/TextInput.svelte";

describe("prefix and suffix", () => {
  it("describes a TextInput by both, before its helper text", () => {
    render(TextInput, {
      props: {
        labelText: "Address",
        prefix: "https://",
        suffix: ".example.com",
        helperText: "Lowercase letters",
      },
    });

    expect(
      screen.getByRole("textbox", { name: "Address" }),
    ).toHaveAccessibleDescription("https:// .example.com Lowercase letters");
  });

  it.each([
    { mode: "native", role: "spinbutton", props: {} },
    { mode: "text", role: "textbox", props: { allowDecimal: true } },
  ])(
    "describes a NumberInput in $mode mode by both",
    async ({ role, props }) => {
      const { rerender } = render(NumberInput, {
        props: {
          labelText: "Timeout",
          prefix: "~",
          suffix: "seconds",
          helperText: "1 to 3600",
          ...props,
        },
      });
      const input = screen.getByRole(role, { name: "Timeout" });
      expect(input).toHaveAccessibleDescription("~ seconds 1 to 3600");

      await rerender({ suffix: "minutes" });
      expect(input).toHaveAccessibleDescription("~ minutes 1 to 3600");
    },
  );
});
