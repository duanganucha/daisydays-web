import test from 'node:test';
import assert from 'node:assert/strict';


test('validate first and commit only after confirmation', async (t) => {
  const writes = [];
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true, value: { getItem: () => null, setItem: (...args) => writes.push(args) },
  });
  t.after(() => {
    if (previous) Object.defineProperty(globalThis, 'localStorage', previous);
    else delete globalThis.localStorage;
  });
  const { exportJSON, importJSON } = await import('../js/store.js');
  importJSON(JSON.stringify({ logs: { '2025-01-01': { note: 'keep' } }, settings: { name: 'A' } }));
  const before = exportJSON();
  writes.length = 0;
  let prompts = 0;
  for (const bad of ['{', '{}', '{"logs":[]}', '{"logs":{"bad":{}}}']) {
    assert.throws(() => importJSON(bad, () => ++prompts));
  }
  assert.equal(prompts, 0);
  const backup = JSON.stringify({ logs: { '2025-02-01': {}, '2025-02-02': {} } });
  assert.equal(importJSON(backup, (incoming, current) => {
    assert.deepEqual([incoming, current], [2, 1]);
    return false;
  }), false);
  assert.equal(exportJSON(), before);
  assert.equal(writes.length, 0);
  assert.equal(importJSON(backup, () => true), true);
  assert.deepEqual(Object.keys(JSON.parse(exportJSON()).logs), ['2025-02-01', '2025-02-02']);
});
