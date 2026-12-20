import { expect, test } from '@playwright/test';

test('health answers ok', async ({ request }) => {
  const res = await request.get('/health');
  expect(await res.text()).toBe('ok');
});

test('the products API lists 24 products', async ({ request }) => {
  const res = await request.get('/api/products');
  expect(await res.json()).toHaveLength(24);
});
