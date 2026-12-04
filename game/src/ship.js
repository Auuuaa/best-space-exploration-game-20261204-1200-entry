// The survey ship: position, velocity, heading, fuel and hull, plus
// thrust, turning, drag and collision damage against asteroids.

import { SHIP } from './config.js';
import { clamp, distance } from './random.js';

export function createShip() {
  return {
    x: 120,
    y: 60,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2,
    fuel: SHIP.fuelMax,
    hull: SHIP.hullMax,
    thrusting: false,
    trail: [],
    invulnerable: 0,
  };
}

export function updateShip(ship, input, dt) {
  ship.thrusting = false;
  if (input.isHeld('left')) ship.angle -= SHIP.turnSpeed * dt;
  if (input.isHeld('right')) ship.angle += SHIP.turnSpeed * dt;

  if (input.isHeld('up') && ship.fuel > 0) {
    ship.vx += Math.cos(ship.angle) * SHIP.thrust * dt;
    ship.vy += Math.sin(ship.angle) * SHIP.thrust * dt;
    ship.fuel = Math.max(0, ship.fuel - SHIP.fuelBurn * dt);
    ship.thrusting = true;
  }
  if (input.isHeld('down')) {
    ship.vx *= 1 - 2.2 * dt;
    ship.vy *= 1 - 2.2 * dt;
  }

  const drag = 1 - SHIP.drag * dt;
  ship.vx *= drag;
  ship.vy *= drag;

  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > SHIP.maxSpeed) {
    ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
    ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
  }

  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;

  const R = 5200;
  const dist = Math.hypot(ship.x, ship.y);
  if (dist > R) {
    ship.x = (ship.x / dist) * R;
    ship.y = (ship.y / dist) * R;
    ship.vx *= -0.4;
    ship.vy *= -0.4;
  }

  ship.trail.push({ x: ship.x, y: ship.y });
  if (ship.trail.length > 42) ship.trail.shift();
  if (ship.invulnerable > 0) ship.invulnerable -= dt;
}

export function collideAsteroids(ship, asteroids, onHit) {
  if (ship.invulnerable > 0) return;
  for (const rock of asteroids) {
    const d = distance(ship.x, ship.y, rock.x, rock.y);
    if (d < rock.radius + SHIP.radius - 2) {
      const impact = Math.hypot(ship.vx, ship.vy);
      const damage = clamp(6 + impact * 0.045, 6, 26);
      ship.hull = Math.max(0, ship.hull - damage);
      ship.invulnerable = 1.1;
      const push = Math.max(120, impact * 0.7);
      const away = Math.atan2(ship.y - rock.y, ship.x - rock.x);
      ship.vx = Math.cos(away) * push;
      ship.vy = Math.sin(away) * push;
      if (onHit) onHit(rock, damage);
      return;
    }
  }
}

export function collidePlanets(ship, planets, onHit) {
  if (ship.invulnerable > 0) return;
  for (const planet of planets) {
    const d = distance(ship.x, ship.y, planet.x, planet.y);
    if (d < planet.radius + SHIP.radius - 2) {
      const impact = Math.hypot(ship.vx, ship.vy);
      const damage = clamp(5 + impact * 0.03, 5, 18);
      ship.hull = Math.max(0, ship.hull - damage);
      ship.invulnerable = 1.1;
      const away = Math.atan2(ship.y - planet.y, ship.x - planet.x);
      ship.vx = Math.cos(away) * Math.max(140, impact * 0.6);
      ship.vy = Math.sin(away) * Math.max(140, impact * 0.6);
      if (onHit) onHit(planet, damage);
      return;
    }
  }
}
