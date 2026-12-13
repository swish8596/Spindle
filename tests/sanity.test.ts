import { describe, expect, it } from 'vitest';

// Проверка, что vitest запускается
describe('sanity', () => {
  it('работает', () => {
    expect(1 + 1).toBe(2);
  });
});
