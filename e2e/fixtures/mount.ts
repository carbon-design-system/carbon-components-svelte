import type { Component } from "svelte";
import { mount as mountSvelte } from "svelte";
import "carbon-components-svelte/css/all.css";

export function mount(component: Component): void {
  const target = document.getElementById("app");
  if (target) mountSvelte(component, { target });
}
