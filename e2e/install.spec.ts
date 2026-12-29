import { devices, expect, test } from '@playwright/test';

test.use({ userAgent: devices['iPhone 15'].userAgent });

test('orienta a instalação no iPhone uma única vez', async ({ page }) => {
  await page.goto('/');
  const guide = page.getByRole('complementary', { name: 'Instalar o app' });
  await expect(guide).toBeVisible();
  await guide.getByRole('button', { name: 'Entendi' }).click();
  await expect(guide).toBeHidden();
  await page.reload();
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(guide).toBeHidden();
});
