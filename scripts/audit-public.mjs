import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const files = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard', '-z'], { encoding: 'utf8' })
  .split('\0').filter(Boolean);
const patterns = [
  ['private key', /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/],
  ['GitHub token', /gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{30,}/],
  ['Supabase secret', /sb_secret_[A-Za-z0-9_-]{16,}/],
  ['JWT', /eyJ[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{10,}/],
  ['local user path', /[A-Z]:\\\\Users\\\\[^\\\\\s]+\\\\/i],
  ['local user path', /[A-Z]:\\Users\\[^\\\s]+\\/i],
];
const findings = [];
for (const file of new Set(files)) {
  if (file === 'scripts/audit-public.mjs') continue;
  if (/(^|\/)\.env(?:\.|$)/.test(file) && file !== '.env.example') {
    findings.push(file + ': environment file');
    continue;
  }
  let bytes;
  try { bytes = readFileSync(file); } catch { continue; }
  if (bytes.includes(0)) continue;
  const text = bytes.toString('utf8');
  for (const [label, pattern] of patterns) if (pattern.test(text)) findings.push(file + ': ' + label);
  const emails = text.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi) || [];
  // npm lockfiles can include upstream package maintainer addresses.
  if (file !== 'package-lock.json' && emails.some(email => !/@(?:example\.(?:com|org|net)|users\.noreply\.github\.com)$/i.test(email))) {
    findings.push(file + ': review email address');
  }
}
if (findings.length) {
  console.error(findings.join('\n'));
  process.exitCode = 1;
} else console.log('Public file scan passed. Review screenshots and binary files separately.');
