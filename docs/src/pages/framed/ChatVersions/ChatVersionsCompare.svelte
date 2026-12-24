<script>
  import {
    Button,
    ChatLog,
    ChatMessage,
    Column,
    Grid,
    Row,
    Stack,
  } from "carbon-components-svelte";

  const answers = [
    {
      model: "Granite 4",
      text: "It restarted four times in November, always during the nightly batch.",
    },
    {
      model: "Llama 4",
      text: "There were four restarts in November. All of them were out-of-memory kills.",
    },
  ];
  let chosen;
</script>

<ChatLog labelText="Conversation with the assistant">
  <ChatMessage from="me" author="You">
    How often did it restart in November?
  </ChatMessage>
  {#if chosen}
    <ChatMessage variant="plain" author={chosen.model} showAuthor>
      {chosen.text}
    </ChatMessage>
  {:else}
    <ChatMessage variant="plain" author="Two answers">
      <Grid fullWidth noGutter>
        <Row>
          {#each answers as answer (answer.model)}
            <Column sm={4} md={4} lg={8}>
              <Stack gap={5}>
                <strong>{answer.model}</strong>
                <p>{answer.text}</p>
                <Button
                  kind="tertiary"
                  size="small"
                  on:click={() => (chosen = answer)}
                >
                  Go on with {answer.model}
                </Button>
              </Stack>
            </Column>
          {/each}
        </Row>
      </Grid>
    </ChatMessage>
  {/if}
</ChatLog>
