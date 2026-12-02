// The painter: everything the player sees, drawn on one canvas.
// Bright morning meadow, a golden hive, bold outlined sprites, and a
// HUD that reads at a glance — score up top, lives in the corner,
// wave number, and a game over that shows the final score.
import {
  BEE_RADIUS, COLORS, HIVE, HIVE_RADIUS, KINDS, ORBIT_RADIUS, VIEW,
} from './tuning.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const TAU = Math.PI * 2;

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function polygon(ctx, x, y, radius, sides, rotation) {
  ctx.beginPath();
  for (let i = 0; i < sides; i += 1) {
    const a = rotation + (i / sides) * TAU;
    const px = x + Math.cos(a) * radius;
    const py = y + Math.sin(a) * radius;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function hex(ctx, x, y, r) {
  polygon(ctx, x, y, r, 6, Math.PI / 6);
}

function text(ctx, str, x, y, size, color, weight, align) {
  ctx.font = `${weight} ${size}px "Arial Black", "Segoe UI", sans-serif`;
  ctx.textAlign = align || 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = Math.max(3, size / 8);
  ctx.strokeStyle = 'rgba(255,253,242,0.9)';
  ctx.strokeText(str, x, y);
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

function beeIcon(ctx, x, y, r, angle, wingFlap) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle + Math.PI / 2);
  // Wings, flapping.
  const flap = 1 + Math.sin(wingFlap) * 0.25;
  ctx.fillStyle = COLORS.beeWing;
  ctx.beginPath();
  ctx.ellipse(-r * 0.45, -r * 0.5, r * 0.55, r * 0.75 * flap, -0.5, 0, TAU);
  ctx.ellipse(r * 0.45, -r * 0.5, r * 0.55, r * 0.75 * flap, 0.5, 0, TAU);
  ctx.fill();
  // Body: striped ellipse.
  ctx.fillStyle = COLORS.bee;
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 0.85, r * 1.15, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = COLORS.beeStripe;
  ctx.beginPath();
  ctx.ellipse(0, -r * 0.45, r * 0.8, r * 0.28, 0, 0, TAU);
  ctx.ellipse(0, r * 0.35, r * 0.72, r * 0.28, 0, 0, TAU);
  ctx.fill();
  // Stinger at the back.
  ctx.fillStyle = COLORS.beeStripe;
  ctx.beginPath();
  ctx.moveTo(-r * 0.25, -r * 1.15);
  ctx.lineTo(r * 0.25, -r * 1.15);
  ctx.lineTo(0, -r * 1.55);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawRaider(ctx, e, time) {
  const x = HIVE.x + Math.cos(e.angle) * e.radius;
  const y = HIVE.y + Math.sin(e.angle) * e.radius;
  // R is the sprite's own size; e.radius is its distance from the hive.
  const R = KINDS[e.kind].radius;
  ctx.save();
  ctx.translate(x, y);
  if (e.flash > 0) {
    ctx.shadowColor = '#ffffff';
    ctx.shadowBlur = 18;
  }
  if (e.kind === 'mite') {
    ctx.rotate(e.spin);
    ctx.fillStyle = COLORS.mite;
    polygon(ctx, 0, 0, R, 3, 0);
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = COLORS.ink;
    ctx.stroke();
    ctx.fillStyle = COLORS.paper;
    ctx.beginPath();
    ctx.arc(-3, -3, 2.5, 0, TAU);
    ctx.arc(4, -3, 2.5, 0, TAU);
    ctx.fill();
  } else if (e.kind === 'wasp') {
    ctx.rotate(e.spin * 0.4);
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.beginPath();
    ctx.ellipse(-R * 0.7, -R * 0.5, R * 0.55, R * 0.3, -0.6, 0, TAU);
    ctx.ellipse(R * 0.7, -R * 0.5, R * 0.55, R * 0.3, 0.6, 0, TAU);
    ctx.fill();
    ctx.fillStyle = COLORS.wasp;
    ctx.beginPath();
    ctx.ellipse(0, 0, R * 0.8, R * 1.05, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = COLORS.ink;
    ctx.beginPath();
    ctx.ellipse(0, -R * 0.3, R * 0.75, R * 0.22, 0, 0, TAU);
    ctx.ellipse(0, R * 0.4, R * 0.65, R * 0.22, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = COLORS.ink;
    ctx.beginPath();
    ctx.moveTo(-4, -R);
    ctx.lineTo(4, -R);
    ctx.lineTo(0, -R - 8);
    ctx.closePath();
    ctx.fill();
  } else if (e.kind === 'beetle') {
    ctx.rotate(e.spin * 0.3);
    ctx.fillStyle = COLORS.beetle;
    ctx.beginPath();
    ctx.arc(0, 0, R, 0, TAU);
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = COLORS.ink;
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.beginPath();
    ctx.arc(-R * 0.3, -R * 0.35, R * 0.35, 0, TAU);
    ctx.fill();
    ctx.fillStyle = COLORS.ink;
    ctx.beginPath();
    ctx.moveTo(0, -R);
    ctx.lineTo(0, R);
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = COLORS.paper;
    ctx.beginPath();
    ctx.arc(-R * 0.35, -R * 0.2, 3, 0, TAU);
    ctx.arc(R * 0.35, -R * 0.2, 3, 0, TAU);
    ctx.fill();
  } else if (e.kind === 'queen') {
    // Crown spikes.
    ctx.fillStyle = COLORS.queen;
    for (let i = -2; i <= 2; i += 1) {
      const cx = i * R * 0.32;
      ctx.beginPath();
      ctx.moveTo(cx - 7, -R * 0.85);
      ctx.lineTo(cx + 7, -R * 0.85);
      ctx.lineTo(cx, -R * 1.25);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath();
    ctx.ellipse(-R * 0.75, -R * 0.55, R * 0.6, R * 0.32, -0.5, 0, TAU);
    ctx.ellipse(R * 0.75, -R * 0.55, R * 0.6, R * 0.32, 0.5, 0, TAU);
    ctx.fill();
    ctx.fillStyle = COLORS.queen;
    ctx.beginPath();
    ctx.ellipse(0, 0, R * 0.9, R * 1.05, 0, 0, TAU);
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = COLORS.ink;
    ctx.stroke();
    ctx.fillStyle = COLORS.queenBelly;
    ctx.beginPath();
    ctx.ellipse(0, R * 0.35, R * 0.62, R * 0.5, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = COLORS.danger;
    ctx.beginPath();
    ctx.arc(-R * 0.3, -R * 0.25, 6, 0, TAU);
    ctx.arc(R * 0.3, -R * 0.25, 6, 0, TAU);
    ctx.fill();
    ctx.fillStyle = COLORS.paper;
    ctx.beginPath();
    ctx.arc(-R * 0.3 - 2, -R * 0.25 - 2, 2, 0, TAU);
    ctx.arc(R * 0.3 - 2, -R * 0.25 - 2, 2, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
  // Queen health bar, always readable.
  if (e.kind === 'queen') {
    const w = 110;
    const ratio = Math.max(0, e.hp / 14);
    ctx.fillStyle = 'rgba(32,48,63,0.75)';
    roundRect(ctx, x - w / 2, y - R - 34, w, 12, 6);
    ctx.fill();
    ctx.fillStyle = ratio > 0.5 ? COLORS.queenBelly : COLORS.danger;
    roundRect(ctx, x - w / 2 + 2, y - R - 32, (w - 4) * ratio, 8, 4);
    ctx.fill();
    text(ctx, 'HORNET QUEEN', x, y - R - 48, 13, COLORS.ink, 800);
  }
}

export function createPainter(canvas) {
  const ctx = canvas.getContext('2d');
  const clouds = [
    { x: 140, y: 90, s: 1.1, v: 6 },
    { x: 520, y: 60, s: 0.8, v: 9 },
    { x: 900, y: 120, s: 1.3, v: 5 },
    { x: 1080, y: 70, s: 0.7, v: 11 },
  ];

  function drawBackground(s, time) {
    const sky = ctx.createLinearGradient(0, 0, 0, VIEW.height);
    sky.addColorStop(0, COLORS.skyTop);
    sky.addColorStop(1, COLORS.skyBottom);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    // Sun, top right.
    const sunX = VIEW.width - 130;
    const sunY = 96;
    const glow = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 130);
    glow.addColorStop(0, 'rgba(255,217,77,0.85)');
    glow.addColorStop(1, 'rgba(255,217,77,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(sunX - 130, sunY - 130, 260, 260);
    ctx.fillStyle = COLORS.sun;
    ctx.beginPath();
    ctx.arc(sunX, sunY, 42, 0, TAU);
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(217,138,0,0.5)';
    ctx.stroke();
    // Drifting clouds.
    ctx.fillStyle = COLORS.cloud;
    for (const c of clouds) {
      const cx = ((c.x + time * c.v) % (VIEW.width + 240)) - 120;
      ctx.beginPath();
      ctx.ellipse(cx, c.y, 52 * c.s, 20 * c.s, 0, 0, TAU);
      ctx.ellipse(cx + 34 * c.s, c.y + 6, 38 * c.s, 16 * c.s, 0, 0, TAU);
      ctx.ellipse(cx - 36 * c.s, c.y + 8, 34 * c.s, 14 * c.s, 0, 0, TAU);
      ctx.fill();
    }
    // Meadow band along the bottom.
    ctx.fillStyle = COLORS.meadow;
    ctx.fillRect(0, VIEW.height - 54, VIEW.width, 54);
    ctx.fillStyle = COLORS.meadowDark;
    for (let x = 0; x < VIEW.width; x += 46) {
      ctx.beginPath();
      ctx.moveTo(x, VIEW.height - 54);
      ctx.lineTo(x + 8, VIEW.height - 66);
      ctx.lineTo(x + 16, VIEW.height - 54);
      ctx.closePath();
      ctx.fill();
    }
    // Pollen motes drifting over the field.
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    for (const m of s.motes) {
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.size, 0, TAU);
      ctx.fill();
    }
  }

  function drawHive(s, time) {
    const pulse = 1 + Math.sin(time * 2.2) * 0.03;
    const flash = s.hiveFlash > 0 ? 0.5 + 0.5 * Math.sin(time * 30) : 0;
    // Warm glow behind the comb.
    const glow = ctx.createRadialGradient(HIVE.x, HIVE.y, 10, HIVE.x, HIVE.y, 130);
    glow.addColorStop(0, 'rgba(255,223,107,0.75)');
    glow.addColorStop(1, 'rgba(255,223,107,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(HIVE.x - 130, HIVE.y - 130, 260, 260);
    ctx.save();
    ctx.translate(HIVE.x, HIVE.y);
    ctx.scale(pulse, pulse);
    // Seven hexagons make the comb.
    ctx.fillStyle = COLORS.hive;
    ctx.lineWidth = 4;
    ctx.strokeStyle = COLORS.hiveDeep;
    hex(ctx, 0, 0, HIVE_RADIUS);
    ctx.fill();
    ctx.stroke();
    const ring = [
      [HIVE_RADIUS * 0.92, 0], [-HIVE_RADIUS * 0.92, 0],
      [HIVE_RADIUS * 0.46, HIVE_RADIUS * 0.8], [-HIVE_RADIUS * 0.46, HIVE_RADIUS * 0.8],
      [HIVE_RADIUS * 0.46, -HIVE_RADIUS * 0.8], [-HIVE_RADIUS * 0.46, -HIVE_RADIUS * 0.8],
    ];
    for (const [hx, hy] of ring) {
      hex(ctx, hx, hy, HIVE_RADIUS * 0.52);
      ctx.fill();
      ctx.stroke();
    }
    // Dark entrance, dripping honey.
    ctx.fillStyle = COLORS.ink;
    ctx.beginPath();
    ctx.arc(0, 6, 13, 0, TAU);
    ctx.fill();
    ctx.fillStyle = COLORS.honey;
    ctx.beginPath();
    ctx.ellipse(0, 26, 5, 9, 0, 0, TAU);
    ctx.fill();
    if (flash > 0) {
      ctx.fillStyle = `rgba(230,57,70,${0.45 * flash})`;
      ctx.beginPath();
      ctx.arc(0, 0, HIVE_RADIUS + 8, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
    // Orbit ring the bee flies on.
    ctx.strokeStyle = 'rgba(32,48,63,0.18)';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 10]);
    ctx.beginPath();
    ctx.arc(HIVE.x, HIVE.y, ORBIT_RADIUS, 0, TAU);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  function drawHud(s, screen, best) {
    // Score, big and centred at the top.
    text(ctx, `SCORE ${s.score.toLocaleString('en-US')}`, VIEW.width / 2, 34, 34, COLORS.ink, 800);
    text(ctx, `BEST ${Math.max(best, s.score).toLocaleString('en-US')}`, VIEW.width / 2, 64, 15, COLORS.dim, 700);
    // Lives, top left, as little bees.
    for (let i = 0; i < 3; i += 1) {
      const lx = 44 + i * 40;
      if (i < s.lives) beeIcon(ctx, lx, 40, 13, 0, s.time * 10);
      else {
        ctx.globalAlpha = 0.25;
        beeIcon(ctx, lx, 40, 13, 0, 0);
        ctx.globalAlpha = 1;
      }
    }
    text(ctx, 'LIVES', 44, 66, 12, COLORS.dim, 700, 'left');
    // Wave, top right.
    text(ctx, `WAVE ${s.wave}`, VIEW.width - 40, 34, 30, COLORS.ink, 800, 'right');
    const left = s.spawnList.length + s.enemies.length;
    text(ctx, s.phase === 'clear' ? 'CLEARED!' : `${left} RAIDERS LEFT`, VIEW.width - 40, 64, 14, COLORS.dim, 700, 'right');
    // Combo meter under the score.
    if (s.combo > 1) {
      const w = 150;
      const ratio = Math.max(0, s.comboTimer / 4);
      text(ctx, `COMBO x${s.combo}`, VIEW.width / 2, 94, 20, COLORS.danger, 800);
      ctx.fillStyle = 'rgba(32,48,63,0.25)';
      roundRect(ctx, VIEW.width / 2 - w / 2, 106, w, 8, 4);
      ctx.fill();
      ctx.fillStyle = COLORS.danger;
      roundRect(ctx, VIEW.width / 2 - w / 2, 106, w * ratio, 8, 4);
      ctx.fill();
    }
    // Triple-sting timer, bottom centre.
    if (s.jellyTime > 0) {
      text(ctx, `TRIPLE STING ${Math.ceil(s.jellyTime)}s`, VIEW.width / 2, VIEW.height - 70, 18, COLORS.honey, 800);
    }
    // Banner, centre screen.
    if (s.bannerTimer > 0 && s.banner) {
      const alpha = Math.min(1, s.bannerTimer);
      ctx.globalAlpha = alpha;
      text(ctx, s.banner, VIEW.width / 2, 190, 36, COLORS.ink, 800);
      ctx.globalAlpha = 1;
    }
  }

  function drawTitle(s, best) {
    ctx.fillStyle = 'rgba(255,253,242,0.88)';
    roundRect(ctx, VIEW.width / 2 - 330, 130, 660, 300, 24);
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = COLORS.hive;
    ctx.stroke();
    text(ctx, 'HIVE GUARD', VIEW.width / 2, 190, 64, COLORS.ink, 900);
    text(ctx, 'The hive is hungry. The raiders are hungrier.', VIEW.width / 2, 245, 20, COLORS.dim, 700);
    text(ctx, 'A / D or MOUSE — orbit the hive', VIEW.width / 2, 300, 19, COLORS.ink, 700);
    text(ctx, 'HOLD SPACE or CLICK — sting', VIEW.width / 2, 330, 19, COLORS.ink, 700);
    text(ctx, 'Catch honey orbs. Mind the rim — they pay double out there.', VIEW.width / 2, 360, 19, COLORS.ink, 700);
    text(ctx, 'Graze a raider to build your combo. Guard the hive!', VIEW.width / 2, 390, 19, COLORS.ink, 700);
    const blink = 0.78 + 0.22 * Math.sin(s.time * 4);
    ctx.globalAlpha = blink;
    text(ctx, 'PRESS SPACE OR CLICK TO START', VIEW.width / 2, 480, 24, COLORS.danger, 800);
    ctx.globalAlpha = 1;
    if (best > 0) text(ctx, `BEST ${best.toLocaleString('en-US')}`, VIEW.width / 2, 520, 18, COLORS.dim, 700);
    text(ctx, 'P pause    M mute    R restart', VIEW.width / 2, VIEW.height - 84, 15, COLORS.dim, 700);
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(32,48,63,0.45)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    text(ctx, 'PAUSED', VIEW.width / 2, VIEW.height / 2 - 20, 56, COLORS.paper, 900);
    text(ctx, 'Press P or click to keep guarding', VIEW.width / 2, VIEW.height / 2 + 40, 20, COLORS.paper, 700);
  }

  function drawOver(s, best) {
    ctx.fillStyle = 'rgba(32,48,63,0.5)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.fillStyle = COLORS.paper;
    roundRect(ctx, VIEW.width / 2 - 320, 170, 640, 340, 24);
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = COLORS.danger;
    ctx.stroke();
    text(ctx, 'THE HIVE HAS FALLEN', VIEW.width / 2, 225, 44, COLORS.danger, 900);
    text(ctx, 'FINAL SCORE', VIEW.width / 2, 290, 18, COLORS.dim, 700);
    text(ctx, s.score.toLocaleString('en-US'), VIEW.width / 2, 340, 56, COLORS.ink, 900);
    text(ctx, `BEST ${Math.max(best, s.score).toLocaleString('en-US')}    •    WAVES CLEARED ${s.wavesCleared}    •    RAIDERS STUNG ${s.kills}`, VIEW.width / 2, 400, 18, COLORS.dim, 700);
    const blink = 0.78 + 0.22 * Math.sin(s.time * 4);
    ctx.globalAlpha = blink;
    text(ctx, 'PRESS SPACE OR CLICK TO PLAY AGAIN', VIEW.width / 2, 460, 22, COLORS.danger, 800);
    ctx.globalAlpha = 1;
  }

  return {
    draw(s, screen, best) {
      ctx.save();
      if (s.shake > 0) {
        const mag = 7 * (s.shake / 0.35);
        ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
      }
      drawBackground(s, s.time);
      drawHive(s, s.time);
      // Honey orbs under the raiders, jelly above them.
      for (const o of s.orbs) {
        const op = { x: HIVE.x + Math.cos(o.angle) * o.radius, y: HIVE.y + Math.sin(o.angle) * o.radius };
        const blink = o.life < 1.5 ? 0.5 + 0.5 * Math.sin(s.time * 12) : 1;
        ctx.globalAlpha = blink;
        ctx.fillStyle = COLORS.orb;
        ctx.beginPath();
        ctx.arc(op.x, op.y, 11, 0, TAU);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.8)';
        ctx.beginPath();
        ctx.arc(op.x - 3, op.y - 4, 3.5, 0, TAU);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
      if (s.jelly) {
        const j = s.jelly;
        const tw = 1 + Math.sin(s.time * 6) * 0.12;
        ctx.save();
        ctx.translate(j.x, j.y);
        ctx.scale(tw, tw);
        ctx.fillStyle = COLORS.jelly;
        polygon(ctx, 0, 0, 20, 5, -Math.PI / 2);
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = COLORS.hiveDeep;
        ctx.stroke();
        ctx.restore();
        text(ctx, 'ROYAL JELLY', j.x, j.y - 30, 13, COLORS.hiveDeep, 800);
      }
      // Raiders, then stings, then the bee, then particles and popups.
      for (const e of s.enemies) drawRaider(ctx, e, s.time);
      for (const sting of s.stings) {
        const sp = { x: HIVE.x + Math.cos(sting.angle) * sting.radius, y: HIVE.y + Math.sin(sting.angle) * sting.radius };
        ctx.strokeStyle = COLORS.sting;
        ctx.lineWidth = 5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(HIVE.x + Math.cos(sting.angle) * (sting.radius - 26), HIVE.y + Math.sin(sting.angle) * (sting.radius - 26));
        ctx.lineTo(sp.x, sp.y);
        ctx.stroke();
        ctx.fillStyle = COLORS.stingCore;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, 4, 0, TAU);
        ctx.fill();
      }
      const bee = { x: HIVE.x + Math.cos(s.beeAngle) * ORBIT_RADIUS, y: HIVE.y + Math.sin(s.beeAngle) * ORBIT_RADIUS };
      if (!(s.invuln > 0 && Math.floor(s.time * 12) % 2 === 0)) {
        beeIcon(ctx, bee.x, bee.y, BEE_RADIUS, s.beeAngle, s.time * 22);
      }
      for (const p of s.particles) {
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, TAU);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      for (const f of s.floaters) {
        ctx.globalAlpha = Math.max(0, f.life / f.maxLife);
        text(ctx, f.text, f.x, f.y, 18, f.color, 800);
      }
      ctx.globalAlpha = 1;
      ctx.restore();
      if (screen === SCREEN_TITLE || screen === SCREEN_PLAY || screen === SCREEN_OVER) {
        drawHud(s, screen, best);
      }
      if (screen === SCREEN_TITLE) drawTitle(s, best);
      if (screen === SCREEN_PAUSED) drawPaused();
      if (screen === SCREEN_OVER) drawOver(s, best);
    },
  };
}
