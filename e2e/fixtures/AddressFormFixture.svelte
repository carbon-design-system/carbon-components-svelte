<script lang="ts">
  import {
    AddressForm,
    addressRules,
    Button,
    createForm,
    ErrorSummary,
    FluidForm,
    Form,
    formatAddress,
    FormRow,
    FormSection,
    TextInput,
  } from "carbon-components-svelte";
  import type { ComponentProps } from "svelte";

  type AddressValue = NonNullable<ComponentProps<AddressForm>["value"]>;

  const PAYEES: Record<string, { name: string; address: AddressValue }> = {
    DE: {
      name: "Rheinwerk Logistik GmbH",
      address: {
        country: "DE",
        lines: ["Rheinuferstraße 12"],
        postalCode: "50667",
        locality: "Köln",
      },
    },
    US: {
      name: "Tidewater Freight Inc.",
      address: {
        country: "US",
        lines: ["1840 Granby St", "Suite 300"],
        locality: "Norfolk",
        region: "VA",
        postalCode: "23517",
      },
    },
    GB: {
      name: "Harrow & Finch Ltd",
      address: {
        country: "GB",
        lines: ["27 Mill Lane"],
        locality: "Leeds",
        postalCode: "LS1 4DY",
      },
    },
    MX: {
      name: "Astilleros del Pacífico",
      address: {
        country: "MX",
        lines: ["Av. Insurgentes 210"],
        postalCode: "31000",
        locality: "Chihuahua",
        region: "Chih.",
      },
    },
    JP: {
      name: "青葉精機株式会社",
      address: {
        country: "JP",
        postalCode: "980-0021",
        region: "宮城県",
        locality: "仙台市青葉区",
        lines: ["中央3-2-1", "青葉ビル8F"],
      },
    },
    BR: {
      name: "Serra Azul Comércio Ltda.",
      address: {
        country: "BR",
        lines: ["Rua das Palmeiras, 410"],
        dependentLocality: "Botafogo",
        locality: "Rio de Janeiro",
        region: "RJ",
        postalCode: "22270-070",
      },
    },
  };

  const params = new URLSearchParams(window.location.search);
  const payee = PAYEES[params.get("country") ?? "DE"];
  const isFluid = params.has("fluid");
  const maxWidth = params.has("narrow")
    ? "22rem"
    : `${params.get("width") ?? 672}px`;

  const form = createForm({
    id: "payee",
    initialValues: {
      company: payee.name,
      address: params.has("empty")
        ? { country: payee.address.country }
        : payee.address,
    },
    required: { company: "Enter the company." },
    rules: addressRules("address"),
    submit: () => {},
  });
  const company = form.field("company");
  const address = form.field("address");
  const { errorList } = form;

  $: written = formatAddress({
    ...$address.value,
    organization: $company.value,
  });
</script>

<div style="max-width: {maxWidth}">
  <svelte:component this={isFluid ? FluidForm : Form} actions={[form.node]}>
    <ErrorSummary
      title="Fix {$errorList.length} errors"
      errors={$errorList}
      style="margin-bottom: 2rem"
    />
    <FormSection titleText="Account">
      <FormRow>
        <TextInput
          labelText="Company"
          bind:value={$company.value}
          {...$company.props}
        />
      </FormRow>
    </FormSection>
    <FormSection titleText="Address">
      <AddressForm
        id={$address.props.id}
        errors={$address.errors}
        disabled={params.has("disabled")}
        bind:value={$address.value}
      />
    </FormSection>
    <Button type="submit">Add recipient</Button>
  </svelte:component>
  <p
    dir="auto"
    data-testid="written"
    style="margin-top: 2rem; white-space: pre-line"
  >
    {written.join("\n")}
  </p>
</div>
