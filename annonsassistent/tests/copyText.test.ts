import { expect, test } from 'vitest';
import { copyText } from '../client/copyText.ts';

const recorder = (result: boolean) => {
  const calls: string[] = [];
  return { calls, execCopy: (t: string) => (calls.push(t), result) };
};

test('utan Clipboard API (HTTP) används reserven', async () => {
  const r = recorder(true);
  expect(await copyText('hej', { execCopy: r.execCopy })).toBe(true);
  expect(r.calls).toEqual(['hej']);
});

test('om Clipboard API avvisar används reserven', async () => {
  const r = recorder(true);
  const clipboard = { writeText: () => Promise.reject(new Error('nekad')) };
  expect(await copyText('hej', { clipboard, execCopy: r.execCopy })).toBe(true);
  expect(r.calls).toEqual(['hej']);
});

test('om Clipboard API lyckas används inte reserven', async () => {
  const r = recorder(true);
  const written: string[] = [];
  const clipboard = { writeText: async (t: string) => void written.push(t) };
  expect(await copyText('hej', { clipboard, execCopy: r.execCopy })).toBe(true);
  expect(written).toEqual(['hej']);
  expect(r.calls).toEqual([]);
});

test('om båda misslyckas blir resultatet false', async () => {
  const r = recorder(false);
  const clipboard = { writeText: () => Promise.reject(new Error('nekad')) };
  expect(await copyText('hej', { clipboard, execCopy: r.execCopy })).toBe(false);
});
