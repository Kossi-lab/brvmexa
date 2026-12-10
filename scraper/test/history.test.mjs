import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dropCopiedSessions } from '../src/history.mjs';

test('un jour férié recopié (même cours, même volume) est retiré', () => {
  const rows = [
    { d: '2024-12-24', c: 2400, v: 16810 },
    { d: '2024-12-25', c: 2400, v: 16810 },
    { d: '2024-12-26', c: 2390, v: 19750 },
  ];
  assert.deepEqual(dropCopiedSessions(rows).map((p) => p.d), ['2024-12-24', '2024-12-26']);
});

test('une séance sans échange (volume nul) est gardée', () => {
  const rows = [{ d: '2026-11-24', c: 1495, v: 0 }, { d: '2026-11-25', c: 1495, v: 0 }];
  assert.equal(dropCopiedSessions(rows).length, 2);
});

test('même cours mais volume différent : vraie séance, gardée', () => {
  const rows = [{ d: '2026-11-24', c: 3750, v: 100 }, { d: '2026-11-25', c: 3750, v: 120 }];
  assert.equal(dropCopiedSessions(rows).length, 2);
});

test('point du jour : plus haut / plus bas observés pendant la séance', async () => {
  const { dayPoint } = await import('../src/history.mjs');
  let p = dayPoint(null, '2026-12-10', { o: 3995, c: 3990, v: 10 });
  assert.deepEqual([p.h, p.l], [3995, 3990]);
  p = dayPoint(p, '2026-12-10', { o: 3995, c: 4020, v: 20 });
  p = dayPoint(p, '2026-12-10', { o: 3995, c: 3900, v: 30 });
  assert.deepEqual(p, { d: '2026-12-10', o: 3995, c: 3900, v: 30, h: 4020, l: 3900 });
  assert.equal(dayPoint(p, '2026-12-11', { o: 3900, c: 3910, v: 1 }).h, 3910);
  const none = dayPoint(null, '2026-12-10', { o: null, c: 3990, v: 0 });
  assert.equal(none.h, undefined);
});
