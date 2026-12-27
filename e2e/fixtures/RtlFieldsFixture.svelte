<script lang="ts">
  import {
    AILabel,
    CidrInput,
    ComboBox,
    ContainedList,
    ContainedListItem,
    CopyInput,
    DataTable,
    DatePicker,
    DatePickerInput,
    FileDownloadItem,
    FileUploader,
    FileUploaderItem,
    HeaderSearch,
    MultiSelect,
    NumberInput,
    PasswordInput,
    PinCodeInput,
    RangeSlider,
    Search,
    Select,
    SelectItem,
    Slider,
    TagInput,
    TextArea,
    TextInput,
    TimePicker,
    TimePickerSelect,
    Toolbar,
    ToolbarContent,
    ToolbarSearch,
  } from "carbon-components-svelte";
  import DocumentPdf from "carbon-icons-svelte/lib/DocumentPdf.svelte";

  const headers = [{ key: "name", value: "Name" }] as const;
  const rows = [{ id: "a", name: "Load balancer" }];
  const items = [{ id: "us-east", text: "US East" }];
  const files = [new File(["name,qty"], "invoice-0934.csv")];
</script>

<!-- One field per case, each a fixed width so its parts can be measured
     from its own edges in either direction. -->
<div class="cases">
  <div data-testid="text-invalid">
    <TextInput
      labelText="Service name"
      value="billing-api"
      invalid
      invalidText="Name is taken"
    />
  </div>
  <div data-testid="text-warn">
    <TextInput
      labelText="Service name"
      value="billing-api"
      warn
      warnText="Name is close to the limit"
    />
  </div>
  <div data-testid="text-readonly">
    <TextInput labelText="Service name" value="billing-api" readonly />
  </div>
  <div data-testid="text-decorator">
    <TextInput labelText="Service name" value="billing-api" invalid>
      <AILabel slot="decorator" />
    </TextInput>
  </div>
  <div data-testid="text-inline">
    <TextInput inline labelText="Region" value="us-east" />
  </div>
  <div data-testid="password">
    <PasswordInput labelText="API key" value="sk-live-4242" />
  </div>
  <div data-testid="password-sm">
    <PasswordInput size="sm" labelText="API key" value="sk-live-4242" />
  </div>
  <div data-testid="password-invalid">
    <PasswordInput
      labelText="API key"
      value="sk-live-4242"
      invalid
      invalidText="Key expired"
    />
  </div>
  <div data-testid="password-readonly">
    <PasswordInput labelText="API key" value="sk-live-4242" readonly />
  </div>
  <div data-testid="copy">
    <CopyInput labelText="Webhook URL" value="https://hooks.example.com/42" />
  </div>
  <div data-testid="copy-sm">
    <CopyInput
      size="sm"
      labelText="Webhook URL"
      value="https://hooks.example.com/42"
    />
  </div>
  <div data-testid="number">
    <NumberInput labelText="Replicas" value={3} />
  </div>
  <div data-testid="number-invalid">
    <NumberInput
      labelText="Replicas"
      value={3}
      invalid
      invalidText="Too many replicas"
    />
  </div>
  <div data-testid="number-sm-warn">
    <NumberInput
      size="sm"
      labelText="Replicas"
      value={3}
      warn
      warnText="Close to the quota"
    />
  </div>
  <div data-testid="number-nosteppers-invalid">
    <NumberInput
      hideSteppers
      labelText="Replicas"
      value={3}
      invalid
      invalidText="Too many replicas"
    />
  </div>
  <div data-testid="number-readonly-nosteppers">
    <NumberInput hideSteppers readonly labelText="Replicas" value={3} />
  </div>
  <div data-testid="number-decorator">
    <NumberInput labelText="Replicas" value={3} invalid>
      <AILabel slot="decorator" />
    </NumberInput>
  </div>
  <div data-testid="search">
    <Search value="incident 4012" />
  </div>
  <div data-testid="search-sm">
    <Search size="sm" value="incident 4012" />
  </div>
  <div data-testid="search-xl-invalid">
    <Search
      size="xl"
      value="incident 4012"
      invalid
      invalidText="Query is too long"
    />
  </div>
  <div data-testid="search-expandable">
    <Search expandable expanded value="incident 4012" />
  </div>
  <div data-testid="text-area-invalid">
    <TextArea
      labelText="Summary"
      value="Database failover at 02:14"
      invalid
      invalidText="Summary is required"
    />
  </div>
  <div data-testid="text-area-decorator">
    <TextArea labelText="Summary" value="Database failover at 02:14">
      <AILabel slot="decorator" />
    </TextArea>
  </div>
  <div data-testid="fluid-text-invalid">
    <TextInput
      fluid
      labelText="Service name"
      value="billing-api"
      invalid
      invalidText="Name is taken"
    />
  </div>
  <div data-testid="fluid-text-counter">
    <TextInput
      fluid
      labelText="Service name"
      value="billing-api"
      maxCount={20}
    />
  </div>
  <div data-testid="fluid-password-invalid">
    <PasswordInput
      fluid
      labelText="API key"
      value="sk-live-4242"
      invalid
      invalidText="Key expired"
    />
  </div>
  <div data-testid="fluid-copy">
    <CopyInput
      fluid
      labelText="Webhook URL"
      value="https://hooks.example.com/42"
    />
  </div>
  <div data-testid="fluid-number-invalid">
    <NumberInput
      fluid
      labelText="Replicas"
      value={3}
      invalid
      invalidText="Too many replicas"
    />
  </div>
  <div data-testid="fluid-search">
    <Search fluid labelText="Incidents" value="incident 4012" />
  </div>
  <div data-testid="fluid-search-invalid">
    <Search
      fluid
      labelText="Incidents"
      value="incident 4012"
      invalid
      invalidText="Query is too long"
    />
  </div>
  <div data-testid="fluid-text-area-invalid">
    <TextArea
      fluid
      labelText="Summary"
      value="Database failover at 02:14"
      invalid
      invalidText="Summary is required"
    />
  </div>
  <div data-testid="fluid-text-decorator">
    <TextInput fluid labelText="Service name" value="billing-api">
      <AILabel slot="decorator" />
    </TextInput>
  </div>
  <div data-testid="tag-input-invalid">
    <TagInput
      labelText="Labels"
      value={["prod"]}
      invalid
      invalidText="Too many labels"
    />
  </div>
  <div data-testid="time-picker-invalid">
    <TimePicker labelText="Start" value="09:00" invalid invalidText="Invalid" />
  </div>
  <div data-testid="toolbar-search">
    <DataTable {headers} {rows}>
      <Toolbar>
        <ToolbarContent>
          <ToolbarSearch persistent value="Load" />
        </ToolbarContent>
      </Toolbar>
    </DataTable>
  </div>
  <div data-testid="contained-list-search">
    <ContainedList labelText="Team members">
      <Search value="Jane" />
      <ContainedListItem>Jane Cooper</ContainedListItem>
    </ContainedList>
  </div>
  <div data-testid="date-picker">
    <DatePicker datePickerType="single" value="03/15/2024">
      <DatePickerInput labelText="Start date" />
    </DatePicker>
  </div>
  <div data-testid="date-picker-invalid">
    <DatePicker datePickerType="single" value="03/15/2024">
      <DatePickerInput labelText="Start date" invalid invalidText="Too early" />
    </DatePicker>
  </div>
  <div data-testid="date-picker-warn">
    <DatePicker datePickerType="single" value="03/15/2024">
      <DatePickerInput labelText="Start date" warn warnText="A holiday" />
    </DatePicker>
  </div>
  <div data-testid="date-picker-clearable">
    <DatePicker datePickerType="single" value="03/15/2024" clearable>
      <DatePickerInput labelText="Start date" />
    </DatePicker>
  </div>
  <div data-testid="date-picker-clearable-invalid">
    <DatePicker datePickerType="single" value="03/15/2024" clearable>
      <DatePickerInput labelText="Start date" invalid invalidText="Too early">
        <AILabel slot="decorator" />
      </DatePickerInput>
    </DatePicker>
  </div>
  <div data-testid="date-picker-decorator">
    <DatePicker datePickerType="single" value="03/15/2024">
      <DatePickerInput labelText="Start date">
        <AILabel slot="decorator" />
      </DatePickerInput>
    </DatePicker>
  </div>
  <div data-testid="date-picker-range">
    <DatePicker
      datePickerType="range"
      valueFrom="03/12/2024"
      valueTo="03/14/2024"
    >
      <DatePickerInput labelText="Start date" />
      <DatePickerInput labelText="End date" />
    </DatePicker>
  </div>
  <div data-testid="select">
    <Select labelText="Region">
      <SelectItem value="us-east" text="US East" />
    </Select>
  </div>
  <div data-testid="select-invalid">
    <Select labelText="Region" invalid invalidText="Unavailable">
      <SelectItem value="us-east" text="US East" />
    </Select>
  </div>
  <div data-testid="select-warn">
    <Select labelText="Region" warn warnText="Busy">
      <SelectItem value="us-east" text="US East" />
    </Select>
  </div>
  <div data-testid="select-decorator">
    <Select labelText="Region" invalid invalidText="Unavailable">
      <SelectItem value="us-east" text="US East" />
      <AILabel slot="decorator" />
    </Select>
  </div>
  <div data-testid="select-inline">
    <Select inline labelText="Region" helperText="Closest first">
      <SelectItem value="us-east" text="US East" />
    </Select>
  </div>
  <div data-testid="select-inline-invalid">
    <Select inline labelText="Region" invalid invalidText="Unavailable">
      <SelectItem value="us-east" text="US East" />
    </Select>
  </div>
  <div data-testid="fluid-select">
    <Select fluid labelText="Region">
      <SelectItem value="us-east" text="US East" />
    </Select>
  </div>

  <!-- Other fluid fields share the label and message rows. -->
  <div data-testid="fluid-select-invalid">
    <Select fluid labelText="Region" invalid invalidText="Unavailable">
      <SelectItem value="us-east" text="US East" />
    </Select>
  </div>
  <div data-testid="fluid-combo-box-invalid">
    <ComboBox
      fluid
      labelText="Region"
      {items}
      invalid
      invalidText="Unavailable"
    />
  </div>
  <div data-testid="fluid-date-picker-invalid">
    <DatePicker fluid datePickerType="single">
      <DatePickerInput labelText="Start date" invalid invalidText="Too early" />
    </DatePicker>
  </div>
  <div data-testid="fluid-time-picker-invalid">
    <TimePicker
      fluid
      labelText="Start"
      value="09:00"
      invalid
      invalidText="Invalid"
    />
  </div>
  <div data-testid="fluid-time-picker-selects">
    <TimePicker fluid labelText="Time" value="09:00">
      <TimePickerSelect labelText="Period" value="am">
        <SelectItem value="am" text="AM" />
        <SelectItem value="pm" text="PM" />
      </TimePickerSelect>
      <TimePickerSelect labelText="Timezone" value="et">
        <SelectItem value="et" text="Eastern Time (ET)" />
        <SelectItem value="pt" text="Pacific Time (PT)" />
      </TimePickerSelect>
    </TimePicker>
  </div>
  <div data-testid="fluid-pin-code-invalid">
    <PinCodeInput
      fluid
      labelText="Code"
      count={4}
      invalid
      invalidText="Wrong code"
    />
  </div>
  <div data-testid="header-search">
    <HeaderSearch />
  </div>
  <div data-testid="combo-box">
    <ComboBox labelText="Region" {items} />
  </div>
  <div data-testid="multi-select-filterable">
    <MultiSelect filterable labelText="Regions" placeholder="Filter" {items} />
  </div>
  <div data-testid="slider">
    <Slider labelText="Offset" min={-10} max={10} value={-5} />
  </div>
  <div data-testid="range-slider">
    <RangeSlider
      labelText="Window"
      min={-10}
      max={10}
      value={-5}
      valueUpper={-2}
    />
  </div>
  <div data-testid="number-negative-unit">
    <NumberInput
      labelText="Change"
      value={-5}
      locale="en-US"
      formatOptions={{ style: "unit", unit: "kilogram" }}
    />
  </div>
  <div data-testid="file-item">
    <FileUploaderItem
      name="service-agreement-2027-rheinwerk-logistik-gmbh-signed.pdf"
      fileSize={2_400_000}
      status="edit"
      invalid
      errorSubject="File size exceeds limit"
    />
  </div>
  <div data-testid="file-uploader">
    <FileUploader
      buttonLabel="Add file"
      fileSize
      size="xs"
      status="edit"
      {files}
    />
  </div>
  <div data-testid="file-download">
    <FileDownloadItem
      href="/"
      name="invoice-0934.pdf"
      fileSize={184_000}
      icon={DocumentPdf}
    />
  </div>
  <div data-testid="cidr-invalid">
    <CidrInput labelText="Subnet" value="10.240.0.5/24" />
  </div>
  <div data-testid="cidr-readonly">
    <CidrInput labelText="Subnet" readonly value="10.240.0.0/24" />
  </div>
  <div data-testid="fluid-cidr-invalid">
    <CidrInput fluid labelText="Subnet" value="10.240.0.5/24" />
  </div>
  <div data-testid="cidr-ipv6">
    <CidrInput family="ipv6" labelText="Prefix" value="2001:db8::/120" />
  </div>
</div>

<style>
  .cases > :global(div) {
    width: 20rem;
    margin-bottom: 1rem;
  }
</style>
