// Boot and the one loop: input is read every frame, the hive advances
// in fixed 1/60 s steps (several in a slow frame, none in a fast one),
// and the painter shows what is there. The game moves between four
// screens: title, play, paused and game over.
//
// ?seed=N fixes the spawn pattern. ?shot=start|play|end|action (with
// &seed=N) stages that scene instead of running the loop, paints it
// twice and sets window.__shotReady for a screenshot.
import { BEST_KEY, STEP } from './tuning.js';
import { createRng } from './rng.js';
import { createHive, EV_CLEAR, EV_GRAZE, EV_HIT, EV_JELLY, EV_KILL, EV_ORB, EV_OVER, EV_STING } from './world.js';
import { ACTION_CONFIRM, ACTION_MUTE, ACTION_PAUSE, ACTION_RESTART, createInput } from './input.js';
import { createAudio } from './audio.js';
import { createPainter, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './draw.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const hive = createHive(createRng(seed));
const painter = createPainter(canvas);
const audio = createAudio();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, hive);
  let painted = 0;
  function paint() {
    painter.draw(hive.state, scene.screen, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  // Screen readers (and anyone watching the page's text) hear the screen changes and each hit.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    audio.unlock();
    hive.startRun();
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('Playing. 3 lives. Wave 1. Guard the hive.');
  }

  function endGame() {
    screen = SCREEN_OVER;
    audio.gameOver();
    if (hive.state.score > best) {
      best = hive.state.score;
      saveBest(best);
    }
    announce(`Game over. Score ${hive.state.score}. Best ${best}.`);
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) {
      const muted = audio.toggleMute();
      announce(muted ? 'Muted.' : 'Sound on.');
    }
    if (actions & ACTION_RESTART && screen === SCREEN_OVER) {
      startGame();
      return;
    }
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) startGame();
    else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
    }
  }

  function playSounds(events) {
    if (events & EV_STING) audio.sting();
    if (events & EV_KILL) audio.pop();
    if (events & EV_GRAZE) audio.graze();
    if (events & EV_ORB) audio.orb();
    if (events & EV_JELLY) audio.jelly();
    if (events & EV_CLEAR) audio.waveClear();
    if (events & EV_HIT) audio.hit();
  }

  function step() {
    if (screen === SCREEN_TITLE) {
      hive.step(STEP, null, true);
      return;
    }
    const controls = {
      orbit: input.orbitDirection(),
      aimAngle: input.aimAngle(),
      firing: input.firing(),
    };
    const events = hive.step(STEP, controls, false);
    playSounds(events);
    if (events & EV_OVER) endGame();
    else if (events & EV_HIT) {
      announce(hive.state.lives === 1 ? 'Hit. 1 life left.' : `Hit. ${hive.state.lives} lives left.`);
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    painter.draw(hive.state, screen, best);
  }

  // Leaving the tab pauses a running game rather than letting raiders fall unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Hive Guard. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
