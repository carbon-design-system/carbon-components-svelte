---
description: Stacks arrange elements vertically or horizontally with a consistent gap between them, using Carbon layout tokens.
keywords: ["flex", "spacing"]
---

<script>
  import { Box, Divider, Stack, Text, Tile } from "carbon-components-svelte";
</script>

## Gap

Stacks are vertical by default. Set `orientation` to `"horizontal"` for a row. Use `gap` to pick a spacing step from 0–13, or pass a custom value such as `"22px"`. A gap of 0 omits spacing entirely; the default is step 1 (2px). Drag the slider below to preview each step.

| Gap    | Size           |
| ------ | -------------- |
| **0**  | 0 (no gap)     |
| **1**  | 0.125rem (2px) |
| **2**  | 0.25rem (4px)  |
| **3**  | 0.5rem (8px)   |
| **4**  | 0.75rem (12px) |
| **5**  | 1rem (16px)    |
| **6**  | 1.5rem (24px)  |
| **7**  | 2rem (32px)    |
| **8**  | 2.5rem (40px)  |
| **9**  | 3rem (48px)    |
| **10** | 4rem (64px)    |
| **11** | 5rem (80px)    |
| **12** | 6rem (96px)    |
| **13** | 10rem (160px)  |

### Vertical

<FileSource src="/framed/Stack/StackVerticalGap" />

### Horizontal

<FileSource src="/framed/Stack/StackHorizontalGap" />

## Custom gap value

Use an arbitrary `gap` value (for example, `"22px"`) instead of the scale.

### Vertical

<Stack gap="22px">
  <div>Item 1</div>
  <div>Item 2</div>
  <div>Item 3</div>
</Stack>

### Horizontal

<Stack orientation="horizontal" gap="22px">
  <div>Item 1</div>
  <div>Item 2</div>
  <div>Item 3</div>
</Stack>

## Alignment

Set `align` to position items along the cross-axis. For horizontal stacks, the cross-axis is vertical; for vertical stacks, it's horizontal. The default is stretch, which fills the container along that axis.

### Start (horizontal)

Aligns items to the top.

<Stack orientation="horizontal" align="start" gap={2}>
  <Box height="40px">Short</Box>
  <Box height="80px">Taller item</Box>
  <Box height="50px">Short</Box>
</Stack>

### Center (horizontal)

Centers items vertically.

<Stack orientation="horizontal" align="center" gap={2}>
  <Box height="40px" minWidth={60}>Short</Box>
  <Box height="80px" minWidth={80}>Taller item</Box>
  <Box height="50px" minWidth={60}>Short</Box>
</Stack>

### End (horizontal)

Aligns items to the bottom.

<Stack orientation="horizontal" align="end" gap={2}>
  <Box height="40px">Short</Box>
  <Box height="80px">Taller item</Box>
  <Box height="50px">Short</Box>
</Stack>

### Baseline (horizontal)

Aligns items along their text baseline.

<Stack orientation="horizontal" align="baseline" gap={2}>
  <Text tag="div" type="heading-05">Large</Text>
  <Text tag="div" type="body-compact-02">Medium</Text>
  <Text tag="div" type="label-01">Small</Text>
</Stack>

### Start (vertical)

Aligns items to the left.

<Stack orientation="vertical" align="start" gap={2}>
  <Box width={80}>Narrow</Box>
  <Box width={150}>Wider item</Box>
  <Box width={100}>Medium</Box>
</Stack>

### Center (vertical)

Centers items horizontally.

<Stack orientation="vertical" align="center" gap={2}>
  <Box width={80}>Narrow</Box>
  <Box width={150}>Wider item</Box>
  <Box width={100}>Medium</Box>
</Stack>

### End (vertical)

Aligns items to the right.

<Stack orientation="vertical" align="end" gap={2}>
  <Box width={80}>Narrow</Box>
  <Box width={150}>Wider item</Box>
  <Box width={100}>Medium</Box>
</Stack>

## Justify

Set `justify` to distribute items along the main axis. The default is start.

### Center

Aligns items to the center of the main axis.

<Stack orientation="horizontal" justify="center" gap={2}>
  <div>Item 1</div>
  <div>Item 2</div>
  <div>Item 3</div>
</Stack>

### End

Aligns items to the end of the main axis.

<Stack orientation="horizontal" justify="end" gap={2}>
  <div>Item 1</div>
  <div>Item 2</div>
  <div>Item 3</div>
</Stack>

### Space between

Distributes items evenly with the first item at the start and the last item at the end.

<Stack orientation="horizontal" justify="space-between">
  <div>Item 1</div>
  <div>Item 2</div>
  <div>Item 3</div>
</Stack>

### Space around

Distributes items evenly with equal space around each item.

<Stack orientation="horizontal" justify="space-around">
  <div>Item 1</div>
  <div>Item 2</div>
  <div>Item 3</div>
</Stack>

### Space evenly

Distributes items evenly with equal space between each item.

<Stack orientation="horizontal" justify="space-evenly">
  <div>Item 1</div>
  <div>Item 2</div>
  <div>Item 3</div>
</Stack>

## Combined align and justify

Use both `align` and `justify` to center content on both axes.

<Stack align="center" justify="center" gap={4}>
  <div>Centered</div>
  <div>Content</div>
</Stack>

## Wrap

Horizontal stacks do not wrap by default. When wrapping is enabled, `gap` applies between both columns and rows.

### Wrap

Set `wrap` to `"wrap"` to let items flow onto multiple lines when they overflow the container width.

<Box maxWidth={240}>
  <Stack orientation="horizontal" wrap="wrap" gap={3}>
    <div>Item 1</div>
    <div>Item 2</div>
    <div>Item 3</div>
    <div>Item 4</div>
    <div>Item 5</div>
    <div>Item 6</div>
  </Stack>
</Box>

### Wrap-reverse

Set `wrap` to `"wrap-reverse"` to wrap items in the reverse cross-axis direction.

<Box maxWidth={240}>
  <Stack orientation="horizontal" wrap="wrap-reverse" gap={3}>
    <div>Item 1</div>
    <div>Item 2</div>
    <div>Item 3</div>
    <div>Item 4</div>
    <div>Item 5</div>
    <div>Item 6</div>
  </Stack>
</Box>

## Inline

Set `inline` to use inline-flex so the stack shrinks to its content width instead of spanning the full container.

<Stack inline gap={3}>
  <div>Item 1</div>
  <div>Item 2</div>
  <div>Item 3</div>
</Stack>

## Divider

Place a [Divider](/components/Divider) between items to draw a rule. The gap applies on both sides, so the rule sits centered. Use a vertical divider in a horizontal stack.

### Vertical

<Stack gap={3}>
  <div>Item 1</div>
  <Divider />
  <div>Item 2</div>
  <Divider />
  <div>Item 3</div>
</Stack>

### Horizontal

<Stack orientation="horizontal" gap={3}>
  <div>Item 1</div>
  <Divider orientation="vertical" />
  <div>Item 2</div>
  <Divider orientation="vertical" />
  <div>Item 3</div>
</Stack>

## Custom element

The stack renders a div by default. Set `tag` to use a different element.

### Vertical

<Stack tag="ul" gap={3}>
  <li>Item 1</li>
  <li>Item 2</li>
  <li>Item 3</li>
</Stack>

### Horizontal

<Stack orientation="horizontal" tag="ul" gap={3}>
  <li>Item 1</li>
  <li>Item 2</li>
  <li>Item 3</li>
</Stack>

## Custom element or component

Set `as` to apply the stack classes to your own element or component instead. The computed `class` and `style` arrive as `props` in the default slot; spread them onto the target. `tag` is ignored when `as` is `true`, and `bind:ref` stays `null`; use `bind:this` on your own element instead.

<Stack as orientation="horizontal" gap={5} let:props>
  <Tile {...props}>
    <div>Item 1</div>
    <div>Item 2</div>
    <div>Item 3</div>
  </Tile>
</Stack>

## Obtain a reference

Use `bind:ref` to get the rendered element, for example to measure, focus, or scroll to it.

<FileSource src="/framed/Stack/StackRef" />
