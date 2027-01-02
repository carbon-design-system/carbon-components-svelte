import { audit } from "carbon-components-svelte/devtools";
import AuditFixture from "./AuditFixture.svelte";
import { mount } from "./mount";

Object.assign(window, { audit });
mount(AuditFixture);
