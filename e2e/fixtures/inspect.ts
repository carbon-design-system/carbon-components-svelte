import { inspect } from "carbon-components-svelte/devtools";
import InspectFixture from "./InspectFixture.svelte";
import { mount } from "./mount";

Object.assign(window, { inspect });
mount(InspectFixture);
