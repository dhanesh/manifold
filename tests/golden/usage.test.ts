import { describe, expect, test } from "bun:test";
import { formatRow, phaseRows } from "./compare-runs";
import { extractUsage, findResult, parseEvents, partialUsage, satisfiedConstraints, blockingGaps, countTurns } from "./usage";

describe("harness usage (single-loop-generation O1)", () => {
  // @constraint O1
  test("sums every model, so subagents on a cheaper model are counted", () => {
    const usage = extractUsage({
      usage: { input_tokens: 1 },
      modelUsage: {
        big: { inputTokens: 10, cacheCreationInputTokens: 20, cacheReadInputTokens: 70, outputTokens: 5 },
        small: { inputTokens: 100, outputTokens: 50 },
      },
      subagent_stats: { spawned: 3 },
    });
    expect(usage).toEqual({ input_tokens: 200, cache_read_tokens: 70, output_tokens: 55, subagents: 3 });
  });

  // @constraint O1
  test("missing data reads as missing, not zero", () => {
    expect(extractUsage({ usage: { input_tokens: 1 } })).toBeUndefined();
    expect(extractUsage({ modelUsage: {} })?.subagents).toBeNull();
    const rows = phaseRows({ cost_usd: 2, duration_ms: 1000 }, { cost_usd: 1, duration_ms: 500 });
    expect(formatRow(rows[0])).toContain("-50%");
    expect(formatRow(rows[2])).toContain("n/a");
  });

  // @constraint O1
  test("a killed run keeps the tokens it streamed, and its cost is unknown, not zero", () => {
    const msg = (id: string, output: number, parent: string | null) =>
      JSON.stringify({
        type: "assistant",
        parent_tool_use_id: parent,
        message: { id, usage: { input_tokens: 1, cache_read_input_tokens: 9, output_tokens: output } },
      });
    const events = parseEvents([msg("a", 2, null), msg("a", 5, null), msg("b", 3, "agent-1"), '{"type":"assi'].join("\n"));
    expect(findResult(events)).toBeNull();
    expect(partialUsage(events)).toEqual({
      input_tokens: 20, cache_read_tokens: 18, output_tokens: 8, subagents: 1, partial: true,
    });
    const killed = { cost_usd: 0, cost_known: false, duration_ms: 1000 };
    expect(formatRow(phaseRows(killed, { cost_usd: 1, duration_ms: 500 })[0])).toContain("n/a");
  });

  // @constraint O1
  test("a run that waited for background work counts the turns of every stretch", () => {
    const events = [{ type: "result", num_turns: 41 }, { type: "assistant", num_turns: 9 }, { type: "result", num_turns: 5 }];
    expect(countTurns(events)).toBe(46);
  });

  // @constraint O1
  test("m5's satisfied count is read from its report, not from what m4 claimed", () => {
    const g = (satisfied: number, total: number) => ({ satisfied, total });
    const coverage = { invariants: g(8, 12), goals: g(2, 2), boundaries: g(1, 2) };
    expect(satisfiedConstraints({ verification: { coverage } })).toEqual({ satisfied: 11, total: 16 });
    expect(satisfiedConstraints({ verification: {} })).toBeUndefined();
  });

  // @constraint O1
  test("blocking gaps are counted, and an unlabelled list is unknown, not zero", () => {
    expect(blockingGaps({ verification: { blocking_gaps: 5 } })).toBe(5);
    expect(blockingGaps({ verification: { gaps: [{ blocking: true }, { blocking: false }] } })).toBe(1);
    expect(blockingGaps({ verification: { gaps: [] } })).toBe(0);
    expect(blockingGaps({ verification: { gaps: [{ id: "G1" }] } })).toBeUndefined();
    const rows = phaseRows({ cost_usd: 1, duration_ms: 1, blocking_gaps: 5 }, { cost_usd: 1, duration_ms: 1, blocking_gaps: 0 });
    expect(formatRow(rows.at(-1)!)).toContain("-100%");
  });
});
