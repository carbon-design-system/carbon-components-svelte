import type { CompileOptions, Warning } from "svelte/compiler";

// Svelte 5.62 warns on legacy syntax in both modes. src/ keeps that syntax
// to support Svelte 3 and 4, and the tests and docs use its slots and events.
const LEGACY_SYNTAX_DEPRECATIONS = new Set([
  "action_deprecated",
  "class_directive_deprecated",
  "event_directive_deprecated",
  "legacy_mode_deprecated",
  "let_directive_deprecated",
  "options_deprecated_accessors",
  "script_context_deprecated",
  "slot_attribute_deprecated",
  "slot_element_deprecated",
  "slots_deprecated",
  "svelte_component_deprecated",
  "svelte_fragment_deprecated",
  "svelte_self_deprecated",
]);

export function warningFilter(warning: Warning) {
  return !LEGACY_SYNTAX_DEPRECATIONS.has(warning.code);
}

export default {
  compilerOptions: { warningFilter },
} satisfies { compilerOptions: CompileOptions };
