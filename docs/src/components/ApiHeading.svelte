<script lang="ts">
  export let id: string;
</script>

<h2 {id} class="bx--type-heading-04">
  <slot />
  <a class="heading-anchor" href="#{id}" aria-label="Copy link to this heading"
    >#</a
  >
</h2>
