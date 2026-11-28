// Screenshot scenes behind ?shot=start|play|kitchen|end. Each scene
// plays the real simulation forward from a fresh world with a simple
// autopilot — flee the farmer, grab corn, head for the gate — so the
// captured frame is what a short game really looks like, and the same
// seed always gives the same frame.

import { FARMER, TURKEY } from './config.js';
import { circleHitsRect, distance } from './geometry.js';

const STEP = 1 / 60;
const PLAY_SECONDS = 16;
const KITCHEN_SECONDS = 12;
const END_LIMIT_SECONDS = 150;

function rotate(x, y, angle) {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  return { x: x * cos - y * sin, y: x * sin + y * cos };
}

/** First direction (desired, then widening turns) that does not run into a wall. */
function steerClear(world, dirX, dirY) {
  const turkey = world.state.turkey;
  const obstacles = world.state.stage.obstacles;
  const turns = [0, 0.5, -0.5, 1.0, -1.0, 1.6, -1.6, Math.PI];
  for (const turn of turns) {
    const dir = rotate(dirX, dirY, turn);
    const probeX = turkey.x + dir.x * 44;
    const probeY = turkey.y + dir.y * 44;
    const blocked = obstacles.some((rect) => circleHitsRect(probeX, probeY, TURKEY.radius, rect));
    if (!blocked) return dir;
  }
  return { x: dirX, y: dirY };
}

function autopilot(world, careful) {
  const state = world.state;
  const turkey = state.turkey;
  const farmer = state.farmer.state;
  if (!careful) {
    // The end scene's pilot runs straight at the farmer and never dashes,
    // so it is caught the way a careless player is.
    const dx = farmer.x - turkey.x;
    const dy = farmer.y - turkey.y;
    const len = Math.sqrt(dx * dx + dy * dy) || 1;
    return { moveX: dx / len, moveY: dy / len, dash: false, crouch: false };
  }

  let wantX = 0;
  let wantY = 0;
  const farmerDist = distance(turkey.x, turkey.y, farmer.x, farmer.y);
  if (farmerDist < 210) {
    wantX += ((turkey.x - farmer.x) / (farmerDist || 1)) * 2.2;
    wantY += ((turkey.y - farmer.y) / (farmerDist || 1)) * 2.2;
  }

  let target = null;
  let bestDist = Infinity;
  for (const cob of state.corn) {
    if (cob.taken) continue;
    const d = distance(turkey.x, turkey.y, cob.x, cob.y);
    if (d < bestDist) {
      bestDist = d;
      target = cob;
    }
  }
  const gate = state.stage.gate;
  const goal = target && farmerDist > 240 ? target : { x: gate.x + gate.w / 2, y: gate.y + gate.h / 2 };
  const goalDist = distance(turkey.x, turkey.y, goal.x, goal.y) || 1;
  wantX += ((goal.x - turkey.x) / goalDist) * 1.1;
  wantY += ((goal.y - turkey.y) / goalDist) * 1.1;

  for (const vent of state.vents) {
    if (vent.phaseName === 'idle') continue;
    const d = distance(turkey.x, turkey.y, vent.x, vent.y);
    if (d < vent.radius + 46) {
      wantX += ((turkey.x - vent.x) / (d || 1)) * 3;
      wantY += ((turkey.y - vent.y) / (d || 1)) * 3;
    }
  }

  for (const knife of state.knives) {
    if (!knife.active) continue;
    const d = distance(turkey.x, turkey.y, knife.x, knife.y);
    if (d > 130) continue;
    const toward = (turkey.x - knife.x) * knife.vx + (turkey.y - knife.y) * knife.vy;
    if (toward <= 0) continue;
    wantX += (-knife.vy / FARMER.knifeSpeed) * 2;
    wantY += (knife.vx / FARMER.knifeSpeed) * 2;
  }

  const len = Math.sqrt(wantX * wantX + wantY * wantY) || 1;
  const dir = steerClear(world, wantX / len, wantY / len);
  return {
    moveX: dir.x,
    moveY: dir.y,
    dash: farmerDist < 120 && turkey.energy >= TURKEY.dashCost,
    crouch: false,
  };
}

/**
 * Set the world to the named scene and say which screen to draw over it:
 * 'title', 'play' or 'end'.
 */
export function stageShot(name, world) {
  world.reset();
  if (name === 'play') {
    for (let i = 0; i < PLAY_SECONDS / STEP && !world.state.over; i += 1) {
      world.step(STEP, autopilot(world, true));
    }
    return { screen: 'play' };
  }
  if (name === 'kitchen') {
    world.loadStage(2, true);
    for (let i = 0; i < KITCHEN_SECONDS / STEP && !world.state.over; i += 1) {
      world.step(STEP, autopilot(world, true));
    }
    return { screen: 'play' };
  }
  if (name === 'end') {
    for (let i = 0; i < END_LIMIT_SECONDS / STEP && !world.state.over; i += 1) {
      world.step(STEP, autopilot(world, false));
    }
    return { screen: 'end' };
  }
  for (let i = 0; i < 1 / STEP; i += 1) {
    world.step(STEP, { moveX: 0, moveY: 0, dash: false, crouch: false });
  }
  return { screen: 'title' };
}
