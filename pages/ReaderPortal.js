// Registration and the screens a library member sees.
class ReaderPortal {
  constructor(page) {
    this.page = page;
    this.toast = page.locator('#toast');
    this.pageTitle = page.locator('#page-title');
    this.otpDialog = page.locator('#emailVerifyModal');
    this.subscription = page.locator('#subCard');
    this.loans = page.locator('#userLoansBody tr');
    this.holds = page.locator('#userHoldsBody tr');
    this.payments = page.locator('#userPaymentsBody tr');
  }

  async goTo(name) {
    await this.page.locator('#sidebarNav').getByRole('button', { name }).click();
  }

  async fillRegistration({ name, email, phone = '9876500000', password, confirm = password }) {
    await this.page.getByText('New Reader? Register Online Account').click();
    await this.page.locator('#pubRegName').fill(name);
    await this.page.locator('#pubRegEmail').fill(email);
    await this.page.locator('#pubRegContact').fill(phone);
    await this.page.locator('#pubRegPass').fill(password);
    await this.page.locator('#pubRegConfirmPass').fill(confirm);
    await this.page.getByRole('button', { name: 'Send Verification Code' }).click();
  }

  // The demo app shows the code on screen instead of emailing it.
  async readOtp() {
    const text = await this.otpDialog.locator('#verifyEmailInfo').innerText();
    return text.match(/\b\d{6}\b/)[0];
  }

  async submitOtp(code) {
    await this.page.locator('#verificationCodeInput').fill(code);
    await this.otpDialog.getByRole('button', { name: 'Verify & Complete' }).click();
  }

  async register(details) {
    await this.fillRegistration(details);
    await this.submitOtp(await this.readOtp());
    await this.otpDialog.waitFor({ state: 'hidden' });
  }

  async requestHold(book) {
    await this.page.locator('#holdBookTitleInput').fill(book);
    await this.page.getByRole('button', { name: 'Request Hold' }).click();
  }

  async subscribe(plan, method = 'UPI') {
    await this.subscription.getByRole('button', { name: plan }).click();
    await this.page.locator('#coMethod').selectOption(method);
    await this.page.locator('#checkoutModal .btn-primary').click();
  }
}

module.exports = { ReaderPortal };
