#!/bin/bash
# One full m0-m5 run of this checkout: how many blocking gaps are left at the end?
# Up to $31 of usage, and 105 minutes (145 with a stand-in). Never retries. Start it from a normal terminal.
#
#   bash tests/golden/full-run.sh [output-dir] [feature]
#
# The feature is a fixture or a folder in tests/evals. The default is an ordinary feature:
# reduce-context-rot changes Manifold itself, so its proof needs paid runs of Manifold and
# its older copy in this repo breaks the golden test.
#
# When tests/golden/briefs/<feature>.md exists, a second model answers the run's questions from
# that brief, as the person would. Every answer is in <output-dir>/run.answers.jsonl.
#
# Satisfies: zero-blocking-gaps B1 (gaps close before the run ends is measured, not assumed)
F="${2:-data-export}"
M=claude-opus-5-6
SRC="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
OUT="${1:-$(dirname "$SRC")/out}"
unset ANTHROPIC_API_KEY ANTHROPIC_AUTH_TOKEN
die() { echo "NOT STARTED: $*"; exit 1; }

# Claude Code does not let a run started from a Claude session skip permission prompts, so every
# write would fail after the first phase is paid for.
[ -z "$CLAUDECODE$CLAUDE_CODE_BRIDGE_CHILD_HELD_TO_AUTO" ] ||
  die "this is a Claude session. Open a normal terminal and run it there."
for c in claude bun git; do command -v $c >/dev/null || die "$c is not on PATH."; done
[ -e "$OUT/started" ] && die "a run already started here ($(cat "$OUT/started")). This script never retries."
[ "$(df -Pk "$HOME" | awk 'NR==2 {print $4}')" -gt 3000000 ] || die "less than 3 GB of disk is free."
claude auth status 2>/dev/null | grep -q '"authMethod": *"claude.ai"' || die "Claude Code is not signed in with a subscription."
[ -z "$(git -C "$SRC" status --porcelain)" ] || die "$SRC has local changes."

# Install scripts only patch diagram drawing and set up git hooks, and one can wait for input
# nobody sees. Skip them, show the output, and give up after 5 minutes (macOS has no `timeout`).
echo "Installing packages (at most 5 minutes)..."
(cd "$SRC" && exec bun install --frozen-lockfile --ignore-scripts </dev/null) &
INSTALL=$!
for ((i = 0; i < ${INSTALL_LIMIT:-300}; i++)); do kill -0 $INSTALL 2>/dev/null || break; sleep 1; done
if kill -0 $INSTALL 2>/dev/null; then
  kill $INSTALL; sleep 2; kill -9 $INSTALL 2>/dev/null
  die "bun install did not finish in time in $SRC."
fi
wait $INSTALL || die "bun install failed in $SRC."

# The hooks and m4 call `manifold` from PATH. Put this checkout's CLI first, for this run only.
mkdir -p "$OUT/bin" "$OUT/work" || die "cannot write to $OUT."
printf '#!/bin/sh\nexec bun "%s/cli/index.ts" "$@"\n' "$SRC" > "$OUT/bin/manifold"
chmod +x "$OUT/bin/manifold"
export PATH="$OUT/bin:$PATH"
manifold --version >/dev/null 2>&1 || die "the checkout's manifold command does not run."

cd "$OUT/work" && git init -q -b harness &&
  git -c user.name=harness -c user.email=harness@example.invalid commit -q --allow-empty -m "harness base" ||
  die "could not create the sandbox."

# One small question first (a few cents), so a stand-in that cannot sign in stops the run here.
BRIEF="$SRC/tests/golden/briefs/$F.md"
[ -f "$BRIEF" ] || BRIEF=
if [ -n "$BRIEF" ]; then
  echo '{"tool_input":{"questions":[{"question":"Which database does production use?","options":[]}]}}' |
    bun "$SRC/tests/golden/stand-in.ts" "$BRIEF" "$OUT/run.answers.jsonl" check >/dev/null
  grep -q '"basis":"brief"' "$OUT/run.answers.jsonl" 2>/dev/null ||
    { cat "$OUT/run.answers.jsonl" 2>/dev/null; rm -f "$OUT/run.answers.jsonl"; die "the stand-in did not answer a test question."; }
fi

installed() { git -C "$HOME/.claude/plugins/marketplaces/manifold" rev-parse --short HEAD 2>/dev/null || echo none; }
BEFORE="$(installed)"
date > "$OUT/started"
{
  echo "checkout: $(git -C "$SRC" rev-parse --short HEAD)   claude: $(claude --version 2>/dev/null | tail -1)"
  echo "START $(date)   (a phase prints nothing until it ends; m4 can take an hour)"
  cd "$SRC" || exit 1
  bun tests/golden/harness.ts $F --model $M --sandbox "$OUT/work" --out "$OUT/run.json" ${BRIEF:+--brief "$BRIEF"}
  echo "exit=$? (1 only means it differs from the golden file)"
  echo "installed manifold source: before $BEFORE, after $(installed)"
  echo
  bun -e '
    const { readFileSync, readdirSync } = require("fs");
    const [dir, f] = process.argv.slice(-2);
    try {
      const r = JSON.parse(readFileSync(`${dir}/work/.manifold/${f}.verify.json`, "utf8"));
      const v = r.verification ?? r;
      console.log("m5 result:", v.result, " blocking_gaps:", v.blocking_gaps ?? r.blocking_gaps);
      console.log("coverage:", JSON.stringify(v.coverage));
      for (const g of v.gaps ?? r.gaps ?? [])
        console.log(`- ${g.blocking ? "BLOCKING" : "other"} ${g.id} ${g.constraint} [${g.kind}] fails: ${g.fails} | ${g.issue}`);
    } catch (e) { console.log("No m5 report:", e.message); }
    try {
      const log = readFileSync(`${dir}/run.answers.jsonl`, "utf8").trim().split("\n").map((l) => JSON.parse(l));
      console.log("\nQuestions and answers:");
      for (const e of log) for (const a of e.answers) console.log(`  ${e.phase} [${a.basis}] ${a.question}\n      ${a.answer}`);
      console.log();
    } catch {}
    // Answers from earlier runs may be on this machine. Show whether this run touched any.
    for (const n of readdirSync(dir).filter((n) => /^run\.m\d\.jsonl$/.test(n))) {
      if (readFileSync(`${dir}/${n}`, "utf8").includes("golden/briefs")) console.log(`${n}: MENTIONS THE BRIEF`);
      const hits = readFileSync(`${dir}/${n}`, "utf8").match(new RegExp(`/[^"\\\\\\s]*/${f}\\.(json|md|verify\\.json|yaml)`, "g")) ?? [];
      const other = [...new Set(hits)].filter((p) => !p.includes("/work/.manifold/"));
      console.log(`${n}: ${other.length ? "ALSO MENTIONS " + other.join(", ") : "no other copy of the answer mentioned"}`);
    }
  ' -- "$OUT" $F
  echo "FINISHED $(date)"
} 2>&1 | tee "$OUT/run.log"
