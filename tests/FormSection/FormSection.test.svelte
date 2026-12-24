<script lang="ts">
  import FormSection from "carbon-components-svelte/FormSection/FormSection.svelte";
  import Section from "carbon-components-svelte/Heading/Section.svelte";
  import TextInput from "carbon-components-svelte/TextInput/TextInput.svelte";

  export let headingLevel: 1 | 2 | 3 | 4 | 5 | 6 | undefined = undefined;
</script>

<FormSection
  {headingLevel}
  titleText="Schedule"
  descriptionText="You can change it later."
>
  <TextInput labelText="Day" />
</FormSection>
<Section level={2}>
  <FormSection titleText="Access" />
</Section>
<FormSection data-testid="plain">
  <TextInput labelText="Note" />
</FormSection>
