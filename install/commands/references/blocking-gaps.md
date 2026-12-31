# Blocking Gaps (shared reference)

A run should end with zero blocking gaps. A gap that first appears in m5 is a
surprise the earlier phases let through, so m3 prevents them, m4 closes them,
and m5 counts them. All three use the definition below.

## What blocks

A gap is blocking when any of these is true:

1. An INVARIANT is not `✓` in Code and Test, or a BOUNDARY is not `✓` in Code.
2. A required truth is not `SATISFIED`, or one of its evidence items is
   `PENDING` or `FAILED`.
3. A declared artifact is missing.
4. A test this feature added fails, or a test that passed before it now fails.
5. The evidence passes but the constraint can still be false, because the
   evidence covers less than the statement says. Noting the limit does not close
   the gap: only the person's `**Agreed:**` to that exact limit does.
6. A `// Satisfies:` comment is false for the code it sits on.

Everything else is non-blocking: a partial GOAL, missing docs or ops, an
improvement nobody asked for.

**Every gap cites what it fails**: the words of the constraint, or the evidence
ID. A concern that cites neither is an observation. Record it as non-blocking;
do not drop it.

## How to count

Count one gap per required truth left open, or per constraint when no required
truth covers it. One cause that leaves seven truths open is seven gaps: name the
shared cause once, but do not fold the count. m4 and m5 must reach the same number.

## Who closes it

| Kind | Example | How it closes |
|------|---------|---------------|
| `missing_work` | One of the files in scope was never changed | Build it |
| `bug` | The code is wrong for a case in scope | Write the failing test, then fix it |
| `not_run` | The test exists but nobody ran it | Run it |
| `needs_person` | `manual_review` evidence | Show the user exactly what to review and ask for a verdict. Only their yes sets `VERIFIED`, with `verified_by` and `verified_at` |
| `needs_approval` | Evidence that spends money, or needs credentials or access | m3 agrees the amount or access with the user before generation |
| `cannot_pass_yet` | Evidence that needs phase `VERIFIED`, production traffic, or a later release | Ask the user to agree to evidence that can pass now |

When a person's answer closes a gap, in any phase, write it under the required truth as
`**Agreed:** <their answer>`, so a reader can tell it from a gap closed by work.

## Zero must be real

Never reach zero by relabelling a gap, narrowing a constraint, weakening or
deleting a test, swapping a test for a `manual_review`, or marking evidence `VERIFIED` that you did not see pass.
Changing a constraint or its evidence is the user's decision. If a gap cannot be
closed, report it as blocking and say what it needs.
