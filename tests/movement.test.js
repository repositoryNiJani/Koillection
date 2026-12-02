import test from 'node:test';
import assert from 'node:assert/strict';
import { fishPose } from '../src/game/movement.js';

const T0 = new Date('2026-11-25T08:00:00').getTime();

test('the first ten koi have different spawn locations and swimming paths', () => {
  const eggs = Array.from({ length: 10 }, (_, index) => fishPose({ id: index + 1, stage: 0 }, T0));
  const hatched = Array.from({ length: 10 }, (_, index) =>
    fishPose({ id: index + 1, stage: 1, movementStartedAt: T0 }, T0));
  const moving = Array.from({ length: 10 }, (_, index) =>
    fishPose({ id: index + 1, stage: 1, movementStartedAt: T0 }, T0 + 3500));

  assert.equal(new Set(eggs.map(({ x, y }) => `${x},${y}`)).size, 10);
  assert.deepEqual(hatched.map(({ x, y }) => [x, y]), eggs.map(({ x, y }) => [x, y]));
  assert.equal(new Set(moving.map(({ x, y }) => `${x.toFixed(2)},${y.toFixed(2)}`)).size, 10);
  assert.ok(moving.every(({ x, y }) => x >= 46 && x <= 354 && y >= 42 && y <= 184));
});
