import { expect, test } from '@playwright/test';

const tags = ['kitchen', 'garden', 'office', 'travel'];

for (const tag of tags) {
  test(`searching "${tag}" finds 6 products`, async ({ page }) => {
    await page.goto('/search');
    await page.getByLabel('Search').fill(tag);
    await page.getByRole('button', { name: 'Search' }).click();
    await expect(page.locator('#summary')).toHaveText('6 results');
  });
}

for (let id = 1; id <= 12; id++) {
  test(`searching "Product ${id}" lists it`, async ({ page }) => {
    await page.goto('/search');
    await page.getByLabel('Search').fill(`Product ${id}`);
    await page.getByRole('button', { name: 'Search' }).click();
    await expect(page.locator('#results')).toContainText(`Product ${id}`);
  });
}

for (const q of ['zzz', 'nothing', 'xyz', 'qqq']) {
  test(`searching "${q}" finds nothing`, async ({ page }) => {
    await page.goto('/search');
    await page.getByLabel('Search').fill(q);
    await page.getByRole('button', { name: 'Search' }).click();
    await expect(page.locator('#summary')).toHaveText('0 results');
  });
}
