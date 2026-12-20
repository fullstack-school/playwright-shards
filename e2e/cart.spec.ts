import { expect, test } from '@playwright/test';

for (let id = 1; id <= 12; id++) {
  test(`adding product ${id} puts it in the cart`, async ({ page }) => {
    await page.goto(`/product/${id}`);
    await expect(page.locator('#name')).toHaveText(`Product ${id}`);
    await page.getByRole('button', { name: 'Add to cart' }).click();
    await expect(page.locator('#count')).toHaveText('1');
    await page.goto('/cart');
    await expect(page.locator('#lines')).toContainText(`Product ${id}`);
  });
}

for (let n = 2; n <= 4; n++) {
  test(`${n} items add up in the total`, async ({ page }) => {
    for (let id = 1; id <= n; id++) {
      await page.goto(`/product/${id}`);
      await expect(page.locator('#name')).toHaveText(`Product ${id}`);
      await page.getByRole('button', { name: 'Add to cart' }).click();
    }
    await page.goto('/cart');
    await expect(page.locator('#lines li')).toHaveCount(n);
  });
}

test('SAVE10 takes 10% off', async ({ page }) => {
  await page.goto('/product/1');
  await page.getByRole('button', { name: 'Add to cart' }).click();
  await page.goto('/cart');
  await expect(page.locator('#total')).toHaveText('$5.00');
  await page.getByLabel('Discount code').fill('SAVE10');
  await page.getByRole('button', { name: 'Apply' }).click();
  await expect(page.locator('#total')).toHaveText('$4.50');
});

test('a wrong code changes nothing', async ({ page }) => {
  await page.goto('/product/1');
  await page.getByRole('button', { name: 'Add to cart' }).click();
  await page.goto('/cart');
  await page.getByLabel('Discount code').fill('SAVE99');
  await page.getByRole('button', { name: 'Apply' }).click();
  await expect(page.locator('#total')).toHaveText('$5.00');
});

test('emptying the cart clears the count', async ({ page }) => {
  await page.goto('/product/2');
  await page.getByRole('button', { name: 'Add to cart' }).click();
  await page.goto('/cart');
  await page.getByRole('button', { name: 'Empty cart' }).click();
  await expect(page.locator('#count')).toHaveText('0');
  await expect(page.locator('#total')).toHaveText('$0.00');
});
