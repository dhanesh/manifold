# Golden-File Regression for Manifold Skills

Structural regression tests for the AI-driven `/manifold:m0`–`/manifold:m5` skills. Ensures that changes to skill prompts don't silently degrade the quality of manifolds they produce.

## Why

The manifold workflow is executed by an LLM following natural-language skill files. When those skills change, output quality can regress in ways unit tests don't catch — fewer constraints surfaced, tensions going unresolved, evidence rot, phase transitions skipped. We need a regression signal that compares *structural shape* (counts, coverage, completeness) rather than verbatim text, because LLM output is non-deterministic but its *signature* should stay stable.

## Architecture (Phase 1 — current)

```
fixtures/<feature>.yaml      → declares what a feature should look like (keywords, tolerance bands)
signature.ts                 → extracts a Signature from .manifold/<feature>.* files
compare.ts                   → compares two signatures with per-dimension tolerance
goldens/<feature>.json       → recorded signature from a known-good run
runner.ts                    → CLI — compare current manifold against golden
bootstrap.ts                 → CLI — snapshot current manifold as the new golden
golden.test.ts               → bun test wrapper (one test per fixture)
compare.test.ts              → unit tests for the comparator itself
```

### What the signature captures

Not full manifold contents — only structural facts that, if they drift, indicate skill regression:

- Phase, domain, schema version, convergence status
- Constraint counts by category and type, coverage of `source` / `challenger` / `threshold`
- Tension counts by type, resolution rate, TRIZ + propagation coverage
- Required-truth counts, depth, status distribution, binding-constraint presence
- Generation artifact counts by type/class, coverage %
- Evidence counts by type/status
- Iteration count and phase sequence
- Markdown section presence, line count, must-have keyword hits

### Tolerance kinds

Different dimensions tolerate different amounts of drift. Fixture YAML declares per-path tolerance:

| Kind | Meaning | Use for |
|---|---|---|
| `exact` | equality | phase, convergence_status, schema_version |
| `bool_exact` | boolean equality | binding_constraint_present, recommended_option_present |
| `range` | value in `[min, max]` | bounded counts (e.g. 3–8 tensions) |
| `ratio` | within `golden × [1-r, 1+r]` | proportional counts allowed to drift |
| `superset` | actual contains all golden entries | must-have keywords, phase sequence |

Any dimension *not* declared falls through to type-based defaults: booleans → `bool_exact`, numbers → `ratio r=0.3`, strings → `exact`. Must-have keywords are always required regardless of tolerance config — they're fixture-level invariants, not structural bands.

## How to use

### Run the regression suite

```bash
bun test tests/golden/
```

One test per fixture in `fixtures/`, plus unit tests for the comparator. Each fixture test fails if the current `.manifold/<feature>.*` signature has drifted from the recorded golden outside the declared tolerance.

### Or use the standalone CLI (richer diff output)

```bash
bun tests/golden/runner.ts                      # all fixtures
bun tests/golden/runner.ts reduce-context-rot   # one fixture
```

Exit 0 on pass, 1 on any diff. Prints path-level diff info for each drift.

### Add a new fixture

1. Pick a feature that has a verified manifold in `.manifold/<feature>.*` today.
2. Create `tests/golden/fixtures/<feature>.yaml` declaring outcome, must-have keywords, and tolerance map (see `reduce-context-rot.yaml` as a template).
3. Snapshot the current manifold as the golden:

   ```bash
   bun tests/golden/bootstrap.ts <feature>
   ```

4. Commit both the fixture and the generated `goldens/<feature>.json`.

### Update a stale golden

If the manifold legitimately changed (you added constraints, resolved new tensions, etc.) and the regression now fails, re-snapshot:

```bash
bun tests/golden/bootstrap.ts <feature>
```

Review the git diff on the JSON before committing — large jumps in counts are a signal to double-check the change was intentional.

## Phase 2 — claude -p subprocess harness (implemented)

Phase 1 catches regressions from *hand edits* to a verified manifold. It does **not** catch regressions from changes to the skill prompts themselves — because it compares the current on-disk manifold to golden, not a freshly-regenerated one.

Phase 2 closes that gap by regenerating the manifold from scratch via `claude -p` subprocesses, then comparing:

```
for phase in m0 m1 m2 m3 m4 m5:
    claude -p --plugin-dir=<repo>/plugin \
            --output-format stream-json --verbose \
            --dangerously-skip-permissions \
            --no-session-persistence \
            --max-budget-usd <cap> \
            "/manifold:{phase} <feature> [args]"
then: extractSignature → compareSignatures → golden
```

### Usage

```bash
# Full m0→m5 run (~$5–10, ~10–15 min)
bun tests/golden/harness.ts reduce-context-rot --budget 35 --out run-1.json

# Single-phase diagnostic
bun tests/golden/harness.ts reduce-context-rot --phases m0 --budget 2

# Resume a partial run (picks up where a previous run stopped — preserves cost)
bun tests/golden/harness.ts reduce-context-rot \
    --sandbox /var/folders/.../manifold-harness-abc \
    --phases m3,m4,m5 --budget 25 --out run-1-resumed.json
```

### Compare two versions of the skills

Score a prompt change before keeping it. Run m0–m3 once, give each version its own copy of
that sandbox, and let each one run m4 and m5. m5 is the quality check: fewer tokens only
count if coverage holds. Expect up to $51 for one repetition at the cap (typically about
half), and use 2–3 repetitions, because m4 varies a lot between runs.

```bash
git worktree add /tmp/manifold-before <commit-before-the-change>
bun tests/golden/harness.ts reduce-context-rot --phases m0,m1,m2,m3 --keep-sandbox --out /tmp/setup.json
S=$(bun -e 'console.log(require("/tmp/setup.json").sandbox)')
cp -r "$S" /tmp/before && cp -r "$S" /tmp/after
bun tests/golden/harness.ts reduce-context-rot --phases m4,m5 --sandbox /tmp/before \
    --plugin-dir /tmp/manifold-before/plugin --out /tmp/before.json
bun tests/golden/harness.ts reduce-context-rot --phases m4,m5 --sandbox /tmp/after --out /tmp/after.json
bun tests/golden/compare-runs.ts /tmp/before.json /tmp/after.json
```

### Count the blocking gaps of one full run

`bash tests/golden/full-run.sh` runs m0–m5 once with this checkout's skills and CLI, then lists
every gap m5 left. The default feature is `data-export` from `tests/evals`; pass another as the
second argument. `reduce-context-rot` changes Manifold itself, so proving it needs paid runs. Worst case $31 and 105 minutes, or 145 with a stand-in. Start it from a normal terminal; it needs a
clean checkout and never retries. Transcripts are kept beside the run record.

**Stand-in for the person.** Without one, nobody answers and every gap that needs a person stays
open. With `--brief <file>` (automatic in `full-run.sh` when `briefs/<feature>.md` exists),
`stand-in.ts` answers each `AskUserQuestion` using Fable. It sees only the questions and the brief.
An answer it calls a fact must quote the brief, or it is replaced by "I can't answer this". Answers
are logged in `run.answers.jsonl`, and the record counts required truths closed by work, closed with
an answer, and still open. It is for the benchmark only: the brief is invented, and on a real
feature approvals, money and facts are the user's.

### Harness design

- `tests/golden/harness.ts` — runs the m0→m5 sequence in a sandboxed temp dir
- Sandbox: `mktemp -d` + `git init`; the `plugin/` directory is loaded via `--plugin-dir` (no copying)
- Per-phase cost caps in `PHASES[]` provide a hard ceiling even if something loops
- `--skip-lookup` on m1/m2/m3 suppresses web-search cost and variance
- `--no-session-persistence` ensures each phase reads state from `.manifold/` on disk (the whole point)
- Model pinned to `claude-opus-4-7`

### Post-condition check (silent-failure guard)

A subprocess can exit cleanly while the model merely *narrates* the phase work without writing the manifold. Without a check, this cascades: m1 "succeeds" with no constraints, m2 "succeeds" with no tensions, etc., and the whole run looks green at the subprocess level while producing useless state.

After each subprocess, the harness re-reads `.manifold/<feature>.json` and fails the phase if `phase` didn't advance to `expectedPhase`. This turns silent no-ops into loud FAILs at the originating phase. m5 is the exception: when it finds gaps it writes its report and stays at `GENERATED` on purpose, so that is recorded as `gaps_found` with the satisfied count, not as a failure. The per-phase `PhaseResult` records both `observed_phase` and `phase_advanced` so the run log captures the discrepancy.

### Pilot findings (`pilot/validation-run-1.json`)

Partial m0→m2 run against `reduce-context-rot` (m3 blocked by Anthropic 5-hour usage cap):

- **m0** ok, $0.34, 6 turns — phase INITIALIZED
- **m1** ok, $0.69, 9 turns — phase CONSTRAINED (16 constraints)
- **m2** ok, $1.67, 22 turns — phase TENSIONED (6 tensions, all resolved)
- **m3** FAIL, $0, 1 turn — rate-limited before any work
- Total: $2.69, 9.4 min

**Non-determinism observation.** Across earlier harness runs, `/manifold:m1-constrain` was non-deterministic in headless mode: most runs wrote constraints to disk; at least one narrated the discovery without writing. The post-condition check exists specifically to surface this without inflating cost by cascading through the remaining phases.

**Harness-mode override (fix for interactive-only skill behavior).** The initial run stalled at m4 because skills use `AskUserQuestion` to clarify scope, pick between solution options, and acknowledge ONE_WAY steps — behavior that is correct in interactive use but silently dead-ends in `claude -p`. The harness now passes two flags to every subprocess:

- `--disallowedTools AskUserQuestion` — the tool call fails outright, so the model cannot wait on input.
- `--append-system-prompt HARNESS_SYSTEM_APPEND` — explicit directive to auto-select Recommended options, assume the sandbox IS the target, acknowledge ONE_WAY steps, and always write the manifold to disk. The auto-selection is recorded in the phase's `result` string for later review.

This override only applies inside harness subprocesses; it does not change skill behavior anywhere else.

**Full-run pilot (`pilot/validation-run-1*.json`).** After the override was added, the full m0→m5 pipeline completed cleanly on `reduce-context-rot`:

| Phase | Cost | Turns | Duration | Outcome |
|-------|------|-------|----------|---------|
| m0 | $0.34 | 6 | 43s | INITIALIZED |
| m1 | $0.69 | 9 | 149s | CONSTRAINED (16 constraints) |
| m2 | $1.67 | 22 | 345s | TENSIONED (6 tensions, all resolved) |
| m3 | $1.68 | 20 | 304s | ANCHORED (9 required truths) |
| m4 | $2.90 | 34 | 456s | GENERATED (22 artifacts) |
| m5 | $1.04 | 15 | 214s | **VERIFIED** (94% coverage) |
| **Total** | **$8.32** | **106** | **25.2 min** | ✅ |

The signature diverged from the hand-curated golden in expected ways — 22 artifacts vs the golden's 8–15 band, 14 RTs vs 4–8, missing domain-specific keywords like "context compaction" that reflect a human author's phrasing. These diffs are the raw material for golden-calibration: tolerance bands need to either widen to admit fresh regenerations or the golden should be re-bootstrapped from a canonical regenerated run.

**Three-run variance calibration (`pilot/validation-run-{1-m5,2-m4-clean,3}.json`).** Three regeneration passes on `reduce-context-rot`:

| Run | Phase reached | Constraints | Tensions | RTs_total | Artifacts | Cost |
|-----|--------------|-------------|----------|-----------|-----------|------|
| 1 | VERIFIED | 16 | 6 | 14 | 22 | $8.32 |
| 2 | GENERATED (5 blockers) | 14 | 6 | 23 | 20 | $8.17 |
| 3 | GENERATED (rate-capped at m5) | 14 | 8 | 13 | 28 | $6.14 |

Headline variance observations:
- `anchors.required_truths_total` drifts 13–23 (77% spread) — m3's recursive decomposition is the most non-deterministic phase output.
- `generation.artifacts_total` drifts 20–28. The hand-curated band of 6–15 was totally wrong; fresh regenerations generate roughly twice as many files.
- `markdown.line_count` drifts 478–601.
- `constraints.total` is stable (14–16), `tensions.total` is stable (6–8).
- Hand-curated must-have keywords ("400 lines", "phase-commons", "smart delta") never survive regeneration — switched to outcome-derived keywords ("context", "token", "manifold", "phase") which every run hits.

Additional harness failure modes surfaced across the three runs:
- **m4 variance: 456s → 927s.** Pilot m4 time was the fast end; bump `PHASES[m4].timeoutMs` from 900_000 to 1_500_000.
- **m0 cold-start exceeds 120s.** First attempt on a fresh sandbox timed out; bump `PHASES[m0].timeoutMs` from 120_000 to 300_000.
- **Partial artifacts from a killed m4 confuse a resume.** When a prior m4 attempt wrote files but didn't update the manifold, resuming the same sandbox stream-idle-timed-out twice. Moving the partial artifact dirs aside let the resume succeed.
- **Partial-verify is not a crash.** m5 may legitimately end with phase=GENERATED + a populated `.verify.json` listing blockers. The harness's phase-advance check currently flags this as FAIL — overly strict. Should be refined to distinguish "m5 ran and reported gaps" from "m5 crashed without producing output."
- **Rate-cap error-string match is a false FAIL on successful m4.** Run 3 m4 completed (phase=GENERATED, 28 artifacts) but was marked FAIL because the Anthropic cap message from a subsequent m5 call was included in the subprocess output.

Calibrated fixture (`fixtures/reduce-context-rot.yaml`, updated 2026-04-17) widens tolerance bands based on observed variance and uses outcome-derived keywords. The golden was re-bootstrapped from Run 1's VERIFIED sandbox. Run 1 PASSes; Runs 2 and 3 legitimately FAIL against `phase: exact` because they did not reach VERIFIED — the calibration preserves convergence as a hard requirement while accepting shape drift.

### Rate limits

Cost caps (`--max-budget-usd`, `--budget`) guard against runaway per-request spend. They are orthogonal to the Anthropic 5-hour rolling usage cap, which causes clean `claude -p` subprocess exits with a human-readable "You've hit your limit" message. The harness treats this as a phase FAIL (cost_usd=0, num_turns=1); the `--sandbox` flag then lets the same sandbox be reused after the cap resets.

### Why not run the harness in CI yet

- Cost per run is non-trivial; running on every PR is wasteful
- Non-determinism (m1 behavior above) needs calibration first; otherwise we get flaky failures
- Plan: gate behind a `--regenerate` flag, run nightly or on skill-file changes only

## Skill-text fingerprint sentinel (free)

Orthogonal to the subprocess harness: a SHA-256 hash of each `install/commands/*.md`. This runs in <10ms as a bun test, has zero API cost, and catches unintentional edits between commits.

```bash
# Regenerate fingerprints after an INTENTIONAL skill edit
bun tests/golden/bootstrap-fingerprints.ts

# Check — this is what CI/bun test runs
bun test tests/golden/fingerprint.test.ts
```

Three assertions: no skill added without fingerprinting, no skill removed without updating fingerprints, and each skill's current content hash matches the recorded baseline. Failure mode tells the committer exactly which command to run to accept the change.

## Known limitations

- **Structural only.** If a skill regresses in *quality of statements* but preserves counts, Phase 1 won't catch it. Must-have keywords partially mitigate this but are coarse.
- **Single fixture today.** `reduce-context-rot` is the pilot. More fixtures needed for coverage breadth (auth, crud, payment, pm/feature-launch).
- **Golden assumes the *current* manifold is correct.** Bootstrap from a verified, reviewed manifold — don't snapshot a freshly-generated one without review.
- **Phase 2 golden calibrated from 3 runs.** Bands widened based on observed variance (2026-04-17). Further calibration (more runs, more features) will tighten per-dimension bands; current bands are conservative.
- **Harness post-condition needs refinement.** Partial-verify (phase=GENERATED + .verify.json with blockers) and rate-cap-contaminated success (phase advanced but stderr contained "hit your limit") both misreport as FAIL. Fix: require BOTH post-condition phase check AND presence of `.verify.json` before calling m5 a pass.
