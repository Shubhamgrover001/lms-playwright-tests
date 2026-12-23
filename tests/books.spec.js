const fs = require('fs');
const { test, expect } = require('../fixtures');

const NEW_BOOK = { isbn: '978-0143425672', title: 'Atomic Habits' };

test.describe('Book inventory', () => {
  test.beforeEach(async ({ admin }) => {
    await admin.goTo('Books Catalog');
  });

  test('a new book appears in the inventory', { tag: '@smoke' }, async ({ admin }) => {
    await admin.addBook({ ...NEW_BOOK, copies: '3', price: '250' });

    await expect(admin.bookForm).toBeHidden();
    await expect(admin.bookRow('Atomic Habits')).toContainText('3 / 3');
    await expect(admin.bookRow('Atomic Habits')).toContainText('₹250');
  });

  for (const { name, change, message } of [
    { name: 'letters in the ISBN', change: { isbn: 'abc-not-isbn' }, message: 'ISBN should be 10' },
    { name: 'ISBN already used', change: { isbn: '978-0132350884' }, message: 'already exists' },
    { name: 'empty title', change: { title: '' }, message: 'fill out all book details' },
    { name: 'zero copies', change: { copies: '0' }, message: 'at least 1' },
    { name: 'negative price', change: { price: '-5' }, message: 'valid price' },
  ]) {
    test(`a book is not saved: ${name}`, async ({ admin }) => {
      await admin.addBook({ ...NEW_BOOK, ...change });

      await expect(admin.toast).toContainText(message);
      await expect(admin.bookForm).toBeVisible();
      await expect(admin.bookRows).toHaveCount(4);
    });
  }

  test('a book that is on loan cannot be deleted', async ({ admin }) => {
    await admin.bookRow('Clean Code').getByRole('button', { name: 'Delete' }).click();

    await expect(admin.toast).toContainText('currently on loan');
    await expect(admin.bookRow('Clean Code')).toBeVisible();
  });

  test('a book with no loans can be deleted', async ({ admin, page }) => {
    await admin.bookRow('Python Crash Course').getByRole('button', { name: 'Delete' }).click();
    await page.locator('#confirmYes').click();

    await expect(admin.bookRow('Python Crash Course')).toHaveCount(0);
  });

  test('search finds books by author', async ({ admin, page }) => {
    await page.locator('#bookSearch').fill('cormen');

    await expect(admin.bookRows).toHaveCount(1);
    await expect(admin.bookRows).toContainText('Introduction to Algorithms');
  });

  test('HTML in a title is shown as text, not run', async ({ admin, page }) => {
    const title = '<img src=x onerror="window.hacked=true">';
    await admin.addBook({ ...NEW_BOOK, title });

    await expect(admin.bookRow(title)).toBeVisible();
    expect(await page.evaluate(() => window.hacked)).toBeUndefined();
  });

  test('the CSV export lists every loan', async ({ page }) => {
    const download = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Export CSV' }).click();
    const file = await download;

    expect(file.suggestedFilename()).toMatch(/^LMS_Audit_Trail_\d{4}-\d{2}-\d{2}\.csv$/);
    const lines = fs.readFileSync(await file.path(), 'utf8').trim().split('\r\n');
    expect(lines).toHaveLength(4); // header + 3 loans
    expect(lines.find((l) => l.includes('TX-8819'))).toContain('"Overdue"');
  });
});
