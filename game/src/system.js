// The star system itself: where the worlds, the station, the anomalies, the
// asteroid belts and the salvage sit, and how they move. Pure data built from
// the seeded generator — no drawing and no browser in here.
import { ANOMALIES, BELTS, NODE_COUNT, SALVAGE_COUNT, STAR_COUNT, STATION, WORLDS } from './config.js';
import { range } from './random.js';

/** How fast an orbit turns: slower the further out, so the system turns gently. */
function orbitRate(radius) {
  return 16 / radius;
}

function pointOnOrbit(orbit, angle) {
  return { x: Math.cos(angle) * orbit, y: Math.sin(angle) * orbit };
}

function buildRock(random, belt) {
  const theta = random() * Math.PI * 2;
  const path = belt.orbit + range(random, -belt.width / 2, belt.width / 2);
  const corners = 7 + Math.floor(random() * 4);
  const outline = [];
  for (let index = 0; index < corners; index += 1) {
    outline.push(range(random, 0.55, 1.1));
  }
  const girth = range(random, 7, 22);
  const tilt = random() * Math.PI * 2;
  const twirl = range(random, -0.4, 0.4);
  const tone = range(random, 0.35, 0.6);
  const spot = pointOnOrbit(path, theta);
  return {
    x: spot.x, y: spot.y, radius: girth, angle: tilt,
    spin: twirl, speed: orbitRate(path), orbit: path, points: outline,
    shade: tone,
  };
}

export function createSystem(random) {
  const worlds = WORLDS.map((def) => ({
    ...def,
    angle: def.angle,
    speed: orbitRate(def.orbit),
    charted: false,
    // Surface marks, fixed per world, so a planet always looks like itself.
    marks: Array.from({ length: 9 }, () => ({
      a: random() * Math.PI * 2,
      r: range(random, 0.15, 0.8),
      size: range(random, 0.08, 0.22),
    })),
  }));
  const station = {
    ...STATION,
    angle: STATION.angle,
    speed: orbitRate(STATION.orbit),
    x: 0, y: 0,
  };
  const anomalies = ANOMALIES.map((def) => ({
    ...def,
    angle: def.angle,
    speed: orbitRate(def.orbit) * 0.7,
    charted: false,
    pulse: random() * Math.PI * 2,
  }));
  const rocks = [];
  for (const belt of BELTS) {
    for (let index = 0; index < belt.rocks; index += 1) rocks.push(buildRock(random, belt));
  }
  const nodes = [];
  for (let index = 0; index < NODE_COUNT; index += 1) {
    const belt = BELTS[index % BELTS.length];
    const theta = random() * Math.PI * 2;
    const path = belt.orbit + range(random, -belt.width / 2, belt.width / 2);
    const spot = pointOnOrbit(path, theta);
    nodes.push({ x: spot.x, y: spot.y, orbit: path, angle: theta, speed: orbitRate(path), taken: false, spin: random() * Math.PI * 2 });
  }
  const salvage = [];
  for (let index = 0; index < SALVAGE_COUNT; index += 1) {
    const theta = random() * Math.PI * 2;
    const path = range(random, 650, 2500);
    const spot = pointOnOrbit(path, theta);
    salvage.push({ x: spot.x, y: spot.y, taken: false, bob: random() * Math.PI * 2 });
  }
  const stars = [];
  for (let index = 0; index < STAR_COUNT; index += 1) {
    stars.push({
      x: random(), y: random(), size: range(random, 0.6, 2.2),
      twinkle: random() * Math.PI * 2, depth: random() < 0.5 ? 0.35 : 0.7,
    });
  }
  const nebulae = [
    { x: 0.18, y: 0.22, r: 0.42, color: 'nebulaA' },
    { x: 0.82, y: 0.68, r: 0.5, color: 'nebulaB' },
    { x: 0.7, y: 0.12, r: 0.36, color: 'nebulaC' },
    { x: 0.12, y: 0.85, r: 0.38, color: 'nebulaC' },
  ];

  function place(body) {
    const spot = pointOnOrbit(body.orbit, body.angle);
    body.x = spot.x;
    body.y = spot.y;
  }

  /** Move every orbit forward by dt seconds. */
  function step(dt) {
    for (const world of worlds) {
      world.angle += world.speed * dt;
      place(world);
    }
    station.angle += station.speed * dt;
    place(station);
    for (const anomaly of anomalies) {
      anomaly.angle += anomaly.speed * dt;
      place(anomaly);
      anomaly.pulse += dt;
    }
    for (const rock of rocks) {
      rock.angle += rock.spin * dt;
    }
    for (const node of nodes) {
      node.angle += node.speed * dt;
      place(node);
      node.spin += dt;
    }
    for (const item of salvage) item.bob += dt;
  }

  step(0);
  return { worlds, station, anomalies, rocks, nodes, salvage, stars, nebulae, step };
}
