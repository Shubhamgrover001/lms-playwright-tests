const { test, expect, USERS } = require('../fixtures');
const { LoginPage } = require('../pages/LoginPage');
const { StaffPortal } = require('../pages/StaffPortal');

// The app starts with three loans. One of them, Amit Kumar's "Design Patterns",
// is 15 days overdue. The fine is Rs 10 a day.
test.describe('Issue and return', () => {
  test('issuing a book updates stock and the audit trail', { tag: '@smoke' }, async ({ admin, page }) => {
    await admin.issueBook('Python Crash Course', 'Rahul Sharma');

    await expect(admin.toast).toContainText('"Python Crash Course" issued to Rahul Sharma');
    await expect(admin.stats.issued).toHaveText('4');
    await expect(admin.auditRow('Python Crash Course')).toContainText('Issued');
    await page.locator('#issueBookInput').fill('Python Crash Course');
    await expect(admin.stockHint).toContainText('1 of 2 copies available');
  });

  for (const { name, book, member, message } of [
    { name: 'no copies left', book: 'Clean Code', member: 'Amit Kumar', message: 'No copies of "Clean Code" available' },
    { name: 'member already has the book', book: 'Design Patterns', member: 'MEM-102', message: 'already has this book' },
    { name: 'unknown book', book: 'No Such Book', member: 'MEM-101', message: 'Book not found' },
    { name: 'unknown member', book: 'Design Patterns', member: 'MEM-999', message: 'Member not found' },
  ]) {
    test(`a book is not issued: ${name}`, async ({ admin }) => {
      await admin.issueBook(book, member);

      await expect(admin.toast).toContainText(message);
      await expect(admin.stats.issued).toHaveText('3');
    });
  }

  test('due date before issue date is refused', async ({ admin, page }) => {
    await page.locator('#dueDateVal').fill('2020-01-01');
    await admin.issueBook('Python Crash Course', 'MEM-101');

    await expect(admin.toast).toContainText('Due date must be on or after the issue date');
    await expect(admin.stats.issued).toHaveText('3');
  });

  test('an on-time return has no fine', async ({ admin, page }) => {
    await admin.openReturn('Clean Code', 'Rahul Sharma');
    await expect(page.locator('#overdueSummary')).toHaveValue(/On-Time/);
    await expect(page.locator('#modalFineAmt')).toHaveValue('₹0.00');
    await admin.confirmReturn();

    await expect(admin.stats.issued).toHaveText('2');
  });

  test('a late return paid in cash is added to fines collected', { tag: '@smoke' }, async ({ admin, page }) => {
    await admin.openReturn('Design Patterns', 'Amit Kumar');
    await expect(page.locator('#overdueSummary')).toHaveValue('Overdue by 15 Days');
    await expect(page.locator('#modalFineAmt')).toHaveValue('₹150.00');
    await admin.confirmReturn('Cash');

    await expect(admin.stats.overdue).toHaveText('0');
    await admin.goTo('Fines & Payments');
    await expect(admin.stats.finesCollected).toHaveText('₹150.00');
    await expect(admin.stats.finesOutstanding).toHaveText('₹0.00');
  });

  test('a waived fine is not counted as collected', async ({ admin }) => {
    await admin.openReturn('Design Patterns', 'Amit Kumar');
    await admin.confirmReturn('Waived Off');

    await admin.goTo('Fines & Payments');
    await expect(admin.stats.finesWaived).toHaveText('₹150.00');
    await expect(admin.stats.finesCollected).toHaveText('₹0.00');
  });

  // Boundary check around the 14-day loan period
  for (const { days, fine } of [
    { days: 14, fine: '₹0.00' },
    { days: 15, fine: '₹10.00' },
    { days: 17, fine: '₹30.00' },
  ]) {
    test(`returning after ${days} days costs ${fine}`, async ({ page, admin }) => {
      await admin.issueBook('Python Crash Course', 'MEM-101');
      await expect(admin.stats.issued).toHaveText('4');

      const later = new Date();
      later.setDate(later.getDate() + days);
      await page.clock.setFixedTime(later);
      await admin.openReturn('Python Crash Course', 'MEM-101');

      await expect(page.locator('#modalFineAmt')).toHaveValue(fine);
    });
  }

  test('a second browser sees the new loan', async ({ admin, browser, baseURL }) => {
    await admin.issueBook('Python Crash Course', 'Priya Nair');
    await expect(admin.toast).toContainText('issued to Priya Nair');

    const context = await browser.newContext({ baseURL });
    const page = await context.newPage();
    const login = new LoginPage(page);
    await expect.poll(async () => (await (await fetch(`${baseURL}/api/db`)).json()).db?.txns.length).toBe(4);
    await login.open();
    await login.login(USERS.librarian.id, USERS.librarian.password);

    await expect(new StaffPortal(page).auditRow('Python Crash Course')).toContainText('Priya Nair');
    await context.close();
  });
});
