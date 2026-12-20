import { expect, test } from '@playwright/test';

const titles = [
  ['/', 'Home'],
  ['/search', 'Search'],
  ['/cart', 'Cart'],
  ['/login', 'Sign in'],
  ['/orders', 'Orders'],
  ['/help', 'Help'],
];
for (const [path, title] of titles) {
  test(`${path} has the title "${title}"`, async ({ page }) => {
    await page.goto(path);
    await expect(page).toHaveTitle(`${title} · Shard Store`);
  });
}
