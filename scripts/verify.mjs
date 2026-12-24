import { execFileSync } from 'node:child_process';

// Runs every local check in one go. None of these steps touches live data.
// The packaged Windows app is smoke-tested by package:windows, or here with LISVELA_DESKTOP_PATH set.
const steps = [
  ['Type checking', ['./node_modules/typescript/bin/tsc', '--noEmit']],
  ['Time zone tests', ['--experimental-strip-types', '--test', 'scripts/test-graph-time.mjs']],
  ['Import concurrency tests', ['--experimental-strip-types', '--test', 'scripts/test-concurrency.mjs']],
  ['Local database verification', ['scripts/verify-db.mjs']],
  ['UI tests', ['scripts/test-ui.mjs']],
  ['Account avatar tests', ['scripts/test-avatar.mjs']],
  ['Download page tests', ['scripts/test-downloads.mjs']],
  ['Showcase tests', ['scripts/test-showcase.mjs']],
  ['Windows authentication tests', ['--test', 'scripts/test-desktop-auth.cjs']],
];
if (process.env.LISVELA_DESKTOP_PATH) steps.push(['Windows duman testi', ['scripts/smoke-desktop.mjs']]);
for (const [label, args] of steps) {
  console.log('\n=== ' + label + ' ===');
  execFileSync(process.execPath, args, { stdio: 'inherit' });
}
console.log('\nAll local checks passed.');
