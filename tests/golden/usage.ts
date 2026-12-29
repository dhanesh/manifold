/**
 * Token usage of one `claude -p --output-format json` run, subagents included.
 *
 * Satisfies: single-loop-generation O1 (before/after is measurable)
 */

export interface RunUsage {
  /** Uncached, cache-write, and cache-read input together: what the models had to read. */
  input_tokens: number;
  cache_read_tokens: number;
  output_tokens: number;
  /** Subagents spawned, or null when this Claude Code version does not report it. */
  subagents: number | null;
}

/** `modelUsage` covers subagents; the top-level `usage` may not, so it is not used. */
export function extractUsage(parsed: any): RunUsage | undefined {
  if (!parsed?.modelUsage) return undefined;
  const total: RunUsage = {
    input_tokens: 0,
    cache_read_tokens: 0,
    output_tokens: 0,
    subagents: parsed.subagent_stats?.spawned ?? null,
  };
  for (const m of Object.values(parsed.modelUsage) as any[]) {
    const cacheRead = m.cacheReadInputTokens ?? 0;
    total.input_tokens += (m.inputTokens ?? 0) + (m.cacheCreationInputTokens ?? 0) + cacheRead;
    total.cache_read_tokens += cacheRead;
    total.output_tokens += m.outputTokens ?? 0;
  }
  return total;
}
