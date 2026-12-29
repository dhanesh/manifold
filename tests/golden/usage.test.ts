import { describe, expect, test } from "bun:test";
import { formatRow, phaseRows } from "./compare-runs";
import { extractUsage } from "./usage";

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
});
