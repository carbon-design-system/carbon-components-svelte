<script>
  /**
   * The text of a comment: plain, with its mentions in bold and its
   * addresses as links.
   */

  export let text = "";

  /** @type {ReadonlyArray<import("../Mentions/Mentions.svelte").Mention>} */
  export let mentions = [];

  import LinkifiedText from "../LinkifiedText/LinkifiedText.svelte";
  import { mentionsInText } from "../Mentions/mention-tokens.js";

  /**
   * @param {string} source
   * @param {ReadonlyArray<import("../Mentions/Mentions.svelte").Mention>} list
   */
  function split(source, list) {
    const parts = [];
    let at = 0;
    for (const { start, end } of mentionsInText(list, source)) {
      if (start < at) continue;
      parts.push({ text: source.slice(at, start), isMention: false });
      parts.push({ text: source.slice(start, end), isMention: true });
      at = end;
    }
    parts.push({ text: source.slice(at), isMention: false });
    return parts.filter((part) => part.text !== "");
  }

  $: parts = split(text, mentions);
</script>

<!-- No whitespace between the nodes: it would render as text. -->
<!-- eslint-disable svelte/no-index-key -- parts are positions in one text -->
<!-- prettier-ignore -->
<div dir="auto" class:bx--comment__text={true}>{#each parts as part, index (index)}{#if part.isMention}<strong>{part.text}</strong>{:else}<LinkifiedText text={part.text} />{/if}{/each}</div>
<!-- eslint-enable svelte/no-index-key -->
