#!/usr/bin/env bun
/**
 * End-to-end regeneration harness for golden-file regression.
 *
 * Unlike runner.ts (which compares the current on-disk manifold to golden),
 * this harness spawns `claude -p` subprocesses to REGENERATE the manifold from
 * scratch — m0 through m5 — in a sandboxed temp dir. That lets us detect
 * regressions in the skill prompts themselves, not just hand edits to files.
 *
 * Phase transitions share state via .manifold/ files on disk, not via session
 * memory (each phase is a fresh subprocess). Web-search steps are suppressed
 * via --skip-lookup to reduce both cost and run-to-run variance.
 *
 * Cost per full run: ~$8–16 (m4-generate dominates). Wall clock: ~5–10 min.
 *
 * Usage:
 *   bun tests/golden/harness.ts <fixture> [--phases m0,m1,m2,m3,m4,m5]
 *                                          [--budget <usd>]
 *                                          [--keep-sandbox]
 *                                          [--out <path.json>]
 *
 * Examples:
 *   bun tests/golden/harness.ts reduce-context-rot
 *   bun tests/golden/harness.ts reduce-context-rot --phases m0,m1 --budget 3
 */

import { mkdtempSync, readFileSync, writeFileSync, existsSync, mkdirSync, statSync } from "fs";
import { join, resolve } from "path";
import { tmpdir } from "os";
import { parse as parseYaml } from "yaml";
import { extractSignature, type Signature } from "./signature";
import { compareSignatures, type Diff, type ToleranceMap } from "./compare";
import {
  extractUsage, findResult, countTurns, parseEvents, partialUsage, satisfiedConstraints, blockingGaps, whoClosed,
  type Closed, type RunUsage, type Satisfied,
} from "./usage";
import { STAND_IN_MAX_USD, readLog, spent, type Answer, type Basis } from "./stand-in";

const repoRoot = resolve(import.meta.dir, "../..");
const fixturesDir = join(repoRoot, "tests/golden/fixtures");
const goldenDir = join(repoRoot, "tests/golden/goldens");

/**
 * Harness-mode override injected into every phase as --append-system-prompt.
 *
 * Skills routinely invoke AskUserQuestion to clarify scope, pick between
 * solution options, or acknowledge ONE_WAY steps. That is the correct
 * interactive behavior, but in `claude -p` mode there is no human to
 * answer — so the subprocess either stalls or exits silently without
 * writing. Combined with `--disallowedTools AskUserQuestion`, this
 * override forces the model to auto-select and continue, so the regression
 * harness can actually exercise downstream phases. The original skill
 * behavior is untouched; this only applies inside the subprocess.
 */
const HARNESS_SYSTEM_APPEND = `
HARNESS MODE — non-interactive regression run.

There is NO human in this session. AskUserQuestion is disabled. You MUST NOT
halt to request clarification. Apply these rules to any decision a skill
would normally delegate to the user:

1. If a skill presents labeled options (A/B/C, 1/2/3, etc.) and one is
   marked "Recommended" or "Recommendation:" in the analysis, pick that
   option. If none is recommended, pick the first option.

2. If a skill asks for scope clarification (e.g. m4-generate detecting an
   ambiguous target directory, or asking whether to prototype-in-sandbox
   vs. target a real repo), assume the current working directory IS the
   target. Generate artifacts in-place.

3. If a skill asks to acknowledge ONE_WAY / irreversible steps, acknowledge
   them — this is an isolated sandbox; nothing here is production state.

4. If a skill asks to confirm an assumption (source: assumption), confirm
   it. The goal is to exercise the full phase pipeline, not to litigate
   individual assumptions.

5. Document every auto-decision in your final output with a line like:
   "HARNESS AUTO-SELECTED: <what you chose and why>"
   so the golden diff reflects the choice.

6. Always advance the manifold's phase field by writing \`.manifold/<feature>.json\`
   and \`.manifold/<feature>.md\` on disk. Narrating the work without writing
   it fails the regression check.
`.trim();

/** Used with --brief, when a stand-in answers questions as the person would. */
const STAND_IN_SYSTEM_APPEND = `
BENCHMARK RUN. The user is available only through AskUserQuestion, and answers there.
Ask whatever the skill says to ask. Nobody replies to questions written in your text.
Follow the answers. If the user says they cannot answer, do not assume: record it as open.
The current working directory is the target: generate artifacts in place. It is an
isolated sandbox, so ONE_WAY steps inside it need no question.
Always write \`.manifold/<feature>.json\` and \`.manifold/<feature>.md\` to disk, with the
phase field advanced. Narrating the work without writing it fails the run.
`.trim();

/**
 * With answers m4 has more to do, and it used 49 of its 60 minutes and $12.95 without them.
 * The early phases never came near their caps, so the whole run still stops at $31.
 */
const STAND_IN_LIMITS: Record<string, Partial<PhaseSpec>> = {
  m1: { maxUsd: 3, timeoutMs: 900_000 },
  m2: { maxUsd: 2, timeoutMs: 900_000 },
  m3: { maxUsd: 2.5, timeoutMs: 900_000 },
  m4: { maxUsd: 17, timeoutMs: 4_800_000 },
  m5: { maxUsd: 3.5, timeoutMs: 900_000 },
};

interface FixtureSpec {
  feature: string;
  outcome: string;
  must_have_keywords?: string[];
  tolerance?: ToleranceMap;
}

interface PhaseSpec {
  name: string;
  prompt: (feature: string, outcome: string) => string;
  maxUsd: number;
  timeoutMs: number;
  // Post-condition: the manifold's phase field must equal this after the
  // subprocess returns. If it doesn't, the model narrated the work without
  // writing it — a silent failure we want to surface loudly.
  expectedPhase: string;
  // m5 deliberately stays at GENERATED when it finds gaps. Writing this file proves it ran,
  // so that outcome is recorded as gaps_found instead of a failed run.
  writes?: string;
}

const PHASES: PhaseSpec[] = [
  {
    name: "m0",
    prompt: (f, o) => `/manifold:m0-init ${f} --outcome=${shellQuote(o)}`,
    maxUsd: 1.0,
    timeoutMs: 300_000,
    expectedPhase: "INITIALIZED",
  },
  {
    name: "m1",
    prompt: (f) => `/manifold:m1-constrain ${f} --skip-lookup`,
    maxUsd: 4.0,
    timeoutMs: 600_000,
    expectedPhase: "CONSTRAINED",
  },
  {
    name: "m2",
    prompt: (f) => `/manifold:m2-tension ${f} --skip-lookup --resolve`,
    maxUsd: 3.0,
    timeoutMs: 600_000,
    expectedPhase: "TENSIONED",
  },
  {
    name: "m3",
    prompt: (f) => `/manifold:m3-anchor ${f} --skip-lookup`,
    maxUsd: 3.0,
    timeoutMs: 600_000,
    expectedPhase: "ANCHORED",
  },
  {
    name: "m4",
    prompt: (f) => `/manifold:m4-generate ${f}`,
    // The coordinator version of m4 was still on its second task at 25 minutes, and the
    // single-loop version used $7.42. Tighter limits cut off the runs they should score.
    maxUsd: 16.0,
    timeoutMs: 3_600_000,
    expectedPhase: "GENERATED",
  },
  {
    name: "m5",
    prompt: (f) => `/manifold:m5-verify ${f}`,
    maxUsd: 4.0,
    timeoutMs: 600_000,
    expectedPhase: "VERIFIED",
    writes: ".verify.json",
  },
];

function shellQuote(s: string): string {
  return `'${s.replace(/'/g, "'\\''")}'`;
}

interface PhaseResult {
  phase: string;
  success: boolean;
  cost_usd: number;
  // False when the run was killed before Claude Code reported a cost: unknown, not free.
  cost_known?: boolean;
  duration_ms: number;
  num_turns: number;
  // Tokens across every model the phase used, subagents included.
  usage?: RunUsage;
  result: string;
  error?: string;
  // Observed phase field in the on-disk manifold after the subprocess returned.
  // If this is absent or diverges from PhaseSpec.expectedPhase, the skill
  // subprocess-succeeded but left state unchanged.
  observed_phase?: string;
  phase_advanced?: boolean;
  // m5 only: it ran, wrote its report, and kept GENERATED because gaps remain.
  gaps_found?: boolean;
  // m5 only: constraints its report calls satisfied.
  satisfied?: Satisfied;
  // m5 only: the number to drive to zero.
  blocking_gaps?: number;
}

interface HarnessRun {
  feature: string;
  started_at: string;
  sandbox: string;
  model: string;
  plugin_dir: string;
  phases: PhaseResult[];
  signature: Signature | null;
  diffs: Diff[] | null;
  /** Answers from the stand-in, and what they cost. Its cost is part of total_cost_usd. */
  stand_in?: { cost_usd: number; answers: Record<Basis, number>; closed: Closed | null };
  total_cost_usd: number;
  total_duration_ms: number;
  sandbox_kept: boolean;
}

async function runPhase(
  spec: PhaseSpec,
  feature: string,
  outcome: string,
  sandbox: string,
  model: string,
  pluginDir: string,
  transcript: string | null,
  standIn: { brief: string; log: string } | null
): Promise<PhaseResult> {
  const prompt = spec.prompt(feature, outcome);
  const args = [
    "-p", prompt,
    "--output-format", "stream-json",
    "--verbose",
    "--plugin-dir", pluginDir,
    "--dangerously-skip-permissions",
    // Permission prompts are off, so keep the person's own connectors out of reach.
    "--strict-mcp-config",
    "--no-session-persistence",
    "--max-budget-usd", String(spec.maxUsd),
    "--model", model,
    ...(standIn
      ? [
          // Without a prompt host, `claude -p` drops AskUserQuestion. The hook answers before the
          // host is asked, and if the hook breaks the question fails instead of waiting.
          "--permission-prompt-tool", "stdio",
          "--settings", JSON.stringify({
            hooks: {
              PreToolUse: [{
                matcher: "AskUserQuestion",
                hooks: [{
                  type: "command",
                  command: ["bun", join(repoRoot, "tests/golden/stand-in.ts"), standIn.brief, standIn.log, spec.name].map(shellQuote).join(" "),
                  timeout: 240,
                  onFailure: "block",
                }],
              }],
            },
          }),
          "--append-system-prompt", STAND_IN_SYSTEM_APPEND,
        ]
      : ["--disallowedTools", "AskUserQuestion", "--append-system-prompt", HARNESS_SYSTEM_APPEND]),
  ];

  const started = Date.now();
  const proc = Bun.spawn(["claude", ...args], {
    cwd: sandbox,
    stdout: "pipe",
    stderr: "pipe",
  });

  let timedOut = false;
  const timeout = setTimeout(() => {
    timedOut = true;
    try { proc.kill(); } catch {}
  }, spec.timeoutMs);

  const stdout = await new Response(proc.stdout).text();
  const stderr = await new Response(proc.stderr).text();
  await proc.exited;
  clearTimeout(timeout);
  const duration_ms = Date.now() - started;

  // Sessions are not persisted, so this is the only record of what a reviewer flagged.
  if (transcript) writeFileSync(transcript, stdout);

  const events = parseEvents(stdout);
  const parsed = findResult(events);
  if (!parsed) {
    const why = timedOut ? `killed at the ${spec.timeoutMs / 1000}s limit` : "no result event";
    return {
      phase: spec.name,
      success: false,
      cost_usd: 0,
      cost_known: false,
      duration_ms,
      num_turns: 0,
      usage: partialUsage(events),
      result: stdout.slice(-500),
      error: `${why}. stderr: ${stderr.slice(-500)}`,
    };
  }

  const isError = parsed.is_error === true || proc.exitCode !== 0;

  // Post-condition: re-read the manifold from disk and verify the skill
  // actually advanced the phase. A subprocess can exit cleanly while the
  // model merely narrated the work — this catches that silent failure.
  let observed_phase: string | undefined;
  let phase_advanced = false;
  const manifoldPath = join(sandbox, ".manifold", `${feature}.json`);
  if (existsSync(manifoldPath)) {
    try {
      const m = JSON.parse(readFileSync(manifoldPath, "utf-8"));
      observed_phase = m.phase;
      phase_advanced = m.phase === spec.expectedPhase;
    } catch {}
  }

  const report = spec.writes ? join(sandbox, ".manifold", feature + spec.writes) : null;
  const gaps_found =
    !phase_advanced && report !== null && existsSync(report) && statSync(report).mtimeMs >= started - 1000; // file clocks are coarse
  const postConditionFailed = !isError && !phase_advanced && !gaps_found;
  let satisfied: Satisfied | undefined;
  let blocking_gaps: number | undefined;
  if (phase_advanced || gaps_found) {
    try {
      const parsedReport = report ? JSON.parse(readFileSync(report, "utf-8")) : undefined;
      satisfied = satisfiedConstraints(parsedReport);
      blocking_gaps = blockingGaps(parsedReport);
    } catch {}
  }
  return {
    phase: spec.name,
    success: !isError && (phase_advanced || gaps_found),
    gaps_found,
    satisfied,
    blocking_gaps,
    cost_usd: parsed.total_cost_usd ?? 0,
    duration_ms, // wall time: it includes waiting for background work, which results leave out
    num_turns: countTurns(events),
    usage: extractUsage(parsed),
    result: typeof parsed.result === "string" ? parsed.result.slice(0, 2000) : "",
    error: isError
      ? (parsed.result ?? stderr.slice(-500))
      : postConditionFailed
      ? `phase did not advance — expected ${spec.expectedPhase}, manifold still at ${observed_phase ?? "(absent)"}`
      : undefined,
    observed_phase,
    phase_advanced,
  };
}

function loadFixture(feature: string): FixtureSpec {
  const path = join(fixturesDir, `${feature}.yaml`);
  // Eval features have an outcome but no golden: they are run for their gaps, not their shape.
  const evalPath = join(repoRoot, "tests/evals", feature, "ground-truth.json");
  if (!existsSync(path) && existsSync(evalPath)) {
    const { outcome } = JSON.parse(readFileSync(evalPath, "utf-8"));
    return { feature, outcome };
  }
  if (!existsSync(path)) throw new Error(`Fixture not found: ${path}`);
  const parsed = parseYaml(readFileSync(path, "utf-8")) as FixtureSpec;
  if (!parsed.outcome) throw new Error(`Fixture missing required 'outcome': ${path}`);
  return parsed;
}

function loadGolden(feature: string): Signature | null {
  const p = join(goldenDir, `${feature}.json`);
  if (!existsSync(p)) return null;
  return JSON.parse(readFileSync(p, "utf-8")) as Signature;
}

function parseArgs(argv: string[]) {
  const feature = argv[2];
  if (!feature || feature.startsWith("--")) {
    throw new Error("usage: bun tests/golden/harness.ts <fixture> [--phases m0,m1] [--budget N] [--keep-sandbox] [--sandbox <dir>] [--model id] [--plugin-dir <dir>] [--out path] [--brief <file>]");
  }
  const opts = {
    feature,
    phases: null as string[] | null,
    budget: Infinity,
    keepSandbox: false,
    sandbox: null as string | null,
    out: null as string | null,
    // A product brief: a stand-in answers the run's questions from it.
    brief: null as string | null,
    model: "claude-opus-4-7",
    // Point at another checkout's plugin/ to score a different version of the skills.
    pluginDir: join(repoRoot, "plugin"),
  };
  for (let i = 3; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--phases") opts.phases = argv[++i].split(",");
    else if (a === "--budget") opts.budget = Number(argv[++i]);
    else if (a === "--keep-sandbox") opts.keepSandbox = true;
    else if (a === "--sandbox") opts.sandbox = argv[++i];
    else if (a === "--model") opts.model = argv[++i];
    else if (a === "--plugin-dir") opts.pluginDir = resolve(argv[++i]);
    else if (a === "--out") opts.out = argv[++i];
    else if (a === "--brief") opts.brief = resolve(argv[++i]);
  }
  return opts;
}

async function main() {
  const opts = parseArgs(process.argv);
  const fixture = loadFixture(opts.feature);
  if (opts.brief && !existsSync(opts.brief)) throw new Error(`--brief not found: ${opts.brief}`);
  if (opts.brief && !opts.out) throw new Error("--brief needs --out, which is where the answers are logged");
  const phases = PHASES
    .filter((p) => !opts.phases || opts.phases.includes(p.name))
    .map((p) => (opts.brief ? { ...p, ...STAND_IN_LIMITS[p.name] } : p));

  if (phases.length === 0) throw new Error(`No phases matched --phases=${opts.phases?.join(",")}`);

  const projectedCost = phases.reduce((s, p) => s + p.maxUsd, 0) + (opts.brief ? STAND_IN_MAX_USD : 0);
  if (projectedCost > opts.budget) {
    throw new Error(
      `Projected worst-case cost ${projectedCost.toFixed(2)} exceeds --budget ${opts.budget}.\n` +
      `Either raise --budget or reduce --phases.`
    );
  }

  let sandbox: string;
  if (opts.sandbox) {
    if (!existsSync(opts.sandbox)) throw new Error(`--sandbox path does not exist: ${opts.sandbox}`);
    sandbox = opts.sandbox;
  } else {
    sandbox = mkdtempSync(join(tmpdir(), "manifold-harness-"));
    // Skills rely on git being available; init a throwaway repo.
    // m4 needs a feature branch and a base commit to diff its review against.
    await Bun.spawn(["git", "init", "-q", "-b", "harness"], { cwd: sandbox }).exited;
    await Bun.spawn(
      ["git", "-c", "user.name=harness", "-c", "user.email=harness@example.invalid",
        "commit", "-q", "--allow-empty", "-m", "harness base"],
      { cwd: sandbox }
    ).exited;
  }

  console.log(`Harness run`);
  console.log(`  feature:  ${fixture.feature}`);
  console.log(`  sandbox:  ${sandbox}`);
  console.log(`  phases:   ${phases.map((p) => p.name).join(", ")}`);
  console.log(`  budget:   $${opts.budget === Infinity ? "∞" : opts.budget.toFixed(2)} (worst-case $${projectedCost.toFixed(2)})`);
  console.log();

  const results: PhaseResult[] = [];
  const runStart = Date.now();
  if (opts.out) mkdirSync(resolve(opts.out, ".."), { recursive: true });
  const standIn = opts.brief ? { brief: opts.brief, log: resolve(`${opts.out!.replace(/\.json$/, "")}.answers.jsonl`) } : null;
  for (const spec of phases) {
    const transcript = opts.out ? `${opts.out.replace(/\.json$/, "")}.${spec.name}.jsonl` : null;
    process.stdout.write(`  ${spec.name} … `);
    const r = await runPhase(spec, fixture.feature, fixture.outcome, sandbox, opts.model, opts.pluginDir, transcript, standIn);
    results.push(r);
    const status = r.success ? "ok  " : "FAIL";
    const phaseInfo = r.observed_phase ? ` phase=${r.observed_phase}` : "";
    const cost = r.cost_known === false ? "unknown" : `$${r.cost_usd.toFixed(3)}`;
    const gaps = r.phase === "m5" ? ` blocking_gaps=${r.blocking_gaps ?? "unknown"}` : "";
    console.log(`${status}  cost=${cost}  dur=${(r.duration_ms / 1000).toFixed(1)}s  turns=${r.num_turns}  subagents=${r.usage?.subagents ?? "?"}${phaseInfo}${gaps}`);
    if (!r.success) {
      console.log(`      error: ${r.error}`);
      break;
    }
  }

  const manifoldDir = join(sandbox, ".manifold");
  let signature: Signature | null = null;
  let diffs: Diff[] | null = null;
  if (existsSync(join(manifoldDir, `${fixture.feature}.json`))) {
    // The phases are already paid for: a manifold too broken to score must not lose their record.
    try {
      signature = extractSignature(manifoldDir, fixture.feature, fixture.must_have_keywords ?? []);
      const golden = loadGolden(fixture.feature);
      if (golden) diffs = compareSignatures(golden, signature, fixture.tolerance ?? {});
    } catch (err) {
      console.error(`Could not score the manifold: ${err}`);
    }
  }

  let stand_in: HarnessRun["stand_in"];
  if (standIn) {
    const log = readLog(standIn.log);
    const answers: Record<Basis, number> = { brief: 0, judgement: 0, not_covered: 0 };
    for (const a of log.flatMap((e) => e.answers ?? []) as Answer[]) answers[a.basis]++;
    let closed: Closed | null = null;
    try {
      const file = (ext: string) => readFileSync(join(manifoldDir, fixture.feature + ext), "utf-8");
      closed = whoClosed(JSON.parse(file(".json")), file(".md"), JSON.parse(file(".verify.json")));
    } catch {}
    stand_in = { cost_usd: spent(log), answers, closed };
  }

  const run: HarnessRun = {
    feature: fixture.feature,
    started_at: new Date(runStart).toISOString(),
    sandbox,
    model: opts.model,
    plugin_dir: opts.pluginDir,
    phases: results,
    signature,
    diffs,
    stand_in,
    total_cost_usd: results.reduce((s, r) => s + r.cost_usd, 0) + (stand_in?.cost_usd ?? 0),
    total_duration_ms: Date.now() - runStart,
    sandbox_kept: opts.keepSandbox,
  };

  console.log();
  console.log(`Total cost:     $${run.total_cost_usd.toFixed(3)}`);
  if (stand_in) {
    const { answers: a, closed: c } = stand_in;
    console.log(`Stand-in:       $${stand_in.cost_usd.toFixed(3)} of the total. Answers: ${a.brief} from the brief, ${a.judgement} by judgement, ${a.not_covered} left open`);
    if (c) {
      const list = (ids: string[]) => `${ids.length}${ids.length ? ` (${ids.join(", ")})` : ""}`;
      console.log(`Truths closed:  by work ${list(c.by_work)}; with an answer on record ${list(c.by_answer)}; still open ${list(c.open)}`);
    }
  }
  console.log(`Total duration: ${(run.total_duration_ms / 1000).toFixed(1)}s`);
  if (signature) {
    console.log(`Signature:      phase=${signature.phase}  constraints=${signature.constraints.total}  tensions=${signature.tensions.total}  RTs=${signature.anchors.required_truths_total}`);
  } else {
    console.log(`Signature:      (no .manifold/${fixture.feature}.json produced — check phase errors)`);
  }
  if (diffs) {
    if (diffs.length === 0) {
      console.log(`Regression:     clean ✓`);
    } else {
      console.log(`Regression:     ${diffs.length} diff(s) vs golden`);
      for (const d of diffs.slice(0, 20)) {
        console.log(`                × ${d.path} — ${d.reason}`);
      }
      if (diffs.length > 20) console.log(`                … ${diffs.length - 20} more`);
    }
  }

  if (opts.out) {
    writeFileSync(opts.out, JSON.stringify(run, null, 2) + "\n");
    console.log(`\nWrote run record to ${opts.out}`);
  }

  if (!opts.keepSandbox) {
    // Leave sandbox in place for debugging but print how to clean.
    console.log(`\nSandbox retained: ${sandbox}`);
    console.log(`Remove with: rm -rf ${sandbox}`);
  }

  process.exit(diffs && diffs.length > 0 ? 1 : results.every((r) => r.success) ? 0 : 2);
}

main().catch((err) => {
  console.error(err);
  process.exit(3);
});
