# single-loop-generation

## Outcome

`m4-generate` finishes faster and on fewer tokens, with verification coverage no lower than before.

## Constraints

### Business

#### B1: No Review Rule Lost

Every generation and review rule from the four subagent prompt templates survives in the main loop or the independent review.

> **Rationale:** Folding a subagent usually goes wrong by dropping a rule, and the output still looks fine.

### Technical

#### T1: One Reviewer Subagent By Default

A clean run dispatches one subagent, the independent reviewer, regardless of how many tasks the feature has. It was 3 per task plus 1.

> **Rationale:** Tasks share constraints and code, so separate contexts re-read the same files. Independent review does earn its own context.

#### T2: Injected Context Reaches The Model

Hook output uses the `hookSpecificOutput` shape Claude Code reads, and the interaction rules are sent once per prompt.

> **Rationale:** Top-level `additionalContext` was silently dropped, so the phase-commons state and read directives never arrived.

### Security

#### S1: Reviewer Cannot Edit What It Judges

The reviewer runs as a read-only agent type.

> **Rationale:** Same lesson as `ops/prompt-optimization/POSTMORTEM.md`: contain by capability, not by instruction.

### Operational

#### O1: Before And After Is Measurable

The golden harness records tokens and subagent count, and can score two versions of the skills on the same anchored manifold.

> **Rationale:** Without a score, a migration to one loop is an opinion. The phase stays at GENERATED until that run is done.
