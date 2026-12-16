import assert from 'node:assert/strict';
import test from 'node:test';
import { DeliveryRun } from '../public/beach/delivery-run.js';
import { Receipts } from '../public/beach/receipts.js';
import { laneAt, traveledRoute } from '../public/beach/routes.js';
import { shareText } from '../public/beach/receipt-card.js';
import { keyboardLook, turnAround } from '../public/beach/mouse-look.js';
import { ShoreSecrets } from '../public/beach/shore-secrets.js';

test('a U-turn levels a downward scoop, clears old mouse motion and leaves an open shop alone', () => {
  const player = { yaw: 1.4, pitch: -0.9, look(yaw, pitch) { this.yaw += yaw; this.pitch += pitch; } };
  const game = { shop: { open: false }, cinematic: { on: true }, player };
  const pending = { yaw: 0.68, pitch: 0.01 }, frame = { yaw: -0.12, pitch: -0.3 };
  turnAround(game, pending, frame);
  assert.equal(player.yaw, 1.4 + Math.PI);
  assert.equal(player.pitch, 0);
  assert.deepEqual(pending, { yaw: 0, pitch: 0 });
  assert.deepEqual(frame, pending);
  game.shop.open = true;
  turnAround(game, pending, frame);
  assert.equal(player.yaw, 1.4 + Math.PI);
});

test('continuous keyboard look can pass a full revolution and respects the elapsed time', () => {
  const input = { enabled: true, keys: new Set(['ArrowLeft', 'PageUp']) };
  for (const fps of [30, 60, 120]) {
    const look = { yaw: 0, pitch: 0 };
    for (let i = 0; i < 3 * fps; i++) keyboardLook(input, 1 / fps, look);
    assert.ok(Math.abs(look.yaw - 7.2) < 1e-10);
    assert.ok(Math.abs(look.pitch - 4.65) < 1e-10);
  }
  input.enabled = false;
  const stopped = { yaw: 0, pitch: 0 };
  keyboardLook(input, 1, stopped);
  assert.deepEqual(stopped, { yaw: 0, pitch: 0 });
});

test('discoveries require one continuous look and trigger once', () => {
  const secrets = Object.create(ShoreSecrets.prototype);
  secrets.held = { moon: 0 };
  secrets.found = new Set();
  const calls = [];
  secrets.discover = id => { calls.push(id); secrets.found.add(id); };
  for (const looking of [true, false, true]) secrets.watch('moon', looking, 1, 1.65);
  assert.deepEqual(calls, []);
  secrets.watch('moon', true, 1, 1.65);
  secrets.watch('moon', true, 2, 1.65);
  assert.deepEqual(calls, ['moon']);
});

test('the two marked lanes apply different spill rates to the same load', () => {
  const run = Object.create(DeliveryRun.prototype);
  run.game = { fill: 0.5, player: { moving: true, sprinting: false } };
  run.clock = 10;
  run.gustUntil = 11;
  run.zone = laneAt(-2.8, 10);
  assert.equal(run.zone, 'boardwalk');
  assert.ok(run.lossRate(0.02) > 0.02);
  run.zone = laneAt(12, 10);
  assert.equal(run.zone, 'shelter');
  assert.equal(run.lossRate(0.02), 0.005);
  assert.equal(laneAt(40, 10), 'beach');
  assert.equal(traveledRoute({ boardwalk: 9, shelter: 10 }), 'mixed');
});

test('a thrown delivery keeps its own route and counts only water that landed', () => {
  const run = Object.create(DeliveryRun.prototype);
  run.clock = 22;
  run.game = { eco: { name: 'Runner', vessel: 'gloves', stats: { trips: 2 } } };
  run.sounds = { paid() {} };
  let receipt;
  run.receipts = { record(value) { receipt = value; } };
  run.active = { started: 8, scooped: 0.5, boardwalk: 18, shelter: 0, vessel: 'hands' };
  const shot = { trip: run.takeRun() };
  const nextLoad = { started: 21, scooped: 1, boardwalk: 0, shelter: 0, vessel: 'gloves' };
  run.active = nextLoad;
  run.finish(shot, 'OpenAI', 0.2, 0.8, 4.25);
  assert.equal(run.active, nextLoad);
  assert.equal(receipt.route, 'boardwalk');
  assert.equal(receipt.vessel, 'hands');
  assert.equal(receipt.ratio, 0.4);
  assert.equal(receipt.seconds, 14);
  assert.equal(receipt.tokens, 4.25);
  assert.equal(receipt.windfall, 4250);
  assert.match(shareText(receipt), /40%/);
});

test('a personal best compares the same route and vessel, with time breaking a tie', () => {
  const book = Object.create(Receipts.prototype);
  book.button = {};
  book.bests = {};
  book.key = 'dont-spill.test.receipts';
  const base = { route: 'shelter', vessel: 'hands', ratio: 0.82, seconds: 17 };
  book.record({ ...base });
  assert.equal(book.last.first, true);
  book.record({ ...base, seconds: 15 });
  assert.equal(book.last.isBest, true);
  book.record({ ...base, ratio: 0.70, seconds: 10 });
  assert.equal(book.last.isBest, false);
  book.record({ ...base, vessel: 'pail' });
  assert.equal(book.last.first, true);
});
