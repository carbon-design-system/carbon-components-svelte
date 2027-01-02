<script context="module">
  import { matchWords } from "../utils/match-words.js";

  /**
   * @param {ReadonlyArray<Person>} items
   * @param {string} query
   * @returns {import("../utils/match-words.js").ItemSearchResult<Person>}
   */
  function searchPeople(items, query) {
    return matchWords(items, query, {
      itemToString: (person) => person.name,
      moreText: (person) =>
        [person.email, person.description].filter(Boolean).join(" "),
    });
  }

  const SEPARATOR_AT_END = /[,;]\s*$/;

  /**
   * @param {number} count
   * @param {string} [locale]
   */
  const peopleCount = (count, locale) =>
    `${count.toLocaleString(locale)} ${count === 1 ? "person" : "people"}`;
</script>

<script>
  /**
   * @typedef {import("./people.js").Person} Person
   * @typedef {{ signal: AbortSignal }} LoadContext
   */

  /**
   * @event {{ person: Person; source: "menu" | "typed" | "paste" | "group" }} add - Cancelable. Dispatched before a person is added; call `preventDefault()` to keep it out.
   * @event {{ person: Person; index: number }} remove - Cancelable. Dispatched before a person is removed; call `preventDefault()` to keep it.
   * @event {Person[]} change - Dispatched after people are added or removed.
   * @event {{ error: unknown }} error - Dispatched when `loadMembers` or `findPeople` fails.
   * @slot {{ person: Person; index: number; highlighted: boolean }} item - Replaces the content of an option.
   * @restProps {input}
   */

  /**
   * Specify the people and groups picked.
   * @type {Person[]}
   * @bindable writable
   */
  export let value = [];

  /**
   * Specify the people and groups to pick from. They are found by the words of
   * their name, address and `description`, in any order.
   * @type {ReadonlyArray<Person>}
   */
  export let items = [];

  /**
   * Set an async source for the people, from `createAsyncSource` or
   * `createPagedSource`. The typed text is its query, and its answer replaces
   * `items`. It searches, so `search` isn't used.
   * @type {import("../utils/async-source.js").AsyncSource<ReadonlyArray<Person>> | import("../utils/async-source.js").PagedSource<Person> | undefined}
   */
  export let source = undefined;

  /**
   * Specify the people to offer before anything is typed, such as recent ones.
   * @type {ReadonlyArray<Person>}
   */
  export let suggestions = [];

  /**
   * Specify how `items` are searched.
   * @type {(items: ReadonlyArray<Person>, query: string) => import("../utils/match-words.js").ItemSearchResult<Person>}
   */
  export let search = searchPeople;

  /** Specify the most options shown of `items` and `suggestions` */
  export let limit = 50;

  /** Set to `false` to pick one person. Another pick replaces it. */
  export let multiple = true;

  /**
   * Set to `true` to invite somebody who isn't in the list by a whole email
   * address. The person has `invited: true`.
   */
  export let allowEmail = false;

  /**
   * Check an address before it is invited. Return `true`, or the reason why it
   * can't be.
   * @type {(email: string) => true | string}
   */
  export let validateEmail = () => true;

  /**
   * Find the people that pasted names and addresses belong to, for a list that
   * is on a server. Return one answer for each entry: the person, somebody with
   * a similar address, or `null`. `items` and `suggestions` are searched first.
   * @type {undefined | ((entries: string[], context: LoadContext) => Promise<ReadonlyArray<Person | { similar: Person } | null | undefined>>)}
   */
  export let findPeople = undefined;

  /**
   * Specify what a picked group is: `"chip"` is one pick, which follows the
   * group when somebody joins, and `"expand"` adds the people who are in it
   * now, from `members` or `loadMembers`. A group is always one pick with
   * `multiple={false}`.
   * @type {"chip" | "expand"}
   */
  export let groups = "chip";

  /**
   * Load the people in a group for `groups="expand"`, when it has no `members`.
   * @type {undefined | ((group: Person, context: LoadContext) => Promise<ReadonlyArray<Person>>)}
   */
  export let loadMembers = undefined;

  /**
   * Specify the most people and groups that can be picked.
   * @type {number | undefined}
   */
  export let max = undefined;

  /**
   * Specify how many are shown while the field has no focus, before "+N".
   * `0` always shows all.
   */
  export let maxVisible = 5;

  /**
   * The pasted names and addresses that weren't found and wait for an answer.
   * @type {string[]}
   * @bindable readonly
   */
  export let unresolved = [];

  /**
   * Set the size of the field.
   * Inherits the parent `Form` size when unset.
   * Also accepts Carbon v11's `"md"` (the 40px default, which overrides a
   * `Form` size) and `"lg"` (`"xl"`).
   * @type {"xs" | "sm" | "md" | "lg" | "xl" | undefined}
   */
  export let size = undefined;

  /** Specify the placeholder text */
  export let placeholder = "";

  /** Set to `true` to disable the field */
  export let disabled = false;

  /** Set to `true` to use the read-only variant */
  export let readonly = false;

  /** Set to `true` to require at least one person */
  export let required = false;

  /** Specify the label text */
  export let labelText = "";

  /** Set to `true` to visually hide the label text */
  export let hideLabel = false;

  /** Specify the helper text */
  export let helperText = "";

  /** Set to `true` to indicate an invalid state */
  export let invalid = false;

  /** Specify the invalid state text */
  export let invalidText = "";

  /** Set to `true` to indicate a warning state */
  export let warn = false;

  /** Specify the warning state text */
  export let warnText = "";

  /**
   * Wait this many milliseconds before showing the loading row.
   * Once shown, it stays for at least 500 ms.
   */
  export let loadingDelay = 300;

  /** Specify the accessible name prefix of a chip's remove button */
  export let removeText = "Remove";

  /** Specify the text shown when nobody is found */
  export let emptyText = "No results";

  /** Specify the text after `emptyText` with `allowEmail` */
  export let inviteHintText = "Type a whole email address to invite somebody.";

  /**
   * Specify the text of the option that invites a typed address.
   * @type {(email: string) => string}
   */
  export let inviteOptionText = (email) => `Invite “${email}”`;

  /**
   * Specify the line below the field while somebody is invited. Say what they
   * will get and see. `locale` is the one of `setLocaleContext`.
   * @type {(people: Person[], locale?: string) => string}
   */
  export let inviteText = (people, locale) =>
    people.length === 1
      ? `${people[0].email} gets an invitation by email.`
      : `${people.length.toLocaleString(locale)} people get an invitation by email.`;

  /**
   * Specify the line above the options when nothing fits, and the options have
   * a similar name.
   * @type {(query: string) => string}
   */
  export let similarText = (query) => `Nothing for “${query}”. Similar names:`;

  /** Specify the text of the loading row */
  export let loadingText = "Loading";

  /** Specify the text shown when `source` fails */
  export let errorText = "Could not load results";

  /** Specify the line above `suggestions` */
  export let suggestionsText = "Suggested";

  /**
   * Specify the second line of a group with a `memberCount`.
   * `locale` is the one of `setLocaleContext`.
   * @type {(count: number, locale?: string) => string}
   */
  export let membersText = peopleCount;

  /** Specify the message shown when somebody is added twice */
  export let duplicateText = "This person is here already";

  /** Specify the message shown when somebody is over `max` */
  export let maxText = "No more people can be added";

  /** Specify the message shown when `loadMembers` fails */
  export let membersErrorText = "Could not load the people in this group";

  /** Specify the validation message shown when `required` blocks a form */
  export let requiredText = "Add at least one person";

  /**
   * Specify the line above the pasted entries that weren't found.
   * `locale` is the one of `setLocaleContext`.
   * @type {(count: number, locale?: string) => string}
   */
  export let unresolvedText = (count, locale) =>
    count === 1
      ? "1 wasn't found"
      : `${count.toLocaleString(locale)} weren't found`;

  /** Specify the second line of an entry that nobody is similar to */
  export let notFoundText = "Not found";

  /**
   * Specify the second line of an entry with a similar person.
   * @type {(person: Person) => string}
   */
  export let similarPersonText = (person) => `Did you mean ${person.email}?`;

  /** Specify the text of the button that adds the similar person */
  export let useSimilarText = "Use it";

  /** Specify the text of the button that drops an entry */
  export let leaveOutText = "Leave out";

  /**
   * Specify the accessible name of the "+N" chip.
   * `locale` is the one of `setLocaleContext`.
   * @type {(count: number, locale?: string) => string}
   */
  export let overflowLabel = (count, locale) =>
    `Show ${count.toLocaleString(locale)} more`;

  /** Specify the visually hidden instructions read with the field */
  export let instructionsText =
    "Type to search. Use the up and down arrow keys to choose, and Enter to add. Press Backspace in an empty field to move to the people added, then Delete to remove one.";

  /**
   * Announcement when results arrive.
   * `locale` is the one of `setLocaleContext`.
   * @type {(count: number, locale?: string) => string}
   */
  export let resultsText = (count, locale) =>
    `${count.toLocaleString(locale)} ${count === 1 ? "result" : "results"}`;

  /**
   * Announcement after people are added.
   * `locale` is the one of `setLocaleContext`.
   * @type {(people: Person[], count: number, locale?: string) => string}
   */
  export let addedText = (people, count, locale) =>
    `${people.length === 1 ? people[0].name : peopleCount(people.length, locale)} added. ${count.toLocaleString(locale)} picked.`;

  /**
   * Announcement after a person is removed.
   * `locale` is the one of `setLocaleContext`.
   * @type {(person: Person, count: number, locale?: string) => string}
   */
  export let removedText = (person, count, locale) =>
    `${person.name} removed. ${count.toLocaleString(locale)} picked.`;

  /** Set an id for the text input */
  export let id = useId();

  /**
   * Specify a name to submit each pick as a hidden input with the form: the
   * `id`, or the address of somebody invited.
   * @type {string | undefined}
   */
  export let name = undefined;

  /**
   * Obtain a reference to the text input element.
   * @type {null | HTMLInputElement}
   * @bindable readonly
   */
  export let ref = null;

  import { createEventDispatcher, getContext, onMount, tick } from "svelte";
  import Button from "../Button/Button.svelte";
  import InlineLoading from "../InlineLoading/InlineLoading.svelte";
  import ListBoxMenu from "../ListBox/ListBoxMenu.svelte";
  import ListBoxMenuItem from "../ListBox/ListBoxMenuItem.svelte";
  import ListBoxMenuStatus from "../ListBox/ListBoxMenuStatus.svelte";
  import ListBoxOptionText from "../ListBox/ListBoxOptionText.svelte";
  import { TWO_LINE_MENU_MAX_HEIGHT } from "../ListBox/list-box-utils.js";
  import { foundIndices } from "../ListBox/menu-search.js";
  import { disabledReason, secondLine } from "../ListBox/option-lines.js";
  import Tag from "../Tag/Tag.svelte";
  import TagSet from "../TagSet/TagSet.svelte";
  import UserAvatar from "../UserAvatar/UserAvatar.svelte";
  import { FORM_SIZE_CONTEXT_KEY } from "../constants/context-keys.js";
  import BuiltinAdd from "../icons/Add.svelte";
  import BuiltinCheckmark from "../icons/Checkmark.svelte";
  import BuiltinChevronDown from "../icons/ChevronDown.svelte";
  import BuiltinEditOff from "../icons/EditOff.svelte";
  import BuiltinEmail from "../icons/Email.svelte";
  import BuiltinLocked from "../icons/Locked.svelte";
  import BuiltinUserMultiple from "../icons/UserMultiple.svelte";
  import BuiltinWarningAltFilled from "../icons/WarningAltFilled.svelte";
  import BuiltinWarningFilled from "../icons/WarningFilled.svelte";
  import { createAnnouncerChannel } from "../utils/announcer.js";
  import { createLoadingIndicator } from "../utils/delayed-loading.js";
  import {
    buildFieldIds,
    joinDescribedBy,
    resolveStatusDescribedBy,
    resolveValidationVisibility,
  } from "../utils/field-status.js";
  import { fieldsetDisabled } from "../utils/fieldset-disabled.js";
  import { formReset } from "../utils/form-reset.js";
  import { getIconContext } from "../utils/icon-context.js";
  import { useId } from "../utils/id-scope.js";
  import { isImeComposition } from "../utils/ime-composition.js";
  import { createScrollEndTracker } from "../utils/is-scroll-near-end.js";
  import {
    getLayoutDirection,
    resolveLayoutDirection,
  } from "../utils/layout-direction.js";
  import { getLocaleContext } from "../utils/locale-context.js";
  import { moveIndex } from "../utils/move-index.js";
  import { setRequiredDraft } from "../utils/required-draft.js";
  import { requiredInvalid } from "../utils/required-invalid.js";
  import { normalizeFieldSize } from "../utils/size-aliases.js";
  import {
    createDirectory,
    hasPerson,
    isEmail,
    isGroup,
    isList,
    keysOf,
    personKey,
    readEntries,
    sortIncoming,
  } from "./people.js";

  /**
   * @typedef {{ key: string; text: string; reason: string; similar?: Person }} Unresolved
   */

  const {
    Add = BuiltinAdd,
    Checkmark = BuiltinCheckmark,
    ChevronDown = BuiltinChevronDown,
    EditOff = BuiltinEditOff,
    Email = BuiltinEmail,
    Locked = BuiltinLocked,
    UserMultiple = BuiltinUserMultiple,
    WarningAltFilled = BuiltinWarningAltFilled,
    WarningFilled = BuiltinWarningFilled,
  } = getIconContext();

  const dispatch = createEventDispatcher();

  /** @type {undefined | import("svelte/store").Readable<undefined | "xs" | "sm" | "md" | "xl">} */
  const formSize = getContext(FORM_SIZE_CONTEXT_KEY);
  const layoutDirection = getLayoutDirection();
  const localeContext = getLocaleContext();

  // Restored when the owning form resets.
  const initialValue = value.slice();

  // A disabled `<fieldset>` around the component disables it too.
  let inDisabledFieldset = false;
  /** @type {null | HTMLDivElement} */
  let rootRef = null;
  /** @type {null | HTMLDivElement} */
  let fieldRef = null;
  /** @type {null | HTMLDivElement} */
  let unresolvedRef = null;
  let draft = "";
  let focused = false;
  let focusWithin = false;
  let composing = false;
  /** The user asked for the menu since it last closed. */
  let menuWanted = false;
  let highlightedIndex = -1;
  let highlightScroll = true;
  let showLoading = false;
  /** Why the last entry was refused, until the next edit. */
  let refusal = "";
  /** @type {Unresolved[]} */
  let leftovers = [];
  /** `loadMembers` or `findPeople` is running. */
  let working = false;
  /** @type {AbortController | undefined} */
  let controller;
  /** Raised when what is loading shouldn't be added anymore. */
  let session = 0;

  const scrollEndTracker = createScrollEndTracker();
  const picks = createAnnouncerChannel(() => rootRef);
  const results = createAnnouncerChannel(() => rootRef);
  const loadingIndicator = createLoadingIndicator((shown) => {
    showLoading = shown;
  });

  onMount(() => {
    const disconnectPicks = picks.connect();
    const disconnectResults = results.connect();
    return () => {
      disconnectPicks();
      disconnectResults();
      loadingIndicator.cancel();
      dropLoads();
    };
  });

  $: effectiveDisabled = disabled || inDisabledFieldset;
  $: effectiveSize = normalizeFieldSize(size ?? $formSize);
  /** @type {"xs" | "sm" | "lg" | "default"} */
  $: tagSize =
    effectiveSize === "xs" || effectiveSize === "sm"
      ? effectiveSize
      : effectiveSize === "xl"
        ? "lg"
        : "default";
  $: interactive = !effectiveDisabled && !readonly;
  $: ({ showInvalid, showWarn } = resolveValidationVisibility({
    invalid: invalid || !!refusal,
    warn,
    disabled: effectiveDisabled,
    readonly,
  }));
  $: fieldErrorText = invalid ? invalidText : refusal;
  $: ({ helperId, errorId, warnId } = buildFieldIds(id));
  $: instructionsId = `instructions-${id}`;
  $: menuId = `menu-${id}`;

  // `required` alone is satisfied by text that isn't a person yet, and that
  // text isn't submitted.
  $: setRequiredDraft(
    ref,
    required && value.length === 0 && draft !== "" ? requiredText : "",
  );

  $: pickedKeys = keysOf(value);
  $: query = draft.trim();
  $: suggesting = query === "" && suggestions.length > 0;
  $: open = menuWanted && focused && interactive && !composing && !working;
  // The source ignores a repeat. A server render asks for nothing: it would
  // start a timer no one clears. This stays above `sourceState`: a source that
  // answers at once invalidates `$source` here, and Svelte 3 and 4 only re-run
  // the reactive statements that come after.
  $: if (source && open && !suggesting && typeof window !== "undefined") {
    source.set(query);
  }
  $: sourceState = source && !suggesting ? $source : undefined;
  $: failed = sourceState?.status === "error";
  $: busy =
    sourceState?.status === "loading" ||
    (!!sourceState &&
      "loadingMore" in sourceState &&
      !!sourceState.loadingMore);
  $: loadingIndicator(open && busy, loadingDelay);

  $: found =
    open && !suggesting && !source && query !== ""
      ? search(items, query)
      : null;
  $: offered = suggesting
    ? suggestions
    : source
      ? failed
        ? []
        : (sourceState?.data ?? [])
      : (found?.items ?? items);
  $: people = open ? (sourceState ? offered : offered.slice(0, limit)) : [];
  $: invitee =
    open && allowEmail && isEmail(query) && !isListed(people, query)
      ? createInvitee(query)
      : null;
  $: rows = invitee ? [invitee, ...people] : people;
  $: similar = !!found?.similar;
  $: settled = open && !busy && !failed;
  $: noMatch = settled && query !== "" && rows.length === 0;
  $: emptyMessage = allowEmail ? `${emptyText}. ${inviteHintText}` : emptyText;
  $: menuOpen =
    open && (rows.length > 0 || noMatch || failed || (busy && showLoading));
  $: if (!menuOpen) scrollEndTracker.reset();
  $: scrollEndTracker.noteItemCount(rows.length);

  // Enter shouldn't pick somebody the text doesn't name. This stays above
  // `highlightedId`, which reads the index it sets.
  $: resetHighlight(query === "" || similar || sourceState?.stale ? [] : rows);
  $: highlightedId =
    menuOpen && highlightedIndex > -1 && highlightedIndex < rows.length
      ? `${id}-option-${highlightedIndex}`
      : null;

  $: if (settled && query !== "" && typeof window !== "undefined") {
    results.announce(
      noMatch
        ? emptyMessage
        : `${similar ? `${similarText(query)} ` : ""}${resultsText(rows.length, $localeContext.locale)}`,
      { debounce: 300 },
    );
  } else if (failed) {
    results.announce(errorText);
  } else {
    results.clear();
  }

  $: invited = value.filter((person) => person.invited);
  $: helperMessage =
    invited.length > 0
      ? inviteText(invited, $localeContext.locale)
      : helperText;
  $: unresolved = leftovers.map((entry) => entry.text);
  $: collapsed = maxVisible > 0 && value.length > maxVisible && !focusWithin;
  $: shown = collapsed ? value.slice(0, maxVisible) : value;
  $: hiddenCount = value.length - shown.length;

  /** @param {ReadonlyArray<Person>} list */
  function resetHighlight(list) {
    highlightedIndex = list.findIndex((person) => !person.disabled);
    highlightScroll = true;
  }

  /**
   * @param {ReadonlyArray<Person>} list
   * @param {string} email
   */
  function isListed(list, email) {
    const typed = email.toLowerCase();
    return list.some((person) => person.email?.toLowerCase() === typed);
  }

  /**
   * @param {string} email
   * @param {string} [fullName]
   * @returns {Person}
   */
  function createInvitee(email, fullName) {
    return { id: email, name: fullName ?? email, email, invited: true };
  }

  /**
   * @param {Person} person
   * @param {typeof membersText} toMembersText
   * @param {string | undefined} locale
   */
  function secondLineOf(person, toMembersText, locale) {
    return (
      secondLine(person) ??
      (isGroup(person) && person.memberCount !== undefined
        ? toMembersText(person.memberCount, locale)
        : person.email)
    );
  }

  /**
   * Set the text input's value, writing the DOM too. Not `bind:value`:
   * Svelte 3 and 4 run its listener after `on:input`, which would undo a
   * value set while reading typed text.
   * @param {string} next
   */
  function setDraft(next) {
    draft = next;
    if (ref && ref.value !== next) ref.value = next;
  }

  /**
   * Adds the people that aren't there yet and pass the `add` event.
   * @param {ReadonlyArray<Person>} incoming
   * @param {"menu" | "typed" | "paste" | "group"} origin
   * @returns {boolean} whether all are there now
   */
  function add(incoming, origin) {
    refusal = "";
    const sorted = multiple
      ? sortIncoming(value, incoming, max)
      : { added: incoming.slice(-1), duplicates: [], over: [] };
    const added = sorted.added.filter((person) =>
      dispatch("add", { person, source: origin }, { cancelable: true }),
    );
    if (added.length > 0) {
      value = multiple ? [...value, ...added] : added;
      picks.announce(addedText(added, value.length, $localeContext.locale));
      dispatch("change", value);
    }
    if (sorted.over.length > 0) refusal = maxText;
    else if (origin === "typed" && sorted.duplicates.length > 0) {
      refusal = duplicateText;
    }
    return sorted.over.length === 0 && added.length === sorted.added.length;
  }

  /** @param {number} index */
  function remove(index) {
    const person = value[index];
    if (!person) return;
    if (!dispatch("remove", { person, index }, { cancelable: true })) return;
    value = value.filter((_, i) => i !== index);
    refusal = "";
    picks.announce(removedText(person, value.length, $localeContext.locale));
    dispatch("change", value);
  }

  /** @param {Person} person */
  async function choose(person) {
    if (!interactive) return;
    if (person.disabled) {
      const reason = disabledReason(person);
      if (reason) picks.announce(reason);
      return;
    }
    const keepOpen = query === "" && multiple;
    if (person === invitee) {
      if (!invite(query)) return;
    } else if (multiple && hasPerson(pickedKeys, person)) {
      const key = personKey(person);
      const byKey = value.findIndex((pick) => personKey(pick) === key);
      remove(
        byKey > -1
          ? byKey
          : value.findIndex((pick) => hasPerson(keysOf([person]), pick)),
      );
    } else if (isGroup(person) && groups === "expand" && multiple) {
      if (!(await expand(person))) return;
    } else {
      add([person], "menu");
    }
    setDraft("");
    menuWanted = keepOpen;
  }

  /**
   * @param {string} email
   * @returns {boolean}
   */
  function invite(email) {
    const verdict = validateEmail(email);
    if (verdict !== true) {
      refusal = verdict;
      menuWanted = false;
      return false;
    }
    return add([createInvitee(email)], "typed");
  }

  function dropLoads() {
    session += 1;
    controller?.abort();
    working = false;
    picks.clear();
  }

  /**
   * Runs a load that a newer one or a removed component drops.
   * @param {(context: LoadContext) => Promise<any>} load
   * @param {string} [message] shown when it fails
   * @returns {Promise<any>} nothing when it failed or was dropped
   */
  async function run(load, message) {
    controller?.abort();
    const current = new AbortController();
    controller = current;
    working = true;
    picks.announce(loadingText);
    try {
      const result = await load({ signal: current.signal });
      return current.signal.aborted ? undefined : result;
    } catch (error) {
      if (!current.signal.aborted) {
        if (message) refusal = message;
        dispatch("error", { error });
      }
      return undefined;
    } finally {
      if (controller === current) working = false;
    }
  }

  /**
   * @param {Person} group
   * @returns {Promise<boolean>}
   */
  async function expand(group) {
    let members = group.members;
    if (!members && loadMembers) {
      const load = loadMembers;
      members = await run((context) => load(group, context), membersErrorText);
      if (!members) return false;
    }
    // A group that can't say who is in it stays one pick.
    return add(members ? members.filter((m) => !isGroup(m)) : [group], "group");
  }

  /**
   * Adds the people a pasted text names, and keeps the rest in a list.
   * @param {string} text
   */
  async function addFromText(text) {
    const entries = readEntries(text);
    const directory = createDirectory([
      ...suggestions,
      ...items,
      ...(sourceState?.data ?? []),
    ]);
    const answers = new Map(
      entries.map((entry) => [entry, directory.find(entry)]),
    );
    /** @type {Map<import("./people.js").Entry, Person>} */
    const similarTo = new Map();
    const missing = entries.filter((entry) => !answers.get(entry));
    if (findPeople && missing.length > 0) {
      const find = findPeople;
      const started = session;
      const list = await run((context) =>
        find(
          missing.map((entry) => entry.text),
          context,
        ),
      );
      if (started !== session) return;
      missing.forEach((entry, i) => {
        const answer = list?.[i];
        if (!answer) return;
        if ("similar" in answer) similarTo.set(entry, answer.similar);
        else answers.set(entry, answer);
      });
    }

    /** @type {Person[]} */
    const incoming = [];
    /** @type {Unresolved[]} */
    const left = [];
    for (const entry of entries) {
      const person = answers.get(entry);
      const near = person
        ? undefined
        : (similarTo.get(entry) ?? directory.similar(entry));
      const reason = person
        ? person.disabled
          ? (disabledReason(person) ?? notFoundText)
          : ""
        : near
          ? similarPersonText(near)
          : allowEmail && entry.email
            ? validateEmail(entry.email)
            : notFoundText;
      if (reason === "" && person) incoming.push(person);
      else if (reason === true && entry.email) {
        incoming.push(createInvitee(entry.email, entry.name));
      } else {
        left.push({
          key: entry.text.toLowerCase(),
          text: entry.text,
          reason: String(reason),
          similar: near,
        });
      }
    }
    const before = value.length;
    add(incoming, "paste");
    const added = value.slice(before);
    const known = new Set(leftovers.map((entry) => entry.key));
    leftovers = [
      ...leftovers,
      ...left.filter((entry) => !known.has(entry.key)),
    ];
    if (left.length > 0) {
      picks.announce(
        `${added.length > 0 ? `${addedText(added, value.length, $localeContext.locale)} ` : ""}${unresolvedText(left.length, $localeContext.locale)}.`,
      );
    }
  }

  /**
   * @param {Unresolved} entry
   * @param {Person} [person]
   */
  async function resolve(entry, person) {
    if (person && !add([person], "paste")) return;
    const index = leftovers.indexOf(entry);
    leftovers = leftovers.filter((other) => other !== entry);
    // The button is gone, so the focus goes to the next entry or the field.
    await tick();
    const row =
      unresolvedRef?.querySelectorAll("li")[
        Math.min(index, leftovers.length - 1)
      ];
    const button = row?.querySelector("button");
    if (button) button.focus();
    else ref?.focus();
    menuWanted = false;
  }

  /** @param {{ detail: { index: number } }} event */
  function handleTagClose({ detail }) {
    if (!interactive) return;
    const hadFocus = rootRef?.contains(document.activeElement);
    remove(detail.index);
    // With no chip left to take focus, keep it in the field. `TagSet` moves
    // focus to a neighboring chip otherwise.
    if (hadFocus && value.length === 0) tick().then(() => ref?.focus());
  }

  /** @type {(index: number) => void} */
  function focusTag(index) {
    const buttons = fieldRef?.querySelectorAll(
      ".bx--tag__close-icon:not(:disabled)",
    );
    if (!buttons?.length) return;
    /** @type {HTMLElement} */ (
      buttons[index < 0 ? buttons.length + index : index]
    )?.focus();
  }

  /**
   * The arrow key that points to the chips, at the field's inline start.
   * @param {string} key
   */
  function pointsToTags(key) {
    if (key !== "ArrowLeft" && key !== "ArrowRight") return false;
    const rtl = resolveLayoutDirection($layoutDirection, ref) === "rtl";
    return key === (rtl ? "ArrowRight" : "ArrowLeft");
  }

  /** @param {KeyboardEvent} event */
  function handleInputKeydown(event) {
    // Enter that commits an IME composition is not a pick.
    if (composing || isImeComposition(event) || !interactive) return;

    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (!menuOpen) {
        menuWanted = true;
        return;
      }
      highlightScroll = true;
      highlightedIndex = moveIndex(
        highlightedIndex,
        event.key === "ArrowDown" ? 1 : -1,
        rows.length,
      );
      return;
    }
    if (event.key === "Enter") {
      if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) {
        return;
      }
      if (highlightedId) {
        event.preventDefault();
        choose(rows[highlightedIndex]);
      } else if (query) {
        // Text that names nobody is not a submit.
        event.preventDefault();
        if (failed) source?.refresh();
        else menuWanted = true;
      }
      return;
    }
    if (event.key === "Escape") {
      if (!menuOpen && draft === "") return;
      event.preventDefault();
      event.stopPropagation();
      if (menuOpen) menuWanted = false;
      else setDraft("");
      return;
    }
    if (event.key === "Tab") {
      menuWanted = false;
      return;
    }
    if (value.length === 0) return;
    const atStart = ref?.selectionStart === 0 && ref?.selectionEnd === 0;
    // A held Backspace that just emptied the field must not run on into the
    // chips: only a fresh press moves there.
    if (
      atStart &&
      ((event.key === "Backspace" && !event.repeat) || pointsToTags(event.key))
    ) {
      event.preventDefault();
      menuWanted = false;
      focusTag(-1);
    } else if (event.key === "Home" && draft === "") {
      event.preventDefault();
      menuWanted = false;
      focusTag(0);
    }
  }

  /**
   * Keys on a focused chip that hand focus back to the text input.
   * @param {KeyboardEvent} event
   */
  function handleTagKeydown(event) {
    const target = event.target;
    if (!(target instanceof HTMLElement)) return;
    if (!target.matches(".bx--tag__close-icon")) return;

    const buttons = Array.from(
      fieldRef?.querySelectorAll(".bx--tag__close-icon:not(:disabled)") ?? [],
    );
    const isLast = buttons[buttons.length - 1] === target;
    if (
      event.key === "Escape" ||
      event.key === "End" ||
      (isLast &&
        (event.key === "ArrowLeft" || event.key === "ArrowRight") &&
        !pointsToTags(event.key))
    ) {
      event.preventDefault();
      ref?.focus();
    }
  }

  /** @param {InputEvent & { currentTarget: HTMLInputElement }} event */
  function handleInput(event) {
    draft = event.currentTarget.value;
    refusal = "";
    menuWanted = true;
    if (!event.isComposing) inviteBeforeSeparator();
  }

  /** @param {CompositionEvent & { currentTarget: HTMLInputElement }} event */
  function handleCompositionEnd(event) {
    composing = false;
    draft = event.currentTarget.value;
    inviteBeforeSeparator();
  }

  /** A comma or a semicolon after a whole address adds it, as Enter does. */
  function inviteBeforeSeparator() {
    if (!interactive || !SEPARATOR_AT_END.test(draft)) return;
    const typed = draft.replace(SEPARATOR_AT_END, "").trim();
    if (!isEmail(typed)) return;
    const person = createDirectory([...suggestions, ...items]).find({
      text: typed,
      email: typed,
    });
    if (person && !person.disabled) add([person], "typed");
    else if (person || !allowEmail || !invite(typed)) return;
    setDraft("");
    menuWanted = false;
  }

  /** @param {ClipboardEvent} event */
  function handlePaste(event) {
    if (!interactive || !multiple) return;
    const text = event.clipboardData?.getData("text") ?? "";
    if (!isList(text)) return;
    event.preventDefault();
    menuWanted = false;
    refusal = "";
    addFromText(text);
  }

  function handleBlur() {
    focused = false;
    menuWanted = false;
  }

  /** @param {FocusEvent} event */
  function handleFocusin(event) {
    focusWithin = true;
    // Focus shows everybody, which removes "+N": hand its focus on first.
    if (
      event.target instanceof Element &&
      event.target.closest("[data-more]")
    ) {
      ref?.focus();
    }
  }

  /** @param {FocusEvent} event */
  function handleFocusout(event) {
    const next = event.relatedTarget;
    if (!(next instanceof Node && fieldRef?.contains(next))) {
      focusWithin = false;
    }
  }

  /** @param {MouseEvent} event */
  function handleFieldClick(event) {
    if (!interactive || !(event.target instanceof Element)) return;
    const tag = event.target.closest(".bx--tag");
    if (tag && !tag.matches("[data-more]")) return;
    ref?.focus();
    menuWanted = !!tag || event.target === ref || !menuWanted;
  }

  /** @param {number} index */
  function handleOptionEnter(index) {
    if (highlightedIndex === index) return;
    highlightScroll = false;
    highlightedIndex = index;
  }

  /** @param {Event} event */
  function handleMenuScroll(event) {
    const menu = /** @type {HTMLElement} */ (event.target);
    const reachedEnd = scrollEndTracker.observe({
      scrollTop: menu.scrollTop,
      scrollHeight: menu.scrollHeight,
      clientHeight: menu.clientHeight,
      itemCount: rows.length,
    });
    if (reachedEnd && source && "loadMore" in source) source.loadMore();
  }

  function handleFormReset() {
    dropLoads();
    value = initialValue.slice();
    setDraft("");
    refusal = "";
    leftovers = [];
    menuWanted = false;
  }

  // A consumer class and style go on the root, so a margin moves the whole
  // field. The other rest props go on the input. The class falls back to "",
  // since Svelte 3 and 4 render an unset class as "undefined" on the server.
  $: ({ class: rootClass, style: rootStyle, ...controlProps } = $$restProps);
</script>

<!-- svelte-ignore a11y-no-static-element-interactions -->
<div
  use:fieldsetDisabled={(value) => (inDisabledFieldset = value)}
  bind:this={rootRef}
  class:bx--form-item={true}
  class:bx--people-picker={true}
  class={rootClass ?? ""}
  style={rootStyle}
  on:keydown={handleTagKeydown}
>
  {#if labelText || $$slots.labelChildren}
    <label
      for={id}
      class:bx--label={true}
      class:bx--visually-hidden={hideLabel}
      class:bx--label--disabled={effectiveDisabled}
    >
      <slot name="labelChildren">{labelText}</slot>
    </label>
  {/if}
  <!-- svelte-ignore a11y-click-events-have-key-events -->
  <!-- svelte-ignore a11y-no-static-element-interactions -->
  <div
    bind:this={fieldRef}
    data-invalid={showInvalid || undefined}
    data-warn={showWarn || undefined}
    class:bx--tag-input={true}
    class:bx--tag-input--xs={effectiveSize === "xs"}
    class:bx--tag-input--sm={effectiveSize === "sm"}
    class:bx--tag-input--xl={effectiveSize === "xl"}
    class:bx--tag-input--focused={focused}
    class:bx--people-picker__field--option-highlighted={highlightedId !== null}
    class:bx--tag-input--invalid={showInvalid}
    class:bx--tag-input--disabled={effectiveDisabled}
    class:bx--tag-input--readonly={readonly}
    class:bx--tag-input--status={readonly || showInvalid || showWarn}
    on:click={handleFieldClick}
    on:focusin={handleFocusin}
    on:focusout={handleFocusout}
  >
    {#if readonly}
      <EditOff class="bx--text-input__readonly-icon" />
    {:else if showInvalid}
      <WarningFilled class="bx--text-input__invalid-icon" />
    {:else if showWarn}
      <WarningAltFilled
        class="bx--text-input__invalid-icon bx--text-input__invalid-icon--warning"
      />
    {/if}
    <TagSet
      id="{id}-tags"
      class="bx--tag-input__tags"
      navigation="roving"
      multiline
      size={tagSize}
      on:close:tag={handleTagClose}
    >
      {#each shown as person (personKey(person))}
        <Tag
          type={person.invited ? "outline" : undefined}
          class={person.invited || isGroup(person)
            ? undefined
            : "bx--people-picker__person"}
          filter={!readonly}
          disabled={effectiveDisabled}
          value={personKey(person)}
          title={removeText}
          maxWidth="min(13rem, 100%)"
        >
          <svelte:fragment slot="icon">
            {#if person.invited}
              <Email />
            {:else if isGroup(person)}
              <UserMultiple />
            {:else}
              <UserAvatar
                size="xs"
                name={person.name}
                image={person.avatar}
                imageDescription=""
                aria-hidden="true"
              />
            {/if}
          </svelte:fragment>
          {person.name}
        </Tag>
      {/each}
      {#if hiddenCount > 0}
        <Tag
          interactive={interactive || readonly}
          disabled={effectiveDisabled}
          aria-label={overflowLabel(hiddenCount, $localeContext.locale)}
          data-more="true"
          on:click={() => ref?.focus()}
          >+{hiddenCount.toLocaleString($localeContext.locale)}</Tag
        >
      {/if}
      <input
        bind:this={ref}
        value={draft}
        use:formReset={handleFormReset}
        use:requiredInvalid={{
          enabled: required,
          custom: true,
          onChange: (missing) => (refusal = missing ? requiredText : ""),
        }}
        type="text"
        autocomplete="off"
        role="combobox"
        aria-autocomplete="list"
        aria-haspopup="listbox"
        aria-expanded={menuOpen ? "true" : "false"}
        aria-controls={menuOpen ? menuId : undefined}
        aria-activedescendant={highlightedId ?? undefined}
        aria-invalid={showInvalid ? "true" : undefined}
        aria-errormessage={showInvalid && fieldErrorText ? errorId : undefined}
        disabled={effectiveDisabled}
        {id}
        placeholder={value.length > 0 && (readonly || !multiple)
          ? undefined
          : placeholder}
        {readonly}
        required={required && value.length === 0}
        class:bx--tag-input__input={true}
        {...controlProps}
        aria-describedby={joinDescribedBy(
          interactive && instructionsId,
          resolveStatusDescribedBy({
            showInvalid,
            showWarn,
            invalidText: fieldErrorText,
            warnText,
            helperText: helperMessage,
            errorId,
            warnId,
            helperId,
            includeErrorId: false,
          }),
          $$restProps["aria-describedby"],
        )}
        on:input={handleInput}
        on:compositionstart={() => (composing = true)}
        on:compositionend={handleCompositionEnd}
        on:keydown={handleInputKeydown}
        on:keydown
        on:paste={handlePaste}
        on:focus={() => (focused = true)}
        on:focus
        on:blur={handleBlur}
        on:blur
      />
    </TagSet>
    {#if !readonly}
      <span
        class:bx--people-picker__chevron={true}
        class:bx--people-picker__chevron--open={menuOpen}
      >
        <ChevronDown />
      </span>
    {/if}
  </div>
  {#if !showInvalid && !showWarn && helperMessage}
    <div
      id={helperId}
      class:bx--form__helper-text={true}
      class:bx--form__helper-text--disabled={effectiveDisabled}
    >
      {helperMessage}
    </div>
  {/if}
  {#if showInvalid && fieldErrorText}
    <div class:bx--form-requirement={true} id={errorId} role="alert">
      {fieldErrorText}
    </div>
  {/if}
  {#if showWarn && warnText}
    <div class:bx--form-requirement={true} id={warnId}>{warnText}</div>
  {/if}
  {#if working}
    <InlineLoading description={loadingText} aria-live="off" />
  {/if}
  {#if leftovers.length > 0}
    <div bind:this={unresolvedRef} class:bx--people-picker__unresolved={true}>
      <p id="{id}-unresolved">
        {unresolvedText(leftovers.length, $localeContext.locale)}
      </p>
      <ul aria-labelledby="{id}-unresolved">
        {#each leftovers as entry (entry.key)}
          <li class:bx--people-picker__entry={true}>
            <span class:bx--people-picker__entry-text={true}>
              <bdi>{entry.text}</bdi>
              <span class:bx--people-picker__entry-reason={true}
                >{entry.reason}</span
              >
            </span>
            {#if entry.similar}
              <Button
                kind="ghost"
                size="small"
                disabled={!interactive}
                aria-label="{useSimilarText}: {entry.similar.email}"
                on:click={() => resolve(entry, entry.similar)}
                >{useSimilarText}</Button
              >
            {/if}
            <Button
              kind="ghost"
              size="small"
              disabled={!interactive}
              aria-label="{leaveOutText}: {entry.text}"
              on:click={() => resolve(entry)}>{leaveOutText}</Button
            >
          </li>
        {/each}
      </ul>
    </div>
  {/if}
  {#if name}
    {#each value as person (personKey(person))}
      <input
        type="hidden"
        {name}
        form={$$restProps.form}
        value={person.invited ? person.email : person.id}
        disabled={effectiveDisabled}
      />
    {/each}
  {/if}
  <span id={instructionsId} class:bx--visually-hidden={true}
    >{instructionsText}</span
  >
</div>
{#if menuOpen}
  <ListBoxMenu
    {id}
    portal
    open
    anchor={fieldRef}
    aria-label={suggesting ? suggestionsText : labelText || undefined}
    aria-busy={busy ? "true" : undefined}
    aria-multiselectable={multiple ? "true" : undefined}
    twoLine
    class={highlightedId ? "bx--list-box--option-highlighted" : undefined}
    {highlightedId}
    {highlightScroll}
    on:scroll={handleMenuScroll}
    style="max-height: {TWO_LINE_MENU_MAX_HEIGHT};"
  >
    {#if suggesting}
      <ListBoxMenuStatus>{suggestionsText}</ListBoxMenuStatus>
    {:else if similar}
      <ListBoxMenuStatus>{similarText(query)}</ListBoxMenuStatus>
    {/if}
    {#each rows as person, index (personKey(person))}
      {@const picked = person !== invitee && hasPerson(pickedKeys, person)}
      <ListBoxMenuItem
        id="{id}-option-{index}"
        active={picked}
        disabled={person.disabled}
        on:click={() => choose(person)}
        on:mousedown={(event) => {
          // Keep focus on the field, which would close the menu.
          event.preventDefault();
        }}
        on:mouseenter={() => handleOptionEnter(index)}
      >
        {#if person === invitee}
          <span class:bx--people-picker__option={true}>
            <span class:bx--people-picker__option-icon={true}><Add /></span>
            <span class:bx--people-picker__option-text={true}
              >{inviteOptionText(query)}</span
            >
          </span>
        {:else}
          <slot
            name="item"
            {person}
            {index}
            highlighted={index === highlightedIndex}
          >
            <span class:bx--people-picker__option={true}>
              <span class:bx--people-picker__option-icon={true}>
                {#if isGroup(person)}
                  <UserMultiple size={20} />
                {:else}
                  <UserAvatar
                    size="sm"
                    name={person.name}
                    image={person.avatar}
                    imageDescription=""
                    aria-hidden="true"
                  />
                {/if}
              </span>
              <span class:bx--people-picker__option-text={true}>
                <ListBoxOptionText
                  text={person.name}
                  indices={foundIndices(found, person)}
                  description={secondLineOf(
                    person,
                    membersText,
                    $localeContext.locale,
                  )}
                  reason={disabledReason(person) !== undefined}
                />
              </span>
            </span>
          </slot>
        {/if}
        {#if disabledReason(person)}
          <span
            class:bx--list-box__menu-item__icon={true}
            class:bx--list-box__menu-item__icon--right={true}
            class:bx--list-box__menu-item__icon--locked={true}
          >
            <Locked />
          </span>
        {:else if picked}
          <Checkmark class="bx--list-box__menu-item__selected-icon" />
        {/if}
      </ListBoxMenuItem>
    {/each}
    {#if noMatch}
      <ListBoxMenuStatus>{emptyMessage}</ListBoxMenuStatus>
    {:else if failed}
      <ListBoxMenuStatus>{errorText}</ListBoxMenuStatus>
    {:else if busy && showLoading}
      <ListBoxMenuStatus>
        <InlineLoading description={loadingText} />
      </ListBoxMenuStatus>
    {/if}
  </ListBoxMenu>
{/if}
