// Every picture in the game is drawn here with canvas paths — no image
// files. An autumn palette ties the farmyard, barnyard and kitchen
// together: harvest gold, pumpkin orange, barn red and cream.

import { ARENA, FARMER } from './config.js';
import { makeRng } from './rng.js';

const PALETTE = {
  grass: '#7d9b45',
  grassDark: '#6b8a3a',
  dirt: '#b08954',
  dirtDark: '#9c7643',
  tileLight: '#f3e5cf',
  tileDark: '#c96f4a',
  wood: '#8a5a33',
  woodDark: '#6f4525',
  barnRed: '#a63d2f',
  gold: '#e8a33d',
  goldLight: '#f6c453',
  pumpkin: '#e07b2a',
  cream: '#fff3d6',
  denim: '#4466aa',
  shirt: '#b8452f',
  skin: '#f2c297',
  straw: '#e5c15c',
};

const scatterCache = new Map();

function scatterFor(stageName, count) {
  if (!scatterCache.has(stageName)) {
    const rng = makeRng(4242 + stageName.length * 131);
    const points = [];
    for (let i = 0; i < count; i += 1) {
      points.push({ x: rng() * ARENA.width, y: rng() * ARENA.height, s: 0.6 + rng() * 0.9, r: rng() * Math.PI });
    }
    scatterCache.set(stageName, points);
  }
  return scatterCache.get(stageName);
}

export function roundRectPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawGround(ctx, stage) {
  if (stage.ground === 'tile') {
    const size = 40;
    for (let ty = 0; ty < ARENA.height / size; ty += 1) {
      for (let tx = 0; tx < ARENA.width / size; tx += 1) {
        ctx.fillStyle = (tx + ty) % 2 === 0 ? PALETTE.tileLight : PALETTE.tileDark;
        ctx.fillRect(tx * size, ty * size, size, size);
      }
    }
    ctx.fillStyle = 'rgba(120,60,30,0.08)';
    ctx.fillRect(0, 0, ARENA.width, ARENA.height);
    return;
  }
  const base = stage.ground === 'grass' ? PALETTE.grass : PALETTE.dirt;
  const dark = stage.ground === 'grass' ? PALETTE.grassDark : PALETTE.dirtDark;
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, ARENA.width, ARENA.height);
  ctx.fillStyle = dark;
  for (const p of scatterFor(stage.name, 90)) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.r);
    ctx.fillRect(-7 * p.s, -2 * p.s, 14 * p.s, 4 * p.s);
    ctx.restore();
  }
  // Fallen autumn leaves.
  const leafColors = ['#d97b2f', '#c2512f', '#e0a83e'];
  const leaves = scatterFor(`${stage.name}-leaves`, 46);
  leaves.forEach((p, i) => {
    ctx.fillStyle = leafColors[i % leafColors.length];
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.r * 2);
    ctx.beginPath();
    ctx.ellipse(0, 0, 5 * p.s, 2.6 * p.s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });
}

export function drawHideZone(ctx, zone, ground) {
  ctx.save();
  if (ground === 'tile') {
    // A shadowy spot under a table: safe, and obviously a hiding place.
    ctx.fillStyle = 'rgba(60,35,20,0.45)';
    roundRectPath(ctx, zone.x, zone.y, zone.w, zone.h, 12);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,243,214,0.75)';
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('HIDE', zone.x + zone.w / 2, zone.y + zone.h / 2 + 4);
  } else {
    // A haystack the turkey can vanish into.
    const cx = zone.x + zone.w / 2;
    const cy = zone.y + zone.h / 2;
    ctx.fillStyle = '#d9a441';
    ctx.beginPath();
    ctx.ellipse(cx, cy, zone.w / 2, zone.h / 2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#eec25e';
    ctx.beginPath();
    ctx.ellipse(cx, cy - 4, zone.w / 2 - 8, zone.h / 2 - 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(150,100,30,0.55)';
    ctx.lineWidth = 2;
    for (let i = -2; i <= 2; i += 1) {
      ctx.beginPath();
      ctx.moveTo(cx - zone.w / 2 + 8, cy + i * 9);
      ctx.quadraticCurveTo(cx, cy + i * 9 - 7, cx + zone.w / 2 - 8, cy + i * 9);
      ctx.stroke();
    }
  }
  ctx.restore();
}

export function drawGate(ctx, gate, time) {
  const pulse = 0.75 + Math.sin(time * 3) * 0.25;
  ctx.save();
  ctx.fillStyle = PALETTE.woodDark;
  ctx.fillRect(gate.x - 4, gate.y - 6, gate.w + 8, gate.h + 12);
  ctx.fillStyle = `rgba(255, 214, 110, ${0.55 + pulse * 0.3})`;
  ctx.fillRect(gate.x, gate.y, gate.w, gate.h);
  ctx.fillStyle = PALETTE.wood;
  ctx.fillRect(gate.x, gate.y, 6, gate.h);
  ctx.fillRect(gate.x + gate.w - 6, gate.y, 6, gate.h);
  ctx.fillStyle = '#5d3a1a';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.save();
  ctx.translate(gate.x + gate.w / 2, gate.y + gate.h / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.fillText(gate.label, 0, 4);
  ctx.restore();
  ctx.restore();
}

export function drawObstacle(ctx, rect) {
  ctx.save();
  if (rect.kind === 'fence') {
    ctx.fillStyle = PALETTE.wood;
    ctx.fillRect(rect.x, rect.y + 4, rect.w, 5);
    ctx.fillRect(rect.x, rect.y + rect.h - 9, rect.w, 5);
    const posts = Math.max(2, Math.round(rect.w / 36));
    for (let i = 0; i < posts; i += 1) {
      const px = rect.x + (rect.w / (posts - 1 || 1)) * i;
      ctx.fillStyle = PALETTE.woodDark;
      ctx.fillRect(px - 3, rect.y, 6, rect.h);
    }
  } else if (rect.kind === 'haybale') {
    ctx.fillStyle = '#d9a441';
    roundRectPath(ctx, rect.x, rect.y, rect.w, rect.h, 10);
    ctx.fill();
    ctx.strokeStyle = 'rgba(150,100,30,0.6)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(rect.x + rect.w / 3, rect.y + 3);
    ctx.lineTo(rect.x + rect.w / 3, rect.y + rect.h - 3);
    ctx.moveTo(rect.x + (rect.w * 2) / 3, rect.y + 3);
    ctx.lineTo(rect.x + (rect.w * 2) / 3, rect.y + rect.h - 3);
    ctx.stroke();
  } else if (rect.kind === 'crate') {
    ctx.fillStyle = '#a4713d';
    ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
    ctx.strokeStyle = PALETTE.woodDark;
    ctx.lineWidth = 4;
    ctx.strokeRect(rect.x + 2, rect.y + 2, rect.w - 4, rect.h - 4);
    ctx.beginPath();
    ctx.moveTo(rect.x + 2, rect.y + 2);
    ctx.lineTo(rect.x + rect.w - 2, rect.y + rect.h - 2);
    ctx.moveTo(rect.x + rect.w - 2, rect.y + 2);
    ctx.lineTo(rect.x + 2, rect.y + rect.h - 2);
    ctx.stroke();
  } else if (rect.kind === 'trough') {
    ctx.fillStyle = '#7d8a99';
    roundRectPath(ctx, rect.x, rect.y, rect.w, rect.h, 8);
    ctx.fill();
    ctx.fillStyle = '#7fc4d8';
    roundRectPath(ctx, rect.x + 5, rect.y + 5, rect.w - 10, rect.h - 10, 6);
    ctx.fill();
  } else if (rect.kind === 'counter') {
    ctx.fillStyle = '#8a6a4a';
    ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
    ctx.fillStyle = '#e8dcc4';
    ctx.fillRect(rect.x, rect.y, rect.w, 10);
    ctx.fillStyle = 'rgba(90,60,30,0.5)';
    for (let x = rect.x + 14; x < rect.x + rect.w - 8; x += 26) {
      ctx.fillRect(x, rect.y + 18, 12, 8);
    }
  } else if (rect.kind === 'table') {
    ctx.fillStyle = '#f3ead8';
    roundRectPath(ctx, rect.x, rect.y, rect.w, rect.h, 8);
    ctx.fill();
    ctx.fillStyle = PALETTE.barnRed;
    ctx.fillRect(rect.x, rect.y + rect.h / 2 - 4, rect.w, 8);
    ctx.fillStyle = PALETTE.pumpkin;
    ctx.beginPath();
    ctx.arc(rect.x + rect.w / 2, rect.y + rect.h / 2, 9, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawDecor(ctx, x, y, kind) {
  ctx.save();
  ctx.translate(x, y);
  if (kind === 'pumpkin') {
    ctx.fillStyle = PALETTE.pumpkin;
    ctx.beginPath();
    ctx.ellipse(0, 0, 13, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(160,80,20,0.6)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 0, 6, 9.5, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#5d7d2e';
    ctx.fillRect(-2, -14, 4, 6);
  } else {
    ctx.strokeStyle = '#8a9a3d';
    ctx.lineWidth = 3;
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath();
      ctx.moveTo(i * 5, 8);
      ctx.quadraticCurveTo(i * 9, -8, i * 12, -16);
      ctx.stroke();
    }
    ctx.fillStyle = PALETTE.goldLight;
    ctx.beginPath();
    ctx.ellipse(3, -6, 4, 7, 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawVent(ctx, vent, time) {
  ctx.save();
  ctx.translate(vent.x, vent.y);
  const phase = vent.phaseName;
  // Danger ring.
  ctx.strokeStyle = phase === 'blast' ? 'rgba(255,80,40,0.85)' : phase === 'warn' ? 'rgba(255,170,40,0.7)' : 'rgba(255,120,60,0.25)';
  ctx.lineWidth = phase === 'blast' ? 5 : 3;
  ctx.beginPath();
  ctx.arc(0, 0, vent.radius, 0, Math.PI * 2);
  ctx.stroke();
  if (phase === 'blast') {
    ctx.fillStyle = 'rgba(255,110,50,0.28)';
    ctx.beginPath();
    ctx.arc(0, 0, vent.radius, 0, Math.PI * 2);
    ctx.fill();
  }
  // The oven / smoker body.
  ctx.fillStyle = '#4a4a52';
  roundRectPath(ctx, -24, -20, 48, 40, 6);
  ctx.fill();
  ctx.fillStyle = '#2e2e35';
  ctx.fillRect(-18, -12, 36, 22);
  const glow = phase === 'idle' ? 0.35 : phase === 'warn' ? 0.65 + Math.sin(time * 18) * 0.2 : 1;
  ctx.fillStyle = `rgba(255, ${Math.round(120 + glow * 60)}, 40, ${glow})`;
  ctx.fillRect(-14, -8, 28, 14);
  ctx.fillStyle = '#c9c9d1';
  ctx.fillRect(-18, 13, 36, 4);
  ctx.fillStyle = PALETTE.cream;
  ctx.font = 'bold 9px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(vent.label, 0, 30);
  ctx.restore();
}

export function drawCorn(ctx, cob, time) {
  const bobY = Math.sin(time * 2.4 + cob.bob) * 3;
  ctx.save();
  ctx.translate(cob.x, cob.y + bobY);
  ctx.rotate(0.5);
  ctx.fillStyle = '#6b9a3d';
  ctx.beginPath();
  ctx.moveTo(-4, 10);
  ctx.quadraticCurveTo(-14, 2, -12, -8);
  ctx.quadraticCurveTo(-4, -2, -2, 6);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.goldLight;
  roundRectPath(ctx, -5, -12, 10, 22, 5);
  ctx.fill();
  ctx.fillStyle = '#d99a26';
  for (let row = 0; row < 4; row += 1) {
    for (let col = 0; col < 2; col += 1) {
      ctx.beginPath();
      ctx.arc(-2.5 + col * 5, -8 + row * 5, 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

export function drawKnife(ctx, knife) {
  ctx.save();
  ctx.translate(knife.x, knife.y);
  ctx.rotate(knife.stuck ? knife.angle : knife.spin);
  ctx.fillStyle = '#d7dde3';
  ctx.beginPath();
  ctx.moveTo(10, 0);
  ctx.lineTo(-2, -3.5);
  ctx.lineTo(-2, 3.5);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.woodDark;
  ctx.fillRect(-9, -2.5, 7, 5);
  ctx.restore();
}

export function drawTurkey(ctx, turkey, time) {
  if (turkey.invulnTimer > 0 && Math.floor(time * 10) % 2 === 0) return;
  ctx.save();
  ctx.translate(turkey.x, turkey.y);
  // Soft shadow.
  ctx.fillStyle = 'rgba(40,30,10,0.25)';
  ctx.beginPath();
  ctx.ellipse(0, 10, 16, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.rotate(turkey.facing);
  if (turkey.hidden) ctx.scale(1, 0.72);
  // Tail fan.
  const fanColors = ['#a63d2f', '#e07b2a', '#8a5a2b', '#e07b2a', '#a63d2f'];
  for (let i = 0; i < 5; i += 1) {
    ctx.save();
    ctx.rotate((i - 2) * 0.32);
    ctx.fillStyle = fanColors[i];
    ctx.beginPath();
    ctx.ellipse(-17, 0, 11, 4.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // Legs.
  const stride = turkey.moving ? Math.sin(turkey.walkPhase) * 5 : 0;
  ctx.strokeStyle = '#d98a2b';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(2, 6);
  ctx.lineTo(2 + stride, 14);
  ctx.moveTo(-4, 6);
  ctx.lineTo(-4 - stride, 14);
  ctx.stroke();
  // Body and wing.
  ctx.fillStyle = '#8a5a2b';
  ctx.beginPath();
  ctx.ellipse(0, 0, 16, 11.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#a4713d';
  ctx.beginPath();
  ctx.ellipse(-2, 2, 10, 6.5, -0.3, 0, Math.PI * 2);
  ctx.fill();
  // Head, beak and wattle.
  ctx.fillStyle = '#7a8ba0';
  ctx.beginPath();
  ctx.arc(14, -4, 6.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8a33d';
  ctx.beginPath();
  ctx.moveTo(19, -5);
  ctx.lineTo(26, -3);
  ctx.lineTo(19, -1);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#c23b2e';
  ctx.beginPath();
  ctx.ellipse(16, 2, 2.6, 4.5, 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1c1c22';
  ctx.beginPath();
  ctx.arc(15.5, -5.5, 1.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawFarmer(ctx, farmer, time) {
  ctx.save();
  ctx.translate(farmer.x, farmer.y);
  ctx.fillStyle = 'rgba(40,30,10,0.25)';
  ctx.beginPath();
  ctx.ellipse(0, 16, 15, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();
  const flip = Math.cos(farmer.facing) < 0 ? -1 : 1;
  ctx.scale(flip, 1);
  const stride = Math.sin(farmer.walkPhase) * 4;
  // Legs and boots.
  ctx.fillStyle = PALETTE.denim;
  ctx.fillRect(-8 + stride * 0.4, 4, 6, 11);
  ctx.fillRect(2 - stride * 0.4, 4, 6, 11);
  ctx.fillStyle = '#4a3220';
  ctx.fillRect(-9 + stride * 0.4, 14, 8, 4);
  ctx.fillRect(1 - stride * 0.4, 14, 8, 4);
  // Body: shirt under overalls.
  ctx.fillStyle = PALETTE.shirt;
  roundRectPath(ctx, -11, -10, 22, 16, 5);
  ctx.fill();
  ctx.fillStyle = PALETTE.denim;
  ctx.fillRect(-8, -4, 16, 10);
  ctx.fillRect(-8, -10, 4, 7);
  ctx.fillRect(4, -10, 4, 7);
  // Net arm (front).
  ctx.strokeStyle = PALETTE.skin;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(10, -6);
  ctx.lineTo(17, 2);
  ctx.stroke();
  ctx.strokeStyle = PALETTE.woodDark;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(17, 2);
  ctx.lineTo(24, 8);
  ctx.stroke();
  ctx.strokeStyle = '#e8e2d0';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(27, 11, 7, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(21, 8);
  ctx.lineTo(33, 14);
  ctx.moveTo(21, 14);
  ctx.lineTo(33, 8);
  ctx.stroke();
  // Knife arm: raised during the wind-up telegraph.
  ctx.strokeStyle = PALETTE.skin;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-10, -6);
  if (farmer.windupTimer > 0) {
    ctx.lineTo(-16, -16);
    ctx.stroke();
    ctx.save();
    ctx.translate(-17, -19);
    ctx.rotate(-0.7 + Math.sin(time * 30) * 0.08);
    ctx.fillStyle = '#d7dde3';
    ctx.beginPath();
    ctx.moveTo(9, 0);
    ctx.lineTo(-2, -3);
    ctx.lineTo(-2, 3);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.woodDark;
    ctx.fillRect(-8, -2, 6, 4);
    ctx.restore();
  } else {
    ctx.lineTo(-15, 3);
    ctx.stroke();
  }
  // Head and straw hat.
  ctx.fillStyle = PALETTE.skin;
  ctx.beginPath();
  ctx.arc(0, -16, 7.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.straw;
  ctx.beginPath();
  ctx.ellipse(0, -20, 12, 3.6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(0, -22, 6.5, 4, 0, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Mood bubble: ! while chasing, ? while searching.
  if (farmer.mode !== 'patrol') {
    ctx.save();
    ctx.translate(farmer.x, farmer.y - 38 + Math.sin(time * 5) * 2);
    ctx.fillStyle = farmer.mode === 'chase' ? '#c23b2e' : '#e8a33d';
    ctx.beginPath();
    ctx.arc(0, 0, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(farmer.mode === 'chase' ? '!' : '?', 0, 5);
    ctx.restore();
  }
}

export function drawViewCone(ctx, farmer) {
  ctx.save();
  ctx.fillStyle = farmer.mode === 'chase' ? 'rgba(255,90,60,0.13)' : 'rgba(255,220,120,0.10)';
  ctx.beginPath();
  ctx.moveTo(farmer.x, farmer.y);
  ctx.arc(farmer.x, farmer.y, FARMER.viewDistance, farmer.facing - FARMER.viewHalfAngle, farmer.facing + FARMER.viewHalfAngle);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function drawParticles(ctx, particles) {
  for (const particle of particles) {
    const alpha = Math.max(0, particle.life / particle.maxLife);
    ctx.save();
    ctx.translate(particle.x, particle.y);
    ctx.rotate(particle.angle);
    ctx.globalAlpha = alpha;
    if (particle.kind === 'feather') {
      ctx.fillStyle = '#f5efe2';
      ctx.beginPath();
      ctx.ellipse(0, 0, 6, 2.6, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (particle.kind === 'spark') {
      ctx.fillStyle = '#ffe27a';
      ctx.beginPath();
      ctx.arc(0, 0, 2.6, 0, Math.PI * 2);
      ctx.fill();
    } else if (particle.kind === 'steam') {
      ctx.fillStyle = 'rgba(220,220,225,0.8)';
      ctx.beginPath();
      ctx.arc(0, 0, 5 + (1 - alpha) * 7, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = '#d97b2f';
      ctx.beginPath();
      ctx.ellipse(0, 0, 4.5, 2.2, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}
