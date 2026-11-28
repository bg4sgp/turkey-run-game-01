// Feather Fugitive — bootstrap. Wires the canvas, input, audio and the
// world together, runs the fixed-step loop, and switches between the
// title, play, pause and end screens. With ?shot=<scene>&seed=<n> it
// instead renders one staged, deterministic frame for screenshots.

import { ARENA, TURKEY } from './config.js';
import { createAudio } from './audio.js';
import { createInput } from './input.js';
import { AGAIN_BUTTON, START_BUTTON, drawEnd, drawHud, drawPause, drawScene, drawTitle } from './render.js';
import { makeRng } from './rng.js';
import { stageShot } from './shots.js';
import { createWorld } from './world.js';

const STEP_SECONDS = 1 / 60;
const MAX_STEPS_PER_FRAME = 5;
const BEST_KEY = 'feather-fugitive-best';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusLine = document.getElementById('status');

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') || '', 10);
const seed = Number.isFinite(seedParam) ? seedParam : (Date.now() & 0xffff);

const view = { scale: 1, offsetX: 0, offsetY: 0 };

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const width = window.innerWidth;
  const height = window.innerHeight;
  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;
  view.scale = Math.min(canvas.width / ARENA.width, canvas.height / ARENA.height);
  view.offsetX = (canvas.width - ARENA.width * view.scale) / 2;
  view.offsetY = (canvas.height - ARENA.height * view.scale) / 2;
}

function toLogical(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  const px = (clientX - rect.left) * (canvas.width / rect.width);
  const py = (clientY - rect.top) * (canvas.height / rect.height);
  return {
    x: (px - view.offsetX) / view.scale,
    y: (py - view.offsetY) / view.scale,
  };
}

function applyView() {
  ctx.setTransform(view.scale, 0, 0, view.scale, view.offsetX, view.offsetY);
  ctx.fillStyle = '#201408';
  ctx.fillRect(-view.offsetX / view.scale, -view.offsetY / view.scale, canvas.width / view.scale, canvas.height / view.scale);
}

function loadBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) || '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(score) {
  try {
    window.localStorage.setItem(BEST_KEY, String(score));
  } catch {
    // Storage may be unavailable; the best score simply stays in memory.
  }
}

function announce(text) {
  statusLine.textContent = text;
}

function insideButton(pointer, button) {
  return pointer.x >= button.x && pointer.x <= button.x + button.w &&
    pointer.y >= button.y && pointer.y <= button.y + button.h;
}

const EVENT_SOUNDS = {
  corn: 'corn',
  dash: 'dash',
  spotted: 'spotted',
  lost: 'lost',
  windup: 'windup',
  knife: 'knife',
  closeCall: 'closeCall',
  ventWarn: 'ventWarn',
  ventBlast: 'ventBlast',
  stageClear: 'stageClear',
  won: 'won',
  gameOver: 'gameOver',
};

function playEventSounds(audio, events) {
  for (const event of events) {
    if (event.type === 'hit') {
      audio.play(event.cause === 'caught' ? 'caught' : 'hit');
    } else if (EVENT_SOUNDS[event.type]) {
      audio.play(EVENT_SOUNDS[event.type]);
    }
  }
}

function runShotMode() {
  const world = createWorld(makeRng(seed));
  const { screen } = stageShot(shotName, world);
  const best = world.state.score;
  function draw() {
    applyView();
    drawScene(ctx, world, 2);
    if (screen === 'play') drawHud(ctx, world);
    else if (screen === 'title') drawTitle(ctx, world, 2, 0, null);
    else drawEnd(ctx, world, best, null);
    requestAnimationFrame(draw);
  }
  requestAnimationFrame(draw);
}

function runGame() {
  const audio = createAudio();
  const input = createInput(canvas, toLogical);
  input.attach();
  const world = createWorld(makeRng(seed));
  let screen = 'title';
  let best = loadBest();
  let accumulator = 0;
  let lastTime = performance.now();

  function startRun() {
    audio.unlock();
    audio.play('gobble');
    world.reset();
    screen = 'play';
    announce(`Stage 1: ${world.state.stage.name}. Reach the glowing gate!`);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const visualTime = now / 1000;
    let elapsed = (now - lastTime) / 1000;
    lastTime = now;
    if (elapsed > 0.25) elapsed = 0.25;

    if (input.mutePressed()) {
      audio.unlock();
      announce(audio.toggleMute() ? 'Sound off' : 'Sound on');
    }

    if (screen === 'title') {
      if (input.startPressed() || (input.pointer.clicked && insideButton(input.pointer, START_BUTTON))) {
        startRun();
      }
    } else if (screen === 'play') {
      if (input.pausePressed()) {
        screen = 'pause';
        announce('Paused');
      } else {
        accumulator += elapsed;
        let steps = 0;
        while (accumulator >= STEP_SECONDS && steps < MAX_STEPS_PER_FRAME) {
          const move = input.moveVector(world.state.turkey);
          const events = world.step(STEP_SECONDS, {
            moveX: move.x,
            moveY: move.y,
            dash: input.dashHeld(),
            crouch: input.crouchHeld(),
          });
          playEventSounds(audio, events);
          accumulator -= STEP_SECONDS;
          steps += 1;
          if (world.state.over) break;
        }
        if (world.state.over) {
          screen = 'end';
          if (world.state.score > best) {
            best = world.state.score;
            saveBest(best);
          }
          announce(world.state.won
            ? `Escaped! Final score ${world.state.score}.`
            : `Caught! Final score ${world.state.score}.`);
        }
      }
    } else if (screen === 'pause') {
      if (input.pausePressed() || input.startPressed()) {
        screen = 'play';
        announce('Running again');
      }
    } else if (screen === 'end') {
      if (input.restartPressed() || (input.pointer.clicked && insideButton(input.pointer, AGAIN_BUTTON))) {
        startRun();
      }
    }

    applyView();
    drawScene(ctx, world, visualTime);
    if (screen === 'title') {
      drawTitle(ctx, world, visualTime, best, input.pointer.seen ? input.pointer : null);
    } else {
      drawHud(ctx, world);
      if (screen === 'pause') drawPause(ctx);
      if (screen === 'end') drawEnd(ctx, world, best, input.pointer.seen ? input.pointer : null);
    }
    input.endFrame();
  }

  announce('Feather Fugitive. Press Enter or click Start Running.');
  requestAnimationFrame(frame);
}

resize();
window.addEventListener('resize', resize);
if (shotName) runShotMode();
else runGame();
