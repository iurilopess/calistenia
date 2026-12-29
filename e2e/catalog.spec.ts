import { expect, test } from '@playwright/test';

test('filtra, abre um exercício e volta sem perder o filtro', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Puxar' }).click();
  await page.getByRole('button', { name: 'Barras' }).click();
  await expect(page.getByRole('heading', { level: 2 })).toHaveText(['Puxar']);

  await page.getByRole('link', { name: /^Barra pronada/ }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Barra pronada');
  await expect(page.getByRole('link', { name: /Barra supinada/ })).toContainText('3 séries de 6 repetições');

  await page.getByRole('link', { name: /Barra supinada/ }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Barra supinada');
  await page.getByRole('button', { name: 'Voltar' }).click();
  await page.getByRole('button', { name: 'Voltar' }).click();
  await expect(page.getByRole('button', { name: 'Puxar' })).toHaveAttribute('aria-pressed', 'true');
});

test('busca sem acento e limpa os filtros', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('searchbox').fill('flexao diam');
  await expect(page.getByRole('status')).toHaveText('1 exercício');
  await page.getByRole('searchbox').fill('xyz');
  await expect(page.getByText('Nenhum exercício combina')).toBeVisible();
  await page.getByRole('button', { name: 'Limpar filtros' }).click();
  await expect(page.getByRole('searchbox')).toHaveValue('');
});

test('exercício inexistente leva de volta ao catálogo', async ({ page }) => {
  await page.goto('/exercicio/nao-existe');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Exercício não encontrado');
  await page.getByRole('link', { name: 'Ver todos' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Exercícios');
});

test('abre sem internet depois da primeira visita', async ({ page, context }) => {
  await page.goto('/');
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.reload();
  await context.setOffline(true);
  await page.goto('/exercicio/pistol-squat');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Agachamento pistol');
  await page.reload();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Agachamento pistol');
});

test('não rola para o lado em tela estreita', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  for (const path of ['/', '/exercicio/advanced-tuck-front-lever']) {
    await page.goto(path);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  }
});
