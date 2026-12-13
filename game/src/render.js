// Golden Hook Lagoon — the renderer: one canvas, painted every frame from the world.
// The scene is a sunset lake: sky, sun, hills, a wooden dock, an angler, and the water
// with its fish, weeds and ripples. Panels are drawn on the canvas so the game needs
// no DOM beyond the canvas itself.

import { ANGLER, CAST, DAY_SECONDS, FIELD, FIGHT, PALETTE, WATER_Y } from './config.js';
import { PHASE_AIM, PHASE_BITE, PHASE_CAUGHT, PHASE_FIGHT, PHASE_FLYING, PHASE_WAITING } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_SHOP = 'shop';
export const SCREEN_OVER = 'over';

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function hexToRgb(hex) {
  const value = Number.parseInt(hex.slice(1), 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

function mix(hexA, hexB, t) {
  const a = hexToRgb(hexA);
  const b = hexToRgb(hexB);
  return `rgb(${Math.round(lerp(a[0], b[0], t))}, ${Math.round(lerp(a[1], b[1], t))}, ${Math.round(lerp(a[2], b[2], t))})`;
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let time = 0;

  function fit() {
    const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
    canvas.width = Math.round(FIELD.width * scale * window.devicePixelRatio);
    canvas.height = Math.round(FIELD.height * scale * window.devicePixelRatio);
    ctx.setTransform(canvas.width / FIELD.width, 0, 0, canvas.height / FIELD.height, 0, 0);
  }
  fit();
  window.addEventListener('resize', fit);

  function drawSky(state) {
    // The day slides from golden afternoon into sunset as the clock runs down.
    const progress = 1 - state.timeLeft / DAY_SECONDS;
    const sky = ctx.createLinearGradient(0, 0, 0, WATER_Y);
    sky.addColorStop(0, mix(PALETTE.skyTop, '#1c2340', progress * 0.7));
    sky.addColorStop(0.55, mix(PALETTE.skyMid, '#c65a3c', progress * 0.8));
    sky.addColorStop(1, mix(PALETTE.skyLow, '#e88a4f', progress * 0.6));
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, FIELD.width, WATER_Y);

    // The sun sinks toward the hills as the day ends.
    const sunX = 980;
    const sunY = 96 + progress * 120;
    const glow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 130);
    glow.addColorStop(0, PALETTE.sunGlow);
    glow.addColorStop(1, 'rgba(255, 201, 92, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(sunX - 130, sunY - 130, 260, 260);
    ctx.fillStyle = PALETTE.sun;
    ctx.beginPath();
    ctx.arc(sunX, sunY, 42, 0, Math.PI * 2);
    ctx.fill();

    // Slow clouds.
    ctx.fillStyle = 'rgba(255, 235, 205, 0.75)';
    for (let index = 0; index < 4; index += 1) {
      const cx = ((index * 340 + time * (6 + index * 2)) % 1400) - 80;
      const cy = 52 + index * 34;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 64, 15, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 44, cy + 6, 46, 12, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Hills and a pine line on the far bank.
    ctx.fillStyle = PALETTE.hillFar;
    ctx.beginPath();
    ctx.moveTo(0, WATER_Y);
    ctx.quadraticCurveTo(320, 190, 640, WATER_Y);
    ctx.quadraticCurveTo(960, 230, 1280, WATER_Y);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.hillNear;
    ctx.beginPath();
    ctx.moveTo(0, WATER_Y);
    ctx.quadraticCurveTo(420, 238, 900, WATER_Y);
    ctx.quadraticCurveTo(1120, 252, 1280, WATER_Y);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.tree;
    for (let index = 0; index < 14; index += 1) {
      const tx = 620 + index * 48;
      const ty = 268 - (index % 3) * 5;
      ctx.beginPath();
      ctx.moveTo(tx, ty - 26);
      ctx.lineTo(tx - 11, ty);
      ctx.lineTo(tx + 11, ty);
      ctx.closePath();
      ctx.fill();
    }
  }

  function drawWater(state) {
    const water = ctx.createLinearGradient(0, WATER_Y, 0, FIELD.height);
    water.addColorStop(0, PALETTE.waterTop);
    water.addColorStop(1, PALETTE.waterDeep);
    ctx.fillStyle = water;
    ctx.fillRect(0, WATER_Y, FIELD.width, FIELD.height - WATER_Y);

    // Sun glitter on the surface.
    ctx.fillStyle = PALETTE.waterShine;
    for (let index = 0; index < 26; index += 1) {
      const gx = 880 + ((index * 53) % 320) - 40 + Math.sin(time * 1.4 + index) * 8;
      const gy = WATER_Y + 8 + ((index * 29) % 26);
      ctx.fillRect(gx, gy, 26 - (index % 3) * 6, 2);
    }

    // Sandy bottom, rocks and swaying weeds.
    ctx.fillStyle = PALETTE.sand;
    ctx.beginPath();
    ctx.moveTo(0, 690);
    ctx.quadraticCurveTo(400, 668, 800, 688);
    ctx.quadraticCurveTo(1080, 700, 1280, 682);
    ctx.lineTo(1280, FIELD.height);
    ctx.lineTo(0, FIELD.height);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.rock;
    for (const [rx, ry, rr] of [[420, 676, 22], [468, 684, 14], [900, 680, 26], [1060, 690, 16], [700, 694, 12]]) {
      ctx.beginPath();
      ctx.ellipse(rx, ry, rr, rr * 0.55, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = PALETTE.weed;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    for (let index = 0; index < 9; index += 1) {
      const wx = 300 + index * 104;
      const sway = Math.sin(time * 1.1 + index * 1.7) * 10;
      ctx.beginPath();
      ctx.moveTo(wx, 692);
      ctx.quadraticCurveTo(wx + sway, 640, wx + sway * 1.6, 606 - (index % 3) * 12);
      ctx.stroke();
    }

    // Rolling surface waves.
    ctx.strokeStyle = 'rgba(220, 240, 255, 0.5)';
    ctx.lineWidth = 2;
    for (let row = 0; row < 3; row += 1) {
      ctx.beginPath();
      for (let x = 0; x <= FIELD.width; x += 16) {
        const y = WATER_Y + 4 + row * 7 + Math.sin(x * 0.02 + time * 1.6 + row * 2) * 2.5;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  }

  function drawDock() {
    // The dock juts from the left bank; the angler stands at its end.
    ctx.fillStyle = PALETTE.dockDark;
    ctx.fillRect(88, 268, 150, 14);
    ctx.fillStyle = PALETTE.dock;
    for (let index = 0; index < 5; index += 1) {
      ctx.fillRect(92 + index * 30, 258, 26, 12);
    }
    ctx.fillStyle = PALETTE.dockLight;
    ctx.fillRect(92, 258, 146, 3);
    ctx.fillStyle = PALETTE.dockDark;
    ctx.fillRect(110, 282, 10, 26);
    ctx.fillRect(200, 282, 10, 26);
    // A bucket and a tackle box wait by the angler's feet.
    ctx.fillStyle = '#8a94a6';
    ctx.fillRect(96, 244, 20, 14);
    ctx.fillStyle = '#c94f42';
    ctx.fillRect(120, 250, 22, 10);
  }

  function drawAngler(state, screen) {
    const bend = state.phase === PHASE_FIGHT ? 0.35 : 0;
    const ax = ANGLER.x;
    const ay = ANGLER.y;
    // Legs, body, head and a wide-brimmed hat.
    ctx.strokeStyle = '#2e3442';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(ax - 4, ay + 34);
    ctx.lineTo(ax - 2, ay + 12);
    ctx.moveTo(ax + 8, ay + 34);
    ctx.lineTo(ax + 4, ay + 12);
    ctx.stroke();
    ctx.fillStyle = '#3f7d5a';
    ctx.fillRect(ax - 12, ay - 14, 26, 28);
    ctx.fillStyle = '#e8b98a';
    ctx.beginPath();
    ctx.arc(ax + 2, ay - 22, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c9a227';
    ctx.beginPath();
    ctx.ellipse(ax + 2, ay - 28, 15, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(ax - 5, ay - 38, 14, 11);
    // The rod, bent toward the water while a fish fights.
    const tipX = ANGLER.rodTipX - bend * 40;
    const tipY = ANGLER.rodTipY + bend * 46;
    ctx.strokeStyle = '#7a5230';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(ax + 8, ay - 8);
    ctx.quadraticCurveTo(ax + 34, ay - 44, tipX, tipY);
    ctx.stroke();
    // The line, from the rod tip down to the bobber.
    const bobber = state.bobber;
    if (bobber.state !== 'idle') {
      ctx.strokeStyle = PALETTE.line;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(tipX, tipY);
      const midX = (tipX + bobber.x) / 2;
      const midY = Math.max(tipY, bobber.y) - 26 - (state.phase === PHASE_FIGHT ? 10 : 0);
      ctx.quadraticCurveTo(midX, midY, bobber.x, bobber.y - 4);
      ctx.stroke();
    }
    // The aim marker while the angler is choosing where to cast (play screen only).
    if (screen === SCREEN_PLAY && state.phase === PHASE_AIM) {
      const aim = state.aimX;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.setLineDash([6, 6]);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(aim, WATER_Y, 16 + Math.sin(time * 4) * 3, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
      ctx.font = '600 13px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('CAST HERE', aim, WATER_Y - 26);
    }
  }

  function drawFish(fish, surface) {
    const species = fish.species;
    const leapY = fish.leapY || 0;
    const y = surface ? WATER_Y + 46 + Math.sin(fish.wobble * 2) * 8 : fish.y - leapY;
    const tail = Math.sin(fish.wobble * 2.4) * 0.35;
    ctx.save();
    ctx.translate(fish.x, y);
    ctx.scale(fish.dir, 1);
    ctx.rotate(Math.sin(fish.wobble) * 0.06);
    const half = fish.size / 2;
    // Tail, wagging.
    ctx.fillStyle = species.fin;
    ctx.beginPath();
    ctx.moveTo(-half + 4, 0);
    ctx.lineTo(-half - 14, -9 - tail * 14);
    ctx.lineTo(-half - 14, 9 + tail * 14);
    ctx.closePath();
    ctx.fill();
    // Body and belly.
    ctx.fillStyle = species.body;
    ctx.beginPath();
    ctx.ellipse(0, 0, half, half * 0.52, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = species.belly;
    ctx.beginPath();
    ctx.ellipse(2, half * 0.2, half * 0.8, half * 0.28, 0, 0, Math.PI * 2);
    ctx.fill();
    // Dorsal fin and stripes for the perch and koi.
    ctx.fillStyle = species.fin;
    ctx.beginPath();
    ctx.moveTo(-half * 0.2, -half * 0.45);
    ctx.lineTo(half * 0.25, -half * 0.45);
    ctx.lineTo(half * 0.05, -half * 0.8);
    ctx.closePath();
    ctx.fill();
    if (species.id === 'perch' || species.id === 'koi') {
      ctx.strokeStyle = 'rgba(60, 30, 10, 0.45)';
      ctx.lineWidth = 3;
      for (const stripe of [-0.35, 0, 0.35]) {
        ctx.beginPath();
        ctx.moveTo(half * stripe, -half * 0.42);
        ctx.lineTo(half * stripe, half * 0.42);
        ctx.stroke();
      }
    }
    if (species.id === 'marlin') {
      // The legend's long bill.
      ctx.strokeStyle = species.body;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(half, 0);
      ctx.lineTo(half + 22, -2);
      ctx.stroke();
    }
    if (species.id === 'catfish') {
      ctx.strokeStyle = species.belly;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(half - 2, -3);
      ctx.lineTo(half + 12, -8);
      ctx.moveTo(half - 2, 3);
      ctx.lineTo(half + 12, 8);
      ctx.stroke();
    }
    // Eye.
    ctx.fillStyle = '#101418';
    ctx.beginPath();
    ctx.arc(half * 0.55, -half * 0.12, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(half * 0.55 + 1, -half * 0.12 - 1, 1.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawBobber(state) {
    const bobber = state.bobber;
    if (bobber.state === 'idle') return;
    const y = bobber.y + (bobber.dip || 0);
    // Ripple rings where the bobber sits.
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
    ctx.lineWidth = 2;
    for (const [radius, alpha] of [[14, 0.7], [24, 0.4], [34, 0.2]]) {
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      ctx.ellipse(bobber.x, WATER_Y + 2, radius + Math.sin(time * 2 + radius) * 2, 5, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = PALETTE.bobberWhite;
    ctx.beginPath();
    ctx.arc(bobber.x, y - 6, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.bobber;
    ctx.beginPath();
    ctx.arc(bobber.x, y - 12, 8, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#222';
    ctx.fillRect(bobber.x - 1, y - 22, 2, 6);
    if (state.phase === PHASE_BITE) {
      ctx.fillStyle = '#ffd23e';
      ctx.font = '900 44px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('!', bobber.x, y - 44 - Math.sin(time * 12) * 4);
    }
  }

  function drawParticles(state) {
    for (const particle of state.particles) {
      const alpha = Math.max(0, particle.life / particle.maxLife);
      if (particle.kind === 'splash') {
        ctx.fillStyle = `rgba(214, 238, 255, ${alpha})`;
        ctx.beginPath();
        ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
        ctx.fill();
      } else if (particle.kind === 'sparkle') {
        ctx.fillStyle = `rgba(255, 215, 90, ${alpha})`;
        ctx.beginPath();
        ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
        ctx.fill();
      } else if (particle.kind === 'ring') {
        ctx.strokeStyle = `rgba(255, 255, 255, ${alpha * 0.7})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(particle.x, WATER_Y + 2, particle.size, particle.size * 0.28, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }

  function drawHud(state, best) {
    // Top bar: coins, creel, rod and bait, and the sun dial of the day.
    ctx.fillStyle = PALETTE.panel;
    ctx.fillRect(0, 0, FIELD.width, 46);
    ctx.fillStyle = PALETTE.gold;
    ctx.font = '700 20px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`◉ ${state.coins} coins`, 18, 31);
    ctx.fillStyle = PALETTE.text;
    ctx.font = '600 16px system-ui, sans-serif';
    ctx.fillText(`Creel ${state.catches.length}/${state.creelCapacity} fish`, 210, 30);
    ctx.fillText(`${state.rod.name} · ${state.bait.name}`, 400, 30);
    const minutes = Math.max(0, Math.ceil(state.timeLeft));
    const mm = Math.floor(minutes / 60);
    const ss = String(minutes % 60).padStart(2, '0');
    ctx.textAlign = 'right';
    ctx.fillStyle = state.timeLeft < 30 ? PALETTE.danger : PALETTE.text;
    ctx.font = '700 20px system-ui, sans-serif';
    ctx.fillText(`☀ ${mm}:${ss} left`, FIELD.width - 18, 31);
    ctx.textAlign = 'left';
    // Day progress as a thin sunset strip under the bar.
    const progress = 1 - state.timeLeft / DAY_SECONDS;
    const strip = ctx.createLinearGradient(0, 0, FIELD.width, 0);
    strip.addColorStop(0, PALETTE.gold);
    strip.addColorStop(1, '#e5534b');
    ctx.fillStyle = strip;
    ctx.fillRect(0, 46, FIELD.width * progress, 4);
    // The running message, low over the water.
    if (state.messageTimer > 0 && state.message) {
      ctx.font = '600 18px system-ui, sans-serif';
      const width = ctx.measureText(state.message).width + 28;
      ctx.fillStyle = 'rgba(10, 16, 30, 0.8)';
      ctx.beginPath();
      ctx.roundRect((FIELD.width - width) / 2, 640, width, 34, 8);
      ctx.fill();
      ctx.fillStyle = PALETTE.text;
      ctx.textAlign = 'center';
      ctx.fillText(state.message, FIELD.width / 2, 663);
      ctx.textAlign = 'left';
    }
    // Best day, quietly in the corner.
    if (best > 0) {
      ctx.fillStyle = PALETTE.muted;
      ctx.font = '600 13px system-ui, sans-serif';
      ctx.fillText(`Best day: ${best} coins`, 18, FIELD.height - 12);
    }
  }

  function drawFight(state) {
    if (state.phase !== PHASE_FIGHT || !state.hooked) return;
    const fish = state.hooked;
    const panelX = 430;
    const panelY = 96;
    ctx.fillStyle = PALETTE.panel;
    ctx.beginPath();
    ctx.roundRect(panelX, panelY, 420, 118, 12);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = PALETTE.text;
    ctx.font = '700 18px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`Fighting: ${fish.species.name}`, panelX + 18, panelY + 28);
    // Tension bar — red when the line is about to snap.
    ctx.fillStyle = '#2a3040';
    ctx.fillRect(panelX + 18, panelY + 44, 384, 16);
    const tensionRatio = state.tension / FIGHT.snapTension;
    ctx.fillStyle = tensionRatio > 0.75 ? PALETTE.danger : tensionRatio > 0.45 ? PALETTE.gold : PALETTE.good;
    ctx.fillRect(panelX + 18, panelY + 44, 384 * tensionRatio, 16);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '600 13px system-ui, sans-serif';
    ctx.fillText('LINE TENSION — ease off before it snaps!', panelX + 18, panelY + 78);
    // Distance bar: how far the fish still is from the dock.
    ctx.fillStyle = '#2a3040';
    ctx.fillRect(panelX + 18, panelY + 88, 384, 10);
    ctx.fillStyle = '#6fc3ff';
    ctx.fillRect(panelX + 18, panelY + 88, 384 * (1 - state.distance / 100), 10);
    ctx.fillStyle = PALETTE.text;
    ctx.font = '600 13px system-ui, sans-serif';
    ctx.fillText(state.stamina <= 0 ? 'It is tiring — keep reeling!' : 'Hold SPACE to reel', panelX + 18, panelY + 112);
    ctx.textAlign = 'left';
  }

  function drawCatchCard(state) {
    if (state.phase !== PHASE_CAUGHT || !state.lastCatch) return;
    const entry = state.lastCatch;
    const panelX = 440;
    const panelY = 150;
    ctx.fillStyle = PALETTE.panel;
    ctx.beginPath();
    ctx.roundRect(panelX, panelY, 400, 190, 14);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = PALETTE.gold;
    ctx.font = '900 26px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('CAUGHT!', FIELD.width / 2, panelY + 40);
    ctx.fillStyle = PALETTE.text;
    ctx.font = '700 22px system-ui, sans-serif';
    ctx.fillText(entry.name, FIELD.width / 2, panelY + 78);
    ctx.font = '600 17px system-ui, sans-serif';
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(`${entry.weight.toFixed(1)} kg`, FIELD.width / 2, panelY + 108);
    ctx.fillStyle = PALETTE.gold;
    ctx.font = '700 20px system-ui, sans-serif';
    ctx.fillText(`+${entry.value} coins  ·  ${state.catches.length}/${state.creelCapacity} in creel`, FIELD.width / 2, panelY + 142);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '600 14px system-ui, sans-serif';
    ctx.fillText('Press SPACE to keep fishing', FIELD.width / 2, panelY + 172);
    ctx.textAlign = 'left';
  }

  function drawLog(state) {
    // The catch log down the right edge: what the day was worth, fish by fish.
    if (state.log.length === 0) return;
    ctx.fillStyle = 'rgba(10, 16, 30, 0.72)';
    ctx.beginPath();
    ctx.roundRect(1000, 60, 262, 30 + state.log.length * 20, 10);
    ctx.fill();
    ctx.fillStyle = PALETTE.gold;
    ctx.font = '700 14px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText("TODAY'S CATCH", 1014, 82);
    ctx.fillStyle = PALETTE.text;
    ctx.font = '600 13px system-ui, sans-serif';
    state.log.slice(0, 6).forEach((line, index) => {
      ctx.fillText(line, 1014, 104 + index * 20);
    });
  }

  function drawShop(state) {
    ctx.fillStyle = 'rgba(8, 12, 24, 0.72)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    const panelX = 290;
    const panelY = 80;
    ctx.fillStyle = PALETTE.panel;
    ctx.beginPath();
    ctx.roundRect(panelX, panelY, 700, 540, 14);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = PALETTE.gold;
    ctx.font = '900 28px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('LAKESIDE TACKLE SHOP', FIELD.width / 2, panelY + 44);
    ctx.fillStyle = PALETTE.text;
    ctx.font = '700 18px system-ui, sans-serif';
    ctx.fillText(`Your coins: ${state.coins}`, FIELD.width / 2, panelY + 74);
    state.shop.forEach((item, index) => {
      const y = panelY + 100 + index * 56;
      ctx.fillStyle = item.owned ? 'rgba(125, 220, 138, 0.14)' : 'rgba(255, 255, 255, 0.06)';
      ctx.beginPath();
      ctx.roundRect(panelX + 24, y, 652, 48, 8);
      ctx.fill();
      ctx.fillStyle = PALETTE.text;
      ctx.font = '700 16px system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(`${index + 1}. ${item.name}`, panelX + 40, y + 20);
      ctx.fillStyle = PALETTE.muted;
      ctx.font = '600 13px system-ui, sans-serif';
      ctx.fillText(item.desc, panelX + 40, y + 38);
      ctx.textAlign = 'right';
      ctx.fillStyle = item.owned ? PALETTE.good : PALETTE.gold;
      ctx.font = '700 16px system-ui, sans-serif';
      ctx.fillText(item.owned ? 'OWNED' : `${item.price} coins`, panelX + 652, y + 29);
      ctx.textAlign = 'left';
    });
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '600 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Press 1–7 to buy · B or Esc to close (the clock pauses while you shop)', FIELD.width / 2, panelY + 512);
    ctx.textAlign = 'left';
  }

  function drawTitle(state, best) {
    ctx.fillStyle = 'rgba(10, 14, 28, 0.45)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.gold;
    ctx.font = '900 64px system-ui, sans-serif';
    ctx.fillText('GOLDEN HOOK', FIELD.width / 2, 170);
    ctx.fillStyle = PALETTE.text;
    ctx.font = '900 64px system-ui, sans-serif';
    ctx.fillText('LAGOON', FIELD.width / 2, 238);
    ctx.fillStyle = '#ffe9b0';
    ctx.font = '600 21px system-ui, sans-serif';
    ctx.fillText('A quiet lake, a patient angler, and one legendary fish.', FIELD.width / 2, 282);
    const panelY = 330;
    ctx.fillStyle = PALETTE.panel;
    ctx.beginPath();
    ctx.roundRect(300, panelY, 680, 168, 12);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = PALETTE.text;
    ctx.font = '600 17px system-ui, sans-serif';
    ctx.fillText('← → or mouse — aim your cast', FIELD.width / 2, panelY + 34);
    ctx.fillText('SPACE or click — cast · hook the bite · hold to reel', FIELD.width / 2, panelY + 64);
    ctx.fillText('B — tackle shop · M — sound · P — pause', FIELD.width / 2, panelY + 94);
    ctx.fillText('Catch fish before sunset — the Sunset Marlin only bites at dusk.', FIELD.width / 2, panelY + 124);
    ctx.fillStyle = PALETTE.gold;
    ctx.font = '700 19px system-ui, sans-serif';
    const blink = Math.sin(time * 3) > -0.2 ? 1 : 0.35;
    ctx.globalAlpha = blink;
    ctx.fillText('Press ENTER or click to start the day', FIELD.width / 2, panelY + 158);
    ctx.globalAlpha = 1;
    if (best > 0) {
      ctx.fillStyle = PALETTE.muted;
      ctx.font = '600 15px system-ui, sans-serif';
      ctx.fillText(`Best day so far: ${best} coins`, FIELD.width / 2, 560);
    }
    ctx.textAlign = 'left';
  }

  function drawOver(state, best) {
    ctx.fillStyle = 'rgba(8, 12, 24, 0.66)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    const panelX = 330;
    const panelY = 90;
    ctx.fillStyle = PALETTE.panel;
    ctx.beginPath();
    ctx.roundRect(panelX, panelY, 620, 520, 14);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.gold;
    ctx.font = '900 34px system-ui, sans-serif';
    ctx.fillText('THE SUN HAS SET', FIELD.width / 2, panelY + 52);
    ctx.fillStyle = PALETTE.text;
    ctx.font = '700 20px system-ui, sans-serif';
    ctx.fillText(`You caught ${state.catches.length} fish today`, FIELD.width / 2, panelY + 90);
    ctx.fillStyle = PALETTE.gold;
    ctx.font = '900 44px system-ui, sans-serif';
    ctx.fillText(`${state.coins} coins`, FIELD.width / 2, panelY + 148);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '600 15px system-ui, sans-serif';
    ctx.fillText("The day's catch — what it was worth:", FIELD.width / 2, panelY + 184);
    ctx.fillStyle = PALETTE.text;
    ctx.font = '600 16px system-ui, sans-serif';
    const lines = state.log.slice(0, 8);
    if (lines.length === 0) ctx.fillText('No fish today — the lake keeps its secrets.', FIELD.width / 2, panelY + 216);
    lines.forEach((line, index) => {
      ctx.fillText(line, FIELD.width / 2, panelY + 216 + index * 24);
    });
    if (state.catches.length > 0) {
      const bestCatch = [...state.catches].sort((a, b) => b.value - a.value)[0];
      ctx.fillStyle = PALETTE.gold;
      ctx.font = '700 17px system-ui, sans-serif';
      ctx.fillText(`Best catch: ${bestCatch.name} — ${bestCatch.weight.toFixed(1)} kg — ${bestCatch.value} coins`, FIELD.width / 2, panelY + 430);
    }
    if (best > 0) {
      ctx.fillStyle = PALETTE.muted;
      ctx.font = '600 15px system-ui, sans-serif';
      ctx.fillText(`Best day ever: ${best} coins`, FIELD.width / 2, panelY + 458);
    }
    ctx.fillStyle = PALETTE.text;
    ctx.font = '700 18px system-ui, sans-serif';
    const blink = Math.sin(time * 3) > -0.2 ? 1 : 0.35;
    ctx.globalAlpha = blink;
    ctx.fillText('Press ENTER to fish another day', FIELD.width / 2, panelY + 492);
    ctx.globalAlpha = 1;
    ctx.textAlign = 'left';
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(8, 12, 24, 0.6)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.fillStyle = PALETTE.text;
    ctx.font = '900 44px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PAUSED', FIELD.width / 2, FIELD.height / 2);
    ctx.font = '600 18px system-ui, sans-serif';
    ctx.fillText('Press P or SPACE to keep fishing', FIELD.width / 2, FIELD.height / 2 + 36);
    ctx.textAlign = 'left';
  }

  function draw(state, screen, best, paused) {
    time += 1 / 60;
    drawSky(state);
    drawWater(state);
    for (const fish of state.fish) {
      if (fish.state === 'hooked') continue;
      drawFish(fish);
    }
    if (state.hooked) drawFish(state.hooked, true);
    drawDock();
    drawAngler(state, screen);
    drawBobber(state);
    drawParticles(state);
    if (screen === SCREEN_PLAY || screen === SCREEN_SHOP) {
      drawHud(state, best);
      drawLog(state);
      drawFight(state);
      drawCatchCard(state);
    }
    if (screen === SCREEN_TITLE) drawTitle(state, best);
    if (screen === SCREEN_SHOP) drawShop(state);
    if (screen === SCREEN_OVER) drawOver(state, best);
    if (paused) drawPaused();
  }

  return { draw };
}
