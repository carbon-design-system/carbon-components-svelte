import { get } from "svelte/store";
import {
  clearAllGroups,
  getGroup,
  registerRadioButton,
} from "../../src/RadioButton/radio-button-registry";

describe("RadioButtonRegistry", () => {
  beforeEach(() => {
    clearAllGroups();
  });

  it("should reset selectedKey when selected instance is unregistered", () => {
    const key1 = {};
    const key2 = {};
    const { unregister: unregister1 } = registerRadioButton(
      "group1",
      key1,
      true,
    );
    registerRadioButton("group1", key2, false);

    const group = getGroup("group1");
    assert(group);
    expect(get(group.selectedKey)).toBe(key1);

    unregister1();

    expect(get(group.selectedKey)).toBeUndefined();
  });

  it("should not reset selectedKey when non-selected instance is unregistered", () => {
    const key1 = {};
    const key2 = {};
    registerRadioButton("group1", key1, true);
    const { unregister: unregister2 } = registerRadioButton(
      "group1",
      key2,
      false,
    );

    const group = getGroup("group1");
    assert(group);
    expect(get(group.selectedKey)).toBe(key1);

    unregister2();

    expect(get(group.selectedKey)).toBe(key1);
  });
});
