import { render, screen } from "@testing-library/svelte";
import AddressForm from "carbon-components-svelte/AddressForm/AddressForm.svelte";
import ChangedField from "carbon-components-svelte/ChangedField/ChangedField.svelte";
import Checkbox from "carbon-components-svelte/Checkbox/Checkbox.svelte";
import CheckboxGroup from "carbon-components-svelte/Checkbox/CheckboxGroup.svelte";
import CidrInput from "carbon-components-svelte/CidrInput/CidrInput.svelte";
import CodeEditor from "carbon-components-svelte/CodeEditor/CodeEditor.svelte";
import ComboBox from "carbon-components-svelte/ComboBox/ComboBox.svelte";
import CommentField from "carbon-components-svelte/CommentField/CommentField.svelte";
import CopyInput from "carbon-components-svelte/CopyInput/CopyInput.svelte";
import CountryPicker from "carbon-components-svelte/CountryPicker/CountryPicker.svelte";
import DateCalendar from "carbon-components-svelte/DatePicker/DateCalendar.svelte";
import DateRangePicker from "carbon-components-svelte/DateRangePicker/DateRangePicker.svelte";
import DateTimePicker from "carbon-components-svelte/DateTimePicker/DateTimePicker.svelte";
import Dropdown from "carbon-components-svelte/Dropdown/Dropdown.svelte";
import DurationInput from "carbon-components-svelte/DurationInput/DurationInput.svelte";
import FieldRepeater from "carbon-components-svelte/FieldRepeater/FieldRepeater.svelte";
import FileField from "carbon-components-svelte/FileField/FileField.svelte";
import FileUploader from "carbon-components-svelte/FileUploader/FileUploader.svelte";
import FileUploaderButton from "carbon-components-svelte/FileUploader/FileUploaderButton.svelte";
import FileUploaderDropContainer from "carbon-components-svelte/FileUploader/FileUploaderDropContainer.svelte";
import FileUploaderRejections from "carbon-components-svelte/FileUploader/FileUploaderRejections.svelte";
import Filename from "carbon-components-svelte/FileUploader/Filename.svelte";
import FormGroup from "carbon-components-svelte/FormGroup/FormGroup.svelte";
import FormRequirement from "carbon-components-svelte/FormRequirement/FormRequirement.svelte";
import InlineEdit from "carbon-components-svelte/InlineEdit/InlineEdit.svelte";
import InputGroup from "carbon-components-svelte/InputGroup/InputGroup.svelte";
import LanguagePicker from "carbon-components-svelte/LanguagePicker/LanguagePicker.svelte";
import LikertMatrix from "carbon-components-svelte/LikertMatrix/LikertMatrix.svelte";
import ListBoxField from "carbon-components-svelte/ListBox/ListBoxField.svelte";
import ListBoxMenu from "carbon-components-svelte/ListBox/ListBoxMenu.svelte";
import ListBoxMenuItem from "carbon-components-svelte/ListBox/ListBoxMenuItem.svelte";
import ListBoxSelection from "carbon-components-svelte/ListBox/ListBoxSelection.svelte";
import MultiSelect from "carbon-components-svelte/MultiSelect/MultiSelect.svelte";
import NumberInput from "carbon-components-svelte/NumberInput/NumberInput.svelte";
import NumberRangeInput from "carbon-components-svelte/NumberRangeInput/NumberRangeInput.svelte";
import PeoplePicker from "carbon-components-svelte/PeoplePicker/PeoplePicker.svelte";
import PinCodeInput from "carbon-components-svelte/PinCodeInput/PinCodeInput.svelte";
import PromptInput from "carbon-components-svelte/PromptInput/PromptInput.svelte";
import RadioButton from "carbon-components-svelte/RadioButton/RadioButton.svelte";
import RecurrencePicker from "carbon-components-svelte/RecurrencePicker/RecurrencePicker.svelte";
import Search from "carbon-components-svelte/Search/Search.svelte";
import SearchMenu from "carbon-components-svelte/SearchMenu/SearchMenu.svelte";
import RangeSlider from "carbon-components-svelte/Slider/RangeSlider.svelte";
import Slider from "carbon-components-svelte/Slider/Slider.svelte";
import StarRating from "carbon-components-svelte/StarRating/StarRating.svelte";
import StructuredListCell from "carbon-components-svelte/StructuredList/StructuredListCell.svelte";
import StructuredListInput from "carbon-components-svelte/StructuredList/StructuredListInput.svelte";
import StructuredListRow from "carbon-components-svelte/StructuredList/StructuredListRow.svelte";
import SurveyScale from "carbon-components-svelte/SurveyScale/SurveyScale.svelte";
import TagInput from "carbon-components-svelte/TagInput/TagInput.svelte";
import TextArea from "carbon-components-svelte/TextArea/TextArea.svelte";
import PasswordInput from "carbon-components-svelte/TextInput/PasswordInput.svelte";
import TextInput from "carbon-components-svelte/TextInput/TextInput.svelte";
import ThemeContentSwitcher from "carbon-components-svelte/Theme/ThemeContentSwitcher.svelte";
import ThemeDropdown from "carbon-components-svelte/Theme/ThemeDropdown.svelte";
import ThemeSelect from "carbon-components-svelte/Theme/ThemeSelect.svelte";
import ThemeToggle from "carbon-components-svelte/Theme/ThemeToggle.svelte";
import TileGroup from "carbon-components-svelte/Tile/TileGroup.svelte";
import TimePicker from "carbon-components-svelte/TimePicker/TimePicker.svelte";
import TimezonePicker from "carbon-components-svelte/TimezonePicker/TimezonePicker.svelte";
import Toggle from "carbon-components-svelte/Toggle/Toggle.svelte";
import TreeSelect from "carbon-components-svelte/TreeSelect/TreeSelect.svelte";
import type { AriaEntry } from "../contract";
import DatePickerInputFixture from "../fixtures/DatePickerInput.test.svelte";
import RadioButtonGroupFixture from "../fixtures/RadioButtonGroup.test.svelte";
import SearchMenuGroupFixture from "../fixtures/SearchMenuGroup.test.svelte";
import SearchMenuItemFixture from "../fixtures/SearchMenuItem.test.svelte";
import SelectFixture from "../fixtures/Select.test.svelte";
import TimePickerSelectFixture from "../fixtures/TimePickerSelect.test.svelte";

const items = [
  { id: "1", text: "One" },
  { id: "2", text: "Two" },
];

const treeNodes = [
  { id: "1", text: "One", nodes: [{ id: "1a", text: "One A" }] },
  { id: "2", text: "Two" },
];

const OPEN_API = "open API question";

export const forms: AriaEntry[] = [
  {
    name: "Checkbox",
    render: (attrs) =>
      render(Checkbox, {
        props: { labelText: "Subscribe", helperText: "Weekly", ...attrs },
      }),
    target: () => screen.getByRole("checkbox"),
  },
  {
    name: "TextInput",
    render: (attrs) =>
      render(TextInput, {
        props: { labelText: "Name", helperText: "Full name", ...attrs },
      }),
    target: () => screen.getByRole("textbox"),
  },
  {
    name: "ComboBox",
    render: (attrs) =>
      render(ComboBox, {
        props: { items, labelText: "Fruit", helperText: "Pick one", ...attrs },
      }),
    target: () => screen.getByRole("combobox"),
  },
  {
    name: "TimezonePicker",
    render: (attrs) =>
      render(TimezonePicker, {
        props: {
          values: ["Europe/Paris", "UTC"],
          labelText: "Time zone",
          helperText: "Your zone",
          ...attrs,
        },
      }),
    target: () => screen.getByRole("combobox"),
  },
  {
    name: "CountryPicker",
    render: (attrs) =>
      render(CountryPicker, {
        props: {
          values: ["FR", "DE"],
          labelText: "Country",
          helperText: "Where you live",
          ...attrs,
        },
      }),
    target: () => screen.getByRole("combobox"),
  },
  {
    name: "LanguagePicker",
    render: (attrs) =>
      render(LanguagePicker, {
        props: {
          values: ["fr", "de"],
          labelText: "Language",
          helperText: "For messages",
          ...attrs,
        },
      }),
    target: () => screen.getByRole("combobox"),
  },
  {
    name: "CidrInput",
    render: (attrs) =>
      render(CidrInput, {
        props: {
          labelText: "Subnet",
          helperText: "A block inside the VPC",
          ...attrs,
        },
      }),
    target: () => screen.getByRole("textbox"),
  },
  {
    name: "CopyInput",
    render: (attrs) =>
      render(CopyInput, {
        props: {
          value: "token",
          labelText: "Token",
          helperText: "Keep it secret",
          ...attrs,
        },
      }),
    target: () => screen.getByRole("textbox"),
  },
  {
    name: "DateCalendar",
    render: (attrs) => render(DateCalendar, { props: attrs }),
    target: () => screen.getByRole("group"),
  },
  {
    name: "DateRangePicker",
    render: (attrs) =>
      render(DateRangePicker, {
        props: { labelText: "Period", helperText: "Two days", ...attrs },
      }),
    target: () => screen.getByRole("button"),
  },
  {
    name: "DateTimePicker",
    render: (attrs) =>
      render(DateTimePicker, {
        props: { labelText: "Starts", helperText: "Saturday", ...attrs },
      }),
    target: () => screen.getByRole("group"),
  },
  {
    name: "DatePicker",
    exempt: "container; each DatePickerInput carries its own input",
  },
  {
    name: "DatePickerInput",
    render: (attrs) => render(DatePickerInputFixture, { props: attrs }),
    target: () => screen.getByRole("textbox"),
  },
  {
    name: "Dropdown",
    render: (attrs) =>
      render(Dropdown, {
        props: { items, labelText: "Fruit", helperText: "Pick one", ...attrs },
      }),
    target: () => screen.getByRole("combobox"),
  },
  {
    name: "FileField",
    render: (attrs) =>
      render(FileField, {
        props: { labelText: "Certificate", helperText: "PEM", ...attrs },
      }),
    target: () => screen.getByRole("button"),
  },
  {
    name: "DurationInput",
    render: (attrs) =>
      render(DurationInput, {
        props: { labelText: "Length", helperText: "Per session", ...attrs },
      }),
    target: () => screen.getByRole("group"),
  },
  {
    name: "DurationInput",
    variant: "text",
    render: (attrs) =>
      render(DurationInput, {
        props: {
          mode: "text",
          labelText: "Length",
          helperText: "Per session",
          ...attrs,
        },
      }),
    target: () => screen.getByRole("textbox"),
  },
  {
    name: "FileUploader",
    render: (attrs) =>
      render(FileUploader, {
        props: {
          labelTitle: "Upload",
          labelDescription: "Max 1 MB",
          buttonLabel: "Add file",
          ...attrs,
        },
      }),
    target: () => screen.getByRole("button"),
  },
  {
    name: "FileUploaderButton",
    render: (attrs) =>
      render(FileUploaderButton, {
        props: { labelText: "Add file", ...attrs },
      }),
    target: () => screen.getByRole("button"),
  },
  {
    name: "FileUploaderDropContainer",
    render: (attrs) =>
      render(FileUploaderDropContainer, {
        props: { labelText: "Drop files here", ...attrs },
      }),
    target: () => screen.getByRole("button"),
  },
  {
    name: "FileUploaderRejections",
    render: (attrs) =>
      render(FileUploaderRejections, {
        props: {
          rejected: [{ file: new File(["a"], "a.png"), reason: "type" }],
          ...attrs,
        },
      }),
    target: () => screen.getByRole("alert"),
  },
  {
    name: "Filename",
    variant: "edit",
    render: (attrs) =>
      render(Filename, { props: { status: "edit", ...attrs } }),
    target: () => screen.getByRole("button"),
  },
  {
    name: "Filename",
    variant: "complete",
    render: (attrs) =>
      render(Filename, { props: { status: "complete", ...attrs } }),
    target: () => screen.getByRole("img"),
  },
  {
    name: "FormItem",
    exempt: "container; the slotted control takes the naming",
  },
  {
    name: "FormRequirement",
    render: (attrs) => render(FormRequirement, { props: attrs }),
    target: () => screen.getByRole("alert"),
  },
  {
    name: "InlineEdit",
    render: (attrs) =>
      render(InlineEdit, {
        props: {
          value: "Ada",
          labelText: "Name",
          editLabel: "Edit",
          saveLabel: "Save",
          cancelLabel: "Cancel",
          ...attrs,
        },
      }),
    target: () => screen.getByRole("textbox"),
  },
  {
    name: "ListBox",
    exempt: "container; ListBoxField and ListBoxMenu carry the roles",
  },
  {
    name: "ListBoxField",
    render: (attrs) => render(ListBoxField, { props: attrs }),
    target: () => screen.getByRole("combobox"),
  },
  {
    name: "ListBoxMenu",
    render: (attrs) => render(ListBoxMenu, { props: attrs }),
    target: () => screen.getByRole("listbox"),
  },
  {
    name: "ListBoxMenuItem",
    render: (attrs) => render(ListBoxMenuItem, { props: attrs }),
    target: () => screen.getByRole("option"),
  },
  {
    name: "ListBoxSelection",
    render: (attrs) => render(ListBoxSelection, { props: attrs }),
    target: () => screen.getByRole("button"),
  },
  {
    name: "ListBoxSelection",
    variant: "selection count",
    render: (attrs) =>
      render(ListBoxSelection, { props: { selectionCount: 2, ...attrs } }),
    target: () => screen.getByRole("button"),
  },
  {
    name: "MultiSelect",
    render: (attrs) =>
      render(MultiSelect, {
        props: { items, labelText: "Fruit", helperText: "Pick any", ...attrs },
      }),
    target: () => screen.getByRole("combobox"),
  },
  {
    name: "MultiSelect",
    variant: "filterable",
    render: (attrs) =>
      render(MultiSelect, {
        props: {
          items,
          filterable: true,
          labelText: "Fruit",
          helperText: "Pick any",
          ...attrs,
        },
      }),
    target: () => screen.getByRole("combobox"),
  },
  {
    name: "TreeSelect",
    render: (attrs) =>
      render(TreeSelect, {
        props: {
          nodes: treeNodes,
          labelText: "Place",
          helperText: "Pick one",
          ...attrs,
        },
      }),
    target: () => screen.getByRole("combobox"),
  },
  {
    name: "TreeSelect",
    variant: "filterable",
    render: (attrs) =>
      render(TreeSelect, {
        props: {
          nodes: treeNodes,
          filterable: true,
          labelText: "Place",
          helperText: "Pick one",
          ...attrs,
        },
      }),
    target: () => screen.getByRole("combobox"),
  },
  {
    name: "NumberInput",
    render: (attrs) =>
      render(NumberInput, {
        props: { labelText: "Count", helperText: "1 to 10", ...attrs },
      }),
    target: () => screen.getByRole("spinbutton"),
  },
  {
    name: "PasswordInput",
    render: (attrs) =>
      render(PasswordInput, {
        props: { labelText: "Password", helperText: "8+ chars", ...attrs },
      }),
    target: (result) =>
      result.container.querySelector<HTMLElement>("input") as HTMLElement,
  },
  {
    name: "NumberRangeInput",
    render: (attrs) =>
      render(NumberRangeInput, {
        props: { labelText: "Price", helperText: "In USD", ...attrs },
      }),
    target: () => screen.getByRole("group"),
  },
  {
    name: "PinCodeInput",
    render: (attrs) =>
      render(PinCodeInput, {
        props: { labelText: "Code", helperText: "Check your email", ...attrs },
      }),
    target: () => screen.getByRole("group"),
  },
  {
    name: "RadioButton",
    render: (attrs) =>
      render(RadioButton, {
        props: { labelText: "Free", value: "free", readonly: true, ...attrs },
      }),
    target: () => screen.getByRole("radio"),
  },
  {
    name: "RadioButtonGroup",
    render: (attrs) => render(RadioButtonGroupFixture, { props: attrs }),
    target: () => screen.getByRole("radiogroup"),
  },
  {
    name: "RangeSlider",
    render: (attrs) =>
      render(RangeSlider, {
        props: { labelText: "Price", helperText: "In USD", ...attrs },
      }),
    target: () => [
      ...screen.getAllByRole("slider"),
      ...screen.getAllByRole("spinbutton"),
    ],
  },
  {
    name: "RecurrencePicker",
    render: (attrs) =>
      render(RecurrencePicker, {
        props: { startDate: new Date(2026, 10, 3), ...attrs },
      }),
    target: () => screen.getByRole("group"),
  },
  {
    name: "Search",
    render: (attrs) =>
      render(Search, {
        props: { labelText: "Search", helperText: "By name", ...attrs },
      }),
    target: () => screen.getByRole("searchbox"),
  },
  {
    name: "SearchMenu",
    render: (attrs) =>
      render(SearchMenu, {
        props: { labelText: "Search", readonly: true, ...attrs },
      }),
    target: () => screen.getByRole("combobox"),
  },
  {
    name: "SearchMenuGroup",
    render: (attrs) => render(SearchMenuGroupFixture, { props: attrs }),
    target: (result) =>
      result.baseElement.querySelector<HTMLElement>(
        ".bx--search-menu-group",
      ) as HTMLElement,
  },
  {
    name: "SearchMenuItem",
    render: (attrs) => render(SearchMenuItemFixture, { props: attrs }),
    target: () => screen.getByRole("option"),
  },
  {
    name: "Select",
    render: (attrs) => render(SelectFixture, { props: attrs }),
    target: () => screen.getByRole("combobox"),
  },
  {
    name: "Slider",
    render: (attrs) =>
      render(Slider, {
        props: { labelText: "Volume", helperText: "0 to 100", ...attrs },
      }),
    target: () => [screen.getByRole("slider"), screen.getByRole("spinbutton")],
  },
  {
    name: "StructuredListCell",
    render: (attrs) => render(StructuredListCell, { props: attrs }),
    target: () => screen.getByRole("cell"),
  },
  {
    name: "StructuredListCell",
    variant: "sortable",
    render: (attrs) =>
      render(StructuredListCell, {
        props: { head: true, sortable: true, ...attrs },
      }),
    target: () => screen.getByRole("columnheader"),
    skip: {
      "aria-describedby": OPEN_API,
      "aria-labelledby": OPEN_API,
      "aria-label": OPEN_API,
    },
  },
  {
    name: "StructuredListInput",
    render: (attrs) => render(StructuredListInput, { props: attrs }),
    target: () => screen.getByRole("radio"),
  },
  {
    name: "StructuredListRow",
    render: (attrs) => render(StructuredListRow, { props: attrs }),
    target: () => screen.getByRole("row"),
  },
  {
    name: "TagInput",
    render: (attrs) =>
      render(TagInput, {
        props: { labelText: "Tags", helperText: "Press Enter", ...attrs },
      }),
    target: () => screen.getByRole("textbox"),
  },
  {
    name: "PeoplePicker",
    render: (attrs) =>
      render(PeoplePicker, {
        props: { labelText: "People", helperText: "Search", ...attrs },
      }),
    target: () => screen.getByRole("combobox"),
  },
  {
    name: "TextArea",
    render: (attrs) =>
      render(TextArea, {
        props: { labelText: "Notes", helperText: "Optional", ...attrs },
      }),
    target: () => screen.getByRole("textbox"),
  },
  {
    name: "CodeEditor",
    render: (attrs) => render(CodeEditor, { props: attrs }),
    target: () => screen.getByRole("textbox"),
  },
  {
    name: "CommentField",
    render: (attrs) => render(CommentField, { props: attrs }),
    target: () => screen.getByRole("textbox"),
  },
  {
    name: "PromptInput",
    render: (attrs) => render(PromptInput, { props: attrs }),
    target: () => screen.getByRole("textbox"),
  },
  {
    name: "TimePicker",
    render: (attrs) =>
      render(TimePicker, {
        props: { labelText: "Time", helperText: "hh:mm", ...attrs },
      }),
    target: () => screen.getByRole("textbox"),
  },
  {
    name: "TimePicker",
    variant: "parse",
    render: (attrs) =>
      render(TimePicker, {
        props: {
          parse: true,
          labelText: "Time",
          helperText: "Local time",
          ...attrs,
        },
      }),
    target: () => screen.getByRole("combobox"),
  },
  {
    name: "TimePickerSelect",
    render: (attrs) => render(TimePickerSelectFixture, { props: attrs }),
    target: () => screen.getByRole("combobox"),
  },
  {
    name: "Toggle",
    render: (attrs) =>
      render(Toggle, {
        props: { labelText: "Alerts", readonly: true, ...attrs },
      }),
    target: () => screen.getByRole("switch"),
  },
  {
    name: "ThemeToggle",
    render: (attrs) => render(ThemeToggle, { props: attrs }),
    target: () => screen.getByRole("switch"),
  },
  {
    name: "ThemeSelect",
    render: (attrs) => render(ThemeSelect, { props: attrs }),
    target: () => screen.getByRole("combobox"),
  },
  {
    name: "ThemeDropdown",
    render: (attrs) => render(ThemeDropdown, { props: attrs }),
    target: () => screen.getByRole("combobox"),
  },
  {
    name: "ThemeContentSwitcher",
    render: (attrs) => render(ThemeContentSwitcher, { props: attrs }),
    target: () => screen.getByRole("tablist"),
  },
  {
    name: "ChangedField",
    render: (attrs) =>
      render(ChangedField, { props: { "data-testid": "changed", ...attrs } }),
    target: () => screen.getByTestId("changed"),
  },
  {
    name: "AddressForm",
    render: (attrs) => render(AddressForm, { props: { ...attrs } }),
    target: () => screen.getByRole("group"),
  },
  {
    name: "FieldRepeater",
    render: (attrs) =>
      render(FieldRepeater, { props: { legendText: "People", ...attrs } }),
    target: () => screen.getByRole("group"),
  },
  {
    name: "FormGroup",
    render: (attrs) =>
      render(FormGroup, {
        props: {
          legendText: "Contact",
          message: true,
          messageText: "Pick at least one",
          ...attrs,
        },
      }),
    target: () => screen.getByRole("group"),
  },
  {
    name: "NumberInput",
    variant: "text mode",
    render: (attrs) =>
      render(NumberInput, {
        props: {
          labelText: "Price",
          helperText: "In dollars",
          allowDecimal: true,
          ...attrs,
        },
      }),
    target: () => screen.getByRole("textbox"),
  },
  {
    name: "Select",
    variant: "inline",
    render: (attrs) =>
      render(SelectFixture, { props: { inline: true, ...attrs } }),
    target: () => screen.getByRole("combobox"),
  },
  {
    name: "TimePicker",
    variant: "fluid",
    render: (attrs) =>
      render(TimePicker, {
        props: {
          fluid: true,
          labelText: "Time",
          warn: true,
          warnText: "Outside office hours",
          ...attrs,
        },
      }),
    target: () => screen.getByRole("textbox"),
  },
  {
    name: "CheckboxGroup",
    render: (attrs) =>
      render(CheckboxGroup, {
        props: { legendText: "Topics", helperText: "Pick any", ...attrs },
      }),
    target: () => screen.getByRole("group"),
  },
  {
    name: "CheckboxGroup",
    variant: "invalid",
    render: (attrs) =>
      render(CheckboxGroup, {
        props: {
          legendText: "Topics",
          invalid: true,
          invalidText: "Pick one",
          ...attrs,
        },
      }),
    target: () => screen.getByRole("group"),
  },
  {
    name: "TileGroup",
    render: (attrs) =>
      render(TileGroup, { props: { legendText: "Plans", ...attrs } }),
    target: () => screen.getByRole("radiogroup"),
  },
  {
    name: "InputGroup",
    render: (attrs) =>
      render(InputGroup, {
        props: {
          legendText: "Promo code",
          helperText: "One per order",
          ...attrs,
        },
      }),
    target: () => screen.getByRole("group"),
  },
  {
    name: "StarRating",
    render: (attrs) =>
      render(StarRating, {
        props: { legendText: "Rating", helperText: "Rate the stay", ...attrs },
      }),
    target: () => screen.getByRole("radiogroup"),
  },
  {
    name: "StarRating",
    variant: "read-only",
    render: (attrs) =>
      render(StarRating, {
        props: {
          readonly: true,
          value: 4.5,
          helperText: "212 reviews",
          ...attrs,
        },
      }),
    target: () => screen.getByRole("img"),
  },
  {
    name: "LikertMatrix",
    render: (attrs) =>
      render(LikertMatrix, {
        props: {
          legendText: "Setup",
          helperText: "Rate each statement",
          statements: [{ id: "a", text: "It was quick." }],
          ...attrs,
        },
      }),
    target: () => screen.getByRole("group"),
  },
  {
    name: "SurveyScale",
    render: (attrs) =>
      render(SurveyScale, {
        props: { legendText: "Recommend", helperText: "Be honest", ...attrs },
      }),
    target: () => screen.getByRole("radiogroup"),
  },
  {
    name: "Stepper",
    exempt:
      "container; each step's panel is named by its label, and its buttons by their text",
  },
];
