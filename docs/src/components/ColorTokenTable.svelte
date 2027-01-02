<script lang="ts">
  import {
    Box,
    CopyText,
    Stack,
    StructuredList,
    StructuredListBody,
    StructuredListCell,
    StructuredListHead,
    StructuredListRow,
    Tag,
    Text,
  } from "carbon-components-svelte";
  import { themes } from "carbon-components-svelte/src/Theme/Theme.svelte";
  import type { CarbonTheme } from "carbon-components-svelte/tokens";
  import { colorTokens } from "carbon-components-svelte/tokens";
  import { DOC_THEMES } from "../store";
  import type { ColorRow } from "../token-reference";
  import TokenName from "./TokenName.svelte";

  export let label: string;
  export let rows: ColorRow[];
  export let currentTheme: CarbonTheme;
</script>

<Box overflowX="auto" class="token-scroll color-token-scroll">
  <div class="color-token-body">
    <StructuredList
      condensed
      flush
      class="token-table"
      aria-label="{label} tokens"
    >
      <StructuredListHead>
        <StructuredListRow head>
          <StructuredListCell head class="token-name-column">
            Token
          </StructuredListCell>
          {#each DOC_THEMES as theme (theme)}
            <StructuredListCell head>
              <Stack
                orientation="horizontal"
                gap={3}
                align="center"
                wrap="wrap"
              >
                {themes[theme]}
                {#if theme === currentTheme}
                  <Tag size="xs" type="blue" inline>Current</Tag>
                {/if}
              </Stack>
            </StructuredListCell>
          {/each}
        </StructuredListRow>
      </StructuredListHead>
      <StructuredListBody>
        {#each rows as row (row.name)}
          <StructuredListRow>
            <StructuredListCell>
              <TokenName name={row.name} />
            </StructuredListCell>
            {#each DOC_THEMES as theme (theme)}
              {@const value = row.values[theme]}
              <StructuredListCell>
                <Stack gap={2}>
                  <!-- Translucent values draw over the theme's background. -->
                  <span
                    class="token-swatch"
                    style:--token-swatch={value}
                    style:--token-swatch-background={colorTokens.background[
                      theme
                    ]}
                    aria-hidden="true"
                  ></span>
                  <CopyText
                    text={value}
                    iconDescription="Copy {themes[theme]} value"
                  >
                    <Text tag="span" type="label-01" color="secondary">
                      {value}
                    </Text>
                  </CopyText>
                </Stack>
              </StructuredListCell>
            {/each}
          </StructuredListRow>
        {/each}
      </StructuredListBody>
    </StructuredList>
  </div>
</Box>

<style>
  .color-token-body {
    min-width: 48rem;
  }

  /* A hex and its copy button need 5rem, so they stay on one line. */
  .color-token-body :global(.bx--structured-list-td:not(:first-child)) {
    padding-right: var(--cds-spacing-03);
  }

  /* Here the theme picker leaves the table less than 48rem. */
  @media (min-width: 80rem) and (max-width: 83.98rem) {
    .color-token-body {
      min-width: 40rem;
    }

    .color-token-body :global(.bx--structured-list-th) {
      width: 6rem;
    }

    .color-token-body :global(.token-name-column) {
      width: auto;
    }
  }

  .token-swatch {
    display: block;
    height: var(--cds-spacing-07);
    border: 1px solid var(--cds-border-subtle-01);
    background:
      linear-gradient(var(--token-swatch), var(--token-swatch)),
      var(--token-swatch-background);
    /* The swatch is the content: keep its colors in forced colors mode. */
    forced-color-adjust: none;
  }
</style>
