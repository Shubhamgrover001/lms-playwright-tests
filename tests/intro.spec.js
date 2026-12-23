const { test, expect } = require('../fixtures');

test.use({ skipIntro: false });

test('the intro screen closes by itself and login works', async ({ loginPage, page }) => {
  await expect(page.locator('#splash-screen')).toBeHidden();
  await loginPage.userId.click();
  await expect(loginPage.userId).toBeFocused();
});
