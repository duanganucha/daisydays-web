import test from 'node:test';
import assert from 'node:assert/strict';
import { greetingKeyFor } from '../js/data.js';

for (const [first, last, key] of [
  [0, 11, 'greetMorning'],
  [12, 16, 'greetAfternoon'],
  [17, 23, 'greetEvening'],
]) {
  test(`hours ${first} through ${last} use ${key}`, () => {
    for (let hour = first; hour <= last; hour++) {
      assert.equal(greetingKeyFor(hour), key, `hour ${hour}`);
    }
  });
}
