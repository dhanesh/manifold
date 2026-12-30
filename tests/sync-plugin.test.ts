import { test, expect } from "bun:test";
import { existsSync, readdirSync, readFileSync } from "fs";
import { join } from "path";

test("sync-plugin copies the commands/references subtree to plugin/", () => {
  const proc = Bun.spawnSync(["bun", "scripts/sync-plugin.ts"], {
    cwd: process.cwd(),
  });
  expect(proc.exitCode).toBe(0);
  expect(
    existsSync(join("plugin", "commands", "references", "recursive-decomposition.md")),
  ).toBe(true);
});

test("every reference link in a plugin command opens, and is not relative", () => {
  const dir = join("plugin", "commands");
  const targets: string[] = [];
  for (const file of readdirSync(dir).filter((f) => f.endsWith(".md"))) {
    const text = readFileSync(join(dir, file), "utf-8");
    // Claude Code does not tell the model where a command file lives.
    expect(text).not.toContain("](references/");
    for (const m of text.matchAll(/\]\(\$\{CLAUDE_PLUGIN_ROOT\}\/([^)]+)\)/g)) targets.push(m[1]);
  }
  expect(targets.length).toBeGreaterThan(5);
  expect(targets.filter((t) => !existsSync(join("plugin", t)))).toEqual([]);
});
