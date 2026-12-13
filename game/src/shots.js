// The screenshot scenes behind ?shot=start|play|fight|end. Each one plays the real rules
// forward from a fresh world for a fixed number of steps, steered by a simple autopilot,
// so the frame is what a real game looks like and the same seed always gives the same frame.
import { STEP } from './config.js';
import { PHASE_AIM, PHASE_BITE, PHASE_CAUGHT, PHASE_DAYOVER, PHASE_FIGHT, PHASE_WAITING } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const IDLE = { aim: 0, cast: false, reel: false };

function nearestFish(state) {
  let best = null;
  let bestDist = Infinity;
  for (const fish of state.fish) {
    if (fish.state !== 'swim') continue;
    const dist = Math.hypot(fish.x - state.bobber.x, fish.y - state.bobber.y);
    if (dist < bestDist) { bestDist = dist; best = fish; }
  }
  return best;
}

function castAndWait(world) {
  const state = world.state;
  world.step(STEP, { aim: 0, cast: true, reel: false });
  for (let index = 0; index < 180; index += 1) {
    if (state.phase === PHASE_WAITING) break;
    world.step(STEP, IDLE);
  }
}

/** The play scene's pilot: cast, hook every bite, reel while the line can take it. */
function autopilot(state) {
  switch (state.phase) {
    case PHASE_AIM:
      return { aim: 0, cast: true, reel: false };
    case PHASE_BITE:
      return { aim: 0, cast: true, reel: false };
    case PHASE_FIGHT:
      return { aim: 0, cast: false, reel: state.tension < 65 };
    case PHASE_CAUGHT:
      return { aim: 0, cast: true, reel: false };
    case PHASE_WAITING:
      // A long quiet wait means a dull spot: reel in and cast somewhere new.
      return { aim: 0, cast: state.idleTimer > 9, reel: false };
    default:
      return IDLE;
  }
}

/**
 * Set `world` to the named scene (start, play, fight or end; any other name is start)
 * and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  const state = world.state;
  world.reset();
  if (name !== 'play' && name !== 'fight' && name !== 'end') {
    for (let index = 0; index < 5 / STEP; index += 1) world.step(STEP, IDLE);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'play') {
    state.aimX = 760;
    castAndWait(world);
    const fish = nearestFish(state);
    if (fish) {
      // Bring one fish over to investigate the bobber, so the frame shows the wait.
      fish.x = state.bobber.x - 130;
      fish.y = state.bobber.y + 46;
      fish.state = 'approach';
      state.interested = fish;
    }
    for (let index = 0; index < 150; index += 1) world.step(STEP, IDLE);
    return { screen: SCREEN_PLAY, best: 0 };
  }
  if (name === 'fight') {
    state.aimX = 700;
    castAndWait(world);
    // Pick a fair opponent for the frame, then hurry it through nibble to bite.
    let fish = null;
    for (const candidate of state.fish) {
      if (candidate.state === 'swim' && candidate.species.fight >= 0.9) { fish = candidate; break; }
    }
    fish = fish || nearestFish(state);
    if (fish) {
      fish.state = 'nibble';
      state.interested = fish;
      state.nibbleTimer = 1.06;
      world.step(STEP, IDLE);
      world.step(STEP, { aim: 0, cast: true, reel: false });
    }
    for (let index = 0; index < 70; index += 1) {
      if (state.phase !== PHASE_FIGHT) break;
      world.step(STEP, { aim: 0, cast: false, reel: state.tension < 45 });
    }
    return { screen: SCREEN_PLAY, best: 0 };
  }
  // end: play a whole day on autopilot, then let the sun set on the catch log.
  world.startDay();
  let steps = 0;
  while (state.phase !== PHASE_DAYOVER && steps < 24000) {
    world.step(STEP, autopilot(state));
    steps += 1;
  }
  if (state.phase !== PHASE_DAYOVER) {
    state.timeLeft = 0.05;
    world.step(STEP, IDLE);
  }
  return { screen: SCREEN_OVER, best: state.coins };
}
