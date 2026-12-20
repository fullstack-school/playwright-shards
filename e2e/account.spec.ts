import { expect, test } from '@playwright/test';

for (const user of [
  'ada@example.com',
  'grace@example.com',
  'linus@example.com',
  'barbara@example.com',
]) {
  test(`account page greets ${user}`, async ({ page }) => {
    await page.goto('/about');
    await page.evaluate((u) => localStorage.setItem('user', u), user);
    await page.goto('/account');
    await expect(page.locator('#who')).toHaveText(`Signed in as ${user}`);
  });
}

test('signed out, the account page sends you to sign in', async ({ page }) => {
  await page.goto('/account');
  await expect(page).toHaveURL(/\/login$/);
});

test('signing out goes home', async ({ page }) => {
  await page.goto('/about');
  await page.evaluate(() => localStorage.setItem('user', 'ada@example.com'));
  await page.goto('/account');
  await expect(page.locator('#who')).toHaveText('Signed in as ada@example.com');
  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page.getByRole('heading', { name: 'Products' })).toBeVisible();
});

test('signing out forgets the user', async ({ page }) => {
  await page.goto('/about');
  await page.evaluate(() => localStorage.setItem('user', 'ada@example.com'));
  await page.goto('/account');
  await page.getByRole('button', { name: 'Sign out' }).click();
  await page.goto('/account');
  await expect(page).toHaveURL(/\/login$/);
});

test('the account page names the signed-in user once', async ({ page }) => {
  await page.goto('/about');
  await page.evaluate(() => localStorage.setItem('user', 'ada@example.com'));
  await page.goto('/account');
  await expect(page.getByText('Signed in as')).toHaveCount(1);
});
