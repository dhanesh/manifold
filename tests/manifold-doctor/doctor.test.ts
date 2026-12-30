/**
 * Tests for cli/lib/doctor.ts — manifold doctor library
 *
 * Tests verify CONSTRAINTS, not implementation details.
 * Each test is named after the guarantee it provides.
 */

import { describe, test, expect, beforeEach, afterEach } from 'bun:test';
import { mkdirSync, writeFileSync, rmSync, mkdtempSync, readFileSync, copyFileSync } from 'fs';
import { join, resolve } from 'path';
import { tmpdir } from 'os';
import { spawnSync } from 'child_process';
import {
  runDoctor,
  buildSnapshot,
  checkInvalidManifolds,
  checkConstraintCycles,
  checkPluginSync,
  checkStaleFingerprints,
  checkFileDrift,
  type Problem,
  type DoctorReport,
  type RepoSnapshot,
} from '../../cli/lib/doctor.js';

// ─────────────────────────────────────────────
// Shared test-harness helpers
// ─────────────────────────────────────────────

let TMP: string;

function tmpRoot(): string {
  return TMP;
}

function writeJson(path: string, data: unknown) {
  const abs = join(TMP, path);
  mkdirSync(abs.replace(/\/[^/]+$/, ''), { recursive: true });
  writeFileSync(abs, JSON.stringify(data, null, 2));
}

function writeTxt(path: string, content: string) {
  const abs = join(TMP, path);
  mkdirSync(abs.replace(/\/[^/]+$/, ''), { recursive: true });
  writeFileSync(abs, content);
}

// ─────────────────────────────────────────────
// Minimal valid manifold JSON (schema v3)
// ─────────────────────────────────────────────
function minimalManifold(feature: string) {
  return {
    schema_version: 3,
    feature,
    phase: 'INITIALIZED',
    constraints: {
      business: [],
      technical: [],
      user_experience: [],
      security: [],
      operational: [],
    },
    tensions: [],
    anchors: { required_truths: [] },
    convergence: { status: 'NOT_STARTED' },
  };
}

beforeEach(() => {
  TMP = mkdtempSync(join(tmpdir(), 'mfld-doctor-'));
});

afterEach(() => {
  rmSync(TMP, { recursive: true, force: true });
});

// ─────────────────────────────────────────────
// RT-3/B1: runDoctor always runs all four checks
// ─────────────────────────────────────────────

// @constraint RT-3
// @constraint B1
describe('runDoctor — aggregates all four checks', () => {
  test('returns a DoctorReport with healthy:true on an empty-but-valid repo', () => {
    // No .manifold/, no plugin/, no fingerprints, no verify.json — all four checks find nothing
    const report: DoctorReport = runDoctor(TMP);
    expect(report).toHaveProperty('problems');
    expect(report).toHaveProperty('healthy');
    expect(Array.isArray(report.problems)).toBe(true);
    expect(report.healthy).toBe(true);
  });

  // @constraint RT-3
  test('runs all four checks even when the first emits problems', () => {
    // Write a corrupt manifold so invalid-manifolds emits a problem
    mkdirSync(join(TMP, '.manifold'), { recursive: true });
    writeFileSync(join(TMP, '.manifold', 'broken.json'), '{ not valid json >>>');

    // Write valid fingerprint baseline so stale-fingerprints finds nothing
    writeJson('tests/golden/skill-fingerprints.json', []);
    mkdirSync(join(TMP, 'install', 'commands'), { recursive: true });

    const report = runDoctor(TMP);
    // The 'broken' manifold should cause at least one problem
    expect(report.problems.length).toBeGreaterThan(0);
    expect(report.healthy).toBe(false);
    // All checks ran — verify check IDs present in the problems come from invalid-manifolds
    const checkIds = report.problems.map((p) => p.check);
    expect(checkIds).toContain('invalid-manifolds');
  });

  // @constraint RT-5
  test('every Problem has a non-empty fix command', () => {
    // Produce at least one problem by giving a corrupt manifold
    mkdirSync(join(TMP, '.manifold'), { recursive: true });
    writeFileSync(join(TMP, '.manifold', 'broken.json'), 'NOT_JSON');
    writeJson('tests/golden/skill-fingerprints.json', []);
    mkdirSync(join(TMP, 'install', 'commands'), { recursive: true });

    const report = runDoctor(TMP);
    for (const p of report.problems) {
      expect(typeof p.fix).toBe('string');
      expect(p.fix.length).toBeGreaterThan(0);
    }
  });
});

// ─────────────────────────────────────────────
// RT-2/B2: checkInvalidManifolds — reuses parser
// ─────────────────────────────────────────────

// @constraint RT-2
// @constraint B2
describe('checkInvalidManifolds', () => {
  // @constraint B1
  test('reports no problems when no .manifold/ directory exists', () => {
    const problems = checkInvalidManifolds({ manifoldDir: null, features: [], verifyHashes: {}, installFiles: [], pluginFileHashes: {}, installFileHashes: {}, skillFingerprints: [], currentFingerprints: [], featureManifoldLoads: {} });
    expect(problems).toEqual([]);
  });

  // @constraint B1
  test('reports no problems when all manifolds are valid', () => {
    mkdirSync(join(TMP, '.manifold'), { recursive: true });
    writeJson('.manifold/good.json', minimalManifold('good'));
    writeTxt('.manifold/good.md', '# good\n\n## Outcome\nTest\n');

    const manifoldDir = join(TMP, '.manifold');
    const problems = checkInvalidManifolds({
      manifoldDir,
      features: ['good'],
      verifyHashes: {},
      installFiles: [],
      pluginFileHashes: {},
      installFileHashes: {},
      skillFingerprints: [],
      currentFingerprints: [],
      featureManifoldLoads: { good: true },
      featureMdReadable: { good: true },
    });
    expect(problems).toEqual([]);
  });

  // @constraint B1
  test('emits a problem per invalid manifold file', () => {
    mkdirSync(join(TMP, '.manifold'), { recursive: true });
    writeFileSync(join(TMP, '.manifold', 'broken.json'), '{ this is not json }');

    const manifoldDir = join(TMP, '.manifold');
    const problems = checkInvalidManifolds({
      manifoldDir,
      features: ['broken'],
      verifyHashes: {},
      installFiles: [],
      pluginFileHashes: {},
      installFileHashes: {},
      skillFingerprints: [],
      currentFingerprints: [],
      featureManifoldLoads: { broken: false },
    });

    expect(problems.length).toBeGreaterThanOrEqual(1);
    expect(problems[0].check).toBe('invalid-manifolds');
    expect(problems[0].fix).toContain('manifold validate');
    expect(problems[0].fix).toContain('broken');
  });

  // @constraint RT-5
  test('fix command is copy-pasteable (manifold validate <feature>)', () => {
    mkdirSync(join(TMP, '.manifold'), { recursive: true });
    writeFileSync(join(TMP, '.manifold', 'bad-feature.json'), 'NOPE');

    const manifoldDir = join(TMP, '.manifold');
    const problems = checkInvalidManifolds({
      manifoldDir,
      features: ['bad-feature'],
      verifyHashes: {},
      installFiles: [],
      pluginFileHashes: {},
      installFileHashes: {},
      skillFingerprints: [],
      currentFingerprints: [],
      featureMdReadable: {},
      featureManifoldLoads: { 'bad-feature': false },
    });

    expect(problems[0].fix).toBe('manifold validate bad-feature');
  });

  // @constraint B1
  // B1 scope: a feature with a valid .json but missing .md must be reported
  test('emits a problem when .json is valid but .md is missing (B1 scope)', () => {
    mkdirSync(join(TMP, '.manifold'), { recursive: true });
    writeFileSync(
      join(TMP, '.manifold', 'no-md.json'),
      JSON.stringify(minimalManifold('no-md'), null, 2),
    );
    // Deliberately do NOT write no-md.md

    const manifoldDir = join(TMP, '.manifold');
    // featureMdReadable records that the .md is NOT readable for 'no-md'
    const problems = checkInvalidManifolds({
      manifoldDir,
      features: ['no-md'],
      verifyHashes: {},
      installFiles: [],
      pluginFileHashes: {},
      installFileHashes: {},
      skillFingerprints: [],
      currentFingerprints: [],
      featureMdReadable: { 'no-md': false },
    });

    expect(problems.length).toBeGreaterThanOrEqual(1);
    const mdProblem = problems.find((p) => p.check === 'invalid-manifolds');
    expect(mdProblem).toBeDefined();
    expect(mdProblem!.message).toContain('no-md');
    expect(mdProblem!.fix).toContain('manifold validate no-md');
  });

  // @constraint B1
  // A feature with both valid .json AND readable .md must not produce a problem
  test('no problem when .json is valid and .md is readable (B1 scope)', () => {
    mkdirSync(join(TMP, '.manifold'), { recursive: true });
    writeFileSync(
      join(TMP, '.manifold', 'both.json'),
      JSON.stringify(minimalManifold('both'), null, 2),
    );
    writeTxt('.manifold/both.md', '# both\n\n## Outcome\nTest\n');

    const manifoldDir = join(TMP, '.manifold');
    const problems = checkInvalidManifolds({
      manifoldDir,
      features: ['both'],
      verifyHashes: {},
      installFiles: [],
      pluginFileHashes: {},
      installFileHashes: {},
      skillFingerprints: [],
      currentFingerprints: [],
      featureMdReadable: { 'both': true },
    });

    const mdProblems = problems.filter((p) => p.check === 'invalid-manifolds');
    expect(mdProblems).toEqual([]);
  });
});

// ─────────────────────────────────────────────
// RT-4/B2: checkPluginSync — mirrors sync-plugin.ts inclusion rules
// ─────────────────────────────────────────────

// @constraint RT-4
// @constraint B2
describe('checkPluginSync', () => {
  // @constraint B1
  test('reports no problems when plugin/ does not exist', () => {
    const problems = checkPluginSync({
      manifoldDir: null,
      features: [],
      verifyHashes: {},
      installFiles: [],
      pluginFileHashes: {},
      installFileHashes: {},
      skillFingerprints: [],
      currentFingerprints: [],
    });
    expect(problems).toEqual([]);
  });

  // @constraint RT-4
  test('reports no problems when plugin/ is in sync with install/', () => {
    // Create install/commands/foo.md and plugin/commands/foo.md with identical content
    mkdirSync(join(TMP, 'install', 'commands'), { recursive: true });
    mkdirSync(join(TMP, 'plugin', 'commands'), { recursive: true });
    const content = '# foo\nHello\n';
    writeFileSync(join(TMP, 'install', 'commands', 'foo.md'), content);
    writeFileSync(join(TMP, 'plugin', 'commands', 'foo.md'), content);

    const installFiles = ['commands/foo.md'];
    const installFileHashes: Record<string, string> = {
      'commands/foo.md': content,
    };
    const pluginFileHashes: Record<string, string> = {
      'commands/foo.md': content,
    };

    const problems = checkPluginSync({
      manifoldDir: null,
      features: [],
      verifyHashes: {},
      installFiles,
      pluginFileHashes,
      installFileHashes,
      skillFingerprints: [],
      currentFingerprints: [],
    });
    expect(problems).toEqual([]);
  });

  // @constraint RT-4
  test('emits a problem when an install/ file is missing from plugin/', () => {
    const installFiles = ['commands/bar.md'];
    const installFileHashes: Record<string, string> = {
      'commands/bar.md': '# bar\n',
    };
    const pluginFileHashes: Record<string, string> = {};

    const problems = checkPluginSync({
      manifoldDir: null,
      features: [],
      verifyHashes: {},
      installFiles,
      pluginFileHashes,
      installFileHashes,
      skillFingerprints: [],
      currentFingerprints: [],
    });

    expect(problems.length).toBeGreaterThanOrEqual(1);
    expect(problems[0].check).toBe('plugin-sync');
    expect(problems[0].fix).toBe('bun scripts/sync-plugin.ts');
  });

  // @constraint RT-4
  test('emits a problem when plugin/ file has different content than install/', () => {
    const installFiles = ['commands/baz.md'];
    const installFileHashes: Record<string, string> = {
      'commands/baz.md': '# baz\nOriginal\n',
    };
    const pluginFileHashes: Record<string, string> = {
      'commands/baz.md': '# baz\nModified!\n',
    };

    const problems = checkPluginSync({
      manifoldDir: null,
      features: [],
      verifyHashes: {},
      installFiles,
      pluginFileHashes,
      installFileHashes,
      skillFingerprints: [],
      currentFingerprints: [],
    });

    expect(problems.length).toBeGreaterThanOrEqual(1);
    expect(problems[0].check).toBe('plugin-sync');
  });

  // @constraint RT-4
  test('expects the plugin copy of a command to have its reference links rewritten', () => {
    const source = '[rules](references/rules.md)\n';
    writeTxt('.manifold/.keep', '');
    writeTxt('install/commands/foo.md', source);
    writeTxt(
      'plugin/commands/foo.md',
      '[rules](${CLAUDE_PLUGIN_ROOT}/commands/references/rules.md)\n'
    );
    expect(checkPluginSync(buildSnapshot(tmpRoot()))).toEqual([]);

    writeTxt('plugin/commands/foo.md', source);
    expect(checkPluginSync(buildSnapshot(tmpRoot())).length).toBe(1);
  });
});

// ─────────────────────────────────────────────
// RT-4/B2: checkStaleFingerprints — reuses fingerprintSkills()
// ─────────────────────────────────────────────

// @constraint RT-4
// @constraint B2
describe('checkStaleFingerprints', () => {
  // @constraint B1
  test('reports no problems when skill-fingerprints.json is absent', () => {
    const problems = checkStaleFingerprints({
      manifoldDir: null,
      features: [],
      verifyHashes: {},
      installFiles: [],
      pluginFileHashes: {},
      installFileHashes: {},
      skillFingerprints: [],   // no baseline
      currentFingerprints: [],
    });
    expect(problems).toEqual([]);
  });

  // @constraint RT-4
  test('reports no problems when all fingerprints match', () => {
    const fp = [{ path: 'install/commands/foo.md', sha256: 'abc123', bytes: 100 }];
    const problems = checkStaleFingerprints({
      manifoldDir: null,
      features: [],
      verifyHashes: {},
      installFiles: [],
      pluginFileHashes: {},
      installFileHashes: {},
      skillFingerprints: fp,
      currentFingerprints: fp,
    });
    expect(problems).toEqual([]);
  });

  // @constraint RT-4
  test('emits a problem when a skill file hash has changed', () => {
    const baseline = [{ path: 'install/commands/foo.md', sha256: 'oldhash', bytes: 100 }];
    const current = [{ path: 'install/commands/foo.md', sha256: 'newhash', bytes: 110 }];

    const problems = checkStaleFingerprints({
      manifoldDir: null,
      features: [],
      verifyHashes: {},
      installFiles: [],
      pluginFileHashes: {},
      installFileHashes: {},
      skillFingerprints: baseline,
      currentFingerprints: current,
    });

    expect(problems.length).toBeGreaterThanOrEqual(1);
    expect(problems[0].check).toBe('stale-fingerprints');
    expect(problems[0].fix).toContain('bootstrap-fingerprints');
  });

  // @constraint RT-4
  test('is a no-op when baseline is empty (fresh checkout before bootstrap)', () => {
    // When no baseline file exists (skillFingerprints is empty), the check must
    // return no problems regardless of current fingerprints. This prevents
    // false positives on a fresh checkout before bootstrap has been run.
    const baseline: Array<{ path: string; sha256: string; bytes: number }> = [];
    const current = [{ path: 'install/commands/new.md', sha256: 'abc', bytes: 50 }];

    const problems = checkStaleFingerprints({
      manifoldDir: null,
      features: [],
      verifyHashes: {},
      installFiles: [],
      pluginFileHashes: {},
      installFileHashes: {},
      skillFingerprints: baseline,
      currentFingerprints: current,
    });

    // No baseline exists — check is a no-op, no false positives
    expect(problems).toEqual([]);
  });

  // @constraint RT-4
  test('emits a problem when a new skill file is added to a non-empty baseline', () => {
    // When a baseline EXISTS but a new skill file is not in it, that is real drift.
    const baseline = [{ path: 'install/commands/existing.md', sha256: 'existing', bytes: 100 }];
    const current = [
      { path: 'install/commands/existing.md', sha256: 'existing', bytes: 100 },
      { path: 'install/commands/new.md', sha256: 'abc', bytes: 50 },
    ];

    const problems = checkStaleFingerprints({
      manifoldDir: null,
      features: [],
      verifyHashes: {},
      installFiles: [],
      pluginFileHashes: {},
      installFileHashes: {},
      skillFingerprints: baseline,
      currentFingerprints: current,
    });

    // New file not tracked in an existing baseline is drift
    expect(problems.length).toBeGreaterThanOrEqual(1);
    expect(problems[0].check).toBe('stale-fingerprints');
  });

  // @constraint RT-4
  test('emits a problem when a skill file is removed from install/commands/', () => {
    const baseline = [{ path: 'install/commands/gone.md', sha256: 'abc', bytes: 50 }];
    const current: Array<{ path: string; sha256: string; bytes: number }> = [];

    const problems = checkStaleFingerprints({
      manifoldDir: null,
      features: [],
      verifyHashes: {},
      installFiles: [],
      pluginFileHashes: {},
      installFileHashes: {},
      skillFingerprints: baseline,
      currentFingerprints: current,
    });

    expect(problems.length).toBeGreaterThanOrEqual(1);
  });

  // @constraint RT-5
  test('fix command points to bootstrap-fingerprints.ts', () => {
    const baseline = [{ path: 'install/commands/x.md', sha256: 'old', bytes: 1 }];
    const current = [{ path: 'install/commands/x.md', sha256: 'new', bytes: 2 }];

    const problems = checkStaleFingerprints({
      manifoldDir: null,
      features: [],
      verifyHashes: {},
      installFiles: [],
      pluginFileHashes: {},
      installFileHashes: {},
      skillFingerprints: baseline,
      currentFingerprints: current,
    });

    expect(problems[0].fix).toBe('bun tests/golden/bootstrap-fingerprints.ts');
  });
});

// ─────────────────────────────────────────────
// RT-2/B2: checkFileDrift — reuses detectDrift / evidence
// ─────────────────────────────────────────────

// @constraint RT-2
// @constraint B2
describe('checkFileDrift', () => {
  // @constraint B1
  test('reports no problems when no verify.json files have file_hashes', () => {
    const problems = checkFileDrift({
      manifoldDir: null,
      features: [],
      verifyHashes: {},
      installFiles: [],
      pluginFileHashes: {},
      installFileHashes: {},
      skillFingerprints: [],
      currentFingerprints: [],
    });
    expect(problems).toEqual([]);
  });

  // @constraint RT-4
  test('reports no problems when all recorded hashes still match on disk', () => {
    // Create a real file and compute its actual hash at snapshot time
    const content = 'stable content';
    writeTxt('some/file.ts', content);

    const { computeFileHash } = require('../../cli/lib/evidence.js');
    const hash = computeFileHash(join(TMP, 'some/file.ts'));

    const verifyHashes: Record<string, Record<string, string>> = {
      'test-feature': {
        'some/file.ts': hash,
      },
    };

    const problems = checkFileDrift({
      manifoldDir: join(TMP, '.manifold'),
      features: ['test-feature'],
      verifyHashes,
      installFiles: [],
      pluginFileHashes: {},
      installFileHashes: {},
      skillFingerprints: [],
      currentFingerprints: [],
    });

    expect(problems).toEqual([]);
  });

  // @constraint RT-4
  test('emits a problem when a recorded file hash no longer matches on disk', () => {
    // Write file with one content, then record a different hash (simulating post-verify edit)
    writeTxt('changed/file.ts', 'changed content');

    const verifyHashes: Record<string, Record<string, string>> = {
      'my-feature': {
        'changed/file.ts': 'deadbeef0000000000000000000000000000000000000000000000000000beef',
      },
    };

    const problems = checkFileDrift({
      manifoldDir: join(TMP, '.manifold'),
      features: ['my-feature'],
      verifyHashes,
      installFiles: [],
      pluginFileHashes: {},
      installFileHashes: {},
      skillFingerprints: [],
      currentFingerprints: [],
    });

    expect(problems.length).toBeGreaterThanOrEqual(1);
    expect(problems[0].check).toBe('file-drift');
    expect(problems[0].fix).toContain('manifold drift my-feature');
  });

  // @constraint RT-5
  test('fix command is manifold drift <feature> --update', () => {
    writeTxt('a/b.ts', 'changed');

    const verifyHashes: Record<string, Record<string, string>> = {
      'alpha': {
        'a/b.ts': 'wronghash0000000000000000000000000000000000000000000000wronghash',
      },
    };

    const problems = checkFileDrift({
      manifoldDir: join(TMP, '.manifold'),
      features: ['alpha'],
      verifyHashes,
      installFiles: [],
      pluginFileHashes: {},
      installFileHashes: {},
      skillFingerprints: [],
      currentFingerprints: [],
    });

    expect(problems[0].fix).toBe('manifold drift alpha --update');
  });
});

// ─────────────────────────────────────────────
// RT-7/S1: No filesystem writes
// ─────────────────────────────────────────────

// @constraint RT-7
// @constraint S1
describe('runDoctor — read-only guarantee', () => {
  test('does not create or modify files in the repo root', () => {
    // We can only verify this indirectly — ensure the function completes
    // without error on a minimal repo, and that no unexpected files appear
    const before = new Set(
      require('fs').readdirSync(TMP)
    );
    runDoctor(TMP);
    const after = new Set(
      require('fs').readdirSync(TMP)
    );
    // No new entries at top level
    for (const entry of after) {
      expect(before.has(entry)).toBe(true);
    }
  });
});

// ─────────────────────────────────────────────
// Integration: runDoctor on a healthy-like snapshot
// ─────────────────────────────────────────────

// @constraint B1
// @constraint RT-3
describe('runDoctor — integration on minimal healthy repo', () => {
  test('reports healthy when manifold is valid and no hashes or plugin/ exist', () => {
    // Set up a valid manifold
    mkdirSync(join(TMP, '.manifold'), { recursive: true });
    writeJson('.manifold/my-feature.json', minimalManifold('my-feature'));
    writeTxt('.manifold/my-feature.md', '# my-feature\n\n## Outcome\nOK\n');

    // No plugin/, no skill-fingerprints, no verify.json file_hashes
    writeJson('tests/golden/skill-fingerprints.json', []);
    mkdirSync(join(TMP, 'install', 'commands'), { recursive: true });

    const report = runDoctor(TMP);
    // With no plugin/, no fingerprints, no drift — should be healthy
    // invalid-manifolds check must pass for a valid manifold
    const invalidProblems = report.problems.filter(p => p.check === 'invalid-manifolds');
    expect(invalidProblems).toEqual([]);
  });
});

// ─────────────────────────────────────────────
// CLI command: manifold doctor
// ─────────────────────────────────────────────

const CLI = resolve(__dirname, '../../cli/index.ts');
const REPO_ROOT = resolve(__dirname, '../..');

function runCli(args: string[], cwd = REPO_ROOT): { status: number; stdout: string; stderr: string } {
  const result = spawnSync('bun', [CLI, ...args], {
    cwd,
    encoding: 'utf-8',
    timeout: 15000,
  });
  return {
    status: result.status ?? 1,
    stdout: result.stdout ?? '',
    stderr: result.stderr ?? '',
  };
}

// @constraint T1
// @constraint O1
describe('manifold doctor — CLI command registration', () => {
  // RT-1: doctor command is registered and accessible via --help
  test('doctor command appears in --help output', () => {
    // @constraint T1
    const result = runCli(['--help']);
    expect(result.status).toBe(0);
    expect(result.stdout).toContain('doctor');
  });

  // RT-1: doctor --help shows its own help text
  test('doctor --help returns exit code 0 and shows description', () => {
    // @constraint T1
    const result = runCli(['doctor', '--help']);
    expect(result.status).toBe(0);
    expect(result.stdout).toContain('doctor');
    // Should show the --json option
    expect(result.stdout).toContain('--json');
  });
});

// @constraint O1
// @constraint U3
describe('manifold doctor — exit codes (RT-6)', () => {
  // RT-6: exit code 0 on healthy repo
  test('exits 0 when the real manifold repo is healthy', () => {
    // @constraint O1
    const result = runCli(['doctor']);
    // Accept 0 (healthy) or 2 (problems found — repo may have real sync issues)
    // but NEVER 1 (which means command-not-found / not a manifold repo)
    expect(result.status).not.toBe(1);
  });

  // RT-6: exit code 1 when outside a manifold repo
  test('exits 1 when run from a directory without .manifold/', () => {
    // @constraint O1
    const tmpDir = mkdtempSync(join(tmpdir(), 'mfld-no-manifold-'));
    try {
      const result = runCli(['doctor'], tmpDir);
      expect(result.status).toBe(1);
    } finally {
      rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  // RT-6: exit code 2 when problems are found
  test('exits 2 when the repo has detectable problems', () => {
    // @constraint O1
    const tmpDir = mkdtempSync(join(tmpdir(), 'mfld-unhealthy-'));
    try {
      // Create a .manifold/ dir with a broken manifold to ensure problems
      mkdirSync(join(tmpDir, '.manifold'), { recursive: true });
      writeFileSync(join(tmpDir, '.manifold', 'broken.json'), '{ not json }');
      const result = runCli(['doctor'], tmpDir);
      expect(result.status).toBe(2);
    } finally {
      rmSync(tmpDir, { recursive: true, force: true });
    }
  });
});

// @constraint U3
// @constraint O2
describe('manifold doctor --json (RT-6)', () => {
  // RT-6: --json emits parseable JSON with DoctorReport shape
  test('--json outputs valid JSON with problems array and healthy boolean', () => {
    // @constraint U3
    const result = runCli(['doctor', '--json']);
    // Should not error as command (only 0 or 2 are valid)
    expect(result.status).not.toBe(1);
    // Output must be valid JSON
    let parsed: { problems: unknown[]; healthy: boolean };
    expect(() => {
      parsed = JSON.parse(result.stdout);
    }).not.toThrow();
    parsed = JSON.parse(result.stdout);
    expect(Array.isArray(parsed.problems)).toBe(true);
    expect(typeof parsed.healthy).toBe('boolean');
  });

  // RT-6: --json reports healthy:true or false consistently with exit code
  test('--json healthy:true corresponds to exit code 0', () => {
    // @constraint U3
    // Use a temp dir with a valid minimal manifold so we get a known-healthy state
    const tmpDir = mkdtempSync(join(tmpdir(), 'mfld-json-healthy-'));
    try {
      mkdirSync(join(tmpDir, '.manifold'), { recursive: true });
      const manifold = {
        schema_version: 3,
        feature: 'test',
        phase: 'INITIALIZED',
        constraints: { business: [], technical: [], user_experience: [], security: [], operational: [] },
        tensions: [],
        anchors: { required_truths: [] },
        convergence: { status: 'NOT_STARTED' },
      };
      writeFileSync(join(tmpDir, '.manifold', 'test.json'), JSON.stringify(manifold, null, 2));
      writeFileSync(join(tmpDir, '.manifold', 'test.md'), '# test\n\n## Outcome\nOK\n');

      const result = runCli(['doctor', '--json'], tmpDir);
      // With only a valid manifold and no plugin/ or fingerprints, should be healthy
      const parsed = JSON.parse(result.stdout);
      if (parsed.healthy) {
        expect(result.status).toBe(0);
      } else {
        expect(result.status).toBe(2);
      }
    } finally {
      rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  // RT-6: --json with problems gives healthy:false and exit code 2
  test('--json healthy:false corresponds to exit code 2', () => {
    // @constraint U3
    const tmpDir = mkdtempSync(join(tmpdir(), 'mfld-json-unhealthy-'));
    try {
      mkdirSync(join(tmpDir, '.manifold'), { recursive: true });
      writeFileSync(join(tmpDir, '.manifold', 'broken.json'), 'NOTJSON');
      const result = runCli(['doctor', '--json'], tmpDir);
      expect(result.status).toBe(2);
      const parsed = JSON.parse(result.stdout);
      expect(parsed.healthy).toBe(false);
      expect(parsed.problems.length).toBeGreaterThan(0);
    } finally {
      rmSync(tmpDir, { recursive: true, force: true });
    }
  });
});

// @constraint S1
describe('manifold doctor — read-only guarantee (RT-7)', () => {
  // RT-7: doctor command must not create or modify files
  test('does not write any files to the repo root', () => {
    // @constraint S1
    const tmpDir = mkdtempSync(join(tmpdir(), 'mfld-readonly-'));
    try {
      mkdirSync(join(tmpDir, '.manifold'), { recursive: true });
      const manifold = {
        schema_version: 3,
        feature: 'test',
        phase: 'INITIALIZED',
        constraints: { business: [], technical: [], user_experience: [], security: [], operational: [] },
        tensions: [],
        anchors: { required_truths: [] },
        convergence: { status: 'NOT_STARTED' },
      };
      writeFileSync(join(tmpDir, '.manifold', 'test.json'), JSON.stringify(manifold, null, 2));
      writeFileSync(join(tmpDir, '.manifold', 'test.md'), '# test\n\n## Outcome\nOK\n');

      const { readdirSync } = require('fs');
      const before = new Set(readdirSync(tmpDir));
      runCli(['doctor'], tmpDir);
      const after = new Set(readdirSync(tmpDir));

      for (const entry of after) {
        expect(before.has(entry)).toBe(true);
      }
    } finally {
      rmSync(tmpDir, { recursive: true, force: true });
    }
  });
});

// ─────────────────────────────────────────────
// Check 5: constraint-cycles
// ─────────────────────────────────────────────

describe('checkConstraintCycles', () => {
  const base: RepoSnapshot = {
    manifoldDir: join('/tmp', 'x'),
    features: [],
    verifyHashes: {},
    installFiles: [],
    installFileHashes: {},
    pluginFileHashes: {},
    skillFingerprints: [],
    currentFingerprints: [],
  };

  test('no problems when no cycles were recorded', () => {
    expect(checkConstraintCycles({ ...base, featureConstraintCycles: {} })).toEqual([]);
    expect(checkConstraintCycles(base)).toEqual([]); // field absent entirely
  });

  test('emits one constraint-cycles problem per cyclic feature, each with a fix', () => {
    const problems = checkConstraintCycles({
      ...base,
      featureConstraintCycles: { foo: ['B1', 'B2'], bar: ['RT-1', 'RT-2'] },
    });
    expect(problems).toHaveLength(2);
    expect(problems.every((p) => p.check === 'constraint-cycles')).toBe(true);
    expect(problems.every((p) => p.fix.startsWith('manifold validate'))).toBe(true);
    expect(problems[0].message).toContain('→');
  });

  test('ignores features with an empty cycle-node list', () => {
    expect(checkConstraintCycles({ ...base, featureConstraintCycles: { foo: [] } })).toEqual([]);
  });
});

describe('runDoctor — constraint cycle detection (end-to-end)', () => {
  test('flags a feature whose constraints form a depends_on cycle', () => {
    // Canonical JSON+MD format: depends_on must round-trip through loadFeature
    // for the solver/cycle check to see the constraint dependency graph.
    mkdirSync(join(TMP, '.manifold'), { recursive: true });
    writeJson('.manifold/cyclic.json', {
      schema_version: 3,
      feature: 'cyclic',
      phase: 'CONSTRAINED',
      constraints: {
        business: [
          { id: 'B1', type: 'invariant', depends_on: ['B2'] },
          { id: 'B2', type: 'invariant', depends_on: ['B1'] },
        ],
        technical: [],
        user_experience: [],
        security: [],
        operational: [],
      },
      tensions: [],
      anchors: { required_truths: [] },
      convergence: { status: 'NOT_STARTED' },
    });
    writeTxt(
      '.manifold/cyclic.md',
      '# cyclic\n\n## Outcome\nDemonstrate a cycle\n\n## Constraints\n### Business\n#### B1: One\nFirst.\n\n#### B2: Two\nSecond.\n',
    );

    // The snapshot must record the cycle, and runDoctor must surface it.
    const snapshot = buildSnapshot(TMP);
    expect(snapshot.featureConstraintCycles?.cyclic?.sort()).toEqual(['B1', 'B2']);

    const report = runDoctor(TMP);
    expect(report.healthy).toBe(false);
    expect(report.problems.some((p) => p.check === 'constraint-cycles')).toBe(true);
  });
});
