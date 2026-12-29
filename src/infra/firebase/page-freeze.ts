/**
 * O Safari guarda a página anterior congelada, com o banco local aberto. Uma gravação parada no meio segura o banco,
 * e a próxima abertura do app espera por ela para sempre. Aqui o banco é solto no instante do congelamento.
 * Trocar de app ou fechar a aba não passa por aqui, só sair para outro endereço na mesma aba.
 *
 * Precisa ser chamada antes de o Firebase abrir o banco.
 */
export function releaseStorageOnFreeze(reload: () => void) {
  const databases = new Set<IDBDatabase>();
  const active = new Set<IDBTransaction>();

  const start = IDBDatabase.prototype.transaction;
  IDBDatabase.prototype.transaction = function (...args) {
    const transaction = start.apply(this, args);
    databases.add(this);
    active.add(transaction);
    for (const end of ['complete', 'abort']) transaction.addEventListener(end, () => active.delete(transaction));
    return transaction;
  };

  window.addEventListener('pagehide', (event) => {
    if (!event.persisted) return;
    for (const transaction of active) {
      try {
        transaction.abort();
      } catch {
        // Já estava terminando sozinha.
      }
    }
    for (const database of databases) database.close();
    databases.clear();
  });
  // Quem volta para a página congelada a encontra sem banco, por isso ela recomeça.
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) reload();
  });
}
