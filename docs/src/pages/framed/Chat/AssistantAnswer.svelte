<script>
  import {
    ActionBar,
    ActionBarButton,
    AILabel,
    Box,
    ChatLog,
    ChatMessage,
    CodeSnippet,
    DataTable,
    PromptInput,
    Prose,
  } from "carbon-components-svelte";
  import Copy from "carbon-icons-svelte/lib/Copy.svelte";
  import Renew from "carbon-icons-svelte/lib/Renew.svelte";
  import ThumbsDown from "carbon-icons-svelte/lib/ThumbsDown.svelte";
  import ThumbsUp from "carbon-icons-svelte/lib/ThumbsUp.svelte";

  const command = `oc set resources deployment/granite-inference \\
  --limits=memory=12Gi --requests=memory=8Gi \\
  --namespace watsonx-prod`;

  let rating;
  const rate = (value) => (rating = rating === value ? undefined : value);
</script>

<Box display="flex" direction="column" height="calc(100vh - 3rem)">
  <ChatLog
    labelText="Conversation with the assistant"
    maxWidth="42rem"
    let:compact
  >
    <ChatMessage from="me" author="You">
      Why did the inference service restart twice last night?
    </ChatMessage>
    <ChatMessage variant="plain" author="Assistant" showAuthor>
      <AILabel slot="decorator" size="2xs">
        <p>It can be wrong, so check the sources before you act on it.</p>
      </AILabel>
      <svelte:fragment slot="meta">Granite 4, 14:08</svelte:fragment>
      <Prose variant={compact ? "compact" : "default"}>
        <p>
          Both restarts were out-of-memory kills. The nightly batch raised the
          peak above the <code>8 GiB</code> limit on two nodes.
        </p>
        <h3>What happened</h3>
        <DataTable
          size="short"
          headers={[
            { key: "node", value: "Node" },
            { key: "peak", value: "Peak memory", columnAlign: "end" },
            { key: "at", value: "Restarted", columnAlign: "end" },
          ]}
          rows={[
            { id: "1", node: "worker-fra-03", peak: "8.2 GiB", at: "02:14" },
            { id: "2", node: "worker-fra-07", peak: "8.1 GiB", at: "02:31" },
          ]}
        />
        <h3>What to change</h3>
        <p>
          Raise the memory limit to 12 GiB. The change needs an approval from
          the platform team.
        </p>
        <CodeSnippet type="multi" code={command} />
      </Prose>
      <ActionBar slot="footer" size="sm" labelText="Answer">
        <ActionBarButton labelText="Copy" icon={Copy} />
        <ActionBarButton
          labelText="Good answer"
          icon={ThumbsUp}
          pressed={rating === "good"}
          on:click={() => rate("good")}
        />
        <ActionBarButton
          labelText="Bad answer"
          icon={ThumbsDown}
          pressed={rating === "bad"}
          on:click={() => rate("bad")}
        />
        <ActionBarButton labelText="Try again" icon={Renew} />
      </ActionBar>
    </ChatMessage>
  </ChatLog>
  <Box
    width="100%"
    maxWidth="44rem"
    marginX="auto"
    paddingX={5}
    paddingBottom={5}
  >
    <PromptInput placeholder="Ask about your deployments" />
  </Box>
</Box>
