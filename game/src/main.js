// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s
// steps (several in a slow frame, none in a fast one), and the renderer paints what is
// there. The game moves between four screens: title, play, shop and day over.
//
// ?seed=N fixes the lake. ?shot=start|play|fight|end (with &seed=N) stages that scene
// instead of running the loop, paints it twice and sets window.__shotReady for a screenshot.
import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_BITE, EVENT_BUY, EVENT_CAST, EVENT_CATCH, EVENT_CLICK, EVENT_DAYOVER, EVENT_ESCAPE, EVENT_HOOK, EVENT_NIBBLE, EVENT_REELIN, EVENT_SNAP, EVENT_SPLASH, PHASE_DAYOVER, PHASE_SHOP } from './world.js';
import { ACTION_CAST, ACTION_CONFIRM, ACTION_MUTE, ACTION_PAUSE, ACTION_SHOP, createInput } from './input.js';
import { createAudio } from './audio.js';
import { createRenderer, SCREEN_OVER, SCREEN_PLAY, SCREEN_SHOP, SCREEN_TITLE } from './render.js';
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

function playEvents(events) {
  if (events & EVENT_CAST) audio.cast();
  if (events & EVENT_SPLASH) audio.splash();
  if (events & EVENT_NIBBLE) audio.nibble();
  if (events & EVENT_BITE) audio.bite();
  if (events & EVENT_HOOK) audio.hook();
  if (events & EVENT_CATCH) audio.catch();
  if (events & EVENT_SNAP) audio.snap();
  if (events & EVENT_ESCAPE) audio.escape();
  if (events & EVENT_BUY) audio.buy();
  if (events & EVENT_CLICK) audio.click();
  if (events & EVENT_REELIN) audio.click();
  if (events & EVENT_DAYOVER) audio.dayover();
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best, false);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, (x) => world.setAim(x));
  let screen = SCREEN_TITLE;
  let paused = false;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  // Screen readers (and anyone watching the page's text) hear the screen changes.
  function announce(message) {
    status.textContent = message;
  }

  function startDay() {
    audio.unlock();
    world.startDay();
    screen = SCREEN_PLAY;
    paused = false;
    announce('Fishing. Cast your line with Space or a click.');
  }

  function endDay() {
    screen = SCREEN_OVER;
    if (world.state.coins > best) {
      best = world.state.coins;
      saveBest(best);
    }
    announce(`The day is over. ${world.state.catches.length} fish, ${world.state.coins} coins. Best ${best}.`);
  }

  function handleActions(actions) {
    if (actions & ACTION_MUTE) {
      const muted = audio.toggleMute();
      announce(muted ? 'Sound off.' : 'Sound on.');
      return;
    }
    if (actions & ACTION_SHOP) {
      if (screen === SCREEN_PLAY || screen === SCREEN_SHOP) {
        const events = world.openShop();
        playEvents(events);
        screen = world.state.phase === PHASE_SHOP ? SCREEN_SHOP : SCREEN_PLAY;
        announce(screen === SCREEN_SHOP ? 'Tackle shop. Press a number to buy, B to close.' : 'Back to fishing.');
      }
      return;
    }
    if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      paused = !paused;
      announce(paused ? 'Paused.' : 'Playing.');
      return;
    }
    if (actions & (ACTION_CONFIRM | ACTION_CAST)) {
      audio.unlock();
      if (screen === SCREEN_TITLE || screen === SCREEN_OVER) startDay();
    }
  }

  function handleShopKeys(event) {
    if (screen !== SCREEN_SHOP) return;
    const index = Number.parseInt(event.key ?? '', 10) - 1;
    if (index >= 0 && index < world.state.shop.length) {
      const events = world.buy(index);
      playEvents(events);
    }
  }
  window.addEventListener('keydown', handleShopKeys);

  // `castPressed` is an edge: it applies to the first fixed step of this frame only.
  function step(castPressed) {
    if (screen === SCREEN_TITLE) {
      world.step(STEP, { aim: 0, cast: false, reel: false });
      return;
    }
    if (screen === SCREEN_SHOP || paused) return;
    const controls = {
      aim: input.direction(),
      cast: castPressed,
      reel: input.reelHeld(),
    };
    const events = world.step(STEP, controls);
    playEvents(events);
    if (events & EVENT_DAYOVER) endDay();
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    // Actions are taken once per frame here; step() below receives the cast edge.
    const actions = input.takeActions();
    const wasStarting = screen === SCREEN_TITLE || screen === SCREEN_OVER;
    handleActions(actions);
    let castPressed = Boolean(actions & ACTION_CAST);
    // The same press that starts the day must not also cast the line: let the
    // angler aim first.
    if (wasStarting && screen === SCREEN_PLAY) castPressed = false;
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY || screen === SCREEN_OVER) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY || screen === SCREEN_OVER)) {
        step(castPressed);
        castPressed = false;
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world.state, screen, best, paused);
  }

  // Leaving the tab pauses a running game rather than letting the sun set unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      paused = true;
      announce('Paused.');
    }
  });

  announce('Golden Hook Lagoon. Press Enter or click to start the day.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
