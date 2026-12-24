<script lang="ts">
  import {
    Button,
    ChatDivider,
    ChatLog,
    ChatMessage,
    ChatTask,
    PromptInput,
    Stack,
  } from "carbon-components-svelte";
  import Close from "carbon-icons-svelte/lib/Close.svelte";
  import Pause from "carbon-icons-svelte/lib/Pause.svelte";
  import Play from "carbon-icons-svelte/lib/Play.svelte";
  import Renew from "carbon-icons-svelte/lib/Renew.svelte";
  import Reply from "carbon-icons-svelte/lib/Reply.svelte";
  import StopOutline from "carbon-icons-svelte/lib/StopOutline.svelte";

  const steps = [
    "Move the nightly batch to 04:00",
    "Raise the memory limit to 12 GiB",
    "Restart the pods, one node at a time",
    "Watch the memory for five minutes",
    "Write the summary for the change request",
  ];

  type Status = "active" | "waiting" | "paused" | "error" | "finished";
  const states: ReadonlyArray<{
    status: Status;
    value?: number;
    detailText: string;
    action?: string;
    icon?: typeof Pause;
  }> = [
    { status: "active", detailText: "Step 3 of 5" },
    {
      status: "waiting",
      value: 0.52,
      detailText: "Two pods are still in use, step 3 of 5",
      action: "Answer",
      icon: Reply,
    },
    {
      status: "paused",
      value: 0.52,
      detailText: "Six of ten nodes are done",
      action: "Resume",
      icon: Play,
    },
    {
      status: "error",
      value: 0.52,
      detailText: "ibm-node-07 didn't come back",
      action: "Retry",
      icon: Renew,
    },
    {
      status: "finished",
      detailText: "In 12 minutes, at 14:57",
      action: "Close",
      icon: Close,
    },
  ];

  let open = false;
</script>

<Stack gap={7}>
  <div
    data-testid="chat"
    style="display: flex; flex-direction: column; height: 460px"
  >
    <ChatLog
      labelText="Conversation with the assistant"
      style="flex: 1; min-height: 0"
    >
      <ChatMessage from="me" author="You"
        >Raise the limit on the ten nodes with room.</ChatMessage
      >
      <ChatMessage author="Assistant" showAuthor>
        I do it in five steps and tell you when it is finished. It takes about
        12 minutes. You can close this page.
      </ChatMessage>
      <ChatDivider>Today</ChatDivider>
    </ChatLog>
    <ChatTask
      {steps}
      currentIndex={2}
      value={0.52}
      detailText="About 8 min left, step 3 of 5"
      stepText="Node 6 of 10"
      bind:open
    >
      <Button slot="action" kind="ghost" size="small" icon={Pause}>Pause</Button
      >
      <Button kind="danger-ghost" size="small" icon={StopOutline}
        >Stop after this node</Button
      >
    </ChatTask>
    <PromptInput
      labelText="Message"
      placeholder="Ask something else meanwhile"
    />
  </div>
  {#each states as { action, icon, ...state } (state.status)}
    <ChatTask
      {steps}
      currentIndex={2}
      labelText="Task, {state.status}"
      {...state}
    >
      <svelte:fragment slot="action">
        {#if action}
          <Button kind="ghost" size="small" {icon}>{action}</Button>
        {/if}
      </svelte:fragment>
    </ChatTask>
  {/each}
  <ChatTask
    {steps}
    open
    currentIndex={2}
    value={0.52}
    status="waiting"
    labelText="Task with its plan"
    detailText="Two pods are still in use, step 3 of 5"
  />
</Stack>
