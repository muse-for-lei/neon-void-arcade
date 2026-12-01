// NEON VOID's renderer: a deep-space backdrop with nebulae and parallax stars, neon-glow
// ships and bullets, particle explosions, screen shake, and a HUD that reads at a glance:
// big score top-centre, lives top-left, wave top-right, combo and weapon bottom-left.

import { ENEMY, FIELD, FONT, FONT_BODY, PALETTE, PLAYER, POWERUP } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const POWERUP_LABEL = { double: '2X', triple: '3X', shield: 'SH', life: '+1' };
const POWERUP_COLOR = { double: '#22e6ff', triple: '#ffd166', shield: '#4dff88', life: '#ff5c8a' };

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const nebula = document.createElement('canvas');
  nebula.width = FIELD.width;
  nebula.height = FIELD.height;
  paintNebula(nebula.getContext('2d'));

  function paintNebula(g) {
    const gradient = g.createLinearGradient(0, 0, 0, FIELD.height);
    gradient.addColorStop(0, PALETTE.backdropTop);
    gradient.addColorStop(1, PALETTE.backdropBottom);
    g.fillStyle = gradient;
    g.fillRect(0, 0, FIELD.width, FIELD.height);
    const blobs = [
      [240, 170, 320, PALETTE.nebulaA],
      [1020, 260, 380, PALETTE.nebulaB],
      [640, 560, 420, PALETTE.nebulaC],
      [1100, 640, 260, PALETTE.nebulaA],
      [120, 620, 240, PALETTE.nebulaB],
    ];
    for (const [x, y, radius, color] of blobs) {
      const blob = g.createRadialGradient(x, y, 0, x, y, radius);
      blob.addColorStop(0, color);
      blob.addColorStop(1, 'rgba(0,0,0,0)');
      g.globalAlpha = 0.55;
      g.fillStyle = blob;
      g.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    }
    g.globalAlpha = 1;
  }

  function fitCanvas() {
    const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
    canvas.width = Math.floor(FIELD.width * scale * window.devicePixelRatio);
    canvas.height = Math.floor(FIELD.height * scale * window.devicePixelRatio);
    canvas.style.width = `${Math.floor(FIELD.width * scale)}px`;
    canvas.style.height = `${Math.floor(FIELD.height * scale)}px`;
    return { scale, dpr: window.devicePixelRatio };
  }

  function drawBackground(state) {
    ctx.drawImage(nebula, 0, 0);
    for (const star of state.stars) {
      const alpha = 0.35 + 0.65 * Math.abs(Math.sin(star.twinkle));
      ctx.globalAlpha = alpha * (0.4 + star.layer * 0.3);
      ctx.fillStyle = star.layer === 2 ? '#cfe9ff' : '#ffffff';
      ctx.fillRect(star.x, star.y, star.size, star.size);
    }
    ctx.globalAlpha = 1;
  }

  function drawShip(x, y, scale, color, tilt) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(tilt);
    ctx.scale(scale, scale);
    ctx.shadowColor = color;
    ctx.shadowBlur = 18;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, -20);
    ctx.lineTo(14, 12);
    ctx.lineTo(6, 8);
    ctx.lineTo(0, 12);
    ctx.lineTo(-6, 8);
    ctx.lineTo(-14, 12);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = PALETTE.playerCore;
    ctx.beginPath();
    ctx.moveTo(0, -12);
    ctx.lineTo(5, 6);
    ctx.lineTo(-5, 6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawEnemy(enemy) {
    const def = ENEMY[enemy.kind];
    ctx.save();
    ctx.translate(enemy.x, enemy.y);
    ctx.shadowColor = def.color;
    ctx.shadowBlur = 16;
    ctx.fillStyle = def.color;
    ctx.strokeStyle = def.color;
    ctx.lineWidth = 2;
    if (enemy.kind === 'patrol') {
      ctx.beginPath();
      ctx.moveTo(0, 18);
      ctx.lineTo(16, -12);
      ctx.lineTo(0, -4);
      ctx.lineTo(-16, -12);
      ctx.closePath();
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 2, 4, 0, Math.PI * 2);
      ctx.fill();
    } else if (enemy.kind === 'weaver') {
      ctx.rotate(Math.sin(enemy.age * 3) * 0.3);
      ctx.beginPath();
      ctx.moveTo(0, -16);
      ctx.lineTo(14, 0);
      ctx.lineTo(0, 16);
      ctx.lineTo(-14, 0);
      ctx.closePath();
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 0, 5, 0, Math.PI * 2);
      ctx.stroke();
    } else if (enemy.kind === 'elite') {
      ctx.rotate(enemy.age * 0.8);
      ctx.beginPath();
      for (let i = 0; i < 6; i += 1) {
        const angle = (i / 6) * Math.PI * 2;
        const px = Math.cos(angle) * 26;
        const py = Math.sin(angle) * 26;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.rotate(-enemy.age * 0.8);
      ctx.fillStyle = '#ffffff';
      ctx.font = `bold 15px ${FONT_BODY}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(enemy.hp), 0, 0);
    } else {
      // Asteroid: a craggy rock, its outline hashed from its anchor so it stays stable.
      ctx.rotate(enemy.rotation);
      ctx.beginPath();
      for (let i = 0; i < 9; i += 1) {
        const angle = (i / 9) * Math.PI * 2;
        const wobble = 0.78 + 0.22 * Math.abs(Math.sin(enemy.anchorX * 0.37 + i * 2.4));
        const px = Math.cos(angle) * enemy.radius * wobble;
        const py = Math.sin(angle) * enemy.radius * wobble;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.beginPath();
      ctx.arc(-6, -4, 7, 0, Math.PI * 2);
      ctx.arc(8, 7, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawBullets(state) {
    ctx.save();
    ctx.lineCap = 'round';
    for (const bullet of state.bullets) {
      ctx.strokeStyle = PALETTE.bullet;
      ctx.shadowColor = PALETTE.bullet;
      ctx.shadowBlur = 10;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(bullet.x, bullet.y + 12);
      ctx.lineTo(bullet.x, bullet.y - 10);
      ctx.stroke();
    }
    for (const bullet of state.enemyBullets) {
      ctx.strokeStyle = PALETTE.enemyBullet;
      ctx.shadowColor = PALETTE.enemyBullet;
      ctx.shadowBlur = 10;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(bullet.x, bullet.y, 5, 0, Math.PI * 2);
      ctx.fillStyle = PALETTE.enemyBullet;
      ctx.fill();
    }
    ctx.restore();
  }

  function drawPowerups(state) {
    for (const powerup of state.powerups) {
      const color = POWERUP_COLOR[powerup.kind];
      const bob = Math.sin(powerup.age * 5) * 3;
      ctx.save();
      ctx.translate(powerup.x, powerup.y + bob);
      ctx.shadowColor = color;
      ctx.shadowBlur = 16;
      ctx.fillStyle = 'rgba(5,1,15,0.9)';
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, POWERUP.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.fillStyle = color;
      ctx.font = `bold 13px ${FONT_BODY}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(POWERUP_LABEL[powerup.kind], 0, 0);
      ctx.restore();
    }
  }

  function drawParticles(state) {
    for (const particle of state.particles) {
      ctx.globalAlpha = Math.max(0, particle.life / particle.maxLife);
      ctx.fillStyle = particle.color;
      ctx.fillRect(particle.x - particle.size / 2, particle.y - particle.size / 2, particle.size, particle.size);
    }
    ctx.globalAlpha = 1;
  }

  function drawLivesIcon(x, y, scale) {
    drawShip(x, y, scale, PALETTE.player, 0);
  }

  function drawHud(state, screen) {
    ctx.textBaseline = 'alphabetic';
    // Score, big and top-centre.
    ctx.save();
    ctx.textAlign = 'center';
    ctx.shadowColor = PALETTE.player;
    ctx.shadowBlur = 18;
    ctx.fillStyle = PALETTE.text;
    ctx.font = `900 44px ${FONT}`;
    ctx.fillText(String(state.score).padStart(6, '0'), FIELD.width / 2, 52);
    ctx.shadowBlur = 0;
    ctx.font = `bold 13px ${FONT_BODY}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('S C O R E', FIELD.width / 2, 74);
    ctx.restore();
    // Lives, top-left as little ships.
    ctx.save();
    ctx.textAlign = 'left';
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 14px ${FONT_BODY}`;
    ctx.fillText('SHIPS', 24, 30);
    for (let i = 0; i < state.lives; i += 1) drawLivesIcon(44 + i * 34, 52, 0.85);
    ctx.restore();
    // Wave, top-right.
    ctx.save();
    ctx.textAlign = 'right';
    ctx.shadowColor = PALETTE.gold;
    ctx.shadowBlur = 12;
    ctx.fillStyle = PALETTE.gold;
    ctx.font = `900 30px ${FONT}`;
    ctx.fillText(`WAVE ${state.wave}`, FIELD.width - 24, 44);
    ctx.shadowBlur = 0;
    ctx.font = `bold 13px ${FONT_BODY}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(`${state.kills} KILLS`, FIELD.width - 24, 66);
    ctx.restore();
    // Combo and weapon, bottom-left.
    if (screen === SCREEN_PLAY) {
      ctx.save();
      ctx.textAlign = 'left';
      if (state.combo > 1) {
        ctx.shadowColor = '#ff2d95';
        ctx.shadowBlur = 14;
        ctx.fillStyle = '#ff2d95';
        ctx.font = `900 26px ${FONT}`;
        ctx.fillText(`COMBO x${state.combo}`, 24, FIELD.height - 46);
        ctx.shadowBlur = 0;
      }
      const weapon = state.player.weapon === 'single' ? 'SINGLE SHOT' : state.player.weapon === 'double' ? `DOUBLE SHOT ${Math.ceil(state.player.weaponTime)}s` : `TRIPLE SHOT ${Math.ceil(state.player.weaponTime)}s`;
      ctx.fillStyle = PALETTE.muted;
      ctx.font = `bold 14px ${FONT_BODY}`;
      ctx.fillText(weapon, 24, FIELD.height - 20);
      if (state.player.shield > 0) {
        ctx.fillStyle = '#4dff88';
        ctx.fillText(`SHIELD x${state.player.shield}`, 220, FIELD.height - 20);
      }
      ctx.restore();
    }
  }

  function drawWaveBanner(state) {
    if (state.wavePhase !== 'banner') return;
    const progress = 1 - state.waveTimer / 1.6;
    const alpha = progress < 0.15 ? progress / 0.15 : progress > 0.8 ? (1 - progress) / 0.2 : 1;
    const scale = 1 + (1 - Math.min(1, progress * 3)) * 0.35;
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
    ctx.translate(FIELD.width / 2, FIELD.height / 2 - 40);
    ctx.scale(scale, scale);
    ctx.textAlign = 'center';
    ctx.shadowColor = PALETTE.gold;
    ctx.shadowBlur = 26;
    ctx.fillStyle = PALETTE.gold;
    ctx.font = `900 64px ${FONT}`;
    ctx.fillText(`WAVE ${state.wave}`, 0, 0);
    ctx.shadowBlur = 0;
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 18px ${FONT_BODY}`;
    ctx.fillText(state.wave === 1 ? 'HOSTILES INBOUND' : 'THEY COME FASTER NOW', 0, 36);
    ctx.restore();
  }

  function panel(x, y, width, height) {
    ctx.save();
    ctx.fillStyle = 'rgba(5,1,15,0.72)';
    ctx.strokeStyle = 'rgba(34,230,255,0.55)';
    ctx.lineWidth = 2;
    ctx.shadowColor = '#22e6ff';
    ctx.shadowBlur = 24;
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, 18);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function drawTitle(state, best) {
    panel(240, 92, 800, 536);
    ctx.save();
    ctx.textAlign = 'center';
    ctx.shadowColor = '#22e6ff';
    ctx.shadowBlur = 30;
    ctx.fillStyle = '#22e6ff';
    ctx.font = `900 92px ${FONT}`;
    ctx.fillText('NEON', FIELD.width / 2, 220);
    ctx.shadowColor = '#ff2d95';
    ctx.fillStyle = '#ff2d95';
    ctx.fillText('VOID', FIELD.width / 2, 312);
    ctx.shadowBlur = 0;
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 20px ${FONT_BODY}`;
    ctx.fillText('A NEON SPACE SHOOTER  ·  SURVIVE THE SWARM', FIELD.width / 2, 356);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `16px ${FONT_BODY}`;
    ctx.fillText('ARROWS / WASD — FLY      SPACE / CLICK — FIRE      MOUSE — STEER', FIELD.width / 2, 408);
    ctx.fillText('P — PAUSE      M — MUTE      Grab 2X · 3X · SHIELD · +1 SHIP', FIELD.width / 2, 436);
    ctx.fillStyle = PALETTE.gold;
    ctx.font = `900 30px ${FONT}`;
    ctx.fillText('PRESS ENTER OR CLICK TO START', FIELD.width / 2, 500);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `bold 16px ${FONT_BODY}`;
    ctx.fillText(best > 0 ? `BEST  ${best}` : 'NO PILOT HAS FLOWN YET — SET THE FIRST RECORD', FIELD.width / 2, 556);
    ctx.fillStyle = PALETTE.player;
    ctx.font = `bold 14px ${FONT_BODY}`;
    ctx.fillText('ELITES SHOOT BACK  ·  CHAIN KILLS FOR COMBO x5  ·  CLEAR A WAVE FOR +250', FIELD.width / 2, 592);
    ctx.restore();
  }

  function drawPaused() {
    ctx.save();
    ctx.fillStyle = 'rgba(5,1,15,0.6)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.text;
    ctx.font = `900 64px ${FONT}`;
    ctx.shadowColor = '#22e6ff';
    ctx.shadowBlur = 24;
    ctx.fillText('PAUSED', FIELD.width / 2, FIELD.height / 2 - 10);
    ctx.shadowBlur = 0;
    ctx.font = `bold 18px ${FONT_BODY}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('PRESS P TO RESUME', FIELD.width / 2, FIELD.height / 2 + 34);
    ctx.restore();
  }

  function drawOver(state, best) {
    panel(280, 130, 720, 460);
    ctx.save();
    ctx.textAlign = 'center';
    ctx.shadowColor = '#ff2d95';
    ctx.shadowBlur = 28;
    ctx.fillStyle = '#ff2d95';
    ctx.font = `900 72px ${FONT}`;
    ctx.fillText('GAME OVER', FIELD.width / 2, 240);
    ctx.shadowBlur = 0;
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `bold 16px ${FONT_BODY}`;
    ctx.fillText(`YOU FELL ON WAVE ${state.wave}  ·  ${state.kills} KILLS`, FIELD.width / 2, 282);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 18px ${FONT_BODY}`;
    ctx.fillText('FINAL SCORE', FIELD.width / 2, 340);
    ctx.shadowColor = PALETTE.player;
    ctx.shadowBlur = 20;
    ctx.font = `900 64px ${FONT}`;
    ctx.fillText(String(state.score), FIELD.width / 2, 412);
    ctx.shadowBlur = 0;
    ctx.fillStyle = state.score >= best && state.score > 0 ? PALETTE.gold : PALETTE.muted;
    ctx.font = `bold 20px ${FONT_BODY}`;
    ctx.fillText(state.score >= best && state.score > 0 ? `★ NEW BEST  ${best} ★` : `BEST  ${best}`, FIELD.width / 2, 462);
    ctx.fillStyle = PALETTE.gold;
    ctx.font = `900 26px ${FONT}`;
    ctx.fillText('PRESS ENTER TO FLY AGAIN', FIELD.width / 2, 528);
    ctx.restore();
  }

  return {
    fitCanvas,

    draw(state, screen, best) {
      const { scale, dpr } = fitCanvas();
      ctx.setTransform(dpr * scale, 0, 0, dpr * scale, 0, 0);
      // Screen shake: a random offset that fades with state.shake.
      if (state.shake > 0) {
        const magnitude = state.shake * 0.6;
        ctx.translate((Math.random() * 2 - 1) * magnitude, (Math.random() * 2 - 1) * magnitude);
      }
      drawBackground(state);
      if (screen !== SCREEN_TITLE) {
        for (const enemy of state.enemies) drawEnemy(enemy);
        drawPowerups(state);
        drawBullets(state);
        if (state.player && screen !== SCREEN_OVER) {
          const blink = state.player.invulnerable > 0 && Math.floor(state.time * 12) % 2 === 0;
          if (!blink) drawShip(state.player.x, state.player.y, 1, PALETTE.player, 0);
          if (state.player.shield > 0) {
            ctx.save();
            ctx.strokeStyle = 'rgba(77,255,136,0.8)';
            ctx.lineWidth = 2;
            ctx.shadowColor = '#4dff88';
            ctx.shadowBlur = 14;
            ctx.beginPath();
            ctx.arc(state.player.x, state.player.y, 30, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
          }
        }
        drawParticles(state);
        drawHud(state, screen);
        if (screen === SCREEN_PLAY) drawWaveBanner(state);
      } else {
        drawParticles(state);
        drawTitle(state, best);
      }
      if (screen === SCREEN_PAUSED) drawPaused();
      if (screen === SCREEN_OVER) drawOver(state, best);
      // Vignette: darken the corners so the neon reads.
      const vignette = ctx.createRadialGradient(
        FIELD.width / 2, FIELD.height / 2, FIELD.height * 0.45,
        FIELD.width / 2, FIELD.height / 2, FIELD.height * 0.95,
      );
      vignette.addColorStop(0, 'rgba(0,0,0,0)');
      vignette.addColorStop(1, 'rgba(0,0,0,0.45)');
      ctx.fillStyle = vignette;
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
    },
  };
}
