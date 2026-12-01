// NEON VOID's simulation: the player ship, three enemy kinds, asteroids, power-ups,
// waves, combo scoring, particles and screen shake. Pure rules — no drawing here.

import { ENEMY, FIELD, LIVES, PARTICLES, PLAYER, POWERUP, WAVE } from './config.js';

export const KIND_PATROL = 'patrol';
export const KIND_WEAVER = 'weaver';
export const KIND_ELITE = 'elite';
export const KIND_ASTEROID = 'asteroid';

export const EVENT_HIT = 1;
export const EVENT_OVER = 2;
export const EVENT_WAVE_CLEAR = 4;
export const EVENT_POWERUP = 8;

const POWERUP_KINDS = ['double', 'triple', 'shield', 'life'];

export function createWorld(random) {
  const state = {
    time: 0,
    player: null,
    bullets: [],
    enemyBullets: [],
    enemies: [],
    powerups: [],
    particles: [],
    stars: [],
    score: 0,
    combo: 1,
    comboTimer: 0,
    wave: 0,
    wavePhase: 'banner',
    waveTimer: 0,
    spawnQueue: 0,
    spawnTimer: 0,
    lives: LIVES,
    shake: 0,
    kills: 0,
  };

  function makeStars() {
    state.stars = [];
    for (let layer = 0; layer < 3; layer += 1) {
      for (let i = 0; i < 42; i += 1) {
        state.stars.push({
          x: random.range(0, FIELD.width),
          y: random.range(0, FIELD.height),
          layer,
          size: 0.6 + layer * 0.7,
          twinkle: random.range(0, Math.PI * 2),
        });
      }
    }
  }

  function resetPlayer() {
    state.player = {
      x: FIELD.width / 2,
      y: FIELD.height - 90,
      fireTimer: 0,
      invulnerable: 0,
      weapon: 'single',
      weaponTime: 0,
      shield: 0,
    };
  }

  function startWave(number) {
    state.wave = number;
    state.wavePhase = 'banner';
    state.waveTimer = 1.6;
    const count = WAVE.baseCount + WAVE.perWave * (number - 1);
    state.spawnQueue = count;
    state.spawnTimer = 0.4;
  }

  function spawnEnemy(kind) {
    const def = ENEMY[kind];
    const speed = def.speed + WAVE.speedPerWave * (state.wave - 1) + random.range(-15, 25);
    const x = random.range(50, FIELD.width - 50);
    state.enemies.push({
      kind,
      x,
      y: -40,
      anchorX: x,
      age: 0,
      radius: def.radius,
      hp: def.hp,
      speed,
      fireTimer: random.range(0.8, ENEMY.elite.fireInterval),
      rotation: random.range(0, Math.PI * 2),
      spin: random.range(-1.2, 1.2),
    });
  }

  function spawnFromQueue() {
    const wave = state.wave;
    const roll = random.next();
    let kind = KIND_PATROL;
    if (wave >= WAVE.asteroidFromWave && roll < 0.18) kind = KIND_ASTEROID;
    else if (wave >= WAVE.eliteFromWave && roll < 0.38) kind = KIND_ELITE;
    else if (roll < 0.68) kind = KIND_WEAVER;
    spawnEnemy(kind);
  }

  function firePlayerBullets() {
    const player = state.player;
    const shots = player.weapon === 'triple' ? [-0.16, 0, 0.16] : player.weapon === 'double' ? [-7, 7] : [0];
    for (const offset of shots) {
      state.bullets.push({
        x: player.x + (typeof offset === 'number' && player.weapon === 'double' ? offset : 0),
        y: player.y - 22,
        vx: player.weapon === 'triple' ? offset * PLAYER.bulletSpeed : 0,
        vy: -PLAYER.bulletSpeed,
      });
    }
  }

  function explode(x, y, color, count) {
    for (let i = 0; i < count; i += 1) {
      if (state.particles.length >= PARTICLES.max) return;
      const angle = random.range(0, Math.PI * 2);
      const speed = random.range(40, 320);
      state.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: random.range(0.35, 0.8),
        maxLife: 0.8,
        color,
        size: random.range(2, 5),
      });
    }
  }

  function addScore(base, x, y) {
    const gained = base * state.combo;
    state.score += gained;
    state.combo = Math.min(POWERUP.comboMax, state.combo + 1);
    state.comboTimer = POWERUP.comboWindow;
    return gained;
  }

  function dropPowerup(x, y) {
    if (random.next() > POWERUP.dropChance) return;
    let kind = POWERUP_KINDS[random.int(0, POWERUP_KINDS.length - 1)];
    if (kind === 'life' && state.lives >= PLAYER.maxLives) kind = 'shield';
    state.powerups.push({ kind, x, y, age: 0 });
  }

  function destroyEnemy(index, byBullet) {
    const enemy = state.enemies[index];
    const def = ENEMY[enemy.kind];
    explode(enemy.x, enemy.y, def.color, PARTICLES.explosion);
    state.kills += 1;
    if (byBullet) addScore(def.score, enemy.x, enemy.y);
    dropPowerup(enemy.x, enemy.y);
    state.enemies.splice(index, 1);
  }

  function damagePlayer() {
    const player = state.player;
    if (player.invulnerable > 0) return false;
    if (player.shield > 0) {
      player.shield -= 1;
      player.invulnerable = 0.8;
      state.shake = 10;
      explode(player.x, player.y, '#22e6ff', 12);
      return true;
    }
    state.lives -= 1;
    state.combo = 1;
    state.comboTimer = 0;
    state.shake = 16;
    explode(player.x, player.y, '#22e6ff', PARTICLES.explosion);
    if (state.lives <= 0) return true;
    player.invulnerable = PLAYER.invulnerable;
    return true;
  }

  function stepPlayer(dt, steer, firing, mouseTarget) {
    const player = state.player;
    if (player.invulnerable > 0) player.invulnerable -= dt;
    if (player.weaponTime > 0) {
      player.weaponTime -= dt;
      if (player.weaponTime <= 0) player.weapon = 'single';
    }
    const speed = PLAYER.speed;
    let vx = steer.x * speed;
    let vy = steer.y * speed;
    if (mouseTarget !== null && (steer.x === 0 && steer.y === 0)) {
      const dx = mouseTarget.x - player.x;
      const dy = mouseTarget.y - player.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 6) {
        const pull = Math.min(speed, dist * 10);
        vx = (dx / dist) * pull;
        vy = (dy / dist) * pull;
      }
    }
    player.x = Math.min(FIELD.width - 24, Math.max(24, player.x + vx * dt));
    player.y = Math.min(FIELD.height - 24, Math.max(90, player.y + vy * dt));
    player.fireTimer -= dt;
    if (firing && player.fireTimer <= 0) {
      firePlayerBullets();
      player.fireTimer = PLAYER.fireInterval;
    }
    // Engine trail.
    if (state.particles.length < PARTICLES.max) {
      state.particles.push({
        x: player.x + random.range(-4, 4),
        y: player.y + 20,
        vx: random.range(-12, 12),
        vy: random.range(90, 160),
        life: 0.35,
        maxLife: 0.35,
        color: '#22e6ff',
        size: 2.5,
      });
    }
  }

  function stepEnemies(dt) {
    for (let i = state.enemies.length - 1; i >= 0; i -= 1) {
      const enemy = state.enemies[i];
      enemy.age += dt;
      if (enemy.kind === KIND_WEAVER) {
        enemy.x = enemy.anchorX + Math.sin(enemy.age * ENEMY.weaver.sineFreq) * ENEMY.weaver.sineAmp;
        enemy.y += enemy.speed * dt;
      } else if (enemy.kind === KIND_ASTEROID) {
        enemy.rotation += enemy.spin * dt;
        enemy.y += enemy.speed * dt;
        enemy.x += Math.sin(enemy.age * 0.7) * 12 * dt;
      } else {
        enemy.y += enemy.speed * dt;
      }
      if (enemy.kind === KIND_ELITE && enemy.y > 0 && enemy.y < FIELD.height * 0.6) {
        enemy.fireTimer -= dt;
        if (enemy.fireTimer <= 0) {
          enemy.fireTimer = ENEMY.elite.fireInterval;
          const dx = state.player.x - enemy.x;
          const dy = state.player.y - enemy.y;
          const dist = Math.hypot(dx, dy) || 1;
          state.enemyBullets.push({
            x: enemy.x,
            y: enemy.y + enemy.radius,
            vx: (dx / dist) * 260,
            vy: (dy / dist) * 260,
          });
        }
      }
      if (enemy.y > FIELD.height + 60) state.enemies.splice(i, 1);
    }
  }

  function stepBullets(dt) {
    for (let i = state.bullets.length - 1; i >= 0; i -= 1) {
      const bullet = state.bullets[i];
      bullet.x += bullet.vx * dt;
      bullet.y += bullet.vy * dt;
      if (bullet.y < -20 || bullet.x < -20 || bullet.x > FIELD.width + 20) state.bullets.splice(i, 1);
    }
    for (let i = state.enemyBullets.length - 1; i >= 0; i -= 1) {
      const bullet = state.enemyBullets[i];
      bullet.x += bullet.vx * dt;
      bullet.y += bullet.vy * dt;
      if (bullet.y > FIELD.height + 20 || bullet.x < -20 || bullet.x > FIELD.width + 20) {
        state.enemyBullets.splice(i, 1);
      }
    }
  }

  function circleHit(ax, ay, ar, bx, by, br) {
    const dx = ax - bx;
    const dy = ay - by;
    const r = ar + br;
    return dx * dx + dy * dy < r * r;
  }

  function stepCollisions() {
    let events = 0;
    // Player bullets vs enemies and asteroids.
    for (let b = state.bullets.length - 1; b >= 0; b -= 1) {
      const bullet = state.bullets[b];
      let spent = false;
      for (let e = state.enemies.length - 1; e >= 0; e -= 1) {
        const enemy = state.enemies[e];
        if (circleHit(bullet.x, bullet.y, 5, enemy.x, enemy.y, enemy.radius)) {
          enemy.hp -= 1;
          explode(bullet.x, bullet.y, '#7df9ff', 4);
          state.bullets.splice(b, 1);
          spent = true;
          if (enemy.hp <= 0) destroyEnemy(e, true);
          break;
        }
      }
      if (spent) continue;
    }
    // Enemies vs the player.
    for (let e = state.enemies.length - 1; e >= 0; e -= 1) {
      const enemy = state.enemies[e];
      if (circleHit(state.player.x, state.player.y, PLAYER.radius, enemy.x, enemy.y, enemy.radius)) {
        const died = damagePlayer();
        events |= EVENT_HIT;
        destroyEnemy(e, false);
        if (died && state.lives <= 0) events |= EVENT_OVER;
        if (state.lives <= 0) break;
      }
    }
    // Enemy bullets vs the player.
    for (let b = state.enemyBullets.length - 1; b >= 0; b -= 1) {
      const bullet = state.enemyBullets[b];
      if (circleHit(state.player.x, state.player.y, PLAYER.radius - 3, bullet.x, bullet.y, 6)) {
        state.enemyBullets.splice(b, 1);
        const died = damagePlayer();
        events |= EVENT_HIT;
        if (died && state.lives <= 0) events |= EVENT_OVER;
        if (state.lives <= 0) break;
      }
    }
    // Power-ups vs the player.
    for (let p = state.powerups.length - 1; p >= 0; p -= 1) {
      const powerup = state.powerups[p];
      if (circleHit(state.player.x, state.player.y, PLAYER.radius + 6, powerup.x, powerup.y, POWERUP.radius)) {
        applyPowerup(powerup.kind);
        explode(powerup.x, powerup.y, '#ffd166', 14);
        state.powerups.splice(p, 1);
        events |= EVENT_POWERUP;
      }
    }
    return events;
  }

  function applyPowerup(kind) {
    const player = state.player;
    if (kind === 'double') {
      player.weapon = 'double';
      player.weaponTime = POWERUP.doubleTime;
    } else if (kind === 'triple') {
      player.weapon = 'triple';
      player.weaponTime = POWERUP.tripleTime;
    } else if (kind === 'shield') {
      player.shield = POWERUP.shieldHits;
    } else if (kind === 'life') {
      state.lives = Math.min(PLAYER.maxLives, state.lives + 1);
    }
  }

  function stepPowerups(dt) {
    for (let i = state.powerups.length - 1; i >= 0; i -= 1) {
      const powerup = state.powerups[i];
      powerup.y += POWERUP.fallSpeed * dt;
      powerup.age += dt;
      if (powerup.y > FIELD.height + 30) state.powerups.splice(i, 1);
    }
  }

  function stepParticles(dt) {
    for (let i = state.particles.length - 1; i >= 0; i -= 1) {
      const particle = state.particles[i];
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      particle.vx *= 0.98;
      particle.vy *= 0.98;
      particle.life -= dt;
      if (particle.life <= 0) state.particles.splice(i, 1);
    }
  }

  function stepWaves(dt) {
    if (state.wavePhase === 'banner') {
      state.waveTimer -= dt;
      if (state.waveTimer <= 0) state.wavePhase = 'spawning';
      return 0;
    }
    if (state.wavePhase === 'spawning') {
      if (state.spawnQueue > 0) {
        state.spawnTimer -= dt;
        if (state.spawnTimer <= 0) {
          spawnFromQueue();
          state.spawnQueue -= 1;
          const interval = Math.max(
            WAVE.minInterval,
            WAVE.spawnInterval * Math.pow(WAVE.intervalScale, state.wave - 1),
          );
          state.spawnTimer = interval;
        }
      } else if (state.enemies.length === 0) {
        state.wavePhase = 'clear';
        state.waveTimer = 1.4;
        state.score += WAVE.clearBonus;
        return EVENT_WAVE_CLEAR;
      }
      return 0;
    }
    // Clear lull, then the next wave.
    state.waveTimer -= dt;
    if (state.waveTimer <= 0) startWave(state.wave + 1);
    return 0;
  }

  return {
    state,

    reset() {
      state.time = 0;
      state.bullets = [];
      state.enemyBullets = [];
      state.enemies = [];
      state.powerups = [];
      state.particles = [];
      state.score = 0;
      state.combo = 1;
      state.comboTimer = 0;
      state.lives = LIVES;
      state.shake = 0;
      state.kills = 0;
      makeStars();
      resetPlayer();
      startWave(1);
    },

    /** Advance the world one fixed step. Returns a bitmask of EVENT_* that fired. */
    step(dt, steer, firing, mouseTarget) {
      state.time += dt;
      if (state.comboTimer > 0) {
        state.comboTimer -= dt;
        if (state.comboTimer <= 0) state.combo = 1;
      }
      if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 40);
      for (const star of state.stars) {
        star.y += (14 + star.layer * 26) * dt;
        star.twinkle += dt * 3;
        if (star.y > FIELD.height + 2) {
          star.y = -2;
          star.x = random.range(0, FIELD.width);
        }
      }
      let events = stepWaves(dt);
      stepPlayer(dt, steer, firing, mouseTarget);
      stepEnemies(dt);
      stepBullets(dt);
      stepPowerups(dt);
      stepParticles(dt);
      events |= stepCollisions();
      return events;
    },
  };
}
