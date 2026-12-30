<script>
  import { CodeHint, TextArea } from "carbon-components-svelte";

  const names = [
    { text: "amount", secondary: "number" },
    { text: "country", secondary: "string" },
    { text: "currency", secondary: "string" },
    { text: "isRefund", secondary: "boolean" },
  ];

  let ref = null;
</script>

<TextArea bind:ref labelText="Flag a payment when" rows={2} />
<CodeHint field={ref} items={names} labelText="Fields" />
