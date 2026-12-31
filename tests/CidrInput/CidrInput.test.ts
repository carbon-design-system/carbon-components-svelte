import { render, screen } from "@testing-library/svelte";
import { isolateLtr } from "../../src/utils/cidr.js";
import { attemptSubmit } from "../utils/attempt-submit";
import { user } from "../utils/user";
import CidrInput from "./CidrInput.test.svelte";

const input = () => screen.getByRole("textbox", { name: "Subnet" });
const helper = () => document.querySelector(".bx--form__helper-text");
const error = () => document.querySelector(".bx--form-requirement");

/** Type into the field, then leave it, as a person finishing an entry. */
async function enter(text: string) {
  await user.clear(input());
  await user.type(input(), text);
  await user.tab();
}

describe("CidrInput", () => {
  it("is a text field named by its label", () => {
    render(CidrInput, { props: { placeholder: "10.0.0.0/16" } });

    expect(input()).toHaveAttribute("placeholder", "10.0.0.0/16");
    expect(input()).toHaveAttribute("spellcheck", "false");
    expect(input().closest(".bx--form-item")).toHaveClass("bx--cidr-input");
  });

  it.each([
    ["10.240.0.0/24", "10.240.0.0", "10.240.0.255", "256 addresses"],
    ["192.0.2.7/32", "192.0.2.7", "192.0.2.7", "1 address"],
    ["2001:db8::/120", "2001:db8::", "2001:db8::ff", "256 addresses"],
  ])(
    "describes %s by its range and address count",
    (value, first, last, count) => {
      render(CidrInput, { props: { value, family: "any" } });

      expect(helper()?.textContent?.trim()).toBe(
        `${isolateLtr(first)} – ${isolateLtr(last)} · ${count}`,
      );
      expect(input()).toHaveAttribute("aria-describedby", helper()?.id);
    },
  );

  it("formats the address count for the locale", () => {
    render(CidrInput, { props: { value: "10.0.0.0/16", locale: "de-DE" } });

    const count = new Intl.NumberFormat("de-DE").format(65_536n);
    expect(helper()?.textContent).toContain(`${count} addresses`);
  });

  it("shows helperText while the value is not a block", async () => {
    render(CidrInput, { props: { helperText: "A /16 to /28 block" } });
    expect(helper()).toHaveTextContent("A /16 to /28 block");

    await user.type(input(), "10.0.0.0/16");
    expect(helper()).toHaveTextContent("addresses");

    await user.type(input(), "{Backspace}{Backspace}{Backspace}");
    expect(helper()).toHaveTextContent("A /16 to /28 block");
  });

  it("waits for the person to leave the field before showing an error", async () => {
    render(CidrInput);

    await user.type(input(), "10.240.0.5/24");
    expect(input()).not.toHaveAttribute("aria-invalid");
    expect(error()).toBeNull();

    await user.tab();
    expect(input()).toHaveAttribute("aria-invalid", "true");
    expect(error()).toHaveTextContent(
      `Host bits are set. Did you mean ${isolateLtr("10.240.0.0/24")}?`,
    );
    expect(error()).toHaveAttribute("role", "alert");
  });

  it("keeps a shown error while typing, and clears it once the value is valid", async () => {
    render(CidrInput, { props: { value: "10.240.0.5/24" } });
    const shown = error()?.textContent;
    expect(shown).toContain("Did you mean");

    await user.type(input(), "{Backspace}{Backspace}{Backspace}/2");
    expect(error()?.textContent).toBe(shown);

    await user.clear(input());
    await user.type(input(), "10.240.0.0/24");
    expect(error()).toBeNull();
    expect(input()).not.toHaveAttribute("aria-invalid");
  });

  it.each([
    ["ipv4", "2001:db8::/32", `such as ${isolateLtr("10.0.0.0/16")}.`],
    ["ipv6", "10.0.0.0/16", `such as ${isolateLtr("2001:db8::/32")}.`],
    ["any", "10.0.0/16", "Enter an IPv4 or IPv6 CIDR block"],
  ])(
    "asks for an %s block in the format message",
    async (family, text, message) => {
      render(CidrInput, { props: { family } });
      await enter(text);

      expect(error()?.textContent).toContain(message);
    },
  );

  it("checks the block against within and avoid", async () => {
    render(CidrInput, {
      props: {
        within: "10.0.0.0/16",
        avoid: [
          "10.0.8.0/21",
          { id: "prod", value: "10.0.0.0/24", label: "Production" },
        ],
      },
    });

    await enter("10.1.0.0/24");
    expect(error()).toHaveTextContent(
      `Enter a block inside ${isolateLtr("10.0.0.0/16")}.`,
    );

    await enter("10.0.0.128/25");
    expect(error()).toHaveTextContent(
      `Overlaps Production (${isolateLtr("10.0.0.0/24")}). Enter a block outside it.`,
    );

    await enter("10.0.12.0/24");
    expect(error()).toHaveTextContent(
      `Overlaps ${isolateLtr("10.0.8.0/21")}. Enter a block outside it.`,
    );

    await enter("10.0.1.0/24");
    expect(error()).toBeNull();
  });

  it("reports the value, validity, range and issue on input and change", async () => {
    const onInput = vi.fn();
    const onChange = vi.fn();
    const avoid = [{ id: "prod", value: "10.0.0.0/24", label: "Production" }];
    render(CidrInput, { props: { onInput, onChange, avoid } });

    await user.type(input(), "10.0.1.0/24");
    await user.tab();
    expect(onInput).toHaveBeenLastCalledWith({
      value: "10.0.1.0/24",
      valid: true,
      range: {
        version: 4,
        cidr: "10.0.1.0/24",
        prefix: 24,
        first: "10.0.1.0",
        last: "10.0.1.255",
        count: 256n,
      },
      issue: null,
    });
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange.mock.lastCall?.[0]).toMatchObject({ valid: true });

    await enter("10.0.0.0/25");
    expect(onChange.mock.lastCall?.[0]).toMatchObject({
      valid: false,
      range: { cidr: "10.0.0.0/25" },
      issue: { code: "overlap", block: avoid[0] },
    });

    await enter("10.0.0.9/24");
    expect(onChange.mock.lastCall?.[0]).toMatchObject({
      valid: false,
      range: null,
      issue: { code: "host-bits", suggestion: "10.0.0.0/24" },
    });
  });

  it("binds valid as the value changes, before any error shows", async () => {
    const { component } = render(CidrInput);
    expect(component.valid).toBe(true);

    await user.type(input(), "10.0.0.1/24");
    expect(component.valid).toBe(false);
    expect(error()).toBeNull();

    await user.clear(input());
    expect(component.valid).toBe(true);
  });

  it("is not valid while empty and required", () => {
    const { component } = render(CidrInput, { props: { required: true } });

    expect(component.valid).toBe(false);
    expect(error()).toBeNull();
  });

  it("checks a value set from outside at once", async () => {
    const { rerender } = render(CidrInput);

    await rerender({ value: "10.0.0.1/24" });
    expect(error()).toHaveTextContent("Did you mean");
  });

  it("checks again when the rules change", async () => {
    const { rerender } = render(CidrInput, {
      props: { value: "10.0.1.0/24", avoid: [] },
    });
    expect(error()).toBeNull();

    await rerender({ avoid: ["10.0.0.0/16"] });
    expect(error()).toHaveTextContent(`Overlaps ${isolateLtr("10.0.0.0/16")}.`);
  });

  it("ignores within and avoid values that are not blocks", () => {
    render(CidrInput, {
      props: { value: "10.0.1.0/24", within: "nope", avoid: ["", "10.0.0/8"] },
    });

    expect(error()).toBeNull();
    expect(helper()).toHaveTextContent("256 addresses");
  });

  it("puts the consumer's invalid state first", () => {
    render(CidrInput, {
      props: {
        value: "10.0.0.1/24",
        invalid: true,
        invalidText: "Already taken",
      },
    });

    expect(error()).toHaveTextContent("Already taken");
  });

  it("takes custom messages", async () => {
    render(CidrInput, {
      props: {
        within: "10.0.0.0/16",
        hostBitsInvalidText: (suggestion: string) => `Try ${suggestion}`,
        outsideInvalidText: (within: string) => `Not in ${within}`,
        rangeText: (first: string, last: string, count: bigint) =>
          `${first}..${last} (${count})`,
      },
    });

    await enter("10.0.0.1/24");
    expect(error()).toHaveTextContent(`Try ${isolateLtr("10.0.0.0/24")}`);
    await enter("10.9.0.0/24");
    expect(error()).toHaveTextContent(`Not in ${isolateLtr("10.0.0.0/16")}`);
    await enter("10.0.0.0/30");
    expect(helper()).toHaveTextContent(
      `${isolateLtr("10.0.0.0")}..${isolateLtr("10.0.0.3")} (4)`,
    );
  });

  it("blocks a submit while the value is not valid, and shows why", async () => {
    render(CidrInput, { props: { within: "10.0.0.0/16" } });
    await user.type(input(), "10.9.0.0/24");

    expect(await attemptSubmit()).toBe(false);
    expect(error()).toHaveTextContent("Enter a block inside");
    expect(input()).toHaveFocus();

    await enter("10.0.9.0/24");
    expect(await attemptSubmit()).toBe(true);
  });

  it("shows its error after a press that ends without a click", async () => {
    render(CidrInput);
    await user.type(input(), "10.0");
    await user.pointer({ target: document.body, keys: "[MouseLeft>]" });
    expect(input()).not.toHaveFocus();
    expect(error()).toBeNull();

    document.body.dispatchEvent(new Event("dragend", { bubbles: true }));
    await vi.waitFor(() => expect(error()).not.toBeNull());
  });
});
