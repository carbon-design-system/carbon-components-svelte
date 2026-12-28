<script>
  import { NumberRangeInput } from "carbon-components-svelte";

  const messages = {
    belowMin: "Saisissez {limit} ou plus.",
    aboveMax: "Saisissez {limit} ou moins.",
    step: "Utilisez des pas entiers, comme {limit}.",
    crossedMin: "Ne doit pas dépasser le maximum, {limit}.",
    crossedMax: "Ne doit pas être inférieur au minimum, {limit}.",
    requiredMin: "Saisissez un minimum.",
    requiredMax: "Saisissez un maximum.",
    misplacedSeparator: "Saisissez un nombre comme {limit}.",
  };

  const translateWithId = (id, { limit }) =>
    messages[id].replace("{limit}", limit);
</script>

<NumberRangeInput
  labelText="Prix"
  minLabelText="Minimum"
  maxLabelText="Maximum"
  min={0}
  max={100}
  locale="fr-FR"
  value={[null, 250]}
  {translateWithId}
/>
