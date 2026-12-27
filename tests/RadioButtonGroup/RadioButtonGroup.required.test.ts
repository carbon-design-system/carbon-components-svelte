import { render } from "@testing-library/svelte";
import { describeRequiredGroup } from "../utils/required-group";
import RadioButtonGroup from "./RadioButtonGroup.form.test.svelte";

describeRequiredGroup(
  "RadioButtonGroup",
  () => render(RadioButtonGroup, { props: { required: true } }),
  "Select an option",
);
