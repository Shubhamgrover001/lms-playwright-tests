const { test, expect, USERS } = require('../fixtures');
const { StaffPortal } = require('../pages/StaffPortal');

const ANANYA = { name: 'Ananya Roy', email: 'ananya@example.in', password: 'Reader@123' };
// Rahul is already a member with a loan, but has no login yet
const RAHUL = { name: 'Rahul Sharma', email: 'rahul.s@example.in', password: 'Reader@123' };

test.describe('Readers', () => {
  test('a new reader can register and log in', { tag: '@smoke' }, async ({ reader, loginPage }) => {
    await reader.register(ANANYA);
    await loginPage.login(ANANYA.email, ANANYA.password);

    await expect(reader.pageTitle).toHaveText('My Member Reading Portal');
    await expect(loginPage.menu).toHaveCount(5);
  });

  test('a wrong verification code is refused', async ({ reader }) => {
    await reader.fillRegistration(ANANYA);
    const wrong = (await reader.readOtp()) === '000000' ? '111111' : '000000';
    await reader.submitOtp(wrong);

    await expect(reader.toast).toContainText('Invalid verification code');
    await expect(reader.otpDialog).toBeVisible();
  });

  for (const { name, change, message } of [
    { name: 'bad email', change: { email: 'not-an-email' }, message: 'valid email' },
    { name: 'phone starting with 5', change: { phone: '5876500000' }, message: 'valid 10-digit' },
    { name: 'five-character password', change: { password: 'abc12' }, message: 'at least 6 characters' },
    { name: 'passwords differ', change: { confirm: 'Different@1' }, message: 'do not match' },
  ]) {
    test(`registration is refused: ${name}`, async ({ reader }) => {
      await reader.fillRegistration({ ...ANANYA, ...change });

      await expect(reader.toast).toContainText(message);
      await expect(reader.otpDialog).toBeHidden();
    });
  }

  test('an existing member sees their loan after registering', async ({ reader, loginPage }) => {
    await reader.register(RAHUL);
    await loginPage.login('MEM-101', RAHUL.password);
    await reader.goTo('My Loans & Hold');

    await expect(reader.loans).toHaveCount(1);
    await expect(reader.loans).toContainText('Clean Code');
  });

  test('a held copy is kept for the reader who asked first', async ({ page, reader, loginPage }) => {
    await reader.register(ANANYA);
    await loginPage.login(ANANYA.email, ANANYA.password);
    await reader.goTo('My Loans & Hold');
    await reader.requestHold('Clean Code');
    await expect(reader.holds).toContainText('Clean Code');
    await loginPage.logout();

    // One copy comes back, but it belongs to Ananya's hold
    const staff = new StaffPortal(page);
    await loginPage.login(USERS.librarian.id, USERS.librarian.password);
    await staff.openReturn('Clean Code', 'Rahul Sharma');
    await staff.confirmReturn();
    await staff.issueBook('Clean Code', 'Amit Kumar');
    await expect(staff.toast).toContainText('reserved for members in the hold queue');

    await staff.issueBook('Clean Code', 'Ananya Roy');
    await expect(staff.toast).toContainText('issued to Ananya Roy');
  });

  test('a hold is refused while copies are on the shelf', async ({ reader, loginPage }) => {
    await reader.register(ANANYA);
    await loginPage.login(ANANYA.email, ANANYA.password);
    await reader.goTo('My Loans & Hold');
    await reader.requestHold('Python Crash Course');

    await expect(reader.toast).toContainText('available right now');
    await expect(reader.holds).toContainText('No active holds');
  });

  test('buying a monthly plan activates it and records the payment', async ({ reader, loginPage }) => {
    await reader.register(ANANYA);
    await loginPage.login(ANANYA.email, ANANYA.password);
    await reader.subscribe('Subscribe Monthly', 'Card');

    await expect(reader.subscription).toContainText('Active until');
    await reader.goTo('My Library');
    await expect(reader.payments).toHaveCount(1);
    await expect(reader.payments).toContainText('Monthly subscription');
    await expect(reader.payments).toContainText('Card');
    await expect(reader.payments).toContainText('₹149.00');
  });
});
