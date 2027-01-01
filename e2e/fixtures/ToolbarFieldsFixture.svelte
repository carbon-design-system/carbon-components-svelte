<script lang="ts">
  import {
    Button,
    ComboBox,
    ComboBoxSkeleton,
    ComboButton,
    CopyInput,
    DatePicker,
    DatePickerInput,
    Dropdown,
    DropdownSkeleton,
    InputGroup,
    MenuButton,
    MenuItem,
    Modal,
    MultiSelect,
    MultiSelectSkeleton,
    NumberInput,
    OverflowMenu,
    OverflowMenuItem,
    Popover,
    Search,
    SearchSkeleton,
    Select,
    SelectItem,
    SelectSkeleton,
    TextInput,
    TextInputSkeleton,
    Toolbar,
    ToolbarContent,
    ToolbarSearch,
  } from "carbon-components-svelte";

  const sizes = ["default", "sm", "xs"] as const;
  const items = [
    { id: "all", text: "All banks" },
    { id: "degraded", text: "Degraded" },
  ];
  let popoverOpen = true;
  let modalOpen = false;
</script>

<div class="scroll">
  <div class="wide">
    {#each sizes as size (size)}
      <h2>{size}</h2>
      <Toolbar {size} data-testid="fields-{size}">
        <ToolbarContent>
          <TextInput hideLabel labelText="Name" placeholder="Name" />
          <Dropdown hideLabel labelText="State" selectedId="all" {items} />
          <ComboBox hideLabel labelText="Bank" placeholder="Bank" {items} />
          <MultiSelect hideLabel labelText="Stage" label="Stage" {items} />
          <Select hideLabel labelText="Country">
            <SelectItem value="de" text="Germany" />
          </Select>
          <InputGroup hideLegend legendText="Amount">
            <TextInput hideLabel labelText="Amount" placeholder="Amount" />
            <Button kind="tertiary">Apply</Button>
          </InputGroup>
        </ToolbarContent>
      </Toolbar>
      <Toolbar {size} data-testid="more-{size}">
        <ToolbarContent>
          <Dropdown
            type="inline"
            hideLabel
            labelText="State"
            selectedId="all"
            {items}
          />
          <MultiSelect
            type="inline"
            hideLabel
            labelText="Stage"
            label="Stage"
            {items}
          />
          <Search labelText="Find" placeholder="Find" />
          <NumberInput hideLabel labelText="Count" value={4} />
          <CopyInput hideLabel labelText="Key" value="a1b2" />
          <DatePicker datePickerType="single">
            <DatePickerInput
              hideLabel
              labelText="Day"
              placeholder="mm/dd/yyyy"
            />
          </DatePicker>
        </ToolbarContent>
      </Toolbar>
      <Toolbar {size} data-testid="skeletons-{size}">
        <ToolbarContent>
          <TextInputSkeleton hideLabel />
          <DropdownSkeleton hideLabel />
          <ComboBoxSkeleton hideLabel />
          <MultiSelectSkeleton hideLabel />
          <SelectSkeleton hideLabel />
          <SearchSkeleton />
        </ToolbarContent>
      </Toolbar>
      <Toolbar {size} data-testid="buttons-{size}">
        <ToolbarContent>
          <ToolbarSearch persistent />
          <TextInput
            size="xs"
            hideLabel
            labelText="Own size"
            placeholder="Own size"
          />
          <OverflowMenu>
            <OverflowMenuItem text="Export" />
          </OverflowMenu>
          <MenuButton labelText="Actions"
            ><MenuItem labelText="Edit" /></MenuButton
          >
          <ComboButton labelText="Save"
            ><MenuItem labelText="Save as" /></ComboButton
          >
          <Button kind="ghost">Reset</Button>
          <Button>Add</Button>
        </ToolbarContent>
      </Toolbar>
      <Toolbar {size} data-testid="error-{size}">
        <ToolbarContent>
          <ToolbarSearch persistent />
          <Dropdown hideLabel labelText="State" selectedId="all" {items} />
          <TextInput
            hideLabel
            labelText="Code"
            value="x"
            invalid
            invalidText="Too short"
          />
          <TextInput hideLabel labelText="Name" placeholder="Name" />
          <Dropdown
            type="inline"
            hideLabel
            labelText="Stage"
            selectedId="all"
            {items}
          />
          <InputGroup hideLegend legendText="Amount">
            <TextInput hideLabel labelText="Amount" placeholder="Amount" />
            <Button kind="tertiary">Apply</Button>
          </InputGroup>
          <Button>Add</Button>
        </ToolbarContent>
      </Toolbar>
    {/each}
    <h2>Group with a size of its own</h2>
    <Toolbar size="xs">
      <ToolbarContent>
        <InputGroup size="sm" hideLegend legendText="Rate" data-testid="group">
          <TextInput hideLabel labelText="Rate" placeholder="Rate" />
          <Button kind="tertiary">Set</Button>
        </InputGroup>
      </ToolbarContent>
    </Toolbar>
  </div>
</div>

<h2>Popover and dialog</h2>
<Toolbar size="xs">
  <ToolbarContent>
    <div data-testid="popover" style:position="relative">
      <Button kind="ghost" on:click={() => (popoverOpen = !popoverOpen)}
        >Filter</Button
      >
      <Popover open={popoverOpen} align="bottom">
        <div class="panel">
          <TextInput hideLabel labelText="In a popover" />
        </div>
      </Popover>
    </div>
    <Button on:click={() => (modalOpen = true)}>Open</Button>
    <Modal bind:open={modalOpen} modalHeading="Bank" passiveModal>
      <TextInput hideLabel labelText="In a dialog" />
    </Modal>
  </ToolbarContent>
</Toolbar>

<style>
  .scroll {
    overflow-x: auto;
  }

  .wide {
    inline-size: 90rem;
  }

  .panel {
    padding: 1rem;
  }

  h2 {
    margin-block: 1rem 0.25rem;
  }
</style>
