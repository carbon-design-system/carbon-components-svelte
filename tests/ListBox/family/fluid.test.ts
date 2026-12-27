import { caseRows, field, renderCase } from "./cases";

describe.each(caseRows)("%s fluid wrapper", (_, c) => {
  it.each([
    { props: {}, neutral: true, hoverable: true },
    {
      props: { invalid: true, invalidText: "Invalid" },
      neutral: false,
      hoverable: true,
    },
    {
      props: { warn: true, warnText: "Warning" },
      neutral: false,
      hoverable: true,
    },
    { props: { disabled: true }, neutral: false, hoverable: false },
    { props: { readonly: true }, neutral: false, hoverable: false },
  ])(
    "is neutral with no other modifier, and hoverable unless disabled or readonly ($props)",
    ({ props, neutral, hoverable }) => {
      renderCase(c, { fluid: true, ...props });

      const classes = field().closest(
        ".bx--list-box__wrapper--fluid",
      )?.classList;
      expect(classes?.contains("bx--list-box__wrapper--fluid--neutral")).toBe(
        neutral,
      );
      expect(classes?.contains("bx--list-box__wrapper--fluid--hoverable")).toBe(
        hoverable,
      );
    },
  );
});
