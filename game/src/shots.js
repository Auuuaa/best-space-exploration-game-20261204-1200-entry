// Short-lived visual effects: expanding scan rings, mining laser
// beams and impact sparks. Pure presentation — no gameplay state.

export function createEffects() {
  return {
    rings: [],
    beams: [],
    sparks: [],
  };
}

export function addScanRing(effects, x, y, color) {
  effects.rings.push({ x, y, r: 12, max: 210, life: 0.9, color });
}

export function addBeam(effects, x1, y1, x2, y2) {
  effects.beams.push({ x1, y1, x2, y2, life: 0.18 });
}

export function addSparks(effects, x, y, count, color) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const speed = 60 + Math.random() * 160;
    effects.sparks.push({
      x,
      y,
      vx: Math.cos(a) * speed,
      vy: Math.sin(a) * speed,
      life: 0.5 + Math.random() * 0.3,
      color,
    });
  }
}

export function updateEffects(effects, dt) {
  for (const ring of effects.rings) {
    ring.r += (ring.max - ring.r) * dt * 3.2;
    ring.life -= dt;
  }
  effects.rings = effects.rings.filter((r) => r.life > 0);
  for (const beam of effects.beams) beam.life -= dt;
  effects.beams = effects.beams.filter((b) => b.life > 0);
  for (const spark of effects.sparks) {
    spark.x += spark.vx * dt;
    spark.y += spark.vy * dt;
    spark.vx *= 1 - 2.4 * dt;
    spark.vy *= 1 - 2.4 * dt;
    spark.life -= dt;
  }
  effects.sparks = effects.sparks.filter((s) => s.life > 0);
}
