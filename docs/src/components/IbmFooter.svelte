<script lang="ts">
  /**
   * IBM's legal footer: what Carbon for IBM.com's micro footer renders,
   * without its web components, which took 64 requests and about 320 kB.
   *
   * TrustArc fills `#teconsent` with the cookie preferences link, worded
   * for the reader's region ("and do not sell or share my personal
   * information" where that applies). IBM's analytics load TrustArc
   * (`ibm-scripts.ts`), in production only.
   *
   * It takes the site's theme, one layer above the page.
   */
  const links = [
    {
      text: "Contact IBM",
      href: "https://www.ibm.com/contact?lnk=flg-cont-usen",
    },
    { text: "Privacy", href: "https://www.ibm.com/us-en/privacy" },
    {
      text: "Terms of use",
      href: "https://www.ibm.com/legal?lnk=flg-tous-usen",
    },
    {
      text: "Accessibility",
      href: "https://www.ibm.com/able/?lnk=flg-acce-usen",
    },
  ];
</script>

<footer class="ibm-footer">
  <ul aria-label="IBM legal">
    {#each links as link (link.href)}
      <li><a href={link.href}>{link.text}</a></li>
    {/each}
    <li id="teconsent"></li>
  </ul>
</footer>

<style>
  .ibm-footer {
    background: var(--cds-layer-01);
  }

  ul {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    column-gap: var(--cds-spacing-06);
    row-gap: var(--cds-spacing-02);
    min-block-size: 2.5rem;
    margin: 0;
    padding: var(--cds-spacing-03) var(--cds-spacing-07);
    list-style: none;
  }

  li:empty {
    display: none;
  }

  /* Carbon's label-01 type style. */
  a,
  li :global(a) {
    color: var(--cds-text-secondary);
    font-size: 0.75rem;
    line-height: 1rem;
    letter-spacing: 0.32px;
    text-decoration: none;
  }

  a:hover,
  li :global(a:hover) {
    color: var(--cds-text-primary);
    text-decoration: underline;
  }

  a:focus-visible,
  li :global(a:focus-visible) {
    outline: 2px solid var(--cds-focus);
    outline-offset: 2px;
  }

  @media (min-width: 66rem) {
    .ibm-footer {
      margin-inline-start: 256px;
    }
  }
</style>
