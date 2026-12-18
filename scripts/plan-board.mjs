#!/usr/bin/env node
// Builds docs/BOARD.md: one line per plan, from each plan's card (see docs/TRACKING.md).
// No network, no AI. BOARD.md is git-ignored: build it when you need it.
// Works in any repo: the same file lives in ~/.claude/skills/track/ and in each repo's scripts/.
// Usage: node plan-board.mjs [--print] [--root DIR] [--stale-days N]
//   --print  write the board to stdout instead of the file.
//   --root   the repo (default: the git repo of the current folder).
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const args = process.argv.slice(2);
const opt = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined);
function repoRoot() {
  if (opt('--root')) return path.resolve(opt('--root'));
  try { return execFileSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); }
  catch { return process.cwd(); }
}
const root = repoRoot();
const staleDays = Number(opt('--stale-days')) || 14;
const out = path.join(root, fs.existsSync(path.join(root, 'docs')) ? 'docs' : '', 'BOARD.md');

// PLAN.md, ASK-PLAN.md, PLAN-AMENDMENTS.md, case-costs-plan.md; not control-plane.md.
const isPlan = (name) => /(^|[-_])plan([-_][\w-]*)?\.md$/i.test(name);
const SKIP = new Set(['node_modules', '.git', 'dist', 'build', '.next', '.turbo', 'coverage', 'vendor', '.venv', 'venv']);

// A plan is: a plan-named file at the repo top or under any docs/ folder (any depth,
// e.g. v2/docs/), or any .md inside a folder named plan/ or plans/ (e.g. docs/superpowers/plans/).
const inPlansDir = (segs) => segs.some((s) => /^plans?$/i.test(s));
function walk(dir, segs = [], acc = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) { if (!SKIP.has(e.name) && !e.name.startsWith('.')) walk(p, [...segs, e.name], acc); }
    else if (e.name.toLowerCase().endsWith('.md') && !/^(BOARD|TRACKING|README)\.md$/i.test(e.name)) {
      const top = segs.length === 0, inDocs = segs.some((s) => /^docs$/i.test(s));
      if (inPlansDir(segs) || (isPlan(e.name) && (top || inDocs))) acc.push(p);
    }
  }
  return acc;
}
const planFiles = walk(root);

const today = new Date();
const daysSince = (d) => Math.floor((today - new Date(d + 'T00:00:00')) / 86400000);
const ACTIVE = new Set(['building', 'planned', 'blocked']);

const rows = [];
const noCard = [];
for (const file of planFiles.sort()) {
  const rel = path.relative(root, file).replace(/\\/g, '/');
  const text = fs.readFileSync(file, 'utf8');
  const m = text.match(/<!-- card -->([\s\S]*?)<!-- \/card -->/);
  if (!m) { noCard.push(rel); continue; }
  const card = {};
  for (const line of m[1].split(/\r?\n/)) {
    const kv = line.match(/^\*\*(.+?):\*\*\s*(.*)$/);
    if (kv) card[kv[1].toLowerCase()] = kv[2].trim();
  }
  const title = (text.match(/^# (.+?)\r?$/m) || [, rel])[1];
  const status = (card.status || '?').split(/\s|\|/)[0].toLowerCase();
  const updated = (card.updated || '').match(/\d{4}-\d{2}-\d{2}/)?.[0] || '';
  const log = text.split(/^## Change log/m)[1] || '';
  const logDates = [...log.matchAll(/^- (\d{4}-\d{2}-\d{2})/gm)].map((x) => x[1]).sort();
  const lastLog = logDates.at(-1) || '';
  const flags = [];
  if (!updated) flags.push('no Updated date');
  else if (ACTIVE.has(status) && daysSince(updated) > staleDays) flags.push(`card ${daysSince(updated)} days old`);
  if (lastLog && updated && lastLog > updated) flags.push('change log newer than card');
  if (!logDates.length) flags.push('no change log');
  rows.push({ rel, title, status, card, updated, flags });
}

const order = ['blocked', 'building', 'planned', 'paused', 'done', 'parked'];
const rank = (s) => (order.indexOf(s) + 1) || 99;
rows.sort((a, b) => rank(a.status) - rank(b.status) || a.rel.localeCompare(b.rel));

const cell = (s) => (s || '').replace(/\|/g, '/');
const outDir = path.relative(root, path.dirname(out)).split(path.sep).join('/');
const link = (rel) => (outDir ? path.posix.relative(outDir, rel) : rel);
const lines = [
  '# Board',
  '',
  `Built by plan-board.mjs on ${today.toISOString().slice(0, 10)}. Not saved in git. Rules: TRACKING.md (in docs/ or the repo top).`,
  '',
  '| Status | Plan | Now | Next | Blocked | Updated |',
  '|---|---|---|---|---|---|',
  ...rows.map((r) => `| ${r.status} | [${cell(r.title)}](${link(r.rel)}) | ${cell(r.card.now)} | ${cell(r.card.next)} | ${cell(r.card.blocked)} | ${r.updated} |`),
  '',
  '## Needs Chris',
  '',
];
const asks = rows.filter((r) => r.card['needs chris'] && !/^none\b/i.test(r.card['needs chris']));
lines.push(...(asks.length ? asks.map((r) => `- ${cell(r.title)}: ${r.card['needs chris']}`) : ['- none']));
lines.push('', '## Drift', '');
const drift = rows.filter((r) => r.flags.length);
lines.push(...(drift.length ? drift.map((r) => `- ${r.rel}: ${r.flags.join('; ')}`) : ['- none']));
lines.push('', `## Plans with no card yet (${noCard.length})`, '', 'Add a card when a lane next works on one of these.', '');
lines.push(...(noCard.length ? noCard.map((p) => `- ${link(p)}`) : ['- none']), '');

const board = lines.join('\n');
if (args.includes('--print')) process.stdout.write(board);
else {
  fs.writeFileSync(out, board);
  console.log(`docs/BOARD.md: ${rows.length} with card, ${noCard.length} without, ${asks.length} need Chris, ${drift.length} drift.`);
}
