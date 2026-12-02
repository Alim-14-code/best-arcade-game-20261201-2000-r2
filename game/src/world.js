// The simulation: a guard bee circling a honeycomb hive, raiders
// spiralling in from the meadow's edge, stings flying outward, honey
// orbs to chase and a combo that pays for flying close. Pure state in,
// events out — no drawing, no sound here.
import {
  BEE_RADIUS, COMBO_MAX, COMBO_WINDOW, FIRE_COOLDOWN,
  GRAZE_RADIUS, GRAZE_SCORE, HIVE, HIVE_RADIUS, HIT_BLAST_RADIUS,
  INVULN_SECONDS, JELLY_EVERY, JELLY_FALL, JELLY_TIME, KINDS, LIVES,
  ORBIT_RADIUS, ORBIT_SPEED, ORB_CHANCE, ORB_DRIFT, ORB_LIFE, ORB_SCORE,
  RIM_RADIUS, SHAKE_SECONDS, STING_RANGE, STING_SPEED,
  VIEW, WAVE_CLEAR_BONUS, WAVE_SPEED_GAIN,
} from './tuning.js';
import { buildWave, waveName } from './formations.js';

export const EV_HIT = 1;
export const EV_OVER = 2;
export const EV_CLEAR = 4;
export const EV_GRAZE = 8;
export const EV_STING = 16;
export const EV_KILL = 32;
export const EV_ORB = 64;
export const EV_JELLY = 128;

const MAX_RADIUS = 660;
const TAU = Math.PI * 2;

function angleDiff(a, b) {
  let d = (a - b) % TAU;
  if (d > Math.PI) d -= TAU;
  if (d < -Math.PI) d += TAU;
  return d;
}

function polar(angle, radius) {
  return { x: HIVE.x + Math.cos(angle) * radius, y: HIVE.y + Math.sin(angle) * radius };
}

export function createHive(rng) {
  let nextId = 1;
  const state = {
    score: 0,
    best: 0,
    lives: LIVES,
    wave: 1,
    combo: 1,
    comboTimer: 0,
    beeAngle: -Math.PI / 2,
    fireTimer: 0,
    invuln: 0,
    shake: 0,
    time: 0,
    banner: '',
    bannerTimer: 0,
    phase: 'title',
    enemies: [],
    stings: [],
    orbs: [],
    particles: [],
    floaters: [],
    motes: [],
    spawnList: [],
    spawnClock: 0,
    waveClock: 0,
    clearDelay: 0,
    jelly: null,
    jellyClock: JELLY_EVERY,
    jellyTime: 0,
    queen: null,
    kills: 0,
    wavesCleared: 0,
    hiveFlash: 0,
  };

  function makeMotes() {
    state.motes = [];
    for (let i = 0; i < 70; i += 1) {
      state.motes.push({
        x: rng.range(0, VIEW.width),
        y: rng.range(0, VIEW.height),
        size: rng.range(1.5, 3.5),
        drift: rng.range(4, 14),
        phase: rng.range(0, TAU),
      });
    }
  }

  function burst(x, y, color, count, speed) {
    for (let i = 0; i < count; i += 1) {
      const a = rng.range(0, TAU);
      const v = rng.range(speed * 0.3, speed);
      state.particles.push({
        x, y,
        vx: Math.cos(a) * v, vy: Math.sin(a) * v,
        life: rng.range(0.3, 0.7), maxLife: 0.7,
        color, size: rng.range(2, 5),
      });
    }
  }

  function floater(x, y, text, color) {
    state.floaters.push({ x, y, text, color, life: 1.1, maxLife: 1.1 });
  }

  function openWave(n) {
    state.wave = n;
    state.spawnList = buildWave(n, rng);
    state.spawnClock = 0;
    state.waveClock = 0;
    state.phase = 'spawning';
    state.banner = waveName(n);
    state.bannerTimer = 2.2;
  }

  function spawnRaider(kind, angle) {
    const def = KINDS[kind];
    const speed = def.speed * (1 + WAVE_SPEED_GAIN * (state.wave - 1));
    const raider = {
      id: nextId,
      kind,
      angle,
      radius: MAX_RADIUS,
      hp: def.hp,
      speed,
      drift: def.drift * rng.range(0.8, 1.2),
      wobble: def.wobble,
      wobblePhase: rng.range(0, TAU),
      spin: rng.range(0, TAU),
      spinSpeed: rng.range(-2, 2),
      grazed: false,
      flash: 0,
      queenMode: kind === 'queen' ? 'approach' : null,
      queenTimer: 0,
    };
    nextId += 1;
    state.enemies.push(raider);
    if (kind === 'queen') state.queen = raider;
    return raider;
  }

  function refreshCombo() {
    state.combo = Math.min(COMBO_MAX, state.combo + 1);
    state.comboTimer = COMBO_WINDOW;
  }

  function killRaider(raider, index, events) {
    const def = KINDS[raider.kind];
    const pos = polar(raider.angle, raider.radius);
    burst(pos.x, pos.y, raider.kind === 'queen' ? '#b388ff' : '#ffb400', raider.kind === 'queen' ? 60 : 18, 200);
    const paid = def.score * state.combo;
    state.score += paid;
    state.kills += 1;
    floater(pos.x, pos.y, `+${paid}`, '#20303f');
    refreshCombo();
    events |= EV_KILL;
    if (raider.kind === 'beetle') {
      for (let i = 0; i < 2; i += 1) {
        const mite = spawnRaider('mite', raider.angle + (i === 0 ? 0.35 : -0.35));
        mite.radius = Math.max(raider.radius, HIVE_RADIUS + 70);
        mite.speed = KINDS.mite.speed * 1.3;
      }
    }
    if (raider.kind === 'queen') {
      state.queen = null;
      state.banner = `QUEEN DOWN!  +${paid}`;
      state.bannerTimer = 2;
      // A fallen queen always leaves royal jelly behind.
      state.jelly = { x: pos.x, y: pos.y, vy: 26, life: 12 };
    }
    if (rng.next() < ORB_CHANCE && raider.kind !== 'queen') {
      state.orbs.push({ angle: raider.angle, radius: raider.radius, life: ORB_LIFE, maxLife: ORB_LIFE });
    }
    state.enemies.splice(index, 1);
    return events;
  }

  function loseLife(events, breached) {
    state.lives -= 1;
    state.combo = 1;
    state.comboTimer = 0;
    state.invuln = INVULN_SECONDS;
    state.shake = SHAKE_SECONDS;
    if (breached) state.hiveFlash = 0.6;
    events |= EV_HIT;
    if (state.lives <= 0) {
      state.phase = 'over';
      events |= EV_OVER;
    }
    return events;
  }

  function stepParticles(dt) {
    for (let i = state.particles.length - 1; i >= 0; i -= 1) {
      const p = state.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.98;
      p.vy *= 0.98;
      p.life -= dt;
      if (p.life <= 0) state.particles.splice(i, 1);
    }
    for (let i = state.floaters.length - 1; i >= 0; i -= 1) {
      const f = state.floaters[i];
      f.y -= 34 * dt;
      f.life -= dt;
      if (f.life <= 0) state.floaters.splice(i, 1);
    }
    for (const m of state.motes) {
      m.x += m.drift * dt;
      m.y += Math.sin(state.time + m.phase) * 6 * dt;
      if (m.x > VIEW.width + 10) m.x = -10;
    }
  }

  function stepAttract(dt) {
    state.time += dt;
    if (state.enemies.length < 7 && rng.next() < dt * 1.1) {
      spawnRaider(rng.pick(['mite', 'wasp', 'beetle']), rng.range(0, TAU));
    }
    state.beeAngle += ORBIT_SPEED * 0.35 * dt;
    for (let i = state.enemies.length - 1; i >= 0; i -= 1) {
      const e = state.enemies[i];
      e.angle += e.drift * dt;
      e.radius -= e.speed * 0.35 * dt;
      e.spin += e.spinSpeed * dt;
      if (e.radius < HIVE_RADIUS + 90) {
        // The title screen never lets one through: it loops back out.
        e.radius = MAX_RADIUS;
        e.angle = rng.range(0, TAU);
      }
    }
    stepParticles(dt);
  }

  function stepPlay(dt, controls) {
    let events = 0;
    state.time += dt;
    if (state.bannerTimer > 0) state.bannerTimer -= dt;
    if (state.invuln > 0) state.invuln -= dt;
    if (state.shake > 0) state.shake -= dt;
    if (state.hiveFlash > 0) state.hiveFlash -= dt;
    if (state.comboTimer > 0) {
      state.comboTimer -= dt;
      if (state.comboTimer <= 0) state.combo = 1;
    }
    if (state.jellyTime > 0) state.jellyTime -= dt;

    // Steering: keys orbit at a fixed rate; the mouse pulls the bee
    // toward the angle it points at, a little faster than the keys.
    if (controls.orbit !== 0) {
      state.beeAngle += controls.orbit * ORBIT_SPEED * dt;
    } else if (controls.aimAngle !== null && controls.aimAngle !== undefined) {
      const diff = angleDiff(controls.aimAngle, state.beeAngle);
      const turn = Math.max(-ORBIT_SPEED * 1.7 * dt, Math.min(ORBIT_SPEED * 1.7 * dt, diff));
      state.beeAngle += turn;
    }

    // Fire stings outward from the bee; royal jelly triples the shot.
    state.fireTimer -= dt;
    if (controls.firing && state.fireTimer <= 0) {
      state.fireTimer = FIRE_COOLDOWN;
      const spread = state.jellyTime > 0 ? [-0.18, 0, 0.18] : [0];
      for (const off of spread) {
        state.stings.push({ angle: state.beeAngle + off, radius: ORBIT_RADIUS + 18 });
      }
      events |= EV_STING;
    }

    // Royal jelly drifts down from the top on a timer.
    if (!state.jelly && state.jellyTime <= 0) {
      state.jellyClock -= dt;
      if (state.jellyClock <= 0) {
        state.jellyClock = JELLY_EVERY;
        state.jelly = { x: rng.range(120, VIEW.width - 120), y: -20, vy: JELLY_FALL, life: 14 };
      }
    }

    // Spawning and wave flow.
    if (state.phase === 'spawning' || state.phase === 'fighting') {
      state.waveClock += dt;
      while (state.spawnList.length > 0 && state.spawnList[0].at <= state.waveClock) {
        const next = state.spawnList.shift();
        spawnRaider(next.kind, next.angle);
      }
      if (state.spawnList.length > 0) state.phase = 'spawning';
      else if (state.enemies.length === 0) {
        state.score += WAVE_CLEAR_BONUS;
        state.wavesCleared += 1;
        state.phase = 'clear';
        state.clearDelay = 1.6;
        state.banner = `WAVE ${state.wave} CLEAR  +${WAVE_CLEAR_BONUS}`;
        state.bannerTimer = 1.6;
        events |= EV_CLEAR;
      } else {
        state.phase = 'fighting';
      }
    } else if (state.phase === 'clear') {
      state.clearDelay -= dt;
      if (state.clearDelay <= 0) openWave(state.wave + 1);
    }

    const bee = polar(state.beeAngle, ORBIT_RADIUS);

    // Raiders spiral in; a wasp wobbles, a beetle breaks apart when hit
    // hard enough, and the queen lunges at the hive in telegraphed rushes.
    for (let i = state.enemies.length - 1; i >= 0; i -= 1) {
      const e = state.enemies[i];
      const def = KINDS[e.kind];
      e.angle += (e.drift + Math.sin(state.time * 2.5 + e.wobblePhase) * e.wobble * 0.25) * dt;
      e.spin += e.spinSpeed * dt;
      if (e.flash > 0) e.flash -= dt;
      if (e.kind === 'queen') {
        e.queenTimer -= dt;
        if (e.queenMode === 'approach') {
          e.radius -= e.speed * dt;
          if (e.radius <= 320) {
            e.queenMode = 'telegraph';
            e.queenTimer = 0.8;
          }
        } else if (e.queenMode === 'telegraph') {
          e.flash = 0.1;
          if (e.queenTimer <= 0) {
            e.queenMode = 'charge';
          }
        } else if (e.queenMode === 'charge') {
          e.radius -= 210 * dt;
          if (e.radius <= 150) {
            e.queenMode = 'retreat';
            e.queenTimer = 1.4;
          }
        } else if (e.queenMode === 'retreat') {
          e.radius += 130 * dt;
          if (e.queenTimer <= 0 || e.radius >= 360) {
            e.queenMode = 'telegraph';
            e.queenTimer = 0.8;
          }
        }
      } else {
        e.radius -= e.speed * dt;
      }
      const pos = polar(e.angle, e.radius);

      // Graze: close enough to feel dangerous, far enough to live.
      const dBee = Math.hypot(pos.x - bee.x, pos.y - bee.y);
      if (!e.grazed && dBee < GRAZE_RADIUS && dBee > def.radius + BEE_RADIUS) {
        e.grazed = true;
        state.score += GRAZE_SCORE;
        floater(bee.x, bee.y - 24, `GRAZE +${GRAZE_SCORE}`, '#5c6b7a');
        refreshCombo();
        events |= EV_GRAZE;
      }

      if (e.radius - def.radius <= HIVE_RADIUS) {
        burst(HIVE.x, HIVE.y, '#ffb400', 22, 220);
        if (e.kind === 'queen') {
          // A queen that reaches the hive does not die for it: she
          // reels back out and comes again.
          e.radius = HIVE_RADIUS + 160;
          e.queenMode = 'retreat';
          e.queenTimer = 1.2;
        } else {
          state.enemies.splice(i, 1);
        }
        events = loseLife(events, true);
        if (state.phase === 'over') return events;
        continue;
      }
      if (state.invuln <= 0 && dBee < def.radius + BEE_RADIUS) {
        burst(bee.x, bee.y, '#ffd23f', 24, 240);
        // A hit blasts the raiders crowding the bee away from it.
        // Only raiders already visited this frame (above i) are blasted:
        // removing one below i would shift the array under this loop.
        // The queen is too big to blast: she stays.
        for (let j = state.enemies.length - 1; j > i; j -= 1) {
          const other = state.enemies[j];
          if (other.kind === 'queen') continue;
          const op = polar(other.angle, other.radius);
          if (Math.hypot(op.x - bee.x, op.y - bee.y) < HIT_BLAST_RADIUS) {
            burst(op.x, op.y, '#ffb400', 8, 120);
            state.enemies.splice(j, 1);
          }
        }
        if (e.kind === 'queen') {
          // The queen is not spent by a touch: she reels back and charges again.
          e.radius = Math.min(e.radius + 60, MAX_RADIUS);
          e.queenMode = 'retreat';
          e.queenTimer = 1.2;
        } else {
          state.enemies.splice(i, 1);
        }
        events = loseLife(events, false);
        if (state.phase === 'over') return events;
      }
    }

    // Stings fly outward and die past the edge of the meadow.
    for (let i = state.stings.length - 1; i >= 0; i -= 1) {
      const s = state.stings[i];
      s.radius += STING_SPEED * dt;
      if (s.radius > MAX_RADIUS || s.radius > STING_RANGE + ORBIT_RADIUS) {
        state.stings.splice(i, 1);
        continue;
      }
      const sp = polar(s.angle, s.radius);
      for (let j = state.enemies.length - 1; j >= 0; j -= 1) {
        const e = state.enemies[j];
        const def = KINDS[e.kind];
        const ep = polar(e.angle, e.radius);
        if (Math.hypot(sp.x - ep.x, sp.y - ep.y) < def.radius + 6) {
          state.stings.splice(i, 1);
          e.hp -= 1;
          e.flash = 0.12;
          if (e.hp <= 0) events = killRaider(e, j, events);
          break;
        }
      }
    }

    // Honey orbs drift outward and fade; fly through one to bank it.
    // Orbs past the rim pay double.
    for (let i = state.orbs.length - 1; i >= 0; i -= 1) {
      const o = state.orbs[i];
      o.radius += ORB_DRIFT * dt;
      o.life -= dt;
      if (o.life <= 0 || o.radius > MAX_RADIUS) {
        state.orbs.splice(i, 1);
        continue;
      }
      const op = polar(o.angle, o.radius);
      if (Math.hypot(op.x - bee.x, op.y - bee.y) < 28) {
        const rim = o.radius > RIM_RADIUS;
        const paid = ORB_SCORE * state.combo * (rim ? 2 : 1);
        state.score += paid;
        floater(op.x, op.y - 14, rim ? `RIM BONUS +${paid}` : `+${paid}`, '#d98a00');
        burst(op.x, op.y, '#ff9d00', 10, 120);
        state.orbs.splice(i, 1);
        events |= EV_ORB;
      }
    }

    // Royal jelly: catch the golden drop for triple sting.
    if (state.jelly) {
      const j = state.jelly;
      j.y += j.vy * dt;
      j.life -= dt;
      if (j.life <= 0 || j.y > VIEW.height + 30) {
        state.jelly = null;
      } else if (Math.hypot(j.x - bee.x, j.y - bee.y) < 36) {
        state.jelly = null;
        state.jellyTime = JELLY_TIME;
        state.banner = 'ROYAL JELLY — TRIPLE STING!';
        state.bannerTimer = 1.6;
        events |= EV_JELLY;
      }
    }

    stepParticles(dt);
    return events;
  }

  function reset() {
    state.score = 0;
    state.lives = LIVES;
    state.wave = 1;
    state.combo = 1;
    state.comboTimer = 0;
    state.beeAngle = -Math.PI / 2;
    state.fireTimer = 0;
    state.invuln = 0;
    state.shake = 0;
    state.time = 0;
    state.banner = '';
    state.bannerTimer = 0;
    state.phase = 'title';
    state.enemies = [];
    state.stings = [];
    state.orbs = [];
    state.particles = [];
    state.floaters = [];
    state.spawnList = [];
    state.spawnClock = 0;
    state.waveClock = 0;
    state.clearDelay = 0;
    state.jelly = null;
    state.jellyClock = JELLY_EVERY;
    state.jellyTime = 0;
    state.queen = null;
    state.kills = 0;
    state.wavesCleared = 0;
    state.hiveFlash = 0;
    makeMotes();
  }

  reset();

  return {
    state,
    reset,
    startRun() {
      reset();
      openWave(1);
    },
    openWave,
    step(dt, controls, attract) {
      if (attract) {
        stepAttract(dt);
        return 0;
      }
      if (state.phase === 'over') {
        stepParticles(dt);
        return 0;
      }
      return stepPlay(dt, controls || { orbit: 0, aimAngle: null, firing: false });
    },
  };
}
