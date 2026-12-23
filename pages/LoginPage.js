class LoginPage {
  constructor(page) {
    this.page = page;
    this.userId = page.getByLabel('User ID / Email');
    this.password = page.getByLabel('Secure Passcode');
    this.submit = page.getByRole('button', { name: 'Login to Portal' });
    this.toast = page.locator('#toast');
    this.menu = page.locator('#sidebarNav a');
  }

  async open() {
    await this.page.goto('/');
    await this.page.locator('#splash-screen').waitFor({ state: 'hidden' });
  }

  async login(userId, password) {
    await this.userId.fill(userId);
    await this.password.fill(password);
    await this.submit.click();
  }

  async logout() {
    await this.page.getByRole('button', { name: 'Logout / Switch Portal' }).click();
    await this.page.locator('#confirmYes').click();
  }
}

module.exports = { LoginPage };
