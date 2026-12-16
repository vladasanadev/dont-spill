import assert from 'node:assert/strict';
import test from 'node:test';
import { keyboardLook, slideAtShore, waypointAngle } from '../public/beach/mouse-look.js';

test('destination bearings survive a reversal and repeated full turns', () => {
  for (const [dx, dz, yaw, right, down] of [
    [0, -1, 0, 0, -1],
    [0, -1, Math.PI, 0, 1],
    [0, -1, 4 * Math.PI, 0, -1],
    [1, -1, Math.PI / 2, Math.SQRT1_2, Math.SQRT1_2],
  ]) {
    const rotation = waypointAngle(dx, dz, yaw);
    assert.ok(Math.abs(Math.cos(rotation) - right) < 1e-6);
    assert.ok(Math.abs(Math.sin(rotation) - down) < 1e-6);
  }
});

test('strafing leaves the camera free for independent full turns', () => {
  const input = { enabled: true, keys: new Set(['ArrowLeft', 'ShiftLeft']) };
  const look = { yaw: 0, pitch: 0 };
  keyboardLook(input, 1, look);
  assert.equal(look.yaw, 0);
  input.keys.add('Period');
  for (let frame = 0; frame < 200; frame++) keyboardLook(input, 1 / 60, look);
  assert.ok(look.yaw < -2 * Math.PI);
});

test('a diagonal step against deep water retains safe sideways travel', () => {
  const player = {
    pos: { x: 0, y: 0, z: 0 }, vel: { x: 2, z: -2 }, wadeDepth: 1.25,
    groundAt: () => 0, ocean: { surfaceAt: (x, z) => 1.25 - z },
  };
  slideAtShore(player, .1, -.1, 0);
  assert.deepEqual(player.pos, { x: .1, y: 0, z: 0 });
  assert.equal(player.vel.x, 2);
  assert.ok(Math.abs(player.vel.z) < 2);
  slideAtShore(player, .1, -.1, 0);
  assert.equal(player.pos.z, 0);
});
