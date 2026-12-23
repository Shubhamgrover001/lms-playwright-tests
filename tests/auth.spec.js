const { test, expect, USERS } = require('../fixtures');

test.describe('Login and roles', () => {
  test('admin sees every section', { tag: '@smoke' }, async ({ loginPage, page }) => {
    await loginPage.login(USERS.admin.id, USERS.admin.password);

    await expect(loginPage.toast).toContainText('Welcome, Super Admin');
    await expect(loginPage.menu).toHaveCount(7);
    await expect(page.getByRole('button', { name: 'Export CSV' })).toBeVisible();
  });

  test('librarian cannot see members or export data', async ({ loginPage, page }) => {
    await loginPage.login(USERS.librarian.id, USERS.librarian.password);

    await expect(loginPage.menu).toHaveCount(6);
    await expect(loginPage.menu.filter({ hasText: 'Member Directory' })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Export CSV' })).toBeHidden();
  });

  for (const { name, id, password, message } of [
    { name: 'wrong password', id: USERS.admin.id, password: 'nope', message: 'Invalid User ID or password' },
    { name: 'unknown user', id: 'ghost@library.org', password: 'Admin@123', message: 'Invalid User ID or password' },
    { name: 'empty fields', id: '', password: '', message: 'Please enter both User ID and Password' },
  ]) {
    test(`login is refused: ${name}`, async ({ loginPage }) => {
      await loginPage.login(id, password);

      await expect(loginPage.toast).toContainText(message);
      await expect(loginPage.submit).toBeVisible();
    });
  }

  test('five wrong passwords lock login for 30 seconds', async ({ page, loginPage }) => {
    await page.clock.install();
    await loginPage.open();
    for (let i = 0; i < 5; i++) {
      await loginPage.login(USERS.admin.id, `wrong-${i}`);
      await expect(loginPage.toast).toContainText(i < 4 ? 'Invalid User ID' : 'Login locked for 30 seconds');
    }

    await loginPage.login(USERS.admin.id, USERS.admin.password);
    await expect(loginPage.toast).toContainText('Try again in');

    await page.clock.fastForward('00:31');
    await loginPage.login(USERS.admin.id, USERS.admin.password);
    await expect(loginPage.menu).toHaveCount(7);
  });

  test('logout returns to the login page', async ({ admin, loginPage }) => {
    await loginPage.logout();

    await expect(loginPage.submit).toBeVisible();
    await expect(admin.toast).toContainText('Logged out');
  });
});
