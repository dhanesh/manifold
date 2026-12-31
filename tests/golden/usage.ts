/**
 * Token usage of one `claude -p --output-format stream-json` run, subagents included.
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
  /** True when the run was killed early: the numbers are a floor, not a total. */
  partial?: boolean;
}

/** One JSON event per line. A line cut off by a kill is skipped. */
export function parseEvents(stdout: string): any[] {
  return stdout.split("\n").flatMap((line) => {
    try {
      return [JSON.parse(line)];
    } catch {
      return [];
    }
  });
}

/** The final `result` event, or null when the run was killed first. */
export function findResult(events: any[]): any | null {
  return events.filter((e) => e?.type === "result").at(-1) ?? null;
}

/**
 * Turns of the whole run. A run that waits for background work reports one result per stretch,
 * each with its own turns. Cost is a running total, so only the last one counts.
 */
export function countTurns(events: any[]): number {
  return events.filter((e) => e?.type === "result").reduce((n, e) => n + (e.num_turns ?? 0), 0);
}

/**
 * Usage of a run that was killed before its `result` event, from the messages it streamed.
 * One message spans several events that repeat its usage, so each message id counts once.
 */
export function partialUsage(events: any[]): RunUsage | undefined {
  const byMessage = new Map<string, any>();
  const agents = new Set<string>();
  for (const e of events) {
    if (e?.type !== "assistant" || !e.message?.usage) continue;
    byMessage.set(e.message.id, e.message.usage);
    if (e.parent_tool_use_id) agents.add(e.parent_tool_use_id);
  }
  if (byMessage.size === 0) return undefined;
  const total: RunUsage = {
    input_tokens: 0,
    cache_read_tokens: 0,
    output_tokens: 0,
    subagents: agents.size,
    partial: true,
  };
  for (const u of byMessage.values()) {
    const cacheRead = u.cache_read_input_tokens ?? 0;
    total.input_tokens += (u.input_tokens ?? 0) + (u.cache_creation_input_tokens ?? 0) + cacheRead;
    total.cache_read_tokens += cacheRead;
    total.output_tokens += u.output_tokens ?? 0;
  }
  return total;
}

export interface Satisfied {
  satisfied: number;
  total: number;
}

/** What m5's report says holds. Undefined when it does not use the documented coverage shape. */
export function satisfiedConstraints(report: any): Satisfied | undefined {
  const c = report?.verification?.coverage ?? report?.coverage;
  const groups = [c?.invariants, c?.goals, c?.boundaries];
  if (groups.some((g) => typeof g?.satisfied !== "number" || typeof g?.total !== "number")) return undefined;
  return {
    satisfied: groups.reduce((n, g) => n + g.satisfied, 0),
    total: groups.reduce((n, g) => n + g.total, 0),
  };
}

/** Blocking gaps left at the end of the run. Undefined when the report does not say. */
export function blockingGaps(report: any): number | undefined {
  const v = report?.verification ?? report;
  const n = v?.blocking_gaps ?? report?.blocking_gaps;
  if (typeof n === "number") return n;
  const gaps = v?.gaps;
  if (!Array.isArray(gaps) || gaps.some((g) => typeof g?.blocking !== "boolean")) return undefined;
  return gaps.filter((g) => g.blocking).length;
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

export interface Closed {
  /** Required truths closed with a recorded answer from the person (`**Agreed:**`, or a review they gave). */
  by_answer: string[];
  /** Required truths closed with no answer recorded under them. */
  by_work: string[];
  open: string[];
}

/** Who closed each required truth. A blocking gap that names the truth or its constraint keeps it open. */
export function whoClosed(manifold: any, markdown: string, report: any): Closed {
  const gaps = (report?.verification?.gaps ?? report?.gaps ?? []).filter((g: any) => g?.blocking);
  const named = new Set(
    gaps.flatMap((g: any) => `${g.constraint} ${g.required_truth ?? ""} ${g.fails}`.match(/\b(RT-[\d.]*\d|[A-Z]+\d+)\b/g) ?? [])
  );
  const sections = new Map<string, string>();
  for (const part of markdown.split(/^(?=#{2,6} )/m)) {
    const id = part.match(/^#+ +(RT-[\d.]*\d)/)?.[1];
    if (id) sections.set(id, part);
  }
  const closed: Closed = { by_answer: [], by_work: [], open: [] };
  const visit = (rt: any) => {
    const evidence = Array.isArray(rt.evidence) ? rt.evidence : [];
    const isOpen = rt.status !== "SATISFIED" || [rt.id, ...(rt.maps_to ?? [])].some((id) => named.has(id));
    const answered =
      /\*\*Agreed:\*\*/.test(sections.get(rt.id) ?? "") || evidence.some((e: any) => e?.type === "manual_review");
    closed[isOpen ? "open" : answered ? "by_answer" : "by_work"].push(rt.id);
    for (const child of rt.children ?? []) if (typeof child === "object") visit(child);
  };
  for (const rt of manifold?.anchors?.required_truths ?? []) visit(rt);
  return closed;
}
