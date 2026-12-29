import { expect, test, type Page } from '@playwright/test';

const password = 'senha-de-teste';
const newEmail = () => `${crypto.randomUUID()}@example.com`;

async function signUp(page: Page, email: string, name = 'Ana') {
  await page.goto('/conta');
  await page.getByRole('button', { name: 'Criar conta' }).click();
  await page.getByLabel('E-mail').fill(email);
  await page.getByLabel('Senha').fill(password);
  await page.getByRole('button', { name: 'Criar conta' }).click();
  await page.getByLabel('Como quer ser chamado').fill(name);
  await page.getByLabel('Argolas').check();
  await page.getByRole('button', { name: 'Salvar perfil' }).click();
  await expect(page.getByText('Tudo salvo na sua conta.')).toBeVisible();
}

async function signIn(page: Page, email: string, secret = password) {
  await page.goto('/conta');
  await page.getByLabel('E-mail').fill(email);
  await page.getByLabel('Senha').fill(secret);
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
}

test('cria conta e encontra o perfil em outro aparelho', async ({ page, browser }) => {
  const email = newEmail();
  await signUp(page, email);
  await page.getByRole('link', { name: 'Exercícios' }).click();
  await expect(page.getByRole('link', { name: 'Ana' })).toBeVisible();

  const other = await (await browser.newContext()).newPage();
  await signIn(other, email);
  await expect(other.getByRole('heading', { name: 'Ana' })).toBeVisible();
  await expect(other.getByText('Argolas')).toBeVisible();
});

test('recusa senha errada e e-mail repetido', async ({ page, browser }) => {
  const email = newEmail();
  await signUp(page, email);
  const other = await (await browser.newContext()).newPage();
  await signIn(other, email, 'outra-senha');
  await expect(other.getByRole('alert')).toHaveText('E-mail ou senha incorretos.');
  await other.getByRole('button', { name: 'Criar conta' }).click();
  await other.getByLabel('Senha').fill(password);
  await other.getByRole('button', { name: 'Criar conta' }).click();
  await expect(other.getByRole('alert')).toContainText('Já existe uma conta');
});

test('redefinição de senha não revela se o e-mail tem conta', async ({ page }) => {
  await page.goto('/conta');
  await page.getByRole('button', { name: 'Esqueci a senha' }).click();
  await page.getByLabel('E-mail').fill(newEmail());
  await page.getByRole('button', { name: 'Enviar link' }).click();
  await expect(page.getByRole('status')).toContainText('Se houver uma conta');
});

test('edita offline, reabre sem conexão e sincroniza ao voltar', async ({ page, context, browser }) => {
  const email = newEmail();
  await signUp(page, email);
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Ana' })).toBeVisible();

  await context.setOffline(true);
  await page.getByRole('button', { name: 'Editar perfil' }).click();
  await page.getByLabel('Como quer ser chamado').fill('Ana Offline');
  await page.getByRole('button', { name: 'Salvar perfil' }).click();
  await expect(page.getByText('Salvo neste aparelho.')).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Ana Offline' })).toBeVisible();

  await page.getByRole('button', { name: 'Sair da conta' }).click();
  await expect(page.getByText('elas serão perdidas')).toBeVisible();
  await page.getByRole('button', { name: 'Continuar na conta' }).click();

  await context.setOffline(false);
  await page.reload();
  await expect(page.getByText('Tudo salvo na sua conta.')).toBeVisible();
  const other = await (await browser.newContext()).newPage();
  await signIn(other, email);
  await expect(other.getByRole('heading', { name: 'Ana Offline' })).toBeVisible();
});

test('sair apaga a cópia local', async ({ page }) => {
  await signUp(page, newEmail(), 'Nome Secreto');
  await page.getByRole('button', { name: 'Sair da conta' }).click();
  await expect(page.getByRole('heading', { name: 'Entrar' })).toBeVisible();
  const leftovers = await page.evaluate(async () => {
    const found: string[] = [];
    for (const { name } of await indexedDB.databases()) {
      if (!name) continue;
      const db = await new Promise<IDBDatabase>((resolve, reject) => {
        const request = indexedDB.open(name);
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
      for (const store of db.objectStoreNames) {
        const rows = await new Promise<unknown[]>((resolve) => {
          const request = db.transaction(store).objectStore(store).getAll();
          request.onsuccess = () => resolve(request.result);
        });
        if (JSON.stringify(rows).includes('Nome Secreto')) found.push(`${name}/${store}`);
      }
      db.close();
    }
    return found;
  });
  expect(leftovers).toEqual([]);
});
