# zero-blocking-gaps

## Outcome

A run ends with zero blocking gaps because they were prevented or closed, never because they were hidden.

## Constraints

### Business

#### B1: Gaps Close Before The Run Ends

`m4-generate` runs the evidence and closes every gap it can before it sets `GENERATED`. Gaps that `m5-verify` still finds have a command that closes them.

> **Rationale:** The point of constraint-first work is no surprises. A blocking gap at the end is one.

#### B2: Zero Is Never Faked

No gap is closed by relabelling it, narrowing a constraint, weakening a test, or claiming a review nobody did.

> **Rationale:** Two m5 runs of the same feature graded with different strictness. A looser grader would also reach zero.

### Technical

#### T1: A Failing Test Is A Failure

`manifold verify --execute` counts a failing or missing test as failed and exits 2.

> **Rationale:** It reported such tests as pending, printed PASS, and exited 0.

#### T2: One Definition Of Blocking

m3, m4 and m5 use the same written definition, and each gap cites what it fails.

> **Rationale:** The two benchmark runs disagreed on whether the same finding was blocking.

#### T3: Provable Before Build

Before generation, m3 checks that passing evidence would prove the whole constraint, lists the scope of every "all" or "every" constraint from disk, and settles any evidence that needs a person, money or access, or cannot pass during the run.

> **Rationale:** In the benchmark, 6 of 11 blocking gaps had evidence narrower than the constraint, so the planned tests passed and the constraint still failed. Another 3 needed evidence an unattended run could not produce or did not run. A later full run left 7 of 14 gaps on paid recordings that m3 planned and nobody had agreed to pay for.
