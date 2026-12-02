// Staged scenes for screenshots: each one drives the real simulation
// with a scripted pilot, then freezes it at a lively moment. Nothing
// here is a mock — the pixels are the game's own code, painted twice,
// and boot sets window.__shotReady once they land.
import { STEP } from './tuning.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './draw.js';

function pilot(world, seconds, fire) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    const t = i * STEP;
    const controls = {
      orbit: Math.sin(t * 0.6) > 0 ? 1 : -1,
      aimAngle: null,
      firing: fire,
    };
    world.step(STEP, controls, false);
    // The scripted pilot is clumsy: if it dies mid-staging, start the
    // run again instead of screenshotting a game over by accident.
    if (world.state.phase === 'over') world.startRun();
  }
}

function stageStart(world) {
  world.reset();
  const steps = Math.round(12 / STEP);
  for (let i = 0; i < steps; i += 1) world.step(STEP, null, true);
  return { screen: SCREEN_TITLE, best: 12500 };
}

function aimControls(world) {
  const s = world.state;
  let nearest = null;
  let nearestRadius = Infinity;
  for (const e of s.enemies) {
    if (e.radius < nearestRadius) {
      nearestRadius = e.radius;
      nearest = e;
    }
  }
  return { orbit: 0, aimAngle: nearest ? nearest.angle : null, firing: true };
}

// The aiming pilot steers at the nearest raider and fires — a decent
// player, so the staged fight looks like a fight, not a drift.
function aimPilot(world, seconds) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    world.step(STEP, aimControls(world), false);
    if (world.state.phase === 'over') world.startRun();
  }
}

function stagePlay(world) {
  world.startRun();
  aimPilot(world, 14);
  const s = world.state;
  // Make sure the frame is busy: honey orbs on the field, a live combo.
  if (s.orbs.length < 2) {
    s.orbs.push(
      { angle: s.beeAngle + 0.7, radius: 300, life: 5, maxLife: 6 },
      { angle: s.beeAngle - 0.9, radius: 260, life: 5, maxLife: 6 },
    );
  }
  s.combo = 4;
  s.comboTimer = 3.5;
  s.banner = `WAVE ${s.wave} — KEEP STINGING`;
  s.bannerTimer = 2;
  return { screen: SCREEN_PLAY, best: 12500 };
}

function stageEnd(world) {
  world.reset();
  const s = world.state;
  s.score = 18450;
  s.best = 18450;
  s.lives = 0;
  s.wave = 6;
  s.wavesCleared = 5;
  s.kills = 87;
  s.phase = 'over';
  for (let i = 0; i < 24; i += 1) {
    const a = (i / 24) * Math.PI * 2;
    s.particles.push({
      x: 600 + Math.cos(a) * 90, y: 400 + Math.sin(a) * 90,
      vx: Math.cos(a) * 60, vy: Math.sin(a) * 60,
      life: 0.8, maxLife: 0.8, color: '#ffb400', size: 4,
    });
  }
  return { screen: SCREEN_OVER, best: 18450 };
}

function stageQueen(world) {
  world.startRun();
  world.openWave(5);
  pilot(world, 3, false);
  const s = world.state;
  // Hold the queen in frame for the shot: full health, mid-telegraph,
  // parked low-right, clear of the score HUD at the top.
  if (s.queen) {
    s.queen.hp = 14;
    s.queen.radius = 300;
    s.queen.angle = 0.6;
    s.queen.queenMode = 'telegraph';
    s.queen.queenTimer = 0.8;
    s.queen.flash = 0.1;
  }
  pilot(world, 2, true);
  s.combo = 6;
  s.comboTimer = 3.5;
  s.banner = 'WAVE 5 — THE HORNET QUEEN';
  s.bannerTimer = 2;
  return { screen: SCREEN_PLAY, best: 12500 };
}

export function stageShot(name, world) {
  if (name === 'start') return stageStart(world);
  if (name === 'play') return stagePlay(world);
  if (name === 'end') return stageEnd(world);
  if (name === 'action') return stageQueen(world);
  return stageStart(world);
}
