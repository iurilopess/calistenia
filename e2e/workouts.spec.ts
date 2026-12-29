import { expect, test } from '@playwright/test';
import { newEmail, signIn, signUp } from './session.ts';

test('cria exercício, monta treino offline e abre em outro aparelho', async ({ page, context, browser }) => {
  const email = newEmail();
  await signUp(page, email);

  await page.getByRole('link', { name: 'Exercícios' }).click();
  await page.getByRole('link', { name: 'Criar exercício' }).click();
  await page.getByLabel('Nome').fill('Prancha na argola');
  await page.getByLabel('Argolas').check();
  await page.getByLabel('Tempo').check();
  await page.getByRole('button', { name: 'Salvar exercício' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Prancha na argola');
  await expect(page.getByText('Tudo salvo na sua conta.')).toBeVisible();

  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.goto('/treinos');
  await expect(page.getByText('Você ainda não tem treinos.')).toBeVisible();
  await context.setOffline(true);
  await page.getByRole('link', { name: 'Montar treino' }).click();
  await page.getByRole('button', { name: 'Adicionar exercício' }).click();
  await expect(page.getByRole('button', { name: 'Argolas', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: /^Prancha na argola/ }).click();
  await page.getByRole('searchbox').fill('remada');
  await page.locator('.rows button:enabled').first().click();
  await page.getByRole('button', { name: 'Concluir' }).click();
  await page.getByText('Prancha na argola').click();
  await page.getByRole('button', { name: 'Aumentar séries' }).first().click();
  await expect(page.getByText(/^4 séries de 20 a 40 segundos/)).toBeVisible();
  await page.getByRole('button', { name: 'Descer' }).first().click();
  await expect(page.locator('.items strong').last()).toHaveText('Prancha na argola');
  await page.getByLabel('Nome do treino').fill('Argolas de terça');
  await expect(page.getByText('Salvo neste aparelho.')).toBeVisible();

  await page.reload();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Argolas de terça');
  await expect(page.getByText(/^4 séries de 20 a 40 segundos/)).toBeVisible();

  await context.setOffline(false);
  await page.reload();
  await expect(page.getByText('Tudo salvo na sua conta.')).toBeVisible();

  const other = await (await browser.newContext()).newPage();
  await signIn(other, email);
  await other.getByRole('link', { name: 'Treinos' }).click();
  await other.getByRole('link', { name: /Argolas de terça/ }).click();
  await expect(other.locator('.items strong').last()).toHaveText('Prancha na argola');
  await other.getByRole('button', { name: 'Excluir treino' }).click();
  await other.getByRole('button', { name: 'Excluir de vez' }).click();
  await expect(page.getByText('Treino não encontrado')).toBeVisible();
});

test('exercício arquivado sai da lista e continua no treino', async ({ page }) => {
  await signUp(page, newEmail());
  await page.goto('/exercicio/novo');
  await page.getByLabel('Nome').fill('Meu exercício');
  await page.getByLabel('Argolas').check();
  await page.getByRole('button', { name: 'Salvar exercício' }).click();
  await expect(page.getByText('Tudo salvo na sua conta.')).toBeVisible();
  await page.goto('/treinos');
  await page.getByRole('link', { name: 'Montar treino' }).click();
  await page.getByRole('button', { name: 'Adicionar exercício' }).click();
  await page.getByRole('button', { name: /^Meu exercício/ }).click();
  await page.getByRole('button', { name: 'Concluir' }).click();
  await expect(page.getByText('Tudo salvo na sua conta.')).toBeVisible();
  await page.goto('/');
  await page.getByRole('link', { name: /^Meu exercício/ }).click();
  await page.getByRole('button', { name: 'Arquivar' }).click();
  await expect(page.getByRole('button', { name: 'Restaurar' })).toBeVisible();
  await expect(page.getByText('Tudo salvo na sua conta.')).toBeVisible();
  await page.goto('/treinos');
  await expect(page.getByRole('link', { name: /Meu exercício/ })).toBeVisible();
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Arquivados' })).toBeVisible();
});

test('sem conta, pede para entrar', async ({ page }) => {
  await page.goto('/treinos');
  await expect(page.getByRole('link', { name: 'Entrar ou criar conta' })).toBeVisible();
});
