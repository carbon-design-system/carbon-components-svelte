/** `@axe-core/playwright`'s AxeBuilder, on axe-core injected through CDP. */
import { readFileSync } from "node:fs";
import type { Page } from "./page";

let source: string | undefined;

export default class AxeBuilder {
  private page: Page;
  private includes: string[] = [];
  private excludes: string[] = [];
  private tags: string[] | undefined;
  private rules: string[] | undefined;
  private disabled: string[] = [];

  constructor({ page }: { page: Page }) {
    this.page = page;
  }
  include(selector: string) {
    this.includes.push(selector);
    return this;
  }
  exclude(selector: string) {
    this.excludes.push(selector);
    return this;
  }
  withTags(tags: string | string[]) {
    this.tags = [tags].flat();
    return this;
  }
  withRules(rules: string | string[]) {
    this.rules = [rules].flat();
    return this;
  }
  disableRules(rules: string | string[]) {
    this.disabled.push(...[rules].flat());
    return this;
  }

  async analyze() {
    const loaded = await this.page.evalExpression<boolean>(
      "typeof window.axe === 'object'",
    );
    if (!loaded) {
      source ??= readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");
      await this.page.evalExpression(source);
    }
    // Judge the settled page: a fade-in caught midway reads as low contrast.
    // Infinite animations (spinners) never finish, so they are left out.
    await this.page.evaluate(() =>
      Promise.race([
        Promise.all(
          document
            .getAnimations()
            .filter((a) =>
              Number.isFinite(
                a.effect?.getComputedTiming().endTime ??
                  Number.POSITIVE_INFINITY,
              ),
            )
            .map((a) => a.finished.catch(() => {})),
        ),
        new Promise((r) => setTimeout(r, 2000)),
      ]).then(() => null),
    );
    const context = {
      include: this.includes.length
        ? this.includes.map((s) => [s])
        : [["html"]],
      exclude: this.excludes.map((s) => [s]),
    };
    const options: Record<string, unknown> = {};
    if (this.tags) options.runOnly = { type: "tag", values: this.tags };
    if (this.rules) options.runOnly = { type: "rule", values: this.rules };
    if (this.disabled.length)
      options.rules = Object.fromEntries(
        this.disabled.map((r) => [r, { enabled: false }]),
      );
    return this.page.evaluate(
      ([c, o]) =>
        (
          window as unknown as {
            axe: { run: (c: unknown, o: unknown) => unknown };
          }
        ).axe.run(c, o),
      [context, options] as const,
    ) as Promise<{
      violations: unknown[];
      passes: unknown[];
      incomplete: unknown[];
    }>;
  }
}

export { AxeBuilder };
