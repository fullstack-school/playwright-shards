import { expect, type Page, test } from '@playwright/test';

async function addAndCheckout(page: Page, id: number) {
  await page.goto(`/product/${id}`);
  await expect(page.locator('#name')).toHaveText(`Product ${id}`);
  await page.getByRole('button', { name: 'Add to cart' }).click();
  await page.goto('/checkout');
}

for (let id = 1; id <= 10; id++) {
  test(`paying for product ${id} places an order`, async ({ page }) => {
    await addAndCheckout(page, id);
    await page.getByLabel('Email').fill('ada@example.com');
    await page.getByLabel('Card number').fill('4242424242424242');
    await page.getByRole('button', { name: 'Pay' }).click();
    await expect(page.getByRole('status')).toHaveText(/^Order \d+ placed$/);
    await expect(page.locator('#count')).toHaveText('0');
  });
}

for (const card of ['5555555555554444', '4242', 'abcd']) {
  test(`card ${card} is declined`, async ({ page }) => {
    await addAndCheckout(page, 3);
    await page.getByLabel('Email').fill('ada@example.com');
    await page.getByLabel('Card number').fill(card);
    await page.getByRole('button', { name: 'Pay' }).click();
    await expect(page.getByRole('status')).toHaveText('Card declined');
  });
}

test('an empty cart cannot pay', async ({ page }) => {
  await page.goto('/checkout');
  await page.getByLabel('Email').fill('ada@example.com');
  await page.getByLabel('Card number').fill('4242424242424242');
  await page.getByRole('button', { name: 'Pay' }).click();
  await expect(page.getByRole('status')).toHaveText('Your cart is empty');
});
