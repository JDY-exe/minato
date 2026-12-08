import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createCloudTransport, cloudMotionConfig } from '../src/components/CloudHero/transport.ts';

function advance(transport, seconds, hz = 120) {
  for (let i = 0; i < Math.round(seconds * hz); i++) transport.advance(1 / hz);
}
function move(transport, velocity, seconds = 0.5, hz = 60) {
  for (let i = 0; i < Math.round(seconds * hz); i++) {
    transport.input(velocity, 1 / hz);
    transport.advance(1 / hz);
  }
}

test('starts gently, caps speed, and settles into idle in the last direction', () => {
  const transport = createCloudTransport(1000, 30);
  transport.advance(1 / 60);
  assert.ok(transport.speed > 0 && transport.speed < 0.1);
  advance(transport, 5);
  move(transport, 100, 2);
  assert.ok(
    transport.speed > cloudMotionConfig.maxSpeed * 0.85 &&
      transport.speed <= cloudMotionConfig.maxSpeed,
  );
  advance(transport, 6);
  assert.ok(Math.abs(transport.speed - 1) < 0.02);
  const before = transport.speed;
  transport.input(-1, 1 / 60);
  transport.advance(1 / 60);
  assert.ok(transport.speed < before - 5);
  move(transport, -1, 1);
  assert.ok(transport.speed < -2);
  advance(transport, 6);
  assert.ok(Math.abs(transport.speed + 1) < 0.02);
});

test('movement and decay are stable across input/frame rates', () => {
  const results = [30, 60, 120].map((hz) => {
    const transport = createCloudTransport(1000, 30);
    advance(transport, 5, hz);
    move(transport, 0.6, 1, hz);
    advance(transport, 2, hz);
    return { time: transport.time, speed: transport.speed };
  });
  for (const result of results) {
    assert.ok(Math.abs(result.time - results[0].time) / results[0].time < 0.01);
    assert.ok(Math.abs(result.speed - results[0].speed) < 0.04);
  }
});

test('both endpoints brake, remain bounded, and turn around without wrapping', () => {
  const transport = createCloudTransport(3, 30);
  let previous = 0,
    upper = false,
    lower = false;
  for (let i = 0; i < 1800; i++) {
    transport.advance(1 / 120);
    assert.ok(transport.time >= 0 && transport.time <= 3);
    assert.ok(Math.abs(transport.time - previous) < 0.04);
    if (transport.time > 2.98) {
      upper = true;
      assert.ok(Math.abs(transport.speed) < 0.6);
    }
    if (upper && transport.time < 0.02) {
      lower = true;
      assert.ok(Math.abs(transport.speed) < 0.6);
    }
    previous = transport.time;
  }
  assert.ok(upper && lower);
});

test('outward input cannot pin an endpoint, and inward input can accelerate away', () => {
  const transport = createCloudTransport(3, 30);
  while (transport.time < 3) transport.advance(1 / 240);
  transport.input(100, 0.1);
  transport.advance(1 / 60);
  assert.ok(transport.time < 3 && transport.speed < 0);
  transport.input(-1, 0.1);
  advance(transport, 0.1);
  assert.ok(transport.speed < -0.2);
});

test('pause clears momentum and resumes gently without losing the held time', () => {
  const transport = createCloudTransport(1000, 30);
  move(transport, 1, 1);
  const held = transport.time;
  transport.pause();
  assert.equal(transport.time, held);
  assert.equal(transport.speed, 0);
  transport.advance(1 / 60);
  assert.ok(transport.speed > 0 && transport.speed < 0.1);
});

test('a fast flick travels farther than a slow sweep over the same pointer distance', () => {
  const slow = createCloudTransport(1000, 30);
  const fast = createCloudTransport(1000, 30);
  move(slow, 0.15, 1, 120);
  move(fast, 1.5, 0.1, 120);
  const slowPeak = slow.speed,
    fastPeak = fast.speed;
  advance(slow, 1, 120);
  advance(fast, 1.9, 120);
  assert.ok(fastPeak > slowPeak * 5);
  assert.ok(fast.time > slow.time * 3);
});

test('a released flick decays immediately and monotonically, with no delayed acceleration', () => {
  const transport = createCloudTransport(1000, 30);
  move(transport, 1, 0.1, 120);
  assert.ok(transport.speed > cloudMotionConfig.maxSpeed * 0.8);
  let previous = transport.speed;
  for (let i = 0; i < 600; i++) {
    transport.advance(1 / 120);
    assert.ok(transport.speed < previous);
    assert.ok(transport.speed >= cloudMotionConfig.idleSpeed);
    previous = transport.speed;
  }
  assert.ok(Math.abs(transport.speed - cloudMotionConfig.idleSpeed) < 0.02);
});
