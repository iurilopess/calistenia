import { expect, test } from '@playwright/test';
import { newEmail, signIn, signUp } from './session.ts';

test('treina offline, retoma depois de fechar e conclui', async ({ page, context, browser }) => {
  const email = newEmail();
  await signUp(page, email);
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.goto('/treinos');
  await page.getByRole('link', { name: 'Montar treino' }).click();
  await page.getByRole('button', { name: 'Adicionar exercício' }).click();
  await page.getByRole('button', { name: /^Remada invertida Rep/ }).click();
  await page.getByRole('button', { name: 'Concluir' }).click();
  await expect(page.getByText('Tudo salvo na sua conta.')).toBeVisible();

  await context.setOffline(true);
  await page.getByRole('button', { name: 'Iniciar treino' }).click();
  await expect(page.getByText(/Série 1 de 3/)).toBeVisible();
  await page.getByRole('button', { name: 'Concluir série' }).click();
  await expect(page.getByRole('timer')).toHaveText(/^1:(30|2\d)$/);
  await expect(page.getByText('Salvo neste aparelho.')).toBeVisible();

  await page.reload();
  await expect(page.getByText(/Série 2 de 3/)).toBeVisible();
  await expect(page.getByRole('timer')).toBeVisible();
  await page.getByRole('button', { name: 'Pular' }).click();

  await context.setOffline(false);
  await page.reload();
  await expect(page.getByText('Tudo salvo na sua conta.')).toBeVisible();

  const other = await (await browser.newContext()).newPage();
  await signIn(other, email);
  await other.getByRole('link', { name: 'Treinos' }).click();
  await other.getByRole('link', { name: /Treino em andamento/ }).click();
  await expect(other.getByText(/Série 2 de 3/)).toBeVisible();
  await other.getByRole('button', { name: 'Concluir série' }).click();
  await other.getByRole('button', { name: 'Concluir série' }).click();
  await other.getByRole('button', { name: 'Concluir treino' }).click();
  await expect(other.getByRole('heading', { level: 1 })).toHaveText('Treino concluído');
  await expect(other.getByText('Tudo salvo na sua conta.')).toBeVisible();

  await page.goto('/treinos');
  await expect(page.locator('.blocks').getByRole('link', { name: /^Treino A/ })).toBeVisible();
  await expect(page.getByText('Treino em andamento')).toHaveCount(0);
});
