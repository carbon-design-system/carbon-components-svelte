<script>
  import {
    Content,
    Header,
    Stack,
    ThemeZone,
    UIShellContainer,
  } from "carbon-components-svelte";

  const themes = [
    { theme: "white", name: "White" },
    { theme: "g100", name: "Gray 100" },
  ];
</script>

<Stack gap={5}>
  {#each themes as { theme, name } (theme)}
    <ThemeZone {theme}>
      <UIShellContainer
        height="12rem"
        role="region"
        aria-label="Example app, {name}"
      >
        <Header companyName="Acme" platformName="Cloud" />
        <Content>
          <h3>{name}</h3>
        </Content>
      </UIShellContainer>
    </ThemeZone>
  {/each}
</Stack>
