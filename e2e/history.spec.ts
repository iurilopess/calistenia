import { expect, test } from '@playwright/test';
import { newEmail, signIn, signUp } from './session.ts';

test('conclui offline, aceita a sugestão e encontra tudo em outro aparelho', async ({ page, context, browser }) => {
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
  for (let set = 1; set <= 3; set++) await page.getByRole('button', { name: 'Concluir série' }).click();
  await page.getByRole('button', { name: 'Concluir treino' }).click();
  await expect(page.getByText('Suba para 9 repetições')).toBeVisible();
  await page.getByRole('button', { name: 'Aceitar' }).click();
  await expect(page.getByText('Próxima meta: 9 repetições')).toBeVisible();

  // Reabre sem internet: o histórico e a nova meta vêm do aparelho.
  await expect(page.getByText('Salvo neste aparelho.')).toBeVisible();
  await page.goto('/historico');
  await page.getByRole('link', { name: /^Treino A/ }).click();
  await expect(page.getByText('Próxima meta: 9 repetições')).toBeVisible();

  await context.setOffline(false);
  await page.reload();
  await expect(page.getByText('Tudo salvo na sua conta.')).toBeVisible();

  const other = await (await browser.newContext()).newPage();
  await signIn(other, email);
  await other.getByRole('link', { name: 'Histórico' }).click();
  await other.getByRole('link', { name: /^Treino A/ }).click();
  await expect(other.getByText('Próxima meta: 9 repetições')).toBeVisible();
  await other.getByRole('button', { name: 'Apagar do histórico' }).click();
  await other.getByRole('button', { name: 'Apagar de vez' }).click();
  await expect(other.getByText('Os treinos que você terminar aparecem aqui.')).toBeVisible();

  await page.goto('/historico');
  await expect(page.getByText('Os treinos que você terminar aparecem aqui.')).toBeVisible();
});
