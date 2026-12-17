import { describe, expect, test } from 'vitest';
import { SITES } from '../shared/types.ts';
import { markSold, newItem, parsePrice, setStatus } from '../shared/domain.ts';

const base = () =>
  newItem({ id: 'a', createdAt: '2026-12-16T10:00:00.000Z', price: 100, notes: '', images: ['1.jpg'] });

describe('parsePrice', () => {
  test('godtar hela kronor, även med mellanslag', () => {
    expect(parsePrice('1200')).toBe(1200);
    expect(parsePrice(' 1 200 ')).toBe(1200);
    expect(parsePrice('0')).toBe(0);
  });

  test('avvisar tomt, negativt, decimaler och text', () => {
    for (const bad of ['', '   ', '-5', '12.5', '12,5', 'abc'])
      expect(() => parsePrice(bad), bad).toThrow('Ange priset i hela kronor');
  });
});

test('newItem har tomma texter och ej_upplagd överallt', () => {
  const it = base();
  for (const s of SITES) {
    expect(it.status[s]).toBe('ej_upplagd');
    expect(it.texts[s]).toEqual({ title: '', description: '' });
  }
  expect(it.soldOn).toBeNull();
});

test('markSold returnerar övriga upplagda sajter', () => {
  let it = base();
  it = setStatus(it, 'tradera', 'upplagd');
  it = setStatus(it, 'blocket', 'upplagd');
  const r = markSold(it, 'tradera');
  expect(r.item.soldOn).toBe('tradera');
  expect(r.item.status.tradera).toBe('sald');
  expect(r.removeFrom).toEqual(['blocket']);
});

test('setStatus på såld artikel kastar', () => {
  const sold = markSold(base(), 'vinted').item;
  expect(() => setStatus(sold, 'tradera', 'upplagd')).toThrow();
});

test('funktionerna muterar inte indata', () => {
  const it = base();
  const before = JSON.stringify(it);
  setStatus(it, 'vinted', 'upplagd');
  markSold(it, 'vinted');
  expect(JSON.stringify(it)).toBe(before);
});

test('efter försäljning kan andra sajter markeras som borttagna (ej_upplagd)', () => {
  let it = setStatus(base(), 'blocket', 'upplagd');
  it = markSold(it, 'tradera').item;
  const removed = setStatus(it, 'blocket', 'ej_upplagd');
  expect(removed.status.blocket).toBe('ej_upplagd');
  expect(removed.status.tradera).toBe('sald');
});

test('efter försäljning kan den sålda sajtens status inte ändras', () => {
  const sold = markSold(base(), 'tradera').item;
  expect(() => setStatus(sold, 'tradera', 'ej_upplagd')).toThrow();
});

test('markSold på redan såld artikel kastar', () => {
  const sold = markSold(base(), 'tradera').item;
  expect(() => markSold(sold, 'vinted')).toThrow('redan såld');
});
