// HIVE GUARD — every number the simulation and the painter share.
// One file, so a balance change is a single edit and never a hunt.
export const VIEW = { width: 1200, height: 800 };
export const HIVE = { x: VIEW.width / 2, y: VIEW.height / 2 };

export const HIVE_RADIUS = 46;
export const ORBIT_RADIUS = 218;
export const BEE_RADIUS = 15;

export const STEP = 1 / 60;
export const LIVES = 3;
export const BEST_KEY = 'hiveguard.best';

// The guard bee circles the hive; it always faces away from the comb.
export const ORBIT_SPEED = 2.9;
// Stingers fly outward from the bee, away from the hive.
export const STING_SPEED = 700;
export const STING_RADIUS = 6;
export const FIRE_COOLDOWN = 0.16;
// Holding fire never overheats, but a sting only flies while firing.
export const STING_RANGE = 620;

// Raider kinds: shape, radius, hit points, base speed toward the hive,
// sideways drift (radians per second), zigzag wobble and the score they pay.
export const KINDS = {
  mite:   { sides: 3, radius: 12, hp: 1, speed: 58, drift: 0.4,  wobble: 0.0, score: 100 },
  wasp:   { sides: 5, radius: 14, hp: 1, speed: 86, drift: -0.2, wobble: 2.4, score: 150 },
  beetle: { sides: 6, radius: 20, hp: 2, speed: 36, drift: 0.3,  wobble: 0.0, score: 250 },
  queen:  { sides: 8, radius: 48, hp: 14, speed: 26, drift: 0.0, wobble: 0.0, score: 2000 },
};

// A wave fields this many raiders plus three per wave, and each wave
// is a little faster than the last. Every 5th wave is a queen wave.
export const WAVE_BASE_COUNT = 5;
export const WAVE_PER_WAVE = 3;
export const WAVE_SPEED_GAIN = 0.08;
export const WAVE_CLEAR_BONUS = 250;
export const QUEEN_EVERY = 5;

// A graze is a raider passing close to the bee without touching it:
// +25 points and one step up the combo (capped). Taking a hit
// drops the combo back to x1.
export const GRAZE_RADIUS = 58;
export const GRAZE_SCORE = 25;
export const COMBO_MAX = 8;
// Seconds without a kill or graze before the combo cools off.
export const COMBO_WINDOW = 4.0;

// Honey orbs: a kill sometimes drops one. It drifts outward and fades
// after a few seconds; flying through it banks the bonus. Orbs past
// the rim pay double — the far edge is where the raiders are thickest.
export const ORB_CHANCE = 0.5;
export const ORB_SCORE = 50;
export const ORB_LIFE = 6.0;
export const ORB_DRIFT = 20;
export const RIM_RADIUS = 330;

// Royal jelly: a golden drop drifts down from the top of the field on a
// timer. Catch it for triple sting for a few seconds.
export const JELLY_EVERY = 45;
export const JELLY_TIME = 8;
export const JELLY_FALL = 46;

// Seconds of invulnerability after the bee is hit, and how long the
// screen shakes after the hive is breached.
export const INVULN_SECONDS = 2.0;
export const SHAKE_SECONDS = 0.35;
// Enemies caught in this radius of the bee are blasted away when it is hit.
export const HIT_BLAST_RADIUS = 130;

// Colours: a bright morning meadow, a golden hive, and one hot accent
// per raider kind. Dark ink for text and outlines keeps everything
// readable against the light sky.
export const COLORS = {
  skyTop: '#8fd4ff',
  skyBottom: '#fff3c4',
  meadow: '#7cc24a',
  meadowDark: '#5da338',
  sun: '#ffd94d',
  cloud: '#ffffff',
  hive: '#f7b500',
  hiveDeep: '#d98a00',
  honey: '#ffb400',
  honeyGlow: '#ffdf6b',
  bee: '#ffd23f',
  beeStripe: '#2b2b2b',
  beeWing: 'rgba(255,255,255,0.85)',
  sting: '#fff3a0',
  stingCore: '#ffb400',
  mite: '#ff6b4a',
  wasp: '#ff8c1a',
  beetle: '#2e9e5b',
  queen: '#7b2fbe',
  queenBelly: '#b388ff',
  orb: '#ff9d00',
  jelly: '#ffe45e',
  ink: '#20303f',
  paper: '#fffdf2',
  dim: '#5c6b7a',
  danger: '#e63946',
  heart: '#ff4d6d',
};
