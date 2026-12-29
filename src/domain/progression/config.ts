/** Limites que são escolhas de produto, não regras da ciência do treino. */
export const progression = {
  /** Mais dias que isso sem o exercício e a pessoa retoma a última meta. */
  staleDays: 21,
  /** Isometria sobe devagar até esta meta, em segundos, e mais rápido a partir dela. */
  hold: { threshold: 20, below: 2, from: 5 },
  reps: 1,
} as const;
