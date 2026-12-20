import { expect, test } from '@playwright/test';

test('help names the discount code', async ({ page }) => {
  await page.goto('/help');
  await expect(page.getByText('SAVE10')).toBeVisible();
});

test('about says what the store is', async ({ page }) => {
  await page.goto('/about');
  await expect(page.getByText('playwright-shards')).toBeVisible();
});

test('an unknown page answers 404', async ({ page }) => {
  const res = await page.goto('/nope');
  expect(res?.status()).toBe(404);
});

test('the footer links to help', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Help' }).click();
  await expect(page.getByRole('heading', { name: 'Help' })).toBeVisible();
});
