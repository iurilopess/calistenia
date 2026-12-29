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

test('mostra as ilustrações sem internet e deixa parar a animação', async ({ page, context }) => {
  await page.goto('/');
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.reload();
  await context.setOffline(true);
  // Nunca abertas antes: precisam vir do pacote offline.
  for (const [id, name] of [['push-up', 'Demonstração: Flexão'], ['pistol-squat', 'Demonstração: Agachamento pistol'], ['handstand', 'Desenho: Parada de mãos livre']] as const) {
    await page.goto(`/exercicio/${id}`);
    const image = page.getByRole('img', { name, exact: true });
    await expect.poll(() => image.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
  }

  await page.goto('/exercicio/push-up');
  const position = () => page.getByRole('img').evaluate((img) => getComputedStyle(img).objectPosition);
  const start = await position();
  await expect.poll(position).not.toBe(start);
  await page.getByRole('button', { name: 'Parar animação' }).click();
  const stopped = await position();
  await page.waitForTimeout(400);
  expect(await position()).toBe(stopped);
});

test('quem pede menos movimento encontra a animação parada', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/exercicio/push-up');
  await expect(page.getByRole('button', { name: 'Animar' })).toBeVisible();
});

test('leva aos créditos e avisa quando não há ilustração exata', async ({ page }) => {
  await page.goto('/exercicio/ring-push-up');
  await expect(page.getByText('Ainda sem ilustração')).toBeVisible();
  await page.goto('/');
  await page.getByRole('link', { name: 'Créditos das ilustrações' }).click();
  await expect(page.getByRole('heading', { level: 2 })).toHaveCount(3);
});
