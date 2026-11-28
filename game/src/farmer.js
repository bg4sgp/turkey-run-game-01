// The farmer: a small state machine with three moods.
//   patrol — walks a loop of waypoints, sweeping his gaze
//   chase  — has seen the turkey and runs at it, throwing carving knives
//   search — lost the turkey, hurries to where he last saw it and looks around
// He reports what happened each step as event names for sound and feedback.

import { FARMER, ARENA } from './config.js';
import { angleDifference, angleTo, distance, hasLineOfSight, resolveCircle } from './geometry.js';

export const MODE_PATROL = 'patrol';
export const MODE_CHASE = 'chase';
export const MODE_SEARCH = 'search';

export function createFarmer(stage, rng) {
  const farmer = {
    x: stage.farmerSpawn.x,
    y: stage.farmerSpawn.y,
    facing: Math.PI / 2,
    mode: MODE_PATROL,
    waypoint: 0,
    lastSeenX: stage.farmerSpawn.x,
    lastSeenY: stage.farmerSpawn.y,
    sinceSeen: 99,
    searchTimer: 0,
    lookTimer: 0,
    knifeCooldown: 0.5,
    windupTimer: 0,
    walkPhase: 0,
    speeds: stage.farmerSpeed,
    patrol: stage.patrol,
    knifeCooldownScale: stage.knifeCooldownScale,
  };

  /** Can the farmer see the turkey right now? */
  function canSee(turkey, obstacles) {
    const dist = distance(farmer.x, farmer.y, turkey.x, turkey.y);
    if (!hasLineOfSight(farmer.x, farmer.y, turkey.x, turkey.y, obstacles)) return false;
    // A hidden turkey is only sensed at arm's length, whatever the view cone says.
    if (turkey.hidden) return dist <= FARMER.hideSenseDistance;
    if (dist <= FARMER.nearSenseDistance) return true;
    if (dist > FARMER.viewDistance) return false;
    const bearing = angleTo(farmer.x, farmer.y, turkey.x, turkey.y);
    return angleDifference(bearing, farmer.facing) <= FARMER.viewHalfAngle;
  }

  /** Walk toward a point at the given speed, sliding around obstacles. */
  function moveToward(dt, tx, ty, speed, obstacles) {
    const dist = distance(farmer.x, farmer.y, tx, ty);
    if (dist < 4) return true;
    const step = Math.min(dist, speed * dt);
    const dir = angleTo(farmer.x, farmer.y, tx, ty);
    farmer.x += Math.cos(dir) * step;
    farmer.y += Math.sin(dir) * step;
    farmer.facing = dir;
    farmer.walkPhase += dt * speed * 0.055;
    resolveCircle(farmer, FARMER.radius, obstacles, ARENA);
    return distance(farmer.x, farmer.y, tx, ty) < 10;
  }

  /**
   * Advance the farmer one step. `senses` carries the turkey's position and
   * hidden flag plus the stage obstacles. Returns a list of event objects:
   * {type:'spotted'} {type:'lost'} {type:'knife', angle} {type:'caught'}.
   */
  function step(dt, senses) {
    const events = [];
    const turkey = senses.turkey;
    const obstacles = senses.obstacles;
    const seen = canSee(turkey, obstacles);

    if (seen) {
      if (farmer.mode !== MODE_CHASE) events.push({ type: 'spotted' });
      farmer.mode = MODE_CHASE;
      farmer.lastSeenX = turkey.x;
      farmer.lastSeenY = turkey.y;
      farmer.sinceSeen = 0;
    } else {
      farmer.sinceSeen += dt;
    }

    if (farmer.mode === MODE_CHASE) {
      const tx = seen ? turkey.x : farmer.lastSeenX;
      const ty = seen ? turkey.y : farmer.lastSeenY;
      moveToward(dt, tx, ty, farmer.speeds.chase, obstacles);
      if (!seen && farmer.sinceSeen > FARMER.loseSightSeconds) {
        farmer.mode = MODE_SEARCH;
        farmer.searchTimer = FARMER.searchSeconds;
        events.push({ type: 'lost' });
      }
    } else if (farmer.mode === MODE_SEARCH) {
      const arrived = moveToward(dt, farmer.lastSeenX, farmer.lastSeenY, farmer.speeds.search, obstacles);
      if (arrived) {
        farmer.searchTimer -= dt;
        farmer.lookTimer -= dt;
        if (farmer.lookTimer <= 0) {
          farmer.facing += (rng() - 0.5) * 2.4;
          farmer.lookTimer = 0.55;
        }
        if (farmer.searchTimer <= 0) farmer.mode = MODE_PATROL;
      }
    } else {
      const point = farmer.patrol[farmer.waypoint % farmer.patrol.length];
      if (moveToward(dt, point.x, point.y, farmer.speeds.patrol, obstacles)) {
        farmer.waypoint += 1;
      }
    }

    // Knife throwing: only while chasing with a clear view and in range.
    farmer.knifeCooldown -= dt;
    if (farmer.windupTimer > 0) {
      farmer.windupTimer -= dt;
      if (farmer.windupTimer <= 0) {
        events.push({ type: 'knife', angle: angleTo(farmer.x, farmer.y, turkey.x, turkey.y) });
        farmer.knifeCooldown = FARMER.knifeCooldownSeconds * farmer.knifeCooldownScale;
      }
    } else if (
      farmer.mode === MODE_CHASE && seen && farmer.knifeCooldown <= 0 &&
      distance(farmer.x, farmer.y, turkey.x, turkey.y) <= FARMER.knifeRange &&
      distance(farmer.x, farmer.y, turkey.x, turkey.y) > 70
    ) {
      farmer.windupTimer = FARMER.knifeWindupSeconds;
      events.push({ type: 'windup' });
    }

    // The catch itself (the world decides what it costs).
    if (!turkey.grace && distance(farmer.x, farmer.y, turkey.x, turkey.y) <= FARMER.catchDistance) {
      events.push({ type: 'caught' });
    }
    return events;
  }

  /** Send the farmer back to the start of his patrol, calm again. */
  function resetToPatrol(stageDef) {
    farmer.x = stageDef.farmerSpawn.x;
    farmer.y = stageDef.farmerSpawn.y;
    farmer.mode = MODE_PATROL;
    farmer.waypoint = 0;
    farmer.sinceSeen = 99;
    farmer.windupTimer = 0;
    farmer.knifeCooldown = 0.5;
  }

  return { state: farmer, step, resetToPatrol, canSee };
}
