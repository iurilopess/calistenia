import { expect, type Page } from '@playwright/test';

export const password = 'senha-de-teste';
export const newEmail = () => `${crypto.randomUUID()}@example.com`;

export async function signUp(page: Page, email: string, name = 'Ana') {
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

export async function signIn(page: Page, email: string, secret = password) {
  await page.goto('/conta');
  await page.getByLabel('E-mail').fill(email);
  await page.getByLabel('Senha').fill(secret);
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
}
