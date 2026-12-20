import { expect, test } from '@playwright/test';

const tags = ['kitchen', 'garden', 'office', 'travel'];

for (let id = 1; id <= 8; id++) {
  test(`product ${id} shows its tag`, async ({ page }) => {
    await page.goto(`/product/${id}`);
    await expect(page.locator('#tag')).toHaveText(tags[(id - 1) % 4]);
  });
}

for (const id of [0, 25, 99, 1000]) {
  test(`product ${id} does not exist`, async ({ page }) => {
    await page.goto(`/product/${id}`);
    await expect(page.locator('#name')).toHaveText('Not found');
    await expect(page.getByRole('button', { name: 'Add to cart' })).toBeHidden();
  });
}
