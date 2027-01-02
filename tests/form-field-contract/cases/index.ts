import { screen } from "@testing-library/svelte";
import Checkbox from "carbon-components-svelte/Checkbox/Checkbox.svelte";
import CidrInput from "carbon-components-svelte/CidrInput/CidrInput.svelte";
import CodeEditor from "carbon-components-svelte/CodeEditor/CodeEditor.svelte";
import ComboBox from "carbon-components-svelte/ComboBox/ComboBox.svelte";
import CopyInput from "carbon-components-svelte/CopyInput/CopyInput.svelte";
import FluidCopyInputSkeleton from "carbon-components-svelte/CopyInput/FluidCopyInputSkeleton.svelte";
import CountryPicker from "carbon-components-svelte/CountryPicker/CountryPicker.svelte";
import DateTimePicker from "carbon-components-svelte/DateTimePicker/DateTimePicker.svelte";
import Dropdown from "carbon-components-svelte/Dropdown/Dropdown.svelte";
import LanguagePicker from "carbon-components-svelte/LanguagePicker/LanguagePicker.svelte";
import MultiSelect from "carbon-components-svelte/MultiSelect/MultiSelect.svelte";
import FluidNumberInputSkeleton from "carbon-components-svelte/NumberInput/FluidNumberInputSkeleton.svelte";
import NumberInput from "carbon-components-svelte/NumberInput/NumberInput.svelte";
import NumberRangeInput from "carbon-components-svelte/NumberRangeInput/NumberRangeInput.svelte";
import PeoplePicker from "carbon-components-svelte/PeoplePicker/PeoplePicker.svelte";
import FluidPinCodeInputSkeleton from "carbon-components-svelte/PinCodeInput/FluidPinCodeInputSkeleton.svelte";
import PinCodeInput from "carbon-components-svelte/PinCodeInput/PinCodeInput.svelte";
import FluidSearchSkeleton from "carbon-components-svelte/Search/FluidSearchSkeleton.svelte";
import Search from "carbon-components-svelte/Search/Search.svelte";
import FluidSelectSkeleton from "carbon-components-svelte/Select/FluidSelectSkeleton.svelte";
import Select from "carbon-components-svelte/Select/Select.svelte";
import RangeSlider from "carbon-components-svelte/Slider/RangeSlider.svelte";
import Slider from "carbon-components-svelte/Slider/Slider.svelte";
import TagInput from "carbon-components-svelte/TagInput/TagInput.svelte";
import FluidTextAreaSkeleton from "carbon-components-svelte/TextArea/FluidTextAreaSkeleton.svelte";
import TextArea from "carbon-components-svelte/TextArea/TextArea.svelte";
import FluidTextInputSkeleton from "carbon-components-svelte/TextInput/FluidTextInputSkeleton.svelte";
import PasswordInput from "carbon-components-svelte/TextInput/PasswordInput.svelte";
import TextInput from "carbon-components-svelte/TextInput/TextInput.svelte";
import TimePicker from "carbon-components-svelte/TimePicker/TimePicker.svelte";
import TimezonePicker from "carbon-components-svelte/TimezonePicker/TimezonePicker.svelte";
import Toggle from "carbon-components-svelte/Toggle/Toggle.svelte";
import TreeSelect from "carbon-components-svelte/TreeSelect/TreeSelect.svelte";
import type { Exemptions, FieldCase } from "../contract";
import CheckboxGroupField from "../fixtures/CheckboxGroupField.test.svelte";
import DatePickerField from "../fixtures/DatePickerField.test.svelte";
import DurationInputField from "../fixtures/DurationInputField.test.svelte";
import InlineEditField from "../fixtures/InlineEditField.test.svelte";
import LikertMatrixField from "../fixtures/LikertMatrixField.test.svelte";
import RadioButtonGroupField from "../fixtures/RadioButtonGroupField.test.svelte";
import SelectableTileGroupField from "../fixtures/SelectableTileGroupField.test.svelte";
import SurveyScaleField from "../fixtures/SurveyScaleField.test.svelte";
import TileGroupField from "../fixtures/TileGroupField.test.svelte";

const textInputSkeleton = {
  className: "bx--text-input--fluid__skeleton",
  field: "bx--text-input",
};

// The fixture passes its rest props to DatePickerInput, inside DatePicker.
const datePickerInputRoot = () => {
  const root = document.querySelector(".bx--date-picker-container");
  assert(root instanceof HTMLElement);
  return root;
};

const listItems = [
  { id: "0", text: "Ada" },
  { id: "1", text: "Grace" },
];

const treeNodes = [
  { id: "0", text: "Ada", nodes: [{ id: "0a", text: "Ada Jr" }] },
  { id: "1", text: "Grace" },
];

export const cases: FieldCase[] = [
  {
    name: "Dropdown",
    component: Dropdown,
    props: { items: listItems },
    control: () => screen.getByRole("combobox"),
    state: { errorAttribute: "aria-describedby" },
    fluid: {
      className: "bx--list-box__wrapper--fluid",
      wrapper: ".bx--list-box__wrapper--fluid",
      errorAttribute: "aria-describedby",
      ignoredWith: { type: "inline" },
    },
  },
  {
    name: "MultiSelect",
    component: MultiSelect,
    props: { items: listItems },
    control: () => screen.getByRole("combobox"),
    state: { errorAttribute: "aria-describedby" },
    fluid: {
      className: "bx--list-box__wrapper--fluid",
      wrapper: ".bx--list-box__wrapper--fluid",
      errorAttribute: "aria-describedby",
      ignoredWith: { type: "inline" },
    },
  },
  {
    name: "MultiSelect",
    variant: "filterable",
    component: MultiSelect,
    props: { items: listItems, filterable: true },
    control: () => screen.getByRole("combobox"),
    state: { errorAttribute: "aria-describedby" },
    // The filter text is a query, not the submitted value.
    reset: { initial: "Ada", typed: "x", events: ["input"], submits: false },
    selectOnFocus: { value: "Ada" },
  },
  {
    name: "TreeSelect",
    component: TreeSelect,
    props: { nodes: treeNodes },
    control: () => screen.getByRole("combobox"),
    state: { errorAttribute: "aria-describedby" },
    fluid: {
      className: "bx--list-box__wrapper--fluid",
      wrapper: ".bx--list-box__wrapper--fluid",
      errorAttribute: "aria-describedby",
    },
  },
  {
    name: "TreeSelect",
    variant: "filterable",
    component: TreeSelect,
    props: { nodes: treeNodes, filterable: true },
    control: () => screen.getByRole("combobox"),
    state: { errorAttribute: "aria-describedby" },
  },
  {
    name: "ComboBox",
    component: ComboBox,
    // A custom value makes the typed text the field's value, so a reset has
    // something to clear without picking an item.
    props: { items: listItems, allowCustomValue: true },
    control: () => screen.getByRole("combobox"),
    state: {},
    fluid: {
      className: "bx--list-box__wrapper--fluid",
      wrapper: ".bx--list-box__wrapper--fluid",
    },
    reset: { initial: "Ada", typed: "x", events: ["input"] },
    selectOnFocus: { value: "Ada" },
  },
  {
    name: "TimezonePicker",
    component: TimezonePicker,
    props: { values: ["Europe/Paris", "UTC"], detect: false },
    control: () => screen.getByRole("combobox"),
    state: {},
  },
  {
    name: "CountryPicker",
    component: CountryPicker,
    props: { values: ["FR", "DE"] },
    control: () => screen.getByRole("combobox"),
    state: {},
  },
  {
    name: "LanguagePicker",
    component: LanguagePicker,
    props: { values: ["fr", "de"] },
    control: () => screen.getByRole("combobox"),
    state: {},
  },
  {
    name: "TextInput",
    component: TextInput,
    control: () => screen.getByRole("textbox"),
    reset: { initial: "ada", typed: "x", events: ["input", "change"] },
    state: {},
    fluid: {
      className: "bx--text-input--fluid",
      wrapper: ".bx--text-input__field-wrapper",
      ignoredWith: { inline: true },
    },
    selectOnFocus: { value: "hello world" },
    fluidSkeleton: { component: FluidTextInputSkeleton, ...textInputSkeleton },
  },
  {
    name: "PasswordInput",
    component: PasswordInput,
    control: () => screen.getByLabelText("Field", { selector: "input" }),
    reset: { initial: "s3cret", typed: "x", events: ["input", "change"] },
    state: {},
    fluid: {
      className: "bx--text-input--fluid",
      wrapper: ".bx--text-input__field-wrapper",
      ignoredWith: { inline: true },
    },
    selectOnFocus: { value: "hello world" },
  },
  {
    name: "TextArea",
    component: TextArea,
    control: () => screen.getByRole("textbox"),
    reset: { initial: "notes", typed: "x", events: ["input", "change"] },
    state: {},
    fluid: {
      className: "bx--text-area--fluid",
      wrapper: ".bx--text-area__wrapper",
    },
    selectOnFocus: { value: "hello world" },
    fluidSkeleton: {
      component: FluidTextAreaSkeleton,
      className: "bx--text-area--fluid__skeleton",
      field: "bx--text-area",
    },
  },
  {
    name: "CodeEditor",
    component: CodeEditor,
    control: () => screen.getByRole("textbox"),
    reset: { initial: "notes", typed: "x", events: ["input", "change"] },
    state: {},
  },
  {
    name: "InlineEdit",
    component: InlineEditField,
    control: () => screen.getByRole("textbox"),
    selectOnFocus: { value: "hello world" },
  },
  {
    name: "NumberInput",
    component: NumberInput,
    // Read-only renders a text input, which NVDA announces as read-only.
    control: () =>
      screen.queryByRole("spinbutton") ?? screen.getByRole("textbox"),
    state: {},
    fluid: {
      className: "bx--number-input--fluid",
      wrapper: ".bx--number__input-wrapper",
    },
    selectOnFocus: { value: 42 },
    fluidSkeleton: {
      component: FluidNumberInputSkeleton,
      ...textInputSkeleton,
    },
  },
  {
    name: "NumberRangeInput",
    component: NumberRangeInput,
    // Read-only renders text inputs, which NVDA announces as read-only.
    control: () =>
      screen.queryAllByRole("spinbutton").length
        ? screen.getAllByRole("spinbutton")
        : screen.getAllByRole("textbox"),
    state: {
      // The fieldset carries the description for both fields.
      described: () => screen.getByRole("group"),
    },
    fluid: {
      className: "bx--number-range-input--fluid",
      wrapper: ".bx--number-range-input__fields",
    },
  },
  {
    name: "Select",
    component: Select,
    control: () => screen.getByRole("combobox"),
    state: { errorAttribute: "aria-describedby" },
    fluid: {
      className: "bx--select--fluid",
      wrapper: ".bx--select-input__wrapper",
      errorAttribute: "aria-describedby",
      ignoredWith: { inline: true },
    },
    fluidSkeleton: {
      component: FluidSelectSkeleton,
      className: "bx--select--fluid__skeleton",
      field: "bx--select",
    },
  },
  {
    name: "Search",
    component: Search,
    root: () => screen.getByRole("search"),
    control: () => screen.getByRole("searchbox"),
    reset: { initial: "shoes", typed: "x", events: ["input", "change"] },
    state: {},
    fluid: {
      className: "bx--search--fluid",
      wrapper: ".bx--search",
      ignoredWith: { expandable: true },
      skip: {
        messagesInWrapper:
          "Search renders its messages below the field in both variants",
      },
    },
    selectOnFocus: { value: "hello world" },
    fluidSkeleton: { component: FluidSearchSkeleton, ...textInputSkeleton },
  },
  {
    name: "TimePicker",
    component: TimePicker,
    control: () => screen.getByRole("textbox"),
    reset: { initial: "9:30", typed: "1", events: ["input", "change"] },
    state: {},
    fluid: {
      className: "bx--time-picker--fluid",
      wrapper: ".bx--time-picker--fluid",
    },
    selectOnFocus: { value: "10:30" },
  },
  {
    name: "PinCodeInput",
    component: PinCodeInput,
    control: () => screen.getAllByRole("textbox"),
    reset: {
      initial: "12",
      typed: "34",
      events: ["change"],
      serverDefault: (value) => {
        const segments = screen.getAllByRole("textbox");
        assert(segments.every((s) => s instanceof HTMLInputElement));
        [...value].forEach((char, i) => {
          (segments[i] as HTMLInputElement).defaultValue = char;
        });
      },
    },
    state: {
      // The fieldset carries the description for all segments.
      described: () => screen.getByRole("group"),
    },
    fluid: {
      className: "bx--pin-code-input--fluid",
      wrapper: ".bx--pin-code-input__fields",
    },
    fluidSkeleton: {
      component: FluidPinCodeInputSkeleton,
      className: "bx--pin-code-input--fluid__skeleton",
      field: "bx--text-input",
    },
  },
  {
    name: "DurationInput",
    component: DurationInputField,
    control: () => screen.getAllByRole("spinbutton"),
    // The value is the segments' digits, `hhmmss`.
    reset: {
      initial: "023000",
      typed: "1",
      events: ["change"],
      serverDefault: (value) => {
        const segments = screen.getAllByRole("spinbutton");
        assert(segments.every((s) => s instanceof HTMLInputElement));
        [0, 2, 4].forEach((at, i) => {
          (segments[i] as HTMLInputElement).defaultValue = value.slice(
            at,
            at + 2,
          );
        });
      },
    },
    state: {
      // The fieldset carries the description for all segments.
      described: () => screen.getByRole("group"),
    },
  },
  {
    name: "CidrInput",
    component: CidrInput,
    control: () => screen.getByRole("textbox"),
    reset: { initial: "10.0.0.0/16", typed: "9", events: ["input", "change"] },
    state: {},
    fluid: {
      className: "bx--text-input--fluid",
      wrapper: ".bx--text-input__field-wrapper",
    },
  },
  {
    name: "CopyInput",
    component: CopyInput,
    control: () => screen.getByRole("textbox"),
    fluid: {
      className: "bx--text-input--fluid",
      wrapper: ".bx--text-input__field-wrapper",
      ignoredWith: { inline: true },
      skip: { validation: "read-only; has no invalid or warning state" },
    },
    selectOnFocus: { value: "hello world" },
    fluidSkeleton: { component: FluidCopyInputSkeleton, ...textInputSkeleton },
  },
  {
    name: "Slider",
    component: Slider,
    // The thumb and the number input both carry the state. A read-only slider
    // swaps the input for text.
    control: () => [
      screen.getByRole("slider"),
      ...screen.queryAllByRole("spinbutton"),
    ],
    state: { errorAttribute: "aria-describedby" },
  },
  {
    name: "RangeSlider",
    component: RangeSlider,
    control: () => [
      ...screen.getAllByRole("slider"),
      ...screen.queryAllByRole("spinbutton"),
    ],
    state: { errorAttribute: "aria-describedby" },
  },
  {
    name: "DatePicker",
    component: DatePickerField,
    props: { datePickerType: "single" },
    control: () => screen.getByRole("textbox"),
    root: datePickerInputRoot,
    fluid: {
      className: "bx--date-picker--fluid",
      wrapper: ".bx--date-picker-container",
    },
  },
  {
    name: "DatePickerInput",
    component: DatePickerField,
    control: () => screen.getByRole("textbox"),
    root: datePickerInputRoot,
    state: {},
    selectOnFocus: { value: "01/01/2023" },
    reset: { initial: "01/01/2023", typed: "x", events: ["input", "change"] },
  },
  {
    name: "DateTimePicker",
    component: DateTimePicker,
    control: () => [screen.getByRole("textbox"), screen.getByRole("combobox")],
    state: {},
    fluid: {
      className: "bx--date-time-picker--fluid",
      wrapper: ".bx--date-time-picker__field",
    },
  },
  {
    name: "TagInput",
    component: TagInput,
    control: () => screen.getByRole("textbox"),
    state: {},
  },
  {
    name: "PeoplePicker",
    component: PeoplePicker,
    control: () => screen.getByRole("combobox"),
    state: {},
  },
  {
    name: "Toggle",
    component: Toggle,
    control: () => screen.getByRole("switch"),
    state: { errorAttribute: "aria-describedby" },
  },
  {
    name: "Checkbox",
    component: Checkbox,
    control: () => screen.getByRole("checkbox"),
    state: { errorAttribute: "aria-describedby" },
  },
  {
    name: "CheckboxGroup",
    component: CheckboxGroupField,
    // Each checkbox is marked invalid; the fieldset carries the messages.
    control: () => screen.getAllByRole("checkbox"),
    state: {
      errorAttribute: "aria-describedby",
      described: () => screen.getByRole("group"),
    },
  },
  {
    name: "RadioButtonGroup",
    component: RadioButtonGroupField,
    // The radiogroup is marked invalid; each radio carries the messages.
    control: () => screen.getByRole("radiogroup"),
    state: {
      errorAttribute: "aria-describedby",
      described: () => screen.getAllByRole("radio"),
    },
  },
  {
    name: "SurveyScale",
    component: SurveyScaleField,
    // The group is marked invalid and carries every message.
    control: () => screen.getByRole("radiogroup"),
    state: { errorAttribute: "aria-describedby" },
  },
  {
    name: "LikertMatrix",
    component: LikertMatrixField,
    // The fieldset is marked invalid and carries every message.
    control: () => screen.getByRole("group"),
    state: { errorAttribute: "aria-describedby" },
  },
  {
    name: "TileGroup",
    component: TileGroupField,
    // The group is marked invalid and carries every message.
    control: () => screen.getByRole("radiogroup"),
    state: { errorAttribute: "aria-describedby", readonly: false },
  },
  {
    name: "SelectableTileGroup",
    component: SelectableTileGroupField,
    // Each checkbox is marked invalid; the fieldset carries the messages.
    control: () => screen.getAllByRole("checkbox"),
    root: () => screen.getByRole("group"),
    state: {
      errorAttribute: "aria-describedby",
      described: () => screen.getByRole("group"),
      readonly: false,
    },
  },
];

const NOT_A_TEXT_FIELD = "not a text field; covered by its own form tests";
const NOT_AUDITED =
  "covered by its own tests; not audited against the contract yet";

export const exempt: Exemptions = {
  fluid: {
    DateRangePicker:
      "a button that opens a dialog, with its error below it in both variants",
    TimeRangePicker:
      "a button that draws its own label, which its own tests cover",
  },
  state: {
    FileField:
      "a button takes no aria-invalid; its own tests cover the messages",
    IntlPicker: "the shared base of the pickers, which each have a case",
    InputGroup: NOT_AUDITED,
    ListBox: "a wrapper with no control of its own",
    ProposedChange: "a wrapper with no control of its own",
    StarRating: NOT_AUDITED,
    TileGroupMessage:
      "draws the messages of TileGroup and SelectableTileGroup, which each have a case",
  },
  reset: {
    AddressForm: "restores its first address, which its own tests cover",
    DateTimePicker: "restores its two halves, which its own tests cover",
    LikertMatrix: NOT_A_TEXT_FIELD,
    TreeSelect: "restores its selection, which its own tests cover",
    NumberInput: "keeps its value on reset unless allowEmpty is set",
    Checkbox: NOT_A_TEXT_FIELD,
    DataTable: NOT_A_TEXT_FIELD,
    FileField: "resets to no file, which its own tests cover",
    FileUploaderButton: NOT_A_TEXT_FIELD,
    FileUploaderDropContainer: NOT_A_TEXT_FIELD,
    RadioButton: NOT_A_TEXT_FIELD,
    RadioButtonGroup: NOT_A_TEXT_FIELD,
    RadioTile: NOT_A_TEXT_FIELD,
    SelectableTagGroup: "restores its selection, which its own tests cover",
    SelectableTile: NOT_A_TEXT_FIELD,
    StarRating: NOT_A_TEXT_FIELD,
    StructuredList: NOT_A_TEXT_FIELD,
    PeoplePicker: NOT_A_TEXT_FIELD,
    TagInput: NOT_A_TEXT_FIELD,
    SurveyScale: NOT_A_TEXT_FIELD,
    TileGroup: NOT_A_TEXT_FIELD,
    ThresholdSlider: "keeps its limit, which its own tests cover",
    TimePickerField:
      "the field of a TimePicker with parse, which its own tests cover",
    Toggle: NOT_A_TEXT_FIELD,
  },
  selectOnFocus: {
    PinCodeInput: "selects the focused segment, which its own tests cover",
    HeaderSearch: "a UI shell search, not a form field",
    SearchMenu: "forwards the prop to Search",
    ToolbarSearch: "forwards the prop to Search",
    Slider: "selects its number input, which its own tests cover",
    RangeSlider: "selects its number inputs, which its own tests cover",
    TimePickerField: "TimePicker selects its text, and has a case",
  },
  fluidSkeleton: {
    ComboBox:
      "nests its field placeholder in a list box shape the contract doesn't model",
    DatePicker:
      "wraps its label, field and calendar icon in one container the contract doesn't model",
    Dropdown:
      "nests its field placeholder in a list box shape the contract doesn't model",
    MultiSelect:
      "nests its field placeholder in a list box shape the contract doesn't model",
    TimePicker: "renders select placeholders, which its own tests cover",
  },
};
