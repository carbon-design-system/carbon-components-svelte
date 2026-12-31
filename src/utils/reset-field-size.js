// @ts-check
import { getContext, setContext } from "svelte";
import {
  FORM_BUTTON_SIZE_CONTEXT_KEY,
  FORM_SIZE_CONTEXT_KEY,
} from "../constants/context-keys.js";

/**
 * Give the fields in a popover or a dialog the size of the `Form` around it,
 * not of the `Toolbar` that holds its trigger. Call it while the component
 * initializes.
 */
export function resetFieldSize() {
  setContext(FORM_SIZE_CONTEXT_KEY, getContext(FORM_BUTTON_SIZE_CONTEXT_KEY));
}
