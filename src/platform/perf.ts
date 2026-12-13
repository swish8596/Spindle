// Статистика кадров для ?bench и автокачества: кольцевой буфер длительностей без аллокаций после создания.

/** Кадр дольше этого (мс) считается просевшим */
export const DROPPED_FRAME_MS = 25;

export class FrameStats {
  private readonly buf: Float32Array;
  /** Отсортированная копия для перцентилей; лишние места заполнены Infinity */
  private readonly sorted: Float32Array;
  private next = 0;
  private count = 0;
  private sum = 0;
  private dropped = 0;
  private dirty = true;

  constructor(capacity: number) {
    this.buf = new Float32Array(capacity);
    this.sorted = new Float32Array(capacity);
  }

  /** Длительность кадра в мс; при заполненном буфере вытесняет самый старый кадр */
  push(dtMs: number): void {
    const cap = this.buf.length;
    if (this.count === cap) {
      const old = this.buf[this.next]!;
      this.sum -= old;
      if (old > DROPPED_FRAME_MS) this.dropped--;
    } else {
      this.count++;
    }
    this.buf[this.next] = dtMs;
    this.sum += dtMs;
    if (dtMs > DROPPED_FRAME_MS) this.dropped++;
    this.next = (this.next + 1) % cap;
    this.dirty = true;
  }

  get frames(): number {
    return this.count;
  }

  /** Медианный FPS */
  p50(): number {
    return this.fpsAt(0.5);
  }

  /** FPS, ниже которого только 5% кадров: по 95-му перцентилю длительности */
  p5Fps(): number {
    return this.fpsAt(0.95);
  }

  avgFps(): number {
    return this.count === 0 ? 0 : (1000 * this.count) / this.sum;
  }

  /** Доля кадров дольше DROPPED_FRAME_MS */
  droppedRatio(): number {
    return this.count === 0 ? 0 : this.dropped / this.count;
  }

  reset(): void {
    this.next = 0;
    this.count = 0;
    this.sum = 0;
    this.dropped = 0;
    this.dirty = true;
  }

  /** FPS по перцентилю q длительности кадра, метод ближайшего ранга */
  private fpsAt(q: number): number {
    if (this.count === 0) return 0;
    if (this.dirty) {
      this.sorted.set(this.buf);
      // незаполненные места уходят в конец сортировки
      this.sorted.fill(Infinity, this.count);
      this.sorted.sort();
      this.dirty = false;
    }
    const rank = Math.max(1, Math.ceil(q * this.count));
    return 1000 / this.sorted[rank - 1]!;
  }
}
