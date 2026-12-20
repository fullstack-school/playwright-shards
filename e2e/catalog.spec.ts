// The biggest file on purpose: data-driven tests over every product, the way a generated suite grows.
import { expect, test } from '@playwright/test';

for (let id = 1; id <= 24; id++) {
  test(`product ${id} page shows its name and price`, async ({ page }) => {
    await page.goto(`/product/${id}`);
    await expect(page.locator('#name')).toHaveText(`Product ${id}`);
    await expect(page.locator('#price')).toHaveText(/^\$\d+\.\d{2}$/);
  });
}

for (const sort of ['price', 'name']) {
  for (let n = 1; n <= 8; n++) {
    test(`sorted by ${sort}, item ${n} links to a product page`, async ({ page }) => {
      await page.goto('/');
      await page.locator('#sort').selectOption(sort);
      await expect(page.locator('#list')).toHaveAttribute('aria-busy', 'false');
      const link = page.locator('#list li a').nth(n - 1);
      const name = await link.textContent();
      await link.click();
      await expect(page.locator('#name')).toHaveText(name ?? '');
    });
  }
}
