// Wave patterns: how each wave arrives, so the field escalates in a
// readable way instead of a random drizzle. Every pattern is a list of
// spawn cards — kind, angle, and the second it drops in. The world
// only reads the list; it never invents a pattern of its own.
import { QUEEN_EVERY, WAVE_BASE_COUNT, WAVE_PER_WAVE } from './tuning.js';

const TAU = Math.PI * 2;

function card(kind, angle, at) {
  return { kind, angle, at };
}

// Wave 1: one slow stream from a single angle — the rule, learned
// in ten seconds: things come at the hive, sting them first.
function streamWave(n, rng, count) {
  const angle = rng.range(0, TAU);
  const list = [];
  for (let i = 0; i < count; i += 1) {
    const kind = i % 4 === 3 && n >= 2 ? 'wasp' : 'mite';
    list.push(card(kind, angle + rng.range(-0.25, 0.25), 0.4 + i * 0.55));
  }
  return list;
}

// A ring: raiders all around at once, staggered by a breath.
function ringWave(n, rng, count) {
  const list = [];
  const start = rng.range(0, TAU);
  for (let i = 0; i < count; i += 1) {
    const kind = n >= 3 && i % 5 === 4 ? 'beetle' : i % 3 === 2 ? 'wasp' : 'mite';
    list.push(card(kind, start + (i / count) * TAU, 0.4 + i * 0.22));
  }
  return list;
}

// A spiral: the spawn angle walks around the field as the wave lands.
function spiralWave(n, rng, count) {
  const list = [];
  const start = rng.range(0, TAU);
  const dir = rng.next() < 0.5 ? 1 : -1;
  for (let i = 0; i < count; i += 1) {
    const kind = n >= 3 && i % 4 === 3 ? 'beetle' : i % 3 === 1 ? 'wasp' : 'mite';
    list.push(card(kind, start + dir * i * 0.55, 0.4 + i * 0.4));
  }
  return list;
}

// Two crossing streams from opposite sides, with beetles in the mix.
function crossWave(n, rng, count) {
  const list = [];
  const a = rng.range(0, TAU);
  const b = a + Math.PI;
  for (let i = 0; i < count; i += 1) {
    const angle = i % 2 === 0 ? a : b;
    const kind = i % 5 === 4 ? 'beetle' : i % 3 === 2 ? 'wasp' : 'mite';
    list.push(card(kind, angle + rng.range(-0.2, 0.2), 0.4 + i * 0.38));
  }
  return list;
}

// A queen wave: one big hornet queen from the top, ringed by escorts.
function queenWave(n, rng, count) {
  const list = [card('queen', -Math.PI / 2, 0.8)];
  const escorts = Math.min(count, 10);
  for (let i = 0; i < escorts; i += 1) {
    const kind = i % 3 === 2 ? 'wasp' : 'mite';
    list.push(card(kind, (i / escorts) * TAU + 0.3, 2.2 + i * 0.5));
  }
  return list;
}

const PATTERNS = [streamWave, ringWave, spiralWave, crossWave];

export function buildWave(n, rng) {
  const count = WAVE_BASE_COUNT + WAVE_PER_WAVE * n;
  if (n % QUEEN_EVERY === 0) return queenWave(n, rng, count);
  const pick = PATTERNS[(n - 1) % PATTERNS.length];
  return pick(n, rng, count);
}

export function waveName(n) {
  if (n % QUEEN_EVERY === 0) return `WAVE ${n} — THE HORNET QUEEN`;
  const names = ['STREAM', 'RING', 'SPIRAL', 'CROSSFIRE'];
  return `WAVE ${n} — ${names[(n - 1) % names.length]}`;
}
