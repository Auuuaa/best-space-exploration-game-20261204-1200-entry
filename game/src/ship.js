// The survey ship: thrust, steering, braking and drift, fuel burn, hull
// damage and the upgrades bought at Haven Station. Movement only — the rules
// that spend fuel or award points live in world.js.
import { SHIP } from './config.js';

export function createShip() {
  const ship = {
    x: 0, y: 0, vx: 0, vy: 0, angle: -Math.PI / 2,
    fuel: SHIP.fuelCapacity, hull: SHIP.hull,
    upgrades: { engine: false, tank: false, scanner: false, plating: false },
    invulnerable: 0, thrusting: false, flame: 0,
  };

  function maxFuel() {
    return ship.upgrades.tank ? SHIP.fuelCapacityMk2 : SHIP.fuelCapacity;
  }

  function maxHull() {
    return ship.upgrades.plating ? SHIP.hullMk2 : SHIP.hull;
  }

  function thrustPower() {
    return ship.upgrades.engine ? SHIP.accelMk2 : SHIP.accel;
  }

  function scanRange() {
    return ship.upgrades.scanner ? 400 : 280;
  }

  function scanSeconds() {
    return ship.upgrades.scanner ? 1.3 : 2.6;
  }

  function reset(x, y) {
    ship.x = x;
    ship.y = y;
    ship.vx = 0;
    ship.vy = 0;
    ship.angle = -Math.PI / 2;
    ship.fuel = SHIP.fuelCapacity;
    ship.hull = SHIP.hull;
    ship.upgrades = { engine: false, tank: false, scanner: false, plating: false };
    ship.invulnerable = 0;
    ship.thrusting = false;
    ship.flame = 0;
  }

  /**
   * One fixed step. `turn` is -1, 0 or 1; `thrust` and `brake` are booleans.
   * Returns true when the engines burned fuel on this step.
   */
  function step(dt, turn, thrust, brake) {
    ship.angle += turn * SHIP.turnRate * dt;
    ship.thrusting = false;
    if (thrust && ship.fuel > 0) {
      ship.vx += Math.cos(ship.angle) * thrustPower() * dt;
      ship.vy += Math.sin(ship.angle) * thrustPower() * dt;
      ship.fuel = Math.max(0, ship.fuel - SHIP.fuelBurn * dt);
      ship.thrusting = true;
      ship.flame = Math.min(1, ship.flame + dt * 6);
    } else {
      ship.flame = Math.max(0, ship.flame - dt * 5);
    }
    if (brake) {
      const speed = Math.hypot(ship.vx, ship.vy);
      if (speed > 0) {
        const bite = Math.min(speed, SHIP.brake * dt);
        ship.vx -= (ship.vx / speed) * bite;
        ship.vy -= (ship.vy / speed) * bite;
      }
    }
    const velocity = Math.hypot(ship.vx, ship.vy);
    if (velocity > SHIP.maxSpeed) {
      ship.vx = (ship.vx / velocity) * SHIP.maxSpeed;
      ship.vy = (ship.vy / velocity) * SHIP.maxSpeed;
    }
    ship.x += ship.vx * dt;
    ship.y += ship.vy * dt;
    if (ship.invulnerable > 0) ship.invulnerable = Math.max(0, ship.invulnerable - dt);
    return ship.thrusting;
  }

  function speed() {
    return Math.hypot(ship.vx, ship.vy);
  }

  /** Hurt the hull; returns true when the ship is destroyed. */
  function damage(amount) {
    if (ship.invulnerable > 0) return false;
    ship.hull = Math.max(0, ship.hull - amount);
    ship.invulnerable = SHIP.invulnerable;
    return ship.hull <= 0;
  }

  function refuel(amount) {
    ship.fuel = Math.min(maxFuel(), ship.fuel + amount);
  }

  function repair(amount) {
    ship.hull = Math.min(maxHull(), ship.hull + amount);
  }

  return { ship, reset, step, speed, damage, refuel, repair, maxFuel, maxHull, scanRange, scanSeconds };
}
