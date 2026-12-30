/**
 * Script installs ship the shared references, and every link to them opens.
 *
 * Satisfies: B1 (feature parity across agents), O1 (installation verification)
 *
 * Runs the real installer functions against a throwaway HOME. main() is not called, so the
 * machine's own agents, CLI binary, and templates are untouched.
 */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'fs';
import { tmpdir } from 'os';
import { dirname, join, resolve } from 'path';

const install = resolve(import.meta.dir, '../../install');
// A space and an ampersand: both have broken sed-based rewrites before.
const home = mkdtempSync(join(tmpdir(), 'manifold a&b '));

function bash(script: string) {
  const proc = Bun.spawnSync(['bash', '-c', script], { env: { ...process.env, HOME: home } });
  return { code: proc.exitCode, out: proc.stdout.toString() + proc.stderr.toString() };
}

// Everything above the entry point: definitions only, plus the local-checkout settings.
// eval, because `source <(...)` loads nothing on the bash 3.2 that macOS ships.
const functions = `
  curl() { return 1; }
  eval "$(sed '/^# Handle local install mode/,$d' '${install}/install.sh')"
  SCRIPT_DIR='${install}'; LOCAL_INSTALL=1
`;

/** Every reference link in the files, resolved the way the agent would resolve it */
function links(files: string[]): string[] {
  return files.flatMap((file) =>
    [...readFileSync(file, 'utf-8').matchAll(/\]\(([^)]*references\/[^)]+)\)/g)].map((m) =>
      resolve(dirname(file), m[1]),
    ),
  );
}

describe('install.sh references', () => {
  beforeAll(() => {
    const { code, out } = bash(`${functions}
      install_manifold_native "$HOME/.claude" "Claude Code" CLAUDE.md
      install_manifold_gemini "$HOME/.gemini"
      install_manifold_codex "$HOME/.codex"`);
    if (code !== 0) throw new Error(out);
  });
  afterAll(() => rmSync(home, { recursive: true, force: true }));

  test('REFERENCE_FILES lists every shipped reference', () => {
    const { out } = bash(`${functions} printf '%s\\n' "\${REFERENCE_FILES[@]}"`);
    expect(out.trim().split('\n').sort()).toEqual(
      (readdirSync(join(install, 'commands/references'), { recursive: true }) as string[])
        .filter((f) => f.endsWith('.md'))
        .sort(),
    );
  });

  test.each([
    ['Claude Code', '.claude/commands', /\.md$/],
    ['Gemini', '.gemini/commands', /\.toml$/],
    ['Codex', '.agents/skills', /SKILL\.md$/],
  ])('%s: every reference link opens', (_agent, dir, pattern) => {
    const root = join(home, dir);
    const files = (readdirSync(root, { recursive: true }) as string[])
      .filter((f) => pattern.test(f))
      .map((f) => join(root, f));
    const targets = links(files);
    expect(targets.length).toBeGreaterThan(5);
    expect(targets.filter((t) => !existsSync(t))).toEqual([]);
  });

  test('Claude and Gemini links are absolute, since the model is not told where the file is', () => {
    for (const f of ['.claude/commands/m3-anchor.md', '.gemini/commands/m3-anchor.toml']) {
      expect(readFileSync(join(home, f), 'utf-8')).not.toContain('](references/');
    }
  });

  test('references do not become slash commands', () => {
    expect(existsSync(join(home, '.claude/commands/references'))).toBe(false);
  });

  test('--validate reports a missing reference', () => {
    const check = `${functions} validate_installation "$HOME/.claude" "Claude Code"`;
    expect(bash(check).code).toBe(0);
    rmSync(join(home, '.claude/skills/manifold/references/execution-discipline.md'));
    const { code, out } = bash(check);
    expect(code).toBe(1);
    expect(out).toContain('execution-discipline.md');
  });

  test('uninstall removes the references', () => {
    bash(`eval "$(sed '/^main "\\$@"/d' '${install}/uninstall.sh')"
      n=$(uninstall_native "$HOME/.claude" x); n=$(uninstall_gemini "$HOME/.gemini")
      n=$(uninstall_codex "$HOME/.codex")`);
    const left = (readdirSync(home, { recursive: true }) as string[]).filter((f) =>
      f.includes('references'),
    );
    expect(left).toEqual([]);
  });
});
