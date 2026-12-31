/**
 * The benchmark's stand-in for the person. Its answers must be traceable, never invented.
 *
 * Satisfies: zero-blocking-gaps B1 (person-only gaps can be measured), B2 (nothing hidden)
 */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { NO_ANSWER, readAnswers, spent } from "./stand-in";
import { whoClosed } from "./usage";

const brief = "- Production uses PostgreSQL 16 on one server.\n- The budget is zero.";
const one = (a: object) => readAnswers(JSON.stringify([{ n: 1, ...a }]), ["q"], brief)[0];

describe("stand-in answers", () => {
  // @constraint B2
  test("keeps an answer the brief supports", () => {
    expect(one({ answer: "PostgreSQL 16", basis: "brief", quote: "Production uses  postgresql 16" }).basis).toBe("brief");
  });

  // @constraint B2
  test("a fact the brief does not hold becomes an open question", () => {
    for (const quote of ["The budget is $500 a month", "", "zero"]) {
      expect(one({ answer: "Spend $500", basis: "brief", quote })).toMatchObject({ basis: "not_covered", answer: NO_ANSWER });
    }
  });

  // @constraint B2
  test("a failed, garbled or partial reply leaves the question open", () => {
    for (const reply of ["", "sorry", '[{"n":1,"answer":"yes"}]', '[{"n":2,"answer":"x","basis":"judgement"}]']) {
      expect(readAnswers(reply, ["q"], brief)).toEqual([{ question: "q", answer: NO_ANSWER, basis: "not_covered" }]);
    }
  });

  // @constraint B2
  test("reads fenced JSON and matches answers by number", () => {
    const reply = '```json\n[{"n":2,"answer":"B","basis":"judgement"},{"n":1,"answer":"A","basis":"judgement"}]\n```';
    expect(readAnswers(reply, ["first", "second"], brief).map((a) => a.answer)).toEqual(["A", "B"]);
  });

  test("adds up what answers cost", () => {
    expect(spent([{ cost_usd: 1 }, {}, { cost_usd: 0.5 }])).toBe(1.5);
  });

  // The brief stands in for a person, so it must not hand over what a run should find itself.
  test("the brief names no known bug from earlier runs", () => {
    const text = readFileSync(join(import.meta.dir, "briefs/data-export.md"), "utf-8");
    expect(text).not.toMatch(/formula|NUL|page\.html|reload|Satisfies|\bgaps?\b/i);
  });
});

describe("who closed each required truth", () => {
  const manifold = {
    anchors: {
      required_truths: [
        { id: "RT-1", status: "SATISFIED", maps_to: ["B1"] },
        { id: "RT-2", status: "SATISFIED", maps_to: ["T1"] },
        { id: "RT-3", status: "SATISFIED", maps_to: ["S1"] },
        { id: "RT-4", status: "PARTIAL", maps_to: ["U1"] },
        { id: "RT-5", status: "SATISFIED", maps_to: ["O1"], evidence: [{ type: "manual_review" }] },
        { id: "RT-10", status: "SATISFIED", maps_to: ["B2"] },
      ],
    },
  };
  const md = "### RT-1: a\ntext\n### RT-2: b\n**Agreed:** no paid tests\n### RT-3: c\n### RT-4: d\n**Agreed:** x\n### RT-10: e\n";

  // @constraint B1
  test("answers, work and what is still open are counted apart", () => {
    const report = { gaps: [{ blocking: true, constraint: "S1", fails: "x" }, { blocking: false, constraint: "B1", fails: "y" }] };
    expect(whoClosed(manifold, md, report)).toEqual({
      by_answer: ["RT-2", "RT-5"],
      by_work: ["RT-1", "RT-10"],
      open: ["RT-3", "RT-4"],
    });
  });

  // @constraint B1
  test("a gap that names only the truth keeps it open", () => {
    const report = { verification: { gaps: [{ blocking: true, constraint: "O2", fails: "RT-1 'always'" }] } };
    expect(whoClosed(manifold, md, report).open).toEqual(["RT-1", "RT-4"]);
  });
});
