// The screenshot scenes behind ?shot=start|play|powerup|end. Each one plays the real
// rules forward from a fresh world for a fixed number of steps, steered by a simple
// autopilot (hold position under the nearest enemy and fire constantly, drift away from
// asteroids), so the frame is what a real game looks like and the same seed always gives
// the same frame.
//
// Round 2 polish: a frozen frame is only as good as the instant it lands on, so the
// play and powerup scenes are composed after the organic run — the live enemies are
// replaced with a fixed, spread-out formation (all three ship kinds plus an asteroid),
// explosion bursts and player bullets are staged, and the wave banner is kept out of
// the frame. The end scene now plays a real autopilot run until the pilot falls late
// (or is finished off after the cap), so the panel shows a run worth showing. The
// title scene clears the idling ship's engine-trail particles, which used to smudge
// just below the title panel. Nothing here touches the rules: only scene state.

import { ENEMY, FIELD, PLAYER, STEP } from './config.js';
import { createRandom } from './random.js';
import {
  EVENT_OVER,
  KIND_ASTEROID,
  KIND_ELITE,
  KIND_PATROL,
  KIND_WEAVER,
} from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 4;
const PLAY_SECONDS = 24;
const POWERUP_SECONDS = 10;
const END_LIMIT_SECONDS = 150;
const SAMPLE = 1 / 30;

/** Steer toward the nearest enemy's x, keep clear of asteroids overhead. */
function autopilot(state) {
  const player = state.player;
  let target = null;
  let nearestY = Infinity;
  for (const enemy of state.enemies) {
    if (enemy.kind === KIND_ASTEROID) continue;
    if (enemy.y < nearestY) {
      nearestY = enemy.y;
      target = enemy;
    }
  }
  let dx = 0;
  if (target !== null) dx = target.x - player.x;
  // Nudge away from an asteroid falling onto the ship.
  for (const enemy of state.enemies) {
    if (enemy.kind !== KIND_ASTEROID) continue;
    if (enemy.y < player.y && enemy.y > player.y - 260 && Math.abs(enemy.x - player.x) < 70) {
      dx += enemy.x < player.x ? 120 : -120;
    }
  }
  const steerX = dx > 14 ? 1 : dx < -14 ? -1 : 0;
  return { x: steerX, y: 0 };
}

/** Run the world forward `seconds`, firing the whole time, and stop early on game over. */
function playForward(world, seconds) {
  let events = 0;
  for (let index = 0; index < seconds / STEP; index += 1) {
    events = world.step(STEP, autopilot(world.state), true, null);
    if (events & EVENT_OVER) break;
  }
  return events;
}

/** Place one enemy exactly where the frame needs it. */
function stageEnemy(state, kind, x, y, hp = null) {
  const def = ENEMY[kind];
  state.enemies.push({
    kind,
    x,
    y,
    anchorX: x,
    age: 0.6,
    radius: def.radius,
    hp: hp ?? def.hp,
    speed: def.speed,
    fireTimer: 1.2,
    rotation: 0.6,
    spin: 0.5,
  });
}

/** Scatter one explosion burst of particles at (x, y). */
function burst(state, place, x, y, color, count) {
  for (let i = 0; i < count; i += 1) {
    const angle = place.range(0, Math.PI * 2);
    const speed = place.range(40, 320);
    state.particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: place.range(0.35, 0.7),
      maxLife: 0.8,
      color,
      size: place.range(2, 5),
    });
  }
}

/** One player bullet in flight above the ship. */
function stageBullet(state, x, y) {
  state.bullets.push({ x, y, vx: 0, vy: -PLAYER.bulletSpeed });
}

/** A few bullets fanning out from the ship, for the combat frames. */
function stageBulletFan(state) {
  const px = state.player.x;
  const py = state.player.y;
  stageBullet(state, px - 16, py - 80);
  stageBullet(state, px, py - 130);
  stageBullet(state, px + 16, py - 80);
  stageBullet(state, px - 44, py - 210);
  stageBullet(state, px + 58, py - 170);
}

/**
 * Set `world` to the named scene (start, play, powerup or end; any other name is start)
 * and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  const place = createRandom(7);
  if (name === 'play') {
    // A busy mid-wave moment: the organic run builds the score, combo and wave,
    // then the frame is composed — seven hostiles of every kind, two fresh
    // explosions, a fan of player bullets, HUD intact.
    playForward(world, PLAY_SECONDS);
    const state = world.state;
    state.enemies = [];
    state.enemyBullets = [];
    stageEnemy(state, KIND_PATROL, 220, 180);
    stageEnemy(state, KIND_WEAVER, 470, 240);
    stageEnemy(state, KIND_ELITE, 640, 165);
    stageEnemy(state, KIND_WEAVER, 850, 255);
    stageEnemy(state, KIND_PATROL, 1060, 185);
    stageEnemy(state, KIND_ELITE, 330, 335, 2);
    stageEnemy(state, KIND_ASTEROID, 990, 365);
    burst(state, place, 470, 300, '#ff9f1c', 22);
    burst(state, place, 880, 310, '#ff2d95', 18);
    stageBulletFan(state);
    state.combo = Math.max(state.combo, 3);
    state.comboTimer = 2.0;
    if (state.wavePhase === 'banner') state.wavePhase = 'spawning';
    return { screen: SCREEN_PLAY, best: world.state.score };
  }
  if (name === 'powerup') {
    // The capsule is the subject: one triple-shot capsule dead centre, the ship
    // already shielded and triple-armed, three hostiles closing in above it, and
    // no wave banner in the way.
    playForward(world, POWERUP_SECONDS);
    const state = world.state;
    state.enemies = [];
    state.enemyBullets = [];
    state.powerups = [];
    stageEnemy(state, KIND_PATROL, 430, 205);
    stageEnemy(state, KIND_ELITE, 640, 150);
    stageEnemy(state, KIND_WEAVER, 835, 245);
    state.powerups.push({ kind: 'triple', x: FIELD.width / 2, y: 330, age: 0 });
    state.player.shield = 2;
    state.player.weapon = 'triple';
    state.player.weaponTime = 8;
    const px = state.player.x;
    const py = state.player.y;
    stageBullet(state, px - 16, py - 80);
    stageBullet(state, px, py - 130);
    stageBullet(state, px + 16, py - 80);
    burst(state, place, 300, 420, '#ff9f1c', 12);
    state.combo = Math.max(state.combo, 2);
    state.comboTimer = 2.0;
    if (state.wavePhase === 'banner') state.wavePhase = 'spawning';
    return { screen: SCREEN_PLAY, best: world.state.score };
  }
  if (name === 'end') {
    // A real run, fought to the end: the autopilot plays until the swarm finally
    // catches it (wave 4–5, thousands of points, dozens of kills). If it is still
    // flying at the cap, a patrol is put down on top of the pilot to finish it.
    let events = 0;
    for (let index = 0; index < END_LIMIT_SECONDS / STEP; index += 1) {
      events = world.step(STEP, autopilot(world.state), true, null);
      if (events & EVENT_OVER) break;
    }
    if (!(events & EVENT_OVER)) {
      const state = world.state;
      state.lives = 1;
      state.player.shield = 0;
      state.player.invulnerable = 0;
      state.enemies.push({
        kind: KIND_PATROL,
        x: state.player.x,
        y: state.player.y,
        anchorX: state.player.x,
        age: 0,
        radius: ENEMY.patrol.radius,
        hp: 1,
        speed: ENEMY.patrol.speed,
        fireTimer: 1,
        rotation: 0,
        spin: 0,
      });
      world.step(STEP, { x: 0, y: 0 }, false, null);
    }
    return { screen: SCREEN_OVER, best: world.state.score };
  }
  for (let index = 0; index < START_SECONDS / STEP; index += 1) {
    world.step(STEP, { x: 0, y: 0 }, false, null);
  }
  // The idling ship's engine trail would otherwise smudge just below the title panel.
  world.state.particles = [];
  return { screen: SCREEN_TITLE, best: 0 };
}
