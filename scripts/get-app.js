// Downloads the app under test at a fixed commit, so a change in the app never
// breaks these tests by surprise. To test a newer version, change COMMIT: the next
// run switches app/ to it. `npm run app -- --force` downloads app/ again from scratch.
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const REPO = 'https://github.com/Shubhamgrover001/Library-Management-System.git';
const COMMIT = process.env.LMS_COMMIT || '715b88a';
const dir = path.join(__dirname, '..', 'app');

if (process.argv.includes('--force')) fs.rmSync(dir, { recursive: true, force: true });
const git = (...args) => execFileSync('git', ['-C', dir, ...args], { stdio: 'inherit' });
const commitOf = (ref) => {
  try {
    return execFileSync('git', ['-C', dir, 'rev-parse', '--verify', '--quiet', `${ref}^{commit}`], { encoding: 'utf8' }).trim();
  } catch {
    return null; // not downloaded yet
  }
};

try {
  if (!fs.existsSync(path.join(dir, '.git'))) {
    console.log(`Getting the LMS Portal at ${COMMIT}...`);
    execFileSync('git', ['clone', '--quiet', REPO, dir], { stdio: 'inherit' });
  }
  if (!commitOf(COMMIT)) git('fetch', '--quiet', 'origin');
  if (commitOf('HEAD') !== commitOf(COMMIT)) {
    console.log(`Switching the LMS Portal to ${COMMIT}...`);
    git('checkout', '--quiet', COMMIT);
  }
} catch {
  console.error(`Could not get the LMS Portal at ${COMMIT}. To download it again, run: npm run app -- --force`);
  process.exit(1);
}
