import { readFileSync } from 'node:fs';
import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing';
import { collection, deleteDoc, doc, getDoc, getDocs, query, serverTimestamp, setDoc, where } from 'firebase/firestore';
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
    await assertFails(setDoc(doc(as('ana'), 'users/ana/extra/abc'), { a: 1 }));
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

describe('treinos', () => {
  const item = { exerciseId: 'push-up', prescription: { sets: 3, min: 8, max: 12, target: 8, targetRpe: 8, restSeconds: 90 } };
  const workout = { id: 'treino-a', name: 'A', items: [item], updatedAt: '2026-12-29T12:00:00.000Z' };
  const path = 'users/ana/workouts/treino-a';

  it('a própria pessoa grava, lista e exclui', async () => {
    await assertSucceeds(setDoc(doc(as('ana'), path), workout));
    await assertSucceeds(getDocs(collection(as('ana'), 'users/ana/workouts')));
    await assertSucceeds(deleteDoc(doc(as('ana'), path)));
  });

  it('outra conta e visitante não leem, gravam nem excluem', async () => {
    await assertSucceeds(setDoc(doc(as('ana'), path), workout));
    for (const db of [as('bia'), visitor()]) {
      await assertFails(getDoc(doc(db, path)));
      await assertFails(getDocs(collection(db, 'users/ana/workouts')));
      await assertFails(setDoc(doc(db, path), workout));
      await assertFails(deleteDoc(doc(db, path)));
    }
  });

  it.each([
    ['sem itens', { ...workout, items: [] }],
    ['itens demais', { ...workout, items: Array(31).fill(item) }],
    ['nome longo', { ...workout, name: 'a'.repeat(81) }],
    ['id diferente do caminho', { ...workout, id: 'outro' }],
    ['campo a mais', { ...workout, extra: 1 }],
  ])('recusa %s', async (_, data) => {
    await assertFails(setDoc(doc(as('ana'), path), data));
  });
});

describe('exercícios próprios', () => {
  const exercise = {
    id: 'meu-ex', name: 'Meu', category: 'push', equipment: ['bar'],
    metric: { kind: 'reps', unilateral: false }, prerequisites: [], archived: false,
  };
  const path = 'users/ana/exercises/meu-ex';

  it('a própria pessoa cria, edita e arquiva, mas não troca a métrica nem exclui', async () => {
    const mine = doc(as('ana'), path);
    await assertSucceeds(setDoc(mine, exercise));
    await assertSucceeds(setDoc(mine, { ...exercise, name: 'Novo', archived: true }));
    await assertFails(setDoc(mine, { ...exercise, metric: { kind: 'hold', unilateral: false } }));
    await assertFails(deleteDoc(mine));
  });

  it('outra conta não lê nem grava', async () => {
    await assertSucceeds(setDoc(doc(as('ana'), path), exercise));
    await assertFails(getDoc(doc(as('bia'), path)));
    await assertFails(setDoc(doc(as('bia'), path), exercise));
  });

  it.each([
    ['categoria desconhecida', { ...exercise, category: 'cardio' }],
    ['métrica desconhecida', { ...exercise, metric: { kind: 'km', unilateral: false } }],
    ['pré-requisito', { ...exercise, prerequisites: [{ exerciseId: 'push-up', sets: 3, value: 8 }] }],
  ])('recusa %s', async (_, data) => {
    await assertFails(setDoc(doc(as('ana'), path), data));
  });
});

describe('sessões', () => {
  const session = {
    id: 'sessao-1', workoutId: 'treino-a', workoutName: 'A', startedAt: '2026-12-29T12:00:00.000Z', status: 'in_progress',
    items: [{ exerciseId: 'push-up' }],
  };
  const ended = { ...session, status: 'completed', endedAt: '2026-12-29T13:00:00.000Z' };
  const path = 'users/ana/sessions/sessao-1';

  it('a própria pessoa registra, consulta as abertas, conclui e apaga, mas não edita depois de concluir', async () => {
    const mine = doc(as('ana'), path);
    await assertSucceeds(setDoc(mine, session));
    await assertSucceeds(getDocs(query(collection(as('ana'), 'users/ana/sessions'), where('status', '==', 'in_progress'))));
    await assertFails(setDoc(mine, { ...session, startedAt: '2020-01-01T00:00:00.000Z' }));
    await assertSucceeds(setDoc(mine, ended));
    await assertFails(setDoc(mine, session));
    await assertFails(setDoc(mine, { ...ended, workoutName: 'B' }));
    await assertSucceeds(deleteDoc(mine));
  });

  it('outra conta e visitante não têm acesso', async () => {
    await assertSucceeds(setDoc(doc(as('ana'), path), session));
    for (const db of [as('bia'), visitor()]) {
      await assertFails(getDoc(doc(db, path)));
      await assertFails(setDoc(doc(db, path), ended));
      await assertFails(deleteDoc(doc(db, path)));
    }
  });

  it.each([
    ['aberta com término', { ...session, endedAt: ended.endedAt }],
    ['concluída sem término', { ...session, status: 'completed' }],
    ['situação desconhecida', { ...ended, status: 'outra' }],
    ['sem itens', { ...session, items: [] }],
  ])('recusa %s', async (_, data) => {
    await assertFails(setDoc(doc(as('ana'), path), data));
  });
});
