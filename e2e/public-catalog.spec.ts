import { expect, test } from '@playwright/test';

test('public visitor can open the catalog without signing in', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: /tìm giao diện phù hợp/i })).toBeVisible();
  await page.getByRole('link', { name: 'Khám phá giao diện' }).click();
  await expect(page).toHaveURL(/\/kho-giao-dien$/);
  await expect(page.getByRole('heading', { name: 'Kho giao diện' })).toBeVisible();
});
