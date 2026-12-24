<script lang="ts">
  import "carbon-components-svelte/css/prose.css";
  import {
    ActionBar,
    ActionBarButton,
    AILabel,
    Button,
    ChatDivider,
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

  const params = new URLSearchParams(location.search);
  if (params.get("dir") === "rtl") document.documentElement.dir = "rtl";
  // `?turns=500` is a long conversation.
  const turns = Number(params.get("turns") ?? 1);

  const question =
    "Why did the watsonx.ai inference service restart twice last night?";
  const command =
    "oc set resources deployment/granite-inference \\\n  --limits=memory=12Gi --requests=memory=8Gi \\\n  --namespace watsonx-prod";
  const headers = [
    { key: "node", value: "Node" },
    { key: "peak", value: "Peak memory", columnAlign: "end" },
    { key: "at", value: "Restarted", columnAlign: "end" },
  ] as const;
  const rows = [
    { id: "1", node: "worker-fra-03", peak: "8.2 GiB", at: "02:14" },
    { id: "2", node: "worker-fra-07", peak: "8.1 GiB", at: "02:31" },
  ];

  let reply = "";
  let streaming = params.has("streaming");
  let sent: string[] = [];

  function grow() {
    reply += "The other four use less than 1 GiB together. ";
  }
</script>

<div style="display: flex; height: 100vh; flex-direction: column">
  <ChatLog
    labelText="Conversation with the assistant"
    maxWidth="42rem"
    data-testid="log"
    let:compact
  >
    <ChatDivider>Today</ChatDivider>
    {#each { length: turns } as _, turn}
      <ChatMessage from="me" author="You" data-testid="question-{turn}"
        >{question}</ChatMessage
      >
      <ChatMessage
        variant="plain"
        author="Assistant"
        showAuthor
        data-testid="answer-{turn}"
      >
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
          <DataTable size="short" {headers} {rows} />
          <h3>What to change</h3>
          <ol>
            <li>Raise the memory limit to 12 GiB.</li>
            <li>Move the batch to 04:00, when fewer requests run.</li>
          </ol>
          <CodeSnippet type="multi" code={command} />
          <p>The first change needs an approval from the platform team.</p>
        </Prose>
        <ActionBar slot="footer" size="sm" labelText="Answer">
          <ActionBarButton labelText="Copy" icon={Copy} />
          <ActionBarButton labelText="Good answer" icon={ThumbsUp} />
          <ActionBarButton labelText="Bad answer" icon={ThumbsDown} />
          <ActionBarButton labelText="Try again" icon={Renew} />
        </ActionBar>
      </ChatMessage>
    {/each}
    <ChatMessage from="me" author="You" data-testid="question-next"
      >Which services share those nodes?</ChatMessage
    >
    <ChatMessage
      variant="plain"
      author="Assistant"
      showAuthor
      {streaming}
      status={params.has("failed") ? "failed" : undefined}
      statusText={() => "The connection was lost. The answer is not complete."}
      retryText="Continue"
      data-testid="answer-next"
    >
      <Prose variant={compact ? "compact" : "default"}>
        <p>
          Five services share them. The largest is <code>embeddings-api</code>.
          {reply}
        </p>
      </Prose>
    </ChatMessage>
    {#each sent as text}
      <ChatMessage from="me" author="You">{text}</ChatMessage>
    {/each}
    {#if params.has("typing")}
      <ChatMessage variant="plain" author="Assistant" showAuthor typing />
    {/if}
  </ChatLog>
  <div
    style="box-sizing: border-box; width: 100%; max-width: 44rem; padding: 0 1rem 1rem; margin: 0 auto"
  >
    <PromptInput
      placeholder="Ask about your deployments"
      data-testid="composer"
      on:submit={({ detail }) => (sent = [...sent, detail.text])}
    />
    {#if streaming}
      <Button size="small" kind="ghost" data-testid="grow" on:click={grow}
        >More text</Button
      >
      <Button
        size="small"
        kind="ghost"
        data-testid="stop"
        on:click={() => (streaming = false)}>End</Button
      >
    {/if}
  </div>
</div>
