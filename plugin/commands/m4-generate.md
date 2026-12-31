---
description: "Generate ALL artifact types from the constraint manifold in one coordinated run - code, tests, docs, runbooks, alerts"
argument-hint: "<feature-name> [--option=A|B|C]"
---

# /manifold:m4-generate - Artifact Generation

Generate all artifact types from the constraint manifold in a single coordinated run.

## Schema Compliance

| Field | Valid Values |
|-------|--------------|
| **Sets Phase** | `GENERATED` |
| **Next Phase** | `VERIFIED` (via /manifold:m5-verify) |
| **Artifact Statuses** | `generated`, `pending`, `failed` |

> See SCHEMA_REFERENCE.md for all valid values. Do NOT invent new phases.

## Usage

```
/manifold:m4-generate <feature-name> [--option=<A|B|C>] [--artifacts=<list>] [--gaps] [--prd] [--stories]
```

`--gaps` closes what m5 found: each blocking gap in `.manifold/<feature>.verify.json`
is one task. Phase `GENERATED` is expected, and the chosen option stays.

### PM-Focused Flags

| Flag | Output | Description |
|------|--------|-------------|
| `--prd` | `docs/<feature>/PRD.md` | Generate structured PRD from constraints |
| `--stories` | `docs/<feature>/STORIES.md` | Generate user stories with acceptance criteria |
| `--prd --stories` | Both files | Generate complete PM documentation |

## Why All At Once?

Traditional: Code then Tests then Docs then Ops (each phase loses context, tests miss constraints).
Manifold: Constraints produce [Code, Tests, Docs, Ops] from the SAME source with full traceability.

**Execution model.** One agent loop generates everything: the session that read
the manifold writes the code, tests, docs, and ops artifacts itself, task by
task. One independent reviewer in a fresh context checks the finished diff. See
Single-Loop Model.

## Artifacts Generated

| Artifact | Purpose | Constraint Tracing |
|----------|---------|-------------------|
| **Code** | Implementation | Each function traces to constraints |
| **Tests** | Validation | Each test validates a constraint |
| **Docs** | Decisions | Each decision references constraints |
| **Runbooks** | Operations | Each procedure addresses failure modes |
| **Dashboards** | Monitoring | Each metric tracks a GOAL |
| **Alerts** | Notification | Each alert detects INVARIANT violation |

## Single-Loop Model

Most subagents cost more than they return: each one re-reads the same manifold
and code, and hands back a summary that loses detail. A subagent is used here
only when it earns its own context.

| Work | Where it runs | Why |
|------|---------------|-----|
| Generate a task's artifacts, fix review findings | **main loop** | Tasks share constraints, types, and code already in context |
| Check a finished task (compliance, quality) | **main loop**, against the Review Checklist | Cheap, and catches issues before the next task builds on them |
| Review the whole diff | **one reviewer subagent**, read-only | Independence: it judges the work without seeing how it was produced |
| Research that reads far more than it returns (roughly 20k+ tokens of code, logs, or docs) | **read-only subagent**, optional | Its reading is discarded; it returns only conclusions with `file:line` |

Brief every subagent by **path**, not by pasted content. The reviewer uses this
session's model unless the user asks for another.

## Example

```
/manifold:m4-generate payment-retry --option=C

ARTIFACT GENERATION: payment-retry
Option: C (Hybrid - Client retry + Server queue)
Generating from 12 constraints + 5 required truths...

ARTIFACTS CREATED:
├── src/retry/IdempotencyService.ts                 — Satisfies: B1, RT-2
├── src/retry/__tests__/IdempotencyService.test.ts  — Validates: B1 (INVARIANT)
├── docs/payment-retry/{README,API,DECISIONS}.md
├── ops/runbooks/payment-retry-{queue-overflow,success-drop,rollback}.md
└── ops/dashboards/payment-retry.json, ops/alerts/payment-retry.yaml

INDEPENDENT REVIEW: APPROVED (1 round) | BLOCKING GAPS: 0
Total: 15 artifacts | Next: /manifold:m5-verify payment-retry
```

## Task Tracking

As each task passes its check, update `.manifold/<feature>.json` with completion status:

```json
{
  "generation": {
    "option": "C",
    "timestamp": "<ISO timestamp>",
    "artifacts": [
      {
        "path": "src/retry/PaymentRetryClient.ts",
        "type": "code",
        "satisfies": ["RT-1", "RT-3"],
        "status": "generated",
        "artifact_class": "substantive"
      },
      {
        "path": "src/retry/index.ts",
        "type": "code",
        "satisfies": ["RT-1"],
        "status": "generated",
        "artifact_class": "structural"
      }
    ],
    "coverage": {
      "constraints_addressed": 12,
      "constraints_total": 12,
      "percentage": 100
    }
  },
  "anchors": {
    "required_truths": [
      {
        "id": "RT-1",
        "status": "NOT_SATISFIED",
        "maps_to": ["B1", "T1"],
        "evidence": [
          {"id": "E1", "type": "file_exists", "path": "src/retry/PaymentRetryClient.ts", "status": "PENDING"},
          {"id": "E2", "type": "content_match", "path": "src/retry/PaymentRetryClient.ts", "pattern": "classifyError", "status": "PENDING"},
          {"id": "E3", "type": "test_passes", "path": "src/retry/__tests__/PaymentRetryClient.test.ts", "test_name": "classifies transient errors correctly", "status": "PENDING"}
        ]
      }
    ]
  }
}
```

## Artifact Placement Rules

| Artifact Type | Correct Location | Why |
|---------------|------------------|-----|
| Library code | `lib/<feature>/` | Manifold uses `lib/` for TypeScript modules |
| Tests | `tests/<feature>/` | Tests separate from implementation |
| Claude Code skills | `install/commands/<name>.md` | Skills are markdown, not TypeScript |
| Hooks | `install/hooks/` | Install directory for distribution |
| CLI commands | `cli/commands/` | CLI has its own command structure |
| Runbooks | `ops/runbooks/` | Operational docs separate from user docs |
| Dashboards | `ops/dashboards/` | Monitoring artifacts in ops/ |

Before generating, check existing patterns, install script, entry points, and build system.

## Evidence and Traceability (v3)

### Evidence Type Selection

| When you need to verify... | Use evidence type |
|---------------------------|-------------------|
| A file was created | `file_exists` |
| Code contains expected patterns | `content_match` |
| A specific test exists and can pass | `test_passes` |
| Requires human review | `manual_review` |

**Rules:**
- Every required truth MUST have at least one evidence item
- Invariant constraints (via `maps_to`) MUST have `test_passes` evidence
- All evidence starts with `"status": "PENDING"`. Phase 3 runs it and records the result; m5 runs it again
- Evidence paths must be relative to project root

### Constraint Evidence (verified_by)

For constraints that can be directly verified, add `verified_by` to the constraint in JSON. Optional but recommended for `invariant` types. Same evidence format as required truths. Provides a secondary verification path independent of the RT `maps_to` chain.

### Artifact Classification

| Class | Meaning | Counts toward satisfaction? | Examples |
|-------|---------|---------------------------|----------|
| `substantive` | Contains logic, tests, or assertions | Yes | Implementation files, test files, runbooks |
| `structural` | Boilerplate, re-exports, config | No | `index.ts` barrel exports, `__init__.py` |

Every artifact MUST have `artifact_class`. Only `substantive` artifacts count toward constraint satisfaction. When in doubt, classify as `substantive`.

## Reversibility Tagging

Every action step in the generated plan MUST carry a reversibility tag.

| Tag | Meaning | Implication |
|-----|---------|-------------|
| `TWO_WAY` | Reversible with minimal cost | Proceed normally |
| `REVERSIBLE_WITH_COST` | Can reverse with meaningful cost | Flag and note the cost |
| `ONE_WAY` | Closes options permanently | Require explicit acknowledgment |

Group all `ONE_WAY` steps into a dedicated section requiring explicit acknowledgment. Add "What This Decision Closes" to the decision brief.

Schema in `.manifold/<feature>.json`:
```json
{
  "reversibility_log": [
    {"action_step": 1, "description": "Migrate database schema", "reversibility": "ONE_WAY", "one_way_consequence": "Old schema format becomes unreadable"},
    {"action_step": 2, "description": "Deploy new API version", "reversibility": "TWO_WAY"}
  ]
}
```

## Non-Software Domain Branching

When `--domain=non-software` is set (from m0-init), generate non-software artifacts instead of code:

| Non-Software Artifact | Software Equivalent | Output Path |
|----------------------|---------------------|-------------|
| Decision Brief | Implementation code | `docs/<feature>/DECISION_BRIEF.md` |
| Scenario Stress-Tests | Test suite | `docs/<feature>/STRESS_TESTS.md` |
| Narrative Guide | Documentation | `docs/<feature>/NARRATIVE_GUIDE.md` |
| Recovery Playbook | Runbooks | `docs/<feature>/RECOVERY_PLAYBOOK.md` |
| Risk Watch List | Dashboards + Alerts | `docs/<feature>/RISK_WATCH_LIST.md` |

All non-software artifacts maintain full constraint traceability. Reversibility tagging applies to both domains. Invariant constraints appear in ALL artifacts. ONE_WAY decisions get special treatment in Decision Brief and Recovery Playbook. Binding constraint appears front-and-center in Decision Brief.

**Template structures:**
- **Decision Brief**: Decision Statement, Constraint Satisfaction table, Options Considered (with reversibility), What This Decision Closes, Binding Constraint, Open Assumptions table
- **Scenario Stress-Tests**: One scenario per invariant/boundary constraint and per resolved tension. Each: Setup, Expected behavior, Constraint tested, Pass criteria
- **Narrative Guide**: Prose narrative of why the decision was made, immovable vs negotiable constraints, key tensions and resolutions, what was NOT chosen, when to revisit
- **Recovery Playbook**: One procedure per watch-list risk. Each: Trigger, Related constraint, Severity, Reversibility of response, Steps, Escalation path (3 levels)
- **Risk Watch List**: Active risks, Assumption Watch table, Review Schedule, Decision Reversal Criteria checklist

## STEP 0-A: Binding Constraint Check (MANDATORY)

Before any planning or generation, read `anchors.binding_constraint` from `.manifold/<feature>.json`.

If present:
- Display: `BINDING CONSTRAINT: [RT-ID] -- [reason]`
- Artifacts satisfying the binding constraint's required truth MUST be generated FIRST
- Tag these artifacts in the generation summary
- If the binding constraint's RT has unresolved evidence after generation, WARN before completing m4

If absent: proceed normally (backward compatible).

## STEP 0-B: Parallel Execution Check

Generation runs in the main loop by default (see Single-Loop Model).
Worktree-level parallelism via `/manifold:parallel` remains available as an
explicit opt-in when the generation plan includes 3+ files across different
modules/directories:

1. **Analyze artifact groups**: Code (parallel across modules), Tests (parallel across modules, depend on code), Documentation (independent), Operational artifacts (independent)
2. **Run**: `manifold solve <feature> --json` to get execution plan with parallel waves
3. **Prompt user**: Show groups, estimated speedup, and ask for approval
4. **If approved**: Use `/manifold:parallel` for generation in isolated worktrees
5. **If declined**: Proceed with sequential generation

**Parallel vs. the main loop.** `/manifold:parallel` owns the full generation in
isolated worktrees with its own merge flow; it does NOT run the per-task check.
If the user opts into it, skip Phase 2 below and resume at Phase 3 (the
independent review still applies). Choose it only when wall-clock time matters
more than tokens.

## Execution Instructions

> Read [`references/execution-discipline.md`](${CLAUDE_PLUGIN_ROOT}/commands/references/execution-discipline.md)
> before starting. The Iron Law of verification and the never-start-on-`main`
> rule apply to this phase.

### Phase 0: Setup Gate

1. Confirm the manifold is at phase `ANCHORED` (`GENERATED` with `--gaps`) with
   required truths present.
2. Confirm the branch is NOT `main` / `master`. If it is, offer a feature branch via `AskUserQuestion` and STOP until the user agrees.
3. Run the STEP 0-A and STEP 0-B checks above (binding constraint; parallel-execution opt-in).

Before generating, record `BASE_SHA = $(git rev-parse HEAD)` — the reviewer
(Phase 3) diffs `BASE_SHA..HEAD`. When resuming an interrupted run, use the
commit before this feature's first generation commit instead.

### Phase 1: Derive Tasks

4. Read `.manifold/<feature>.json` and `.manifold/<feature>.md` once, in the same
   turn as the code you will extend. Re-read only after compaction or an edit.
   If `generation.artifacts` already lists `generated` items from an interrupted
   run, confirm they exist on disk and resume at the first unfinished task.
5. Select the solution option (from `--option`, or prompt via `AskUserQuestion`).
6. Group the required truths + artifact map into cohesive TASKS — typically one
   task per artifact group (e.g. "implement IdempotencyService + tests —
   satisfies B1, RT-2"). Order tasks by binding-constraint priority. Every path
   in an RT's `**Covers:**` list and every evidence item belongs to a task. If an
   RT says "all" or "every" and has no list, build it from disk now.
7. Display the task checklist and track it in TodoWrite.
8. If `--prd` is set, read `install/commands/m4-prd.md`; if `--stories` is set,
   read `install/commands/m4-stories.md`. These run after the task loop.

### Phase 2: Generate, Task by Task

(Default path — skipped if the user opted into `/manifold:parallel` in STEP 0-B.)

For each task, in order:

9. **Generate** the task's artifacts in this session, following the Generation
   Rules. Issue independent reads and writes as one batch of tool calls.
10. **Run the task's own tests** (not the whole suite) and see them pass.
11. **Check** the task's diff, new files included, against the Review Checklist
    and fix what you find.
12. **Commit**, mark the task complete in TodoWrite, and set the artifact
    `status` to `generated` in `.manifold/<feature>.json`.

If you cannot proceed, or a constraint cannot be fully covered, ask via
`AskUserQuestion` — never narrow a constraint silently.

#### Generation Rules

- Follow TDD: write the test first, watch it fail, then implement.
- Tests verify CONSTRAINTS, not mechanisms: "rejects duplicate payments — B1" is
  correct; "uses Redis" is wrong.
- Add `// Satisfies: <constraint-ids>` to every artifact and
  `// @constraint <id>` to every test function. The comment must be TRUE of the
  code it sits on; a false one is worse than none.
- Implement each constraint's FULL stated scope — every case it enumerates. If a
  library covers only some cases, extend it.
- Build only what the constraints require. Do not touch unrelated files.

#### Review Checklist

1. **Coverage** — every case each constraint enumerates (a list, "and"/"or"/"/",
   multiple file types or conditions) is handled → `MISSING:` / `SCOPE_NARROWED:`
2. **Traceability** — each `// Satisfies:` is a claim; read the code and confirm
   it → `TRACEABILITY:`
3. **Scope** — nothing exists that no constraint asks for → `SCOPE_CREEP:`
4. **Tests** — they exercise the constraint's behavior and are not hollow
5. **Correctness** — bugs, unhandled edge cases and error paths, needless
   complexity, unidiomatic code
6. **Integration** — artifacts wire together; naming, types, and signatures agree
   across tasks; no duplicated logic

### Phase 3: Close Blocking Gaps

Read [`references/blocking-gaps.md`](${CLAUDE_PLUGIN_ROOT}/commands/references/blocking-gaps.md). m5 applies
the same definition, so a gap you leave here is one m5 will report.

13. **Prove it.** Fill the `evidence` arrays, then run the full test suite and
    `manifold verify <feature> --verify-evidence --execute` (`test_runner` must be
    set in `.manifold/config.json`; add it if missing). Record each item's status
    from what you saw. A truth is `SATISFIED` only if no constraint it maps to could still be false with this evidence passing.
14. **Review it.** Dispatch ONE reviewer subagent with a read-only agent type (e.g. `Explore`),
    so it cannot edit what it judges. Its prompt contains: the paths
    `.manifold/<feature>.json`, `.manifold/<feature>.md` and `blocking-gaps.md`, the
    range `BASE_SHA..HEAD`, the Review Checklist above, and this contract — "Check
    every constraint, invariants first, against its full statement, and every
    `Covers:` path, including files the diff does not touch. Try to break each one:
    run or trace a case the tests leave out. Passing evidence can be
    narrower than its constraint: a case in scope that no test asserts is Critical, even if the code
    looks right. For each test file, match its `Satisfies:` IDs to tests. Give one line per
    constraint: the case you tried and your verdict. List issues as `Critical:` (every blocking gap),
    `Important:`, or `Minor:` with file, line, and constraint ID. End with exactly one line: `REVIEW: APPROVED` (no Critical or Important
    issues) or `REVIEW: CHANGES_REQUESTED`." Do NOT describe your approach or
    say which parts you believe are correct.
    With no subagents, do this as a separate pass, re-reading from disk.
15. **Fix it.** On `CHANGES_REQUESTED` or a failed evidence item, confirm each
    finding in the code, fix Critical and Important issues here in the main loop,
    re-run the affected tests, and commit. Then repeat steps 13 and 14 with a new
    reviewer and the same full scope, adding the earlier findings to confirm. Stop at
    `APPROVED` or after 3 rounds, and report any fix no reviewer saw as unreviewed.
16. **Ask about the rest** via `AskUserQuestion`, one gap at a time: a review only
    a person can do, evidence that cannot pass yet, or a gap open after 3 rounds.
    With no answer, the gap stays blocking.

### Phase 4: Finalization

17. **Update manifold** with generation tracking (artifacts, coverage) in
    `.manifold/<feature>.json`, with `artifact_class` on every artifact.
18. Set phase to `GENERATED`.
19. Run `manifold validate <feature>` and fix errors.
20. Display the coverage summary with `BLOCKING GAPS: <n>`, counted as
    `blocking-gaps.md` says, naming each and what it needs. End with the suggested next command
    `/manifold:m5-verify <feature>`. Do NOT auto-advance to m5.

## Red Flags

| Thought | Reality |
|---|---|
| "I'll dispatch a generator per task to keep context clean" | Each one re-reads the manifold and code. Generate in the main loop; state is on disk if context compacts. |
| "I checked every task myself, skip the reviewer" | Self-checks share your blind spots. The independent review is required. |
| "The reviewer only needs a summary" | Give it paths and the diff range. A summary hides what you missed. |
| "m5 will catch it" | m5 only reports. A gap you know about is yours to close now. |
| "Generating on `main` is fine this once" | Never. Create a feature branch first. |

## User Interaction (MANDATORY)

Every decision goes through `AskUserQuestion` (or the agent-equivalent: numbered
options for Gemini, labelled choices for Codex), never a prose "OK to proceed?":

- parallel-execution approval for ≥3-file/multi-module plans (STEP 0-B)
- acknowledgement of each `ONE_WAY` step in the reversibility log
- solution-option selection when `--option` is omitted and several exist

"I will assume X — say so if not" call-outs and the final coverage summary do not
need it. Canonical contract: `install/agents/interaction-rules.md`.

Run `manifold validate <feature>` after updates. Shared directives (output format, interaction rules, validation) injected by phase-commons hook.
