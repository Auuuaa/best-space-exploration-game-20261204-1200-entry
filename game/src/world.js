// Builds the Kepler Reach star system from a seed: seven survey
// planets, the home station, an asteroid belt and ore deposits, plus
// the background starfield and nebulae used by the renderer.

import { GAME, WORLD, PLANET_NAMES, PLANET_COLORS } from './config.js';
import { makeRng } from './random.js';

export function buildWorld(seed) {
  const rng = makeRng(seed);
  const R = GAME.worldRadius;

  const planets = PLANET_NAMES.map((name, i) => {
    const angle = (i / PLANET_NAMES.length) * Math.PI * 2 + rng.range(-0.22, 0.22);
    const orbit = 900 + i * 520 + rng.range(-90, 90);
    return {
      id: i,
      name,
      color: PLANET_COLORS[i],
      x: Math.cos(angle) * orbit,
      y: Math.sin(angle) * orbit,
      radius: rng.range(58, 96),
      orbit,
      mapped: false,
      scanProgress: 0,
      ring: rng.next() < 0.45,
      moons: rng.int(0, 2),
    };
  });

  const station = {
    name: GAME.stationName,
    x: 0,
    y: 0,
    radius: 46,
  };

  const asteroids = [];
  for (let i = 0; i < WORLD.asteroidCount; i++) {
    const angle = rng.angle();
    const orbit = rng.range(700, R - 300);
    const rock = {
      x: Math.cos(angle) * orbit,
      y: Math.sin(angle) * orbit,
      radius: rng.range(16, 42),
      spin: rng.range(-0.6, 0.6),
      rot: rng.angle(),
      vx: rng.range(-6, 6),
      vy: rng.range(-6, 6),
      shade: rng.range(0.5, 1),
    };
    // Keep rocks clear of the station and of every planet.
    const nearStation = Math.hypot(rock.x - station.x, rock.y - station.y) < 260;
    const nearPlanet = planets.some((p) => Math.hypot(rock.x - p.x, rock.y - p.y) < p.radius + 170);
    if (!nearStation && !nearPlanet) asteroids.push(rock);
  }

  const ores = [];
  for (let i = 0; i < WORLD.oreCount; i++) {
    const host = rng.pick(planets);
    const angle = rng.angle();
    const dist = host.radius + rng.range(70, 260);
    ores.push({
      x: host.x + Math.cos(angle) * dist,
      y: host.y + Math.sin(angle) * dist,
      radius: 9,
      amount: rng.int(2, 5),
      mined: false,
      pulse: rng.range(0, Math.PI * 2),
    });
  }

  const stars = [];
  for (let i = 0; i < WORLD.starCount; i++) {
    stars.push({
      x: rng.range(-R, R),
      y: rng.range(-R, R),
      size: rng.range(0.6, 2.2),
      twinkle: rng.range(0, Math.PI * 2),
      warm: rng.next() < 0.25,
    });
  }

  const nebulae = [];
  for (let i = 0; i < WORLD.nebulaCount; i++) {
    nebulae.push({
      x: rng.range(-R * 0.8, R * 0.8),
      y: rng.range(-R * 0.8, R * 0.8),
      radius: rng.range(420, 900),
      hue: rng.pick(['#1b3a6e', '#3a1b5e', '#123f3a', '#5e2a1b']),
      alpha: rng.range(0.10, 0.2),
    });
  }

  return { seed, planets, station, asteroids, ores, stars, nebulae };
}

export function mappedCount(world) {
  return world.planets.filter((p) => p.mapped).length;
}

export function nearestPlanet(world, x, y) {
  let best = null;
  let bestDist = Infinity;
  for (const planet of world.planets) {
    const d = Math.hypot(planet.x - x, planet.y - y) - planet.radius;
    if (d < bestDist) {
      bestDist = d;
      best = planet;
    }
  }
  return { planet: best, gap: bestDist };
}
