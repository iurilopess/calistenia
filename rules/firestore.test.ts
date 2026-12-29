import { readFileSync } from 'node:fs';
import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing';
import { collection, deleteDoc, doc, getDoc, getDocs, serverTimestamp, setDoc } from 'firebase/firestore';
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest';

let env: RulesTestEnvironment;
const profile = { displayName: 'Ana', equipment: ['bar'], defaultRestSeconds: 90 };
const record = (data: object = profile) => ({ profile: data, updatedAt: serverTimestamp() });
const as = (uid: string) => env.authenticatedContext(uid).firestore();
const visitor = () => env.unauthenticatedContext().firestore();

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-calistenia',
    firestore: { rules: readFileSync('firestore.rules', 'utf8'), host: '127.0.0.1', port: 8080 },
  });
});
beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled((context) => setDoc(doc(context.firestore(), 'users/ana'), record()));
});
afterAll(() => env.cleanup());

describe('perfil', () => {
  it('a própria pessoa lê, cria e altera', async () => {
    await assertSucceeds(getDoc(doc(as('ana'), 'users/ana')));
    await assertSucceeds(setDoc(doc(as('ana'), 'users/ana'), record({ ...profile, displayName: 'Aninha' })));
    await assertSucceeds(setDoc(doc(as('bia'), 'users/bia'), record()));
  });

  it('outra conta não lê nem altera', async () => {
    await assertFails(getDoc(doc(as('bia'), 'users/ana')));
    await assertFails(setDoc(doc(as('bia'), 'users/ana'), record()));
  });

  it('visitante não lê nem grava', async () => {
    await assertFails(getDoc(doc(visitor(), 'users/ana')));
    await assertFails(setDoc(doc(visitor(), 'users/novo'), record()));
  });

  it('ninguém lista contas, apaga perfis ou usa outros caminhos', async () => {
    await assertFails(getDocs(collection(as('ana'), 'users')));
    await assertFails(deleteDoc(doc(as('ana'), 'users/ana')));
    await assertFails(setDoc(doc(as('ana'), 'users/ana/extra/x'), { a: 1 }));
    await assertFails(setDoc(doc(as('ana'), 'outros/x'), { a: 1 }));
  });

  it.each([
    ['nome vazio', { ...profile, displayName: '' }],
    ['nome longo', { ...profile, displayName: 'a'.repeat(41) }],
    ['equipamento desconhecido', { ...profile, equipment: ['bar', 'anilha'] }],
    ['sem equipamento', { ...profile, equipment: [] }],
    ['descanso fora do limite', { ...profile, defaultRestSeconds: 601 }],
    ['descanso quebrado', { ...profile, defaultRestSeconds: 1.5 }],
    ['campo a mais', { ...profile, admin: true }],
    ['campo a menos', { displayName: 'Ana', equipment: ['bar'] }],
  ])('recusa %s', async (_, data) => {
    await assertFails(setDoc(doc(as('ana'), 'users/ana'), record(data)));
  });

  it('recusa data escolhida pelo aparelho e campo extra no documento', async () => {
    await assertFails(setDoc(doc(as('ana'), 'users/ana'), { profile, updatedAt: new Date(0) }));
    await assertFails(setDoc(doc(as('ana'), 'users/ana'), { ...record(), plano: 'pro' }));
  });
});
