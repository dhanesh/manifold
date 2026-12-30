/**
 * m4-generate runs as one agent loop with one independent reviewer.
 *
 * Satisfies: single-loop-generation B1 (no review rule lost in the fold), T1 (one reviewer
 * subagent), S1 (reviewer cannot edit what it judges)
 *
 * The rules below lived in four subagent prompt templates before the fold. A later trim of
 * m4-generate.md must not drop one without a test failing.
 */
import { describe, expect, test } from 'bun:test';
import { existsSync, readFileSync } from 'fs';
import { join } from 'path';

const commands = join(process.cwd(), 'install', 'commands');
const m4 = readFileSync(join(commands, 'm4-generate.md'), 'utf-8');

describe('m4-generate single loop', () => {
  // @constraint B1
  test.each([
    'SCOPE_NARROWED:',
    'SCOPE_CREEP:',
    'TRACEABILITY:',
    'MISSING:',
    'FULL stated scope',
    'must be TRUE',
    'watch it fail',
    'Critical and',
    'not hollow',
    'wire together',
  ])('keeps the folded rule: %s', (rule) => {
    expect(m4).toContain(rule);
  });

  // @constraint T1
  test('dispatches one reviewer and no per-task subagents', () => {
    expect(m4).toContain('Dispatch ONE reviewer subagent');
    expect(m4).not.toMatch(/^\d+\. Dispatch a (generator|manifold|code-quality)/im);
    expect(existsSync(join(commands, 'references', 'subagent-prompts'))).toBe(false);
  });

  // @constraint S1
  test('reviewer is read-only by capability, not by instruction', () => {
    expect(m4).toMatch(/read-only agent type/);
  });
});
