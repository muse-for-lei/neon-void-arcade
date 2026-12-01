// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s
// steps (several in a slow frame, none in a fast one), and the renderer paints what is
// there. The game moves between four screens: title, play, paused and game over.
//
// ?seed=N fixes the spawn pattern. ?shot=start|play|powerup|end (with &seed=N) stages that
// scene instead of running the loop, paints it twice and sets window.__shotReady for a
// screenshot.
import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_HIT, EVENT_OVER, EVENT_POWERUP, EVENT_WAVE_CLEAR } from './world.js';
import { ACTION_CONFIRM, ACTION_MUTE, ACTION_PAUSE, createInput } from './input.js';
import { createSound } from './sound.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const sound = createSound();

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
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best);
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
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    sound.unlock();
    announce('Playing. Three ships. Good hunting.');
  }

  function endGame() {
    screen = SCREEN_OVER;
    if (world.state.score > best) {
      best = world.state.score;
      saveBest(best);
    }
    announce(`Game over. Final score ${world.state.score}. Best ${best}. Press Enter to fly again.`);
  }

  function frame(now) {
    const elapsed = Math.min(MAX_FRAME, (now - last) / 1000);
    last = now;
    const actions = input.takeActions();
    for (const action of actions) {
      if (action === ACTION_MUTE) {
        const muted = sound.toggleMute();
        announce(muted ? 'Sound off.' : 'Sound on.');
      }
      if (action === ACTION_PAUSE && screen === SCREEN_PLAY) {
        screen = SCREEN_PAUSED;
        announce('Paused.');
      } else if (action === ACTION_PAUSE && screen === SCREEN_PAUSED) {
        screen = SCREEN_PLAY;
        announce('Resumed.');
      }
      if (action === ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) startGame();
    }
    if (screen === SCREEN_TITLE && input.firing()) startGame();
    if (screen === SCREEN_PLAY) {
      accumulator += elapsed;
      while (accumulator >= STEP) {
        accumulator -= STEP;
        const bulletsBefore = world.state.bullets.length;
        const steer = input.steer();
        const events = world.step(STEP, steer, input.firing(), input.mouseTarget());
        if (world.state.bullets.length > bulletsBefore) sound.shoot();
        if (events & EVENT_HIT) sound.hit();
        if (events & EVENT_POWERUP) sound.powerup();
        if (events & EVENT_WAVE_CLEAR) {
          sound.wave();
          announce(`Wave ${world.state.wave} cleared. Bonus 250.`);
        }
        if (events & EVENT_OVER) {
          sound.explosion();
          endGame();
          break;
        }
      }
    }
    // The mouse steers in the field's own coordinates, whatever the window size.
    const scale = Math.min(window.innerWidth / 1280, window.innerHeight / 720);
    input.setScale(1 / scale, 1 / scale);
    renderer.draw(world.state, screen, best);
    requestAnimationFrame(frame);
  }

  // Clicking the canvas on the title or game-over screen starts (again).
  canvas.addEventListener('mousedown', () => {
    if (screen === SCREEN_TITLE || screen === SCREEN_OVER) startGame();
  });

  requestAnimationFrame(frame);
}

if (shot !== null) runShot(shot);
else runGame();
