import { expect, test } from '@playwright/test';

test('the right password opens the account page', async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel('Email').fill('ada@example.com');
  await page.getByLabel('Password').fill('correct horse');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.locator('#who')).toHaveText('Signed in as ada@example.com');
});

const wrong = [
  ['ada@example.com', 'wrong'],
  ['ada@example.com', ''],
  ['bob@example.com', 'correct horse'],
  ['', 'correct horse'],
  ['', ''],
  ['ADA@example.com', 'correct horse'],
  ['ada@example.com', 'Correct horse'],
  ['ada@example.com ', 'correct horse'],
  ['ada@example', 'correct horse'],
];
for (const [user, pass] of wrong) {
  test(`"${user}" / "${pass}" is refused`, async ({ page }) => {
    await page.goto('/login');
    await page.getByLabel('Email').fill(user);
    await page.getByLabel('Password').fill(pass);
    await page.getByRole('button', { name: 'Sign in' }).click();
    await expect(page.getByRole('alert')).toHaveText('Wrong email or password');
  });
}
