// Composes each frame: the arena scene, the HUD, and the title, pause
// and end screens. Everything is drawn in the logical 960x640 space;
// main.js scales the canvas to the window.

import { ARENA, STAGES, TURKEY } from './config.js';
import {
  drawCorn, drawDecor, drawFarmer, drawGate, drawGround, drawHideZone,
  drawKnife, drawObstacle, drawParticles, drawTurkey, drawVent,
  drawViewCone, roundRectPath,
} from './art.js';

export const START_BUTTON = { x: 370, y: 468, w: 220, h: 54 };
export const AGAIN_BUTTON = { x: 370, y: 476, w: 220, h: 54 };

const INK = '#2e1f12';
const CREAM = '#fff3d6';

export function formatTime(seconds) {
  const total = Math.max(0, Math.floor(seconds));
  const minutes = Math.floor(total / 60);
  const rest = total % 60;
  return `${minutes}:${String(rest).padStart(2, '0')}`;
}

function centeredText(ctx, text, x, y, font, color) {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.fillText(text, x, y);
}

function drawButton(ctx, rect, label, hovered) {
  ctx.save();
  ctx.fillStyle = hovered ? '#e07b2a' : '#c25e1e';
  roundRectPath(ctx, rect.x, rect.y, rect.w, rect.h, 12);
  ctx.fill();
  ctx.strokeStyle = '#7a3c10';
  ctx.lineWidth = 3;
  ctx.stroke();
  centeredText(ctx, label, rect.x + rect.w / 2, rect.y + rect.h / 2 + 8, 'bold 22px Georgia, serif', '#fff8e8');
  ctx.restore();
}

function drawFeatherIcon(ctx, x, y, alive) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.5);
  ctx.globalAlpha = alive ? 1 : 0.22;
  ctx.fillStyle = '#f5efe2';
  ctx.beginPath();
  ctx.ellipse(0, 0, 11, 4.6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#b8a888';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-11, 0);
  ctx.lineTo(13, 0);
  ctx.stroke();
  ctx.restore();
  ctx.globalAlpha = 1;
}

export function drawScene(ctx, world, time) {
  const state = world.state;
  const stage = state.stage;
  drawGround(ctx, stage);
  for (const zone of stage.hideZones) drawHideZone(ctx, zone, stage.ground);
  drawGate(ctx, stage.gate, time);
  for (const vent of state.vents) drawVent(ctx, vent, time);
  for (const [x, y, kind] of stage.decor) drawDecor(ctx, x, y, kind);
  for (const rect of stage.obstacles) drawObstacle(ctx, rect);
  for (const cob of state.corn) {
    if (!cob.taken) drawCorn(ctx, cob, time);
  }
  for (const knife of state.knives) drawKnife(ctx, knife);
  const farmer = state.farmer.state;
  drawViewCone(ctx, farmer);
  drawFarmer(ctx, farmer, time);
  drawTurkey(ctx, state.turkey, time);
  if (state.turkey.hidden) {
    ctx.save();
    ctx.strokeStyle = 'rgba(255,243,214,0.8)';
    ctx.setLineDash([5, 5]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(state.turkey.x, state.turkey.y, 24, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  drawParticles(ctx, state.particles);
  for (const floater of state.floaters) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, floater.life);
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(46,31,18,0.75)';
    ctx.strokeText(floater.text, floater.x, floater.y);
    ctx.fillStyle = floater.color;
    ctx.fillText(floater.text, floater.x, floater.y);
    ctx.restore();
  }
}

export function drawHud(ctx, world) {
  const state = world.state;
  const turkey = state.turkey;
  ctx.save();
  ctx.fillStyle = 'rgba(46,31,18,0.82)';
  ctx.fillRect(0, 0, ARENA.width, 46);
  ctx.textAlign = 'left';
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.fillStyle = CREAM;
  ctx.fillText(`Stage ${state.stageIndex + 1}/${STAGES.length} · ${state.stage.name}`, 14, 29);

  ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.textAlign = 'center';
  const meters = Math.floor(state.distancePx / 50);
  ctx.fillText(
    `SCORE ${state.score}   🌽 ${state.cornEaten}   ${meters} m   ${formatTime(state.totalTime)}`,
    ARENA.width / 2,
    29,
  );

  // Feathers (lives) and the dash-energy bar on the right.
  for (let i = 0; i < TURKEY.feathers; i += 1) {
    drawFeatherIcon(ctx, ARENA.width - 150 + i * 30, 22, i < turkey.feathers);
  }
  ctx.fillStyle = 'rgba(255,243,214,0.25)';
  roundRectPath(ctx, ARENA.width - 66, 14, 52, 14, 6);
  ctx.fill();
  ctx.fillStyle = turkey.energy >= TURKEY.dashCost ? '#f6c453' : '#b08954';
  const filled = Math.max(0, (turkey.energy / TURKEY.energyMax) * 48);
  if (filled > 2) {
    roundRectPath(ctx, ARENA.width - 64, 16, filled, 10, 5);
    ctx.fill();
  }
  ctx.font = 'bold 9px system-ui, sans-serif';
  ctx.fillStyle = CREAM;
  ctx.textAlign = 'right';
  ctx.fillText('DASH', ARENA.width - 14, 40);

  const mode = state.farmer.state.mode;
  if (mode === 'chase') {
    ctx.fillStyle = 'rgba(194,59,46,0.92)';
    roundRectPath(ctx, ARENA.width / 2 - 86, 54, 172, 30, 15);
    ctx.fill();
    centeredText(ctx, 'SPOTTED! RUN!', ARENA.width / 2, 75, 'bold 16px system-ui, sans-serif', '#fff');
  } else if (mode === 'search') {
    ctx.fillStyle = 'rgba(232,163,61,0.92)';
    roundRectPath(ctx, ARENA.width / 2 - 110, 54, 220, 30, 15);
    ctx.fill();
    centeredText(ctx, 'He is searching… stay hidden', ARENA.width / 2, 75, 'bold 14px system-ui, sans-serif', INK);
  }

  if (state.stageClearFlash > 0) {
    ctx.globalAlpha = Math.min(1, state.stageClearFlash);
    centeredText(ctx, state.stage.name, ARENA.width / 2, 150, 'bold 40px Georgia, serif', CREAM);
    centeredText(ctx, 'Reach the glowing gate!', ARENA.width / 2, 182, 'bold 18px system-ui, sans-serif', '#ffe27a');
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

export function drawTitle(ctx, world, time, best, pointer) {
  ctx.save();
  ctx.fillStyle = 'rgba(30,18,8,0.55)';
  ctx.fillRect(0, 0, ARENA.width, ARENA.height);
  ctx.fillStyle = 'rgba(255,243,214,0.96)';
  roundRectPath(ctx, 190, 56, 580, 512, 18);
  ctx.fill();
  ctx.strokeStyle = '#a63d2f';
  ctx.lineWidth = 4;
  ctx.stroke();

  centeredText(ctx, 'FEATHER FUGITIVE', ARENA.width / 2, 138, 'bold 52px Georgia, serif', '#a63d2f');
  centeredText(ctx, '— A Thanksgiving Escape —', ARENA.width / 2, 172, 'italic 22px Georgia, serif', '#7a4a20');

  // A little hero vignette: turkey fleeing the farmer.
  const turkeyPose = {
    x: 400, y: 232, facing: 0, walkPhase: time * 13, moving: true,
    hidden: false, invulnTimer: 0,
  };
  drawTurkey(ctx, turkeyPose, time);
  const farmerPose = {
    x: 545, y: 232, facing: Math.PI, walkPhase: time * 8, mode: 'chase', windupTimer: 0,
  };
  drawFarmer(ctx, farmerPose, time);

  const lines = [
    'Thanksgiving is tomorrow, and YOU are the main course.',
    'Outrun the farmer, dodge his carving knives and the oven,',
    'and slip through the glowing gate — three stages to freedom!',
    '',
    'Move: WASD / arrows (or hold the mouse)    Dash: Shift / Space',
    'Hide: crouch (C) or stand still in a haystack',
    'Eat corn to refill your dash. Three feathers, then it is dinner.',
  ];
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillStyle = INK;
  ctx.textAlign = 'center';
  lines.forEach((line, i) => ctx.fillText(line, ARENA.width / 2, 292 + i * 24));

  const hovered = pointer && pointer.x >= START_BUTTON.x && pointer.x <= START_BUTTON.x + START_BUTTON.w &&
    pointer.y >= START_BUTTON.y && pointer.y <= START_BUTTON.y + START_BUTTON.h;
  drawButton(ctx, START_BUTTON, 'START RUNNING', hovered);
  if (best > 0) {
    centeredText(ctx, `Best score: ${best}`, ARENA.width / 2, 556, 'bold 15px system-ui, sans-serif', '#7a4a20');
  }
  ctx.restore();
}

const CAUSE_LINES = {
  caught: 'The farmer finally got his hands on you.',
  knife: 'Done in by a flying carving knife.',
  oven: 'Roasted by the oven. Crispy!',
};

export function drawEnd(ctx, world, best, pointer) {
  const state = world.state;
  ctx.save();
  ctx.fillStyle = 'rgba(30,18,8,0.6)';
  ctx.fillRect(0, 0, ARENA.width, ARENA.height);
  ctx.fillStyle = 'rgba(255,243,214,0.97)';
  roundRectPath(ctx, 230, 92, 500, 472, 18);
  ctx.fill();
  ctx.strokeStyle = state.won ? '#5d7d2e' : '#a63d2f';
  ctx.lineWidth = 4;
  ctx.stroke();

  if (state.won) {
    centeredText(ctx, 'ESCAPED!', ARENA.width / 2, 172, 'bold 54px Georgia, serif', '#5d7d2e');
    centeredText(ctx, 'You outran Thanksgiving. The woods are yours!', ARENA.width / 2, 208, 'italic 18px Georgia, serif', '#7a4a20');
  } else {
    centeredText(ctx, 'CAUGHT!', ARENA.width / 2, 172, 'bold 54px Georgia, serif', '#a63d2f');
    centeredText(ctx, CAUSE_LINES[state.lastCause] || 'Dinner is served.', ARENA.width / 2, 208, 'italic 18px Georgia, serif', '#7a4a20');
  }

  const meters = Math.floor(state.distancePx / 50);
  const rows = [
    ['Final score', `${state.score}`],
    ['Corn eaten', `${state.cornEaten}`],
    ['Distance run', `${meters} m`],
    ['Time', formatTime(state.totalTime)],
    ['Stage reached', `${state.stageIndex + 1} · ${state.stage.name}`],
    ['Feathers left', `${Math.max(0, state.turkey.feathers)}`],
  ];
  ctx.font = '18px system-ui, sans-serif';
  rows.forEach(([label, value], i) => {
    const y = 258 + i * 32;
    ctx.fillStyle = '#7a4a20';
    ctx.textAlign = 'left';
    ctx.fillText(label, 300, y);
    ctx.fillStyle = INK;
    ctx.font = 'bold 18px system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(value, 660, y);
    ctx.font = '18px system-ui, sans-serif';
  });

  if (best > 0) {
    centeredText(ctx, `Best score: ${best}`, ARENA.width / 2, 462, 'bold 15px system-ui, sans-serif', '#7a4a20');
  }
  const hovered = pointer && pointer.x >= AGAIN_BUTTON.x && pointer.x <= AGAIN_BUTTON.x + AGAIN_BUTTON.w &&
    pointer.y >= AGAIN_BUTTON.y && pointer.y <= AGAIN_BUTTON.y + AGAIN_BUTTON.h;
  drawButton(ctx, AGAIN_BUTTON, 'RUN AGAIN', hovered);
  ctx.restore();
}

export function drawPause(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(30,18,8,0.55)';
  ctx.fillRect(0, 0, ARENA.width, ARENA.height);
  centeredText(ctx, 'PAUSED', ARENA.width / 2, 300, 'bold 44px Georgia, serif', CREAM);
  centeredText(ctx, 'Press P to keep running', ARENA.width / 2, 340, '17px system-ui, sans-serif', CREAM);
  ctx.restore();
}
