#!/usr/bin/env bun
/**
 * Side-by-side comparison of two harness run records, phase by phase.
 *
 * Satisfies: single-loop-generation O1 (before/after is measurable)
 *
 * Usage: bun tests/golden/compare-runs.ts <before.json> <after.json>
 */

import { readFileSync } from "fs";

type Row = [label: string, before: number | null, after: number | null];

/** A killed run reports no cost. That is unknown, not free. */
const cost = (p: any): number | null => (p.cost_known === false ? null : p.cost_usd);

export function phaseRows(before: any, after: any): Row[] {
  return [
    ["cost (USD)", cost(before), cost(after)],
    ["duration (s)", before.duration_ms / 1000, after.duration_ms / 1000],
    ["input tokens", before.usage?.input_tokens ?? null, after.usage?.input_tokens ?? null],
    ["  of which cached", before.usage?.cache_read_tokens ?? null, after.usage?.cache_read_tokens ?? null],
    ["output tokens", before.usage?.output_tokens ?? null, after.usage?.output_tokens ?? null],
    ["subagents", before.usage?.subagents ?? null, after.usage?.subagents ?? null],
    // m5's verdict. Fewer tokens only count if this holds.
    ["satisfied", before.satisfied?.satisfied ?? null, after.satisfied?.satisfied ?? null],
    ["  of constraints", before.satisfied?.total ?? null, after.satisfied?.total ?? null],
    ["blocking gaps", before.blocking_gaps ?? null, after.blocking_gaps ?? null],
  ];
}

export function formatRow([label, b, a]: Row): string {
  const n = (v: number | null) =>
    v === null ? "n/a" : v.toLocaleString("en-US", { maximumFractionDigits: 2 });
  const change = b && a !== null ? `${a >= b ? "+" : ""}${(((a - b) / b) * 100).toFixed(0)}%` : "";
  return `  ${label.padEnd(18)}${n(b).padStart(14)}${n(a).padStart(14)}${change.padStart(8)}`;
}

if (import.meta.main) {
  const [beforePath, afterPath] = process.argv.slice(2);
  if (!beforePath || !afterPath) {
    console.error("usage: bun tests/golden/compare-runs.ts <before.json> <after.json>");
    process.exit(1);
  }
  const before = JSON.parse(readFileSync(beforePath, "utf-8"));
  const after = JSON.parse(readFileSync(afterPath, "utf-8"));
  if (before.model !== after.model) {
    console.error(`Different models (${before.model} vs ${after.model}): this would compare the models, not the change.`);
    process.exit(1);
  }
  for (const b of before.phases) {
    const a = after.phases.find((p: any) => p.phase === b.phase);
    if (!a) continue;
    console.log(`${b.phase}  before: ${b.success ? "ok" : "FAIL"}  after: ${a.success ? "ok" : "FAIL"}`);
    for (const row of phaseRows(b, a)) console.log(formatRow(row));
    if (b.usage?.partial || a.usage?.partial) {
      console.log("  One side was killed early: its token counts are a floor, so ignore the change column.");
    }
  }
}
