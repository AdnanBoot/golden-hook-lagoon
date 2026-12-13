// Golden Hook Lagoon — the world: the lake, its fish, the cast, the bite, the fight,
// the catch, the shop and the day. The world advances in fixed steps and never draws
// anything; the renderer paints what is here.

import { ANGLER, CAST, CREEL_BASE, DAY_SECONDS, FIGHT, FIELD, SHOP, SPECIES, STEP, WATER_Y } from './config.js';

export const PHASE_AIM = 'aim';
export const PHASE_FLYING = 'flying';
export const PHASE_WAITING = 'waiting';
export const PHASE_BITE = 'bite';
export const PHASE_FIGHT = 'fight';
export const PHASE_CAUGHT = 'caught';
export const PHASE_SHOP = 'shop';
export const PHASE_DAYOVER = 'dayover';

export const EVENT_CAST = 1;
export const EVENT_SPLASH = 2;
export const EVENT_NIBBLE = 4;
export const EVENT_BITE = 8;
export const EVENT_HOOK = 16;
export const EVENT_CATCH = 32;
export const EVENT_SNAP = 64;
export const EVENT_ESCAPE = 128;
export const EVENT_BUY = 256;
export const EVENT_DAYOVER = 512;
export const EVENT_CLICK = 1024;
export const EVENT_REELIN = 2048;

const FISH_TARGET = 7;
const LEAP_CHANCE = 0.0016;

function cloneShop() {
  return SHOP.map((item) => ({ ...item }));
}

export function createWorld(random) {
  const state = {
    phase: PHASE_AIM,
    timeLeft: DAY_SECONDS,
    day: 1,
    coins: 0,
    catches: [],
    log: [],
    aimX: 640,
    rod: cloneShop().find((item) => item.id === 'rod-bamboo'),
    bait: cloneShop().find((item) => item.id === 'bait-worm'),
    shop: cloneShop(),
    creelCapacity: CREEL_BASE,
    fish: [],
    bobber: { x: 0, y: WATER_Y, state: 'idle', flightT: 0, fromX: 0, fromY: 0, toX: 0, toY: 0, dip: 0 },
    interested: null,
    nibbleCount: 0,
    nibbleTimer: 0,
    biteTimer: 0,
    idleTimer: 0,
    hooked: null,
    tension: 0,
    distance: 0,
    stamina: 100,
    lastCatch: null,
    catchTimer: 0,
    particles: [],
    message: '',
    messageTimer: 0,
    best: 0,
    started: false,
  };

  function say(text, seconds = 2.4) {
    state.message = text;
    state.messageTimer = seconds;
  }

  function spawnFish() {
    const species = random.weighted(SPECIES.map((entry) => {
      let rarity = entry.rarity;
      if (entry.id === 'koi' || entry.id === 'marlin') rarity += state.bait.rareBonus;
      return { ...entry, rarity };
    }));
    const dir = random.next() < 0.5 ? -1 : 1;
    return {
      species,
      x: dir > 0 ? random.range(240, 400) : random.range(900, 1240),
      y: random.range(species.depth[0], species.depth[1]),
      dir,
      speed: random.range(species.speed[0], species.speed[1]),
      size: random.range(species.size[0], species.size[1]),
      wobble: random.range(0, Math.PI * 2),
      state: 'swim',
      leap: 0,
      leapVy: 0,
      leapY: 0,
      cooldown: 0,
    };
  }

  function ensureFish() {
    while (state.fish.length < FISH_TARGET) state.fish.push(spawnFish());
  }

  function splash(x, y, count, power) {
    for (let index = 0; index < count; index += 1) {
      state.particles.push({
        x,
        y,
        vx: random.range(-power, power),
        vy: random.range(-power * 1.4, -power * 0.3),
        life: random.range(0.35, 0.7),
        maxLife: 0.7,
        kind: 'splash',
        size: random.range(2, 4.5),
      });
    }
    state.particles.push({ x, y, vx: 0, vy: 0, life: 0.9, maxLife: 0.9, kind: 'ring', size: 6 });
  }

  function sparkles(x, y, count) {
    for (let index = 0; index < count; index += 1) {
      state.particles.push({
        x: x + random.range(-26, 26),
        y: y + random.range(-18, 18),
        vx: random.range(-12, 12),
        vy: random.range(-30, -6),
        life: random.range(0.5, 1),
        maxLife: 1,
        kind: 'sparkle',
        size: random.range(2, 4),
      });
    }
  }

  function reset() {
    state.phase = PHASE_AIM;
    state.timeLeft = DAY_SECONDS;
    state.coins = 0;
    state.catches = [];
    state.log = [];
    state.aimX = 640;
    state.shop = cloneShop();
    state.rod = state.shop.find((item) => item.id === 'rod-bamboo');
    state.bait = state.shop.find((item) => item.id === 'bait-worm');
    state.creelCapacity = CREEL_BASE;
    state.fish = [];
    state.bobber = { x: 0, y: WATER_Y, state: 'idle', flightT: 0, fromX: 0, fromY: 0, toX: 0, toY: 0, dip: 0 };
    state.interested = null;
    state.nibbleCount = 0;
    state.nibbleTimer = 0;
    state.biteTimer = 0;
    state.idleTimer = 0;
    state.hooked = null;
    state.tension = 0;
    state.distance = 0;
    state.stamina = 100;
    state.lastCatch = null;
    state.catchTimer = 0;
    state.particles = [];
    state.message = '';
    state.messageTimer = 0;
    state.started = false;
    ensureFish();
  }

  function startDay() {
    reset();
    state.started = true;
    state.phase = PHASE_AIM;
    say('Cast your line — Space or click. Arrows aim.', 3.5);
  }

  function cast() {
    const maxX = CAST.maxX + state.rod.castBonus;
    const toX = Math.min(state.aimX, maxX);
    state.bobber = {
      x: ANGLER.rodTipX,
      y: ANGLER.rodTipY,
      state: 'flying',
      flightT: 0,
      fromX: ANGLER.rodTipX,
      fromY: ANGLER.rodTipY,
      toX,
      toY: WATER_Y,
      dip: 0,
    };
    state.phase = PHASE_FLYING;
    return EVENT_CAST;
  }

  function reelIn() {
    state.bobber.state = 'idle';
    state.interested = null;
    state.phase = PHASE_AIM;
    say('Line reeled in. Aim and cast again.');
    return EVENT_REELIN;
  }

  function hookFish() {
    const fish = state.interested;
    state.hooked = fish;
    fish.state = 'hooked';
    state.distance = 55;
    state.tension = 18;
    state.stamina = 100;
    state.interested = null;
    state.phase = PHASE_FIGHT;
    say(`Hooked a ${fish.species.name}! Hold SPACE to reel — ease off before the line snaps!`, 3);
    return EVENT_HOOK;
  }

  function catchFish() {
    const fish = state.hooked;
    const weight = random.range(fish.species.weight[0], fish.species.weight[1]);
    const value = Math.round(random.range(fish.species.value[0], fish.species.value[1]));
    const entry = { name: fish.species.name, weight, value, size: fish.size, id: fish.species.id };
    state.catches.push(entry);
    state.coins += value;
    state.log.unshift(`${entry.name} — ${weight.toFixed(1)} kg — +${value} coins`);
    state.lastCatch = entry;
    state.catchTimer = 3.2;
    state.hooked = null;
    state.fish = state.fish.filter((other) => other !== fish);
    sparkles(ANGLER.x + 60, WATER_Y - 40, 18);
    if (state.catches.length >= state.creelCapacity) {
      state.phase = PHASE_CAUGHT;
      say('Creel full! A fine day of fishing.', 3);
      return EVENT_CATCH;
    }
    state.phase = PHASE_CAUGHT;
    return EVENT_CATCH;
  }

  function endDay(reason) {
    state.phase = PHASE_DAYOVER;
    if (state.coins > state.best) state.best = state.coins;
    say(reason, 4);
    return EVENT_DAYOVER;
  }

  function buy(index) {
    const item = state.shop[index];
    if (!item || item.owned) return 0;
    if (state.coins < item.price) {
      say(`Not enough coins for the ${item.name} — ${item.price} needed.`, 2.5);
      return 0;
    }
    state.coins -= item.price;
    item.owned = true;
    if (item.kind === 'rod') state.rod = item;
    if (item.kind === 'bait') state.bait = item;
    if (item.kind === 'creel') state.creelCapacity = item.capacity;
    say(`${item.name} bought and equipped!`, 2.5);
    return EVENT_BUY;
  }

  function stepFish(dt) {
    for (const fish of state.fish) {
      fish.cooldown = Math.max(0, fish.cooldown - dt);
      fish.wobble += dt * 3;
      if (fish.state === 'hooked') continue;
      if (fish.state === 'approach' && state.bobber.state === 'floating') {
        const dx = state.bobber.x - fish.x;
        const dy = state.bobber.y + 6 - fish.y;
        const dist = Math.hypot(dx, dy) || 1;
        const speed = fish.speed * 1.9;
        fish.x += (dx / dist) * speed * dt;
        fish.y += (dy / dist) * speed * dt;
        fish.dir = dx >= 0 ? 1 : -1;
        if (dist < 26) {
          fish.state = 'nibble';
          state.nibbleCount = 0;
          state.nibbleTimer = 0;
        }
        continue;
      }
      if (fish.state === 'nibble') continue;
      // A swimming fish drifts, turns at the banks, and sometimes leaps for joy.
      fish.x += fish.dir * fish.speed * dt;
      fish.y += Math.sin(fish.wobble) * 6 * dt;
      if (fish.x < 250) { fish.x = 250; fish.dir = 1; }
      if (fish.x > 1245) { fish.x = 1245; fish.dir = -1; }
      if (fish.leap > 0) {
        fish.leap -= dt;
        fish.leapVy += 900 * dt;
        fish.leapY += fish.leapVy * dt;
        if (fish.leapY >= 0) {
          fish.leapY = 0;
          fish.leap = 0;
          splash(fish.x, WATER_Y, 8, 60);
        }
      } else if (random.next() < LEAP_CHANCE && fish.y < 420) {
        fish.leap = 0.7;
        fish.leapVy = -260;
        fish.leapY = 0;
      }
    }
    // Keep the lake stocked; a fish that swam far off is replaced.
    state.fish = state.fish.filter((fish) => fish.x > 200 && fish.x < 1290);
    ensureFish();
  }

  function stepParticles(dt) {
    for (const particle of state.particles) {
      particle.life -= dt;
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      if (particle.kind === 'splash') particle.vy += 420 * dt;
      if (particle.kind === 'ring') particle.size += 46 * dt;
    }
    state.particles = state.particles.filter((particle) => particle.life > 0);
  }

  function maybeInterest(dt) {
    if (state.interested) return;
    state.idleTimer += dt;
    if (state.idleTimer < 0.8) return;
    const roll = dt * 0.22 * state.bait.attract;
    if (random.next() > roll) return;
    let best = null;
    let bestDist = 520;
    for (const fish of state.fish) {
      if (fish.state !== 'swim' || fish.cooldown > 0) continue;
      const dist = Math.hypot(fish.x - state.bobber.x, fish.y - state.bobber.y);
      if (dist < bestDist) { bestDist = dist; best = fish; }
    }
    if (!best) return;
    best.state = 'approach';
    state.interested = best;
    state.idleTimer = 0;
  }

  function step(dt, controls) {
    let events = 0;
    if (state.messageTimer > 0) state.messageTimer -= dt;
    if (state.catchTimer > 0) state.catchTimer -= dt;

    // The clock runs while the day is on; the shop pauses it, the title does not start it.
    if (state.started && state.phase !== PHASE_DAYOVER && state.phase !== PHASE_SHOP) {
      state.timeLeft -= dt;
      if (state.timeLeft <= 0) {
        state.timeLeft = 0;
        if (state.phase === PHASE_FIGHT) {
          // Sunset mid-fight: the fish gets away, the day still ends.
          state.hooked = null;
          events |= EVENT_ESCAPE;
        }
        events |= endDay(state.catches.length >= state.creelCapacity ? 'Creel full — a fine day!' : 'The sun has set on the lagoon.');
        stepParticles(dt);
        return events;
      }
    }

    stepFish(dt);
    stepParticles(dt);

    if (controls.aim !== 0 && state.phase === PHASE_AIM) {
      state.aimX = Math.max(CAST.minX, Math.min(CAST.maxX + state.rod.castBonus, state.aimX + controls.aim * CAST.aimSpeed * dt));
    }

    switch (state.phase) {
      case PHASE_AIM:
        if (controls.cast) events |= cast();
        break;
      case PHASE_FLYING: {
        const bobber = state.bobber;
        bobber.flightT += dt / CAST.flightTime;
        const t = Math.min(1, bobber.flightT);
        bobber.x = bobber.fromX + (bobber.toX - bobber.fromX) * t;
        bobber.y = bobber.fromY + (bobber.toY - bobber.fromY) * t - Math.sin(t * Math.PI) * 130;
        if (t >= 1) {
          bobber.state = 'floating';
          bobber.y = WATER_Y;
          splash(bobber.x, WATER_Y, 14, 90);
          state.phase = PHASE_WAITING;
          state.idleTimer = 0;
          say('Waiting for a bite… watch the bobber!', 2.5);
          events |= EVENT_SPLASH;
        }
        break;
      }
      case PHASE_WAITING: {
        maybeInterest(dt);
        const fish = state.interested;
        if (fish && fish.state === 'nibble') {
          state.nibbleTimer += dt;
          state.bobber.dip = Math.abs(Math.sin(state.nibbleTimer * 9)) * 7;
          if (state.nibbleTimer > 0.35 && state.nibbleCount === 0) {
            state.nibbleCount = 1;
            events |= EVENT_NIBBLE;
          }
          if (state.nibbleTimer > 0.7 && state.nibbleCount === 1) {
            state.nibbleCount = 2;
            events |= EVENT_NIBBLE;
          }
          if (state.nibbleTimer > 1.05) {
            state.phase = PHASE_BITE;
            state.biteTimer = CAST.biteWindow;
            state.bobber.dip = 14;
            say('BITE! Press SPACE now!', 1.2);
            events |= EVENT_BITE;
          }
        } else {
          state.bobber.dip = 0;
        }
        if (controls.cast) events |= reelIn();
        break;
      }
      case PHASE_BITE:
        state.biteTimer -= dt;
        state.bobber.dip = 12 + Math.sin(state.biteTimer * 30) * 4;
        if (controls.cast) {
          state.bobber.dip = 0;
          events |= hookFish();
        } else if (state.biteTimer <= 0) {
          const fish = state.interested;
          if (fish) { fish.state = 'swim'; fish.cooldown = 3; }
          state.interested = null;
          state.bobber.dip = 0;
          state.phase = PHASE_WAITING;
          state.idleTimer = 0;
          say('Too slow — it stole the bait and swam off.', 2.5);
        }
        break;
      case PHASE_FIGHT: {
        const fish = state.hooked;
        if (!fish) { state.phase = PHASE_AIM; break; }
        const tired = state.stamina <= 0;
        const fight = fish.species.fight;
        if (controls.reel) {
          state.tension += FIGHT.reelTension * fight * (tired ? 0.5 : 1) * dt;
          state.distance -= (FIGHT.reelRate / fight) * dt;
          state.stamina -= FIGHT.staminaDrain * dt;
        } else {
          state.tension -= FIGHT.relaxTension * dt;
          state.distance += FIGHT.escapeRate * fight * (tired ? 0.45 : 1) * dt;
        }
        state.tension = Math.max(0, state.tension);
        // The hooked fish thrashes side to side and dives; the bobber is dragged with it.
        fish.x += Math.sin(state.timeLeft * 2.2 + fish.wobble) * 60 * dt * fight;
        fish.x = Math.max(280, Math.min(1230, fish.x));
        fish.y += Math.sin(fish.wobble * 2) * 14 * dt;
        state.bobber.x = fish.x;
        state.bobber.y = WATER_Y;
        if (random.next() < dt * 2.2) splash(fish.x, WATER_Y, 4, 70);
        if (state.tension >= FIGHT.snapTension) {
          state.hooked = null;
          fish.state = 'swim';
          fish.cooldown = 4;
          state.bobber.state = 'idle';
          state.phase = PHASE_AIM;
          say('SNAP! The line broke — too much tension.', 3);
          events |= EVENT_SNAP;
        } else if (state.distance >= 100) {
          state.hooked = null;
          fish.state = 'swim';
          fish.cooldown = 4;
          state.bobber.state = 'idle';
          state.phase = PHASE_AIM;
          say('It got away… reel sooner next time.', 3);
          events |= EVENT_ESCAPE;
        } else if (state.distance <= 0) {
          events |= catchFish();
        }
        break;
      }
      case PHASE_CAUGHT:
        if (controls.cast || state.catchTimer <= 0) {
          if (state.catches.length >= state.creelCapacity) {
            events |= endDay('Creel full — a fine day!');
          } else {
            state.phase = PHASE_AIM;
            state.lastCatch = null;
          }
        }
        break;
      default:
        break;
    }
    return events;
  }

  function openShop() {
    if (state.phase === PHASE_SHOP) {
      state.phase = PHASE_AIM;
      return EVENT_CLICK;
    }
    if (state.phase === PHASE_AIM || state.phase === PHASE_CAUGHT) {
      state.phase = PHASE_SHOP;
      return EVENT_CLICK;
    }
    return 0;
  }

  return {
    state,
    reset,
    startDay,
    step,
    buy,
    openShop,
    setAim(x) {
      if (state.phase === PHASE_AIM) {
        state.aimX = Math.max(CAST.minX, Math.min(CAST.maxX + state.rod.castBonus, x));
      }
    },
  };
}
