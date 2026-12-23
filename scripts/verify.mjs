import { execFileSync } from 'node:child_process';

// Runs every local check in one go. None of these steps touches live data.
// The packaged Windows app is smoke-tested by package:windows, or here with LISVELA_DESKTOP_PATH set.
const steps = [
  ['Tip denetimi', ['./node_modules/typescript/bin/tsc', '--noEmit']],
  ['Saat dilimi testleri', ['--experimental-strip-types', '--test', 'scripts/test-graph-time.mjs']],
  ['İçe aktarma eşzamanlılık testi', ['--experimental-strip-types', '--test', 'scripts/test-concurrency.mjs']],
  ['Yerel veritabanı doğrulaması', ['scripts/verify-db.mjs']],
  ['Arayüz testi', ['scripts/test-ui.mjs']],
  ['İndirme sayfası testi', ['scripts/test-downloads.mjs']],
  ['Tanıtım demosu testi', ['scripts/test-showcase.mjs']],
  ['Windows kimlik doğrulama testi', ['--test', 'scripts/test-desktop-auth.cjs']],
];
if (process.env.LISVELA_DESKTOP_PATH) steps.push(['Windows duman testi', ['scripts/smoke-desktop.mjs']]);
for (const [label, args] of steps) {
  console.log('\n=== ' + label + ' ===');
  execFileSync(process.execPath, args, { stdio: 'inherit' });
}
console.log('\nTüm yerel doğrulamalar geçti.');
