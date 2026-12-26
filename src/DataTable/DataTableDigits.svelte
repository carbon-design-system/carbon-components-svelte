<script>
  /**
   * A number in Arabic or Persian digits, with each digit in a slot of one
   * width. What is seen comes from `::before`, so that the number is read,
   * copied and found as one text.
   */

  /** @type {string} */
  export let text;

  import { digitRuns } from "./number-column.js";
</script>

<span class:bx--table-digits={true}
  ><span class:bx--visually-hidden={true}>{text}</span><span aria-hidden="true"
    >{#each digitRuns(text) as run (run.at)}{#if run.signs}<span
          dir="ltr"
          class:bx--table-digits__number={true}
          >{#each run.signs as sign (sign.at)}<span
              class:bx--table-digits__digit={sign.isDigit}
              data-text={sign.text}
            ></span>{/each}</span
        >{:else}<span data-text={run.text}></span>{/if}{/each}</span
  ></span
>
