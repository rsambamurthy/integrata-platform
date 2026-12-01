#!/usr/bin/env node
/**
 * integrata-audit — `npm audit` for CI that fails on high / critical advisories in production dependencies,
 * except advisories listed in audit-allow.json (repo root) with a reason and an end date:
 *
 *   [{ "id": "GHSA-mrhx-c7xc-m3w5", "package": "zod", "reason": "No fix in zod 3; bodies are size-limited", "until": "2027-02-28" }]
 *
 * An entry past its date fails the run, so every exception is looked at again. Usage: npx integrata-audit [--level high]
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const level = args.includes('--level') ? args[args.indexOf('--level') + 1] : 'high';
const RANK = { info: 0, low: 1, moderate: 2, high: 3, critical: 4 };
const min = RANK[level] ?? 3;

const allowFile = path.resolve(process.cwd(), 'audit-allow.json');
const allow = fs.existsSync(allowFile) ? JSON.parse(fs.readFileSync(allowFile, 'utf8')) : [];
const today = new Date().toISOString().slice(0, 10);
const problems = [];
for (const a of allow) {
  if (!a.id || !a.reason || !/^\d{4}-\d{2}-\d{2}$/.test(a.until || '')) problems.push(`audit-allow.json: every entry needs id, reason and until (YYYY-MM-DD): ${JSON.stringify(a)}`);
  else if (a.until < today) problems.push(`audit-allow.json: the exception for ${a.id} (${a.package || ''}) ended on ${a.until} — fix it or review and extend it`);
}
const allowed = new Set(allow.filter((a) => a.until >= today).map((a) => a.id));

let out;
try { out = execFileSync('npm', ['audit', '--omit=dev', '--json'], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }); }
catch (e) { out = e.stdout; } // npm audit exits 1 when it finds anything
const report = JSON.parse(out || '{}');
const vulns = report.vulnerabilities || {};

/** The advisories behind a package, following `via` through other packages. */
const advisoriesOf = (name, seen = new Set()) => {
  if (seen.has(name)) return [];
  seen.add(name);
  return (vulns[name]?.via || []).flatMap((v) => (typeof v === 'string' ? advisoriesOf(v, seen) : [v]));
};
const idOf = (adv) => (String(adv.url || '').match(/GHSA-[\w-]+/) || [String(adv.source)])[0];

const failing = [], skipped = new Set();
for (const [name, v] of Object.entries(vulns)) {
  if ((RANK[v.severity] ?? 0) < min) continue;
  const open = advisoriesOf(name).filter((adv) => (RANK[adv.severity] ?? 0) >= min && !allowed.has(idOf(adv)));
  if (open.length) failing.push(`${name} (${v.severity}): ${[...new Set(open.map((a) => `${idOf(a)} ${a.title}`))].join('; ')}`);
  else skipped.add(name);
}
if (skipped.size) console.log(`Allowed by audit-allow.json: ${[...skipped].join(', ')}`);
for (const p of [...problems, ...failing]) console.error(`✗ ${p}`);
if (problems.length || failing.length) process.exit(1);
console.log(`No ${level} or critical advisories in production dependencies.`);
