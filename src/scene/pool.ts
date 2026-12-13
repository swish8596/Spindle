// Кольцевой пул индексов фиксированного размера: слоты выдаются по кругу,
// поэтому следующий слот всегда тот, что выдан раньше всех остальных.
// Если пул полон, acquire отдаёт самый старый слот, и его содержимое перезаписывается.

export interface IndexPool {
  readonly size: number;
  /** Следующий выдаваемый слот */
  next: number;
}

export function createPool(size: number): IndexPool {
  return { size, next: 0 };
}

/** Самый старый слот; пул не растёт */
export function acquire(pool: IndexPool): number {
  const i = pool.next;
  pool.next = (i + 1) % pool.size;
  return i;
}
