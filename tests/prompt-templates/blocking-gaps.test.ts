/**
 * m3 prevents blocking gaps, m4 closes them, m5 counts them, all by one definition.
 *
 * Satisfies: zero-blocking-gaps B1 (closed before the run ends), B2 (never hidden),
 * T2 (one definition), T3 (provable before build)
 */
import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'fs';
import { join } from 'path';

const read = (f: string) => readFileSync(join(process.cwd(), 'install', 'commands', f), 'utf-8');
const rules = read('references/blocking-gaps.md');
const m3 = read('m3-anchor.md');
const m4 = read('m4-generate.md');
const m5 = read('m5-verify.md');

describe('zero blocking gaps', () => {
  // @constraint T2
  test('m3, m4 and m5 all use the shared definition', () => {
    for (const phase of [m3, m4, m5]) expect(phase).toContain('](references/blocking-gaps.md)');
  });

  // @constraint T3
  test('evidence narrower than its constraint is caught before build and in review', () => {
    expect(m3).toContain('could the constraint still be false?');
    expect(m4).toContain('narrower than its constraint');
    expect(rules).toContain('evidence covers less than the statement says');
  });

  // @constraint T3
  test('m3 lists scope from disk and settles human checks before generation', () => {
    expect(m3).toContain('**Covers:**');
    expect(m3).toContain('List the scope from disk');
    expect(m3).toContain('Settle now what needs a person');
    expect(m3.indexOf('then run the Proof Check')).toBeLessThan(m3.indexOf('Set phase to ANCHORED'));
  });

  // @constraint B1
  test('m4 runs the evidence and closes gaps before it sets GENERATED', () => {
    expect(m4).toContain('--verify-evidence --execute');
    expect(m4).not.toContain("(m5's job)");
    expect(m4.indexOf('### Phase 3: Close Blocking Gaps')).toBeLessThan(m4.indexOf('Set phase to `GENERATED`'));
  });

  // @constraint T3
  test('m3 agrees spending and access before generation, not m4', () => {
    expect(m3).toMatch(/spends money[\s\S]*Never leave it for m4 to agree/);
    expect(rules).toContain('`needs_approval`');
  });

  // @constraint B1
  test('every review round covers the whole change, not only the last fixes', () => {
    expect(m4).toContain('same full scope');
    expect(m4).not.toContain('re-check only those');
  });

  // @constraint T3
  test('a listed case, a guessed limit or an untested screen does not pass as proof', () => {
    expect(m3).toContain('gives examples: prove its outcome');
    expect(m3).toContain('a limit you guessed');
    expect(m3).toContain('needs a test that drives it');
  });

  // @constraint B2
  test('m4 counts untested scope, false trace comments and unreviewed fixes', () => {
    expect(m4).toContain('could still be false with this evidence passing');
    expect(m4).toContain('no test asserts is Critical');
    expect(m4).toContain('match its `Satisfies:` IDs to tests');
    expect(m4).toContain('any fix no reviewer saw as unreviewed');
  });

  // @constraint T2
  test('m4 and m5 count gaps the same way', () => {
    expect(rules).toContain('m4 and m5 must reach the same number');
  });

  // @constraint B1
  test('gaps m5 finds have a command that closes them', () => {
    expect(m5).toContain('/manifold:m4-generate <feature> --gaps');
    expect(m4).toContain('`--gaps` closes what m5 found');
  });

  // @constraint B2
  test('zero cannot be reached by hiding a gap', () => {
    expect(rules).toContain('Never reach zero by relabelling a gap');
    expect(rules).toContain('Noting the limit does not close');
    expect(rules).toContain('Only their yes sets `VERIFIED`');
    expect(m4).toContain('With no answer, the gap stays blocking');
    expect(m5).toContain('Do not soften a gap to reach zero');
  });
});
