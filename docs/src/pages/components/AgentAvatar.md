---
components: ["AgentAvatar"]
description: Agent avatars show which software agent is at work, what it needs, and who answers for it, next to the round avatars of people.
keywords: ["bot", "AI", "assistant", "robot"]
---

<script>
  import {
    AgentAvatar,
    Stack,
    UserAvatar,
    UserAvatarGroup,
  } from "carbon-components-svelte";
</script>

## Basic

A person is a circle with initials, as in [UserAvatar](/components/UserAvatar), and an agent is a square with a creature. Set `name` for screen readers and `creature` to tell the agent apart.

<AgentAvatar name="Tax" creature={12} />

## Creatures

Set `creature` to a number from 0 to 34. Give each agent its own and store it with the agent. Don't calculate it from the name: of eight agents with creatures at random, two look the same more than half of the time.

<FileSource src="/framed/AgentAvatar/AgentAvatarCreatures" />

## Owner

Set `owner` to the person who answers for the agent, and `backgroundColor` to the color of their avatar.

<Stack orientation="horizontal" gap={3} align="center">
  <UserAvatar name="Noor Haddad" backgroundColor="purple" />
  <AgentAvatar name="Tax" creature={12} owner="Noor Haddad" backgroundColor="purple" />
  <AgentAvatar name="Bank" creature={6} owner="Noor Haddad" backgroundColor="purple" />
</Stack>

The colors, `shade="strong"` and `"auto"` are those of [UserAvatar](/components/UserAvatar#background-colors). `"auto"` takes the color from `owner`, so it matches a `UserAvatar` that takes it from the same name.

## Status

Set `status` to show what the agent is doing. An idle or paused agent has its eyes shut. One that asks, is stuck or is paused has a sign in the corner. Leave `status` out where it isn't known.

<Stack orientation="horizontal" gap={5} align="center">
  <AgentAvatar name="Tax" creature={12} backgroundColor="purple" status="active" />
  <AgentAvatar name="Tax" creature={12} backgroundColor="purple" status="idle" />
  <AgentAvatar name="Tax" creature={12} backgroundColor="purple" status="asking" />
  <AgentAvatar name="Tax" creature={12} backgroundColor="purple" status="error" />
  <AgentAvatar name="Tax" creature={12} backgroundColor="purple" status="paused" />
</Stack>

| Status | Use for | Screen readers hear |
| --- | --- | --- |
| `"active"` | It is at work | at work |
| `"idle"` | It has nothing to do | free |
| `"asking"` | It waits for an answer from a person | has a question |
| `"error"` | It can't go on | stuck |
| `"paused"` | A person stopped it | stopped |

The avatar isn't a button. When an agent asks something, put a link or a button to the question beside it.

## Sizes

Set `size` to control avatar size. The default is `"md"`. The sizes are 16, 24, 32, 48 and 64 pixels, those of `UserAvatar` except for `"xs"`, which is 16 pixels here and 20 there. At `"xs"` and `"sm"` the sign is a disc, a square or two bars.

<Stack orientation="horizontal" gap={5} align="center">
  <AgentAvatar size="xs" name="Tax" creature={12} backgroundColor="purple" status="asking" />
  <AgentAvatar size="sm" name="Tax" creature={12} backgroundColor="purple" status="asking" />
  <AgentAvatar size="md" name="Tax" creature={12} backgroundColor="purple" status="asking" />
  <AgentAvatar size="lg" name="Tax" creature={12} backgroundColor="purple" status="asking" />
  <AgentAvatar size="xl" name="Tax" creature={12} backgroundColor="purple" status="asking" />
</Stack>

## In a group

Put agents and people in one [UserAvatarGroup](/components/UserAvatarGroup). They take its `size` and count toward its `max`. A group with an agent stands side by side, since a circle on top of a square would hide part of the creature.

<UserAvatarGroup max={4}>
  <UserAvatar name="Noor Haddad" backgroundColor="purple" />
  <AgentAvatar name="Tax" creature={12} owner="Noor Haddad" backgroundColor="purple" status="asking" />
  <AgentAvatar name="Bank" creature={6} owner="Noor Haddad" backgroundColor="purple" />
  <UserAvatar name="Ada Lindqvist" backgroundColor="blue" />
  <AgentAvatar name="Hours" creature={0} owner="Ada Lindqvist" backgroundColor="blue" />
</UserAvatarGroup>

## Beside people

| Do | Why |
| --- | --- |
| Show people as circles and agents as squares everywhere | The shape tells who is a person before the name or the color does |
| Write a verb beside the name at an agent's pointer on a shared canvas, such as "Stripes counts" | The pointer shows where the agent is, not what it does there |

## Screen readers

The avatar reads as an image with the name, the status and the owner, such as "Tax, has a question, for Noor Haddad". Next to a visible name, leave out `name`, so it isn't read twice.

Set `statusText` and `ownerText` to change or translate the words.

```svelte
<AgentAvatar
  name="Steuer"
  creature={12}
  status="asking"
  owner="Noor Haddad"
  statusText={(status) => (status === "asking" ? "hat eine Frage" : "")}
  ownerText={(owner) => `für ${owner}`}
/>
```

Next to a name and a status that are both written, hide the avatar with `aria-hidden="true"`.
