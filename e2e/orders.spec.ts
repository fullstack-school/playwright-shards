import { expect, test } from '@playwright/test';

for (let n = 1; n <= 6; n++) {
  test(`order with product ${n} shows in the order list`, async ({ page }) => {
    await page.goto(`/product/${n}`);
    await expect(page.locator('#name')).toHaveText(`Product ${n}`);
    await page.getByRole('button', { name: 'Add to cart' }).click();
    await page.goto('/checkout');
    await page.getByLabel('Email').fill('ada@example.com');
    await page.getByLabel('Card number').fill('4242424242424242');
    await page.getByRole('button', { name: 'Pay' }).click();
    const placed = await page.getByRole('status').filter({ hasText: 'placed' }).textContent();
    const id = placed?.match(/Order (\d+)/)?.[1];
    await page.goto('/orders');
    await expect(page.locator('#list')).toContainText(`Order ${id}: 1 items`);
  });
}

test('the order list loads', async ({ page }) => {
  await page.goto('/orders');
  await expect(page.getByRole('heading', { name: 'Orders' })).toBeVisible();
});

test('the order list links home', async ({ page }) => {
  await page.goto('/orders');
  await page.getByRole('link', { name: 'Home' }).click();
  await expect(page.getByRole('heading', { name: 'Products' })).toBeVisible();
});
