// Downloads the app under test at a fixed commit, so a change in the app never
// breaks these tests by surprise. To test a newer version, change COMMIT and run
// `npm run app -- --force`.
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const REPO = 'https://github.com/Shubhamgrover001/Library-Management-System.git';
const COMMIT = process.env.LMS_COMMIT || '715b88a';
const dir = path.join(__dirname, '..', 'app');

if (process.argv.includes('--force')) fs.rmSync(dir, { recursive: true, force: true });
if (fs.existsSync(path.join(dir, 'server', 'server.js'))) process.exit(0);

console.log(`Getting the LMS Portal at ${COMMIT}...`);
execFileSync('git', ['clone', '--quiet', REPO, dir], { stdio: 'inherit' });
execFileSync('git', ['-C', dir, 'checkout', '--quiet', COMMIT], { stdio: 'inherit' });
