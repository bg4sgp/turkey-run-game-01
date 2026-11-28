// The game world: turkey movement, dashing and hiding, corn, thrown
// knives, oven heat vents, feathers (lives), scoring and stage changes.
// Pure simulation with no DOM access, so it can be stepped headlessly
// for screenshot scenes and sanity checks.

import { ARENA, FARMER, HEAT_VENT, SCORING, STAGES, TURKEY } from './config.js';
import { createFarmer, MODE_CHASE } from './farmer.js';
import { circleHitsRect, distance, pointInRect, resolveCircle } from './geometry.js';
import { randomRange } from './rng.js';

export const EVENT_NONE = 0;

export function createWorld(rng) {
  const state = {
    stageIndex: 0,
    stage: null,
    turkey: null,
    farmer: null,
    corn: [],
    knives: [],
    vents: [],
    particles: [],
    floaters: [],
    score: 0,
    cornEaten: 0,
    distancePx: 0,
    stageTime: 0,
    totalTime: 0,
    over: false,
    won: false,
    lastCause: '',
    minChaseDistance: Infinity,
    stageClearFlash: 0,
  };

  function loadStage(index, keepRun) {
    const stage = STAGES[index];
    state.stageIndex = index;
    state.stage = stage;
    state.stageTime = 0;
    state.knives = [];
    state.minChaseDistance = Infinity;
    state.corn = stage.corn.map(([x, y]) => ({ x, y, taken: false, bob: rng() * Math.PI * 2 }));
    state.vents = stage.heatVents.map((vent) => ({ ...vent, phaseName: 'idle' }));
    const feathers = keepRun ? state.turkey.feathers : TURKEY.feathers;
    const energy = keepRun ? Math.max(state.turkey.energy, 50) : TURKEY.energyMax;
    state.turkey = {
      x: stage.turkeySpawn.x,
      y: stage.turkeySpawn.y,
      facing: 0,
      walkPhase: 0,
      feathers,
      energy,
      dashTimer: 0,
      stunTimer: 0,
      invulnTimer: 0,
      graceTimer: TURKEY.graceSeconds,
      knockX: 0,
      knockY: 0,
      hidden: false,
      moving: false,
    };
    if (!state.farmer) state.farmer = createFarmer(stage, rng);
    else {
      state.farmer.state.speeds = stage.farmerSpeed;
      state.farmer.state.patrol = stage.patrol;
      state.farmer.state.knifeCooldownScale = stage.knifeCooldownScale;
      state.farmer.resetToPatrol(stage);
    }
  }

  function reset() {
    state.score = 0;
    state.cornEaten = 0;
    state.distancePx = 0;
    state.totalTime = 0;
    state.over = false;
    state.won = false;
    state.lastCause = '';
    state.particles = [];
    state.floaters = [];
    state.turkey = null;
    loadStage(0, false);
  }

  function addFloater(x, y, text, color) {
    state.floaters.push({ x, y, text, color: color || '#fff3c4', life: 1.1 });
  }

  function burst(x, y, kind, count) {
    for (let i = 0; i < count; i += 1) {
      const angle = rng() * Math.PI * 2;
      const speed = randomRange(rng, 30, 130);
      state.particles.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 30,
        life: randomRange(rng, 0.4, 0.9),
        maxLife: 0.9,
        kind,
        spin: randomRange(rng, -6, 6),
        angle: rng() * Math.PI * 2,
      });
    }
  }

  function loseFeather(events, cause, fromX, fromY) {
    const turkey = state.turkey;
    if (turkey.invulnTimer > 0 || state.over) return;
    turkey.feathers -= 1;
    turkey.invulnTimer = TURKEY.invulnerableSeconds;
    burst(turkey.x, turkey.y, 'feather', 10);
    if (turkey.feathers <= 0) {
      state.over = true;
      state.lastCause = cause;
      events.push({ type: 'gameOver', cause });
      return;
    }
    if (cause === 'caught') {
      turkey.x = state.stage.turkeySpawn.x;
      turkey.y = state.stage.turkeySpawn.y;
      turkey.graceTimer = TURKEY.graceSeconds;
      turkey.knockX = 0;
      turkey.knockY = 0;
      state.farmer.resetToPatrol(state.stage);
      addFloater(turkey.x, turkey.y - 30, 'CAUGHT! -1 feather', '#ffb3a0');
    } else {
      turkey.stunTimer = TURKEY.stunSeconds;
      const dir = Math.atan2(turkey.y - fromY, turkey.x - fromX);
      turkey.knockX = Math.cos(dir) * 260;
      turkey.knockY = Math.sin(dir) * 260;
      addFloater(turkey.x, turkey.y - 30, cause === 'knife' ? 'OUCH! Knife!' : 'OUCH! Too hot!', '#ffb3a0');
    }
    events.push({ type: 'hit', cause });
  }

  function ventPhase(vent) {
    const cycle = HEAT_VENT.idleSeconds + HEAT_VENT.warnSeconds + HEAT_VENT.blastSeconds;
    const t = (state.stageTime + vent.phase) % cycle;
    if (t < HEAT_VENT.idleSeconds) return 'idle';
    if (t < HEAT_VENT.idleSeconds + HEAT_VENT.warnSeconds) return 'warn';
    return 'blast';
  }

  function stepTurkey(dt, input, events) {
    const turkey = state.turkey;
    turkey.invulnTimer = Math.max(0, turkey.invulnTimer - dt);
    turkey.graceTimer = Math.max(0, turkey.graceTimer - dt);
    turkey.stunTimer = Math.max(0, turkey.stunTimer - dt);

    let moveX = input.moveX || 0;
    let moveY = input.moveY || 0;
    const magnitude = Math.sqrt(moveX * moveX + moveY * moveY);
    if (magnitude > 1) {
      moveX /= magnitude;
      moveY /= magnitude;
    }
    turkey.moving = magnitude > 0.1 && turkey.stunTimer <= 0;

    if (input.dash && turkey.dashTimer <= 0 && turkey.energy >= TURKEY.dashCost && turkey.stunTimer <= 0) {
      turkey.dashTimer = TURKEY.dashSeconds;
      turkey.energy -= TURKEY.dashCost;
      events.push({ type: 'dash' });
      burst(turkey.x, turkey.y, 'leaf', 5);
    }
    turkey.dashTimer = Math.max(0, turkey.dashTimer - dt);

    const speed = turkey.dashTimer > 0 ? TURKEY.dashSpeed : TURKEY.walkSpeed;
    const oldX = turkey.x;
    const oldY = turkey.y;
    if (turkey.stunTimer <= 0) {
      turkey.x += moveX * speed * dt;
      turkey.y += moveY * speed * dt;
      if (turkey.moving) {
        turkey.facing = Math.atan2(moveY, moveX);
        turkey.walkPhase += dt * (turkey.dashTimer > 0 ? 22 : 13);
      }
    }
    turkey.x += turkey.knockX * dt;
    turkey.y += turkey.knockY * dt;
    turkey.knockX *= Math.pow(0.0015, dt);
    turkey.knockY *= Math.pow(0.0015, dt);
    resolveCircle(turkey, TURKEY.radius, state.stage.obstacles, ARENA);
    state.distancePx += distance(oldX, oldY, turkey.x, turkey.y);

    // Hiding: inside a hide zone while crouched or standing still.
    const inHideZone = state.stage.hideZones.some((zone) => pointInRect(turkey.x, turkey.y, zone));
    turkey.hidden = inHideZone && (input.crouch || !turkey.moving);
  }

  function stepPickups(events) {
    const turkey = state.turkey;
    for (const cob of state.corn) {
      if (cob.taken) continue;
      if (distance(turkey.x, turkey.y, cob.x, cob.y) <= TURKEY.radius + 13) {
        cob.taken = true;
        state.cornEaten += 1;
        state.score += SCORING.cornPoints;
        turkey.energy = Math.min(TURKEY.energyMax, turkey.energy + TURKEY.energyPerCorn);
        burst(cob.x, cob.y, 'spark', 6);
        addFloater(cob.x, cob.y - 16, `+${SCORING.cornPoints}`, '#ffe27a');
        events.push({ type: 'corn' });
      }
    }
  }

  function stepKnives(dt, events) {
    const turkey = state.turkey;
    for (const knife of state.knives) {
      if (!knife.active) continue;
      knife.x += knife.vx * dt;
      knife.y += knife.vy * dt;
      knife.spin += dt * 14;
      if (knife.x < 0 || knife.x > ARENA.width || knife.y < 0 || knife.y > ARENA.height) {
        knife.active = false;
        continue;
      }
      if (state.stage.obstacles.some((rect) => pointInRect(knife.x, knife.y, rect))) {
        knife.active = false;
        knife.stuck = true;
        continue;
      }
      if (distance(turkey.x, turkey.y, knife.x, knife.y) <= TURKEY.radius + 7) {
        knife.active = false;
        loseFeather(events, 'knife', knife.x - knife.vx * 0.05, knife.y - knife.vy * 0.05);
      }
    }
    state.knives = state.knives.filter((knife) => knife.active || knife.stuck);
    if (state.knives.length > 14) state.knives.splice(0, state.knives.length - 14);
  }

  function stepVents(events) {
    const turkey = state.turkey;
    for (const vent of state.vents) {
      const phase = ventPhase(vent);
      if (phase !== vent.phaseName) {
        vent.phaseName = phase;
        if (phase === 'warn') events.push({ type: 'ventWarn' });
        if (phase === 'blast') {
          events.push({ type: 'ventBlast' });
          burst(vent.x, vent.y, 'steam', 8);
        }
      }
      if (phase === 'blast' && distance(turkey.x, turkey.y, vent.x, vent.y) <= vent.radius + TURKEY.radius * 0.4) {
        loseFeather(events, 'oven', vent.x, vent.y);
      }
    }
  }

  function stepFarmer(dt, events) {
    const turkey = state.turkey;
    const senses = {
      turkey: {
        x: turkey.x,
        y: turkey.y,
        hidden: turkey.hidden,
        grace: turkey.graceTimer > 0,
      },
      obstacles: state.stage.obstacles,
    };
    const farmerEvents = state.farmer.step(dt, senses);
    const farmerState = state.farmer.state;
    if (farmerState.mode === MODE_CHASE) {
      const dist = distance(farmerState.x, farmerState.y, turkey.x, turkey.y);
      if (dist < state.minChaseDistance) state.minChaseDistance = dist;
    }
    for (const event of farmerEvents) {
      if (event.type === 'knife') {
        state.knives.push({
          x: farmerState.x + Math.cos(event.angle) * 20,
          y: farmerState.y + Math.sin(event.angle) * 20,
          vx: Math.cos(event.angle) * FARMER.knifeSpeed,
          vy: Math.sin(event.angle) * FARMER.knifeSpeed,
          angle: event.angle,
          spin: 0,
          active: true,
          stuck: false,
        });
        events.push({ type: 'knife' });
      } else if (event.type === 'caught') {
        loseFeather(events, 'caught', farmerState.x, farmerState.y);
      } else if (event.type === 'lost') {
        if (state.minChaseDistance <= SCORING.closeCallDistance) {
          state.score += SCORING.closeCallPoints;
          addFloater(turkey.x, turkey.y - 34, `Close call! +${SCORING.closeCallPoints}`, '#b8f0c8');
          events.push({ type: 'closeCall' });
        }
        state.minChaseDistance = Infinity;
        events.push(event);
      } else {
        events.push(event);
      }
    }
  }

  function stepGate(events) {
    const turkey = state.turkey;
    if (!circleHitsRect(turkey.x, turkey.y, TURKEY.radius, state.stage.gate)) return;
    const timeBonus = Math.max(0, Math.round((state.stage.parSeconds - state.stageTime) * SCORING.timeBonusPerSecond));
    const gained = SCORING.stageClearPoints + timeBonus;
    state.score += gained;
    if (state.stageIndex >= STAGES.length - 1) {
      state.over = true;
      state.won = true;
      events.push({ type: 'won', gained });
    } else {
      events.push({ type: 'stageClear', gained, stage: state.stageIndex });
      loadStage(state.stageIndex + 1, true);
      state.stageClearFlash = 1.6;
      addFloater(state.turkey.x, state.turkey.y - 36, `Escaped! +${gained}`, '#b8f0c8');
    }
  }

  function stepFx(dt) {
    for (const particle of state.particles) {
      particle.life -= dt;
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      particle.vy += (particle.kind === 'steam' ? -60 : 160) * dt;
      particle.angle += particle.spin * dt;
    }
    state.particles = state.particles.filter((particle) => particle.life > 0);
    for (const floater of state.floaters) {
      floater.life -= dt;
      floater.y -= 26 * dt;
    }
    state.floaters = state.floaters.filter((floater) => floater.life > 0);
    state.stageClearFlash = Math.max(0, state.stageClearFlash - dt);
  }

  /**
   * Advance the whole world one fixed step. `input` is
   * {moveX, moveY, dash, crouch}. Returns the events that happened.
   */
  function step(dt, input) {
    const events = [];
    if (state.over) {
      stepFx(dt);
      return events;
    }
    state.stageTime += dt;
    state.totalTime += dt;
    stepTurkey(dt, input, events);
    stepPickups(events);
    stepFarmer(dt, events);
    if (!state.over) {
      stepKnives(dt, events);
      stepVents(events);
      stepGate(events);
    }
    stepFx(dt);
    return events;
  }

  reset();
  return { state, step, reset, loadStage };
}
