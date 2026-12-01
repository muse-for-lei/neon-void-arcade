[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/muse-for-lei/neon-void-arcade/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/muse-for-lei/neon-void-arcade/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

# NEON VOID

A neon space shooter in plain HTML, CSS-free canvas and hand-written ES modules — no
library, no network request, no build step. Open `game/index.html` in desktop Chrome
and fly.

**Play:** Arrows / WASD to fly, Space or mouse click to fire, mouse to steer. Three
enemy kinds (patrol darts, sine-wave weavers, armoured elites that shoot back) plus
tumbling asteroids, in waves that grow faster and denser. Destroyed ships drop
power-ups: double shot, triple shot, shield, extra ship. Chain kills inside 2.5 s to
raise the combo multiplier up to x5; clearing a wave pays +250.

**HUD:** big score top-centre, ships top-left, wave top-right, combo and weapon
bottom-left. Game over shows the final score, the best score and the restart prompt.

**Files:** `game/index.html` boots `game/src/main.js`; `config.js` holds every tuning
number and colour; `world.js` is the simulation (waves, collisions, combo, particles);
`render.js` paints the neon field, ships, HUD and screens; `input.js` reads keyboard
and mouse; `sound.js` synthesizes effects with Web Audio; `random.js` seeds the
spawns; `shots.js` stages deterministic screenshot scenes (`?shot=start|play|powerup|end&seed=N`).

MIT licensed.
