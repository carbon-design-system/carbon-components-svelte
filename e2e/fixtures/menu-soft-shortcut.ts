import MenuSoftShortcutFixture from "./MenuSoftShortcutFixture.svelte";
import { mount } from "./mount";

// The same keys on every machine, for the layout sweep's baseline.
document.documentElement.dataset.ccsPlatform = "other";
mount(MenuSoftShortcutFixture);
