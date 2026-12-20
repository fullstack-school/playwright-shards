import { expect, test } from '@playwright/test';

const links = [
  ['Search', 'Search'],
  ['Sign in', 'Sign in'],
  ['Orders', 'Orders'],
  ['About', 'About'],
  ['Help', 'Help'],
  ['Home', 'Products'],
];
for (const [link, heading] of links) {
  test(`the ${link} link opens ${heading}`, async ({ page }) => {
    await page.goto('/cart');
    await page.getByRole('link', { name: link, exact: true }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(heading);
  });
}
