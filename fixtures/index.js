const base = require('@playwright/test');
const { spawn } = require('child_process');
const fs = require('fs');
const net = require('net');
const os = require('os');
const path = require('path');
const { LoginPage } = require('../pages/LoginPage');
const { StaffPortal } = require('../pages/StaffPortal');
const { ReaderPortal } = require('../pages/ReaderPortal');

const SERVER = path.join(__dirname, '..', 'app', 'server', 'server.js');

const USERS = {
  admin: { id: 'admin@library.org', password: 'Admin@123' },
  librarian: { id: 'librarian@library.org', password: 'Librarian@123' },
};

const freePort = () =>
  new Promise((resolve, reject) => {
    const s = net.createServer();
    s.on('error', reject);
    s.listen(0, '127.0.0.1', () => {
      const { port } = s.address();
      s.close(() => resolve(port));
    });
  });

const test = base.test.extend({
  // Every test gets its own server with an empty data file, so tests can run in
  // parallel and in any order.
  baseURL: async ({}, use) => {
    const port = await freePort();
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lms-test-'));
    const url = `http://127.0.0.1:${port}`;
    const server = spawn(process.execPath, [SERVER], {
      env: { ...process.env, PORT: String(port), HOST: '127.0.0.1', LMS_DATA: path.join(dir, 'data.json'), ANTHROPIC_API_KEY: '' },
      stdio: 'ignore',
    });
    await base.expect
      .poll(() => fetch(`${url}/api/rev`).then((r) => r.status, () => 0), { message: 'LMS server should start' })
      .toBe(200);

    await use(url);

    await new Promise((done) => {
      server.once('close', done);
      server.kill();
    });
    fs.rmSync(dir, { recursive: true, force: true });
  },

  // The intro screen can cover the login form for about 5 seconds, so it is
  // hidden here. intro.spec.js turns it back on to test it.
  skipIntro: [true, { option: true }],

  loginPage: async ({ page, skipIntro }, use) => {
    if (skipIntro) {
      await page.addInitScript(() => {
        const css = new CSSStyleSheet();
        css.replaceSync('#splash-screen { display: none !important; }');
        document.adoptedStyleSheets = [css];
      });
    }
    const loginPage = new LoginPage(page);
    await loginPage.open();
    await use(loginPage);
  },

  // Logged in as admin
  admin: async ({ page, loginPage }, use) => {
    await loginPage.login(USERS.admin.id, USERS.admin.password);
    await use(new StaffPortal(page));
  },

  // On the login page, ready to register or log in as a reader
  reader: async ({ page, loginPage }, use) => {
    await use(new ReaderPortal(page));
  },
});

module.exports = { test, expect: base.expect, USERS };
