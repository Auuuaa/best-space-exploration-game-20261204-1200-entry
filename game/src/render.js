// Canvas renderer: deep-space backdrop, starfield, planets, station,
// asteroids, ore, the ship with its thrust flame and trail, HUD,
// minimap, discovery log and the title / pause / end screens.

import { GAME, PALETTE } from './config.js';
import { mappedCount, nearestPlanet } from './world.js';
import { formatClock } from './random.js';

function drawBackground(ctx, world, cam, w, h, time) {
  const grad = ctx.createRadialGradient(w / 2, h / 2, 80, w / 2, h / 2, Math.max(w, h) * 0.75);
  grad.addColorStop(0, PALETTE.spaceEdge);
  grad.addColorStop(1, PALETTE.space);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  for (const neb of world.nebulae) {
    const sx = neb.x - cam.x + w / 2;
    const sy = neb.y - cam.y + h / 2;
    if (sx < -neb.radius || sx > w + neb.radius || sy < -neb.radius || sy > h + neb.radius) continue;
    const g = ctx.createRadialGradient(sx, sy, 10, sx, sy, neb.radius);
    g.addColorStop(0, neb.hue + '33');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = neb.alpha * 4;
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(sx, sy, neb.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  for (const star of world.stars) {
    const sx = star.x - cam.x + w / 2;
    const sy = star.y - cam.y + h / 2;
    if (sx < -4 || sx > w + 4 || sy < -4 || sy > h + 4) continue;
    const tw = 0.55 + 0.45 * Math.sin(time * 1.4 + star.twinkle);
    ctx.globalAlpha = tw;
    ctx.fillStyle = star.warm ? '#ffe9c4' : PALETTE.star;
    ctx.beginPath();
    ctx.arc(sx, sy, star.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawPlanet(ctx, planet, cam, w, h, time) {
  const sx = planet.x - cam.x + w / 2;
  const sy = planet.y - cam.y + h / 2;
  if (sx < -planet.radius - 140 || sx > w + planet.radius + 140) return;
  if (sy < -planet.radius - 140 || sy > h + planet.radius + 140) return;

  if (planet.ring) {
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(-0.35);
    ctx.strokeStyle = 'rgba(220, 230, 255, 0.45)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(0, 0, planet.radius * 1.7, planet.radius * 0.42, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  const grad = ctx.createRadialGradient(
    sx - planet.radius * 0.35, sy - planet.radius * 0.35, planet.radius * 0.1,
    sx, sy, planet.radius,
  );
  grad.addColorStop(0, planet.color);
  grad.addColorStop(1, '#0a0f22');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(sx, sy, planet.radius, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(sx, sy, planet.radius * 0.62, 0.4, 2.1);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(sx, sy, planet.radius * 0.8, 3.4, 4.6);
  ctx.stroke();

  for (let m = 0; m < planet.moons; m++) {
    const ma = time * 0.25 + m * 2.4;
    const mx = sx + Math.cos(ma) * (planet.radius + 26);
    const my = sy + Math.sin(ma) * (planet.radius + 26);
    ctx.fillStyle = '#c9d4ea';
    ctx.beginPath();
    ctx.arc(mx, my, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  if (planet.mapped) {
    ctx.strokeStyle = PALETTE.good;
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.arc(sx, sy, planet.radius + 10, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  ctx.font = '600 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = planet.mapped ? PALETTE.good : PALETTE.hudText;
  ctx.fillText(planet.name + (planet.mapped ? ' ✓' : ''), sx, sy - planet.radius - 12);
}

function drawStation(ctx, station, cam, w, h, time) {
  const sx = station.x - cam.x + w / 2;
  const sy = station.y - cam.y + h / 2;
  const pulse = 0.5 + 0.5 * Math.sin(time * 2);
  ctx.strokeStyle = 'rgba(126, 224, 255,' + (0.35 + pulse * 0.3) + ')';
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 8]);
  ctx.beginPath();
  ctx.arc(sx, sy, station.radius + 14, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(time * 0.12);
  ctx.fillStyle = '#9fb4d8';
  ctx.fillRect(-34, -8, 68, 16);
  ctx.fillStyle = '#e8eefc';
  ctx.beginPath();
  ctx.arc(0, 0, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2a4a7a';
  ctx.fillRect(-52, -4, 18, 8);
  ctx.fillRect(34, -4, 18, 8);
  ctx.restore();

  ctx.font = '600 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#aee6ff';
  ctx.fillText(station.name, sx, sy - station.radius - 26);
}

function drawAsteroids(ctx, world, cam, w, h) {
  for (const rock of world.asteroids) {
    const sx = rock.x - cam.x + w / 2;
    const sy = rock.y - cam.y + h / 2;
    if (sx < -60 || sx > w + 60 || sy < -60 || sy > h + 60) continue;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(rock.rot);
    ctx.fillStyle = 'rgb(' + Math.round(120 * rock.shade) + ',' + Math.round(108 * rock.shade) + ',' + Math.round(96 * rock.shade) + ')';
    ctx.beginPath();
    const points = 8;
    for (let i = 0; i <= points; i++) {
      const a = (i / points) * Math.PI * 2;
      const r = rock.radius * (0.78 + 0.22 * Math.sin(i * 2.7 + rock.rot));
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.18)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
  }
}

function drawOres(ctx, world, cam, w, h, time) {
  for (const ore of world.ores) {
    if (ore.mined) continue;
    const sx = ore.x - cam.x + w / 2;
    const sy = ore.y - cam.y + h / 2;
    if (sx < -30 || sx > w + 30 || sy < -30 || sy > h + 30) continue;
    const pulse = 0.6 + 0.4 * Math.sin(time * 3 + ore.pulse);
    ctx.fillStyle = PALETTE.ore;
    ctx.globalAlpha = pulse;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(Math.PI / 4);
    ctx.fillRect(-6, -6, 12, 12);
    ctx.restore();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = 'rgba(255, 209, 102, 0.5)';
    ctx.beginPath();
    ctx.arc(sx, sy, 14 + pulse * 4, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawShip(ctx, ship, cam, w, h, time) {
  const sx = ship.x - cam.x + w / 2;
  const sy = ship.y - cam.y + h / 2;

  if (ship.trail.length > 1) {
    ctx.strokeStyle = PALETTE.trail;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ship.trail.forEach((p, i) => {
      const tx = p.x - cam.x + w / 2;
      const ty = p.y - cam.y + h / 2;
      if (i === 0) ctx.moveTo(tx, ty);
      else ctx.lineTo(tx, ty);
    });
    ctx.stroke();
  }

  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(ship.angle);
  if (ship.thrusting) {
    const flick = 14 + Math.sin(time * 40) * 5;
    ctx.fillStyle = PALETTE.flame;
    ctx.beginPath();
    ctx.moveTo(-10, 5);
    ctx.lineTo(-10 - flick, 0);
    ctx.lineTo(-10, -5);
    ctx.closePath();
    ctx.fill();
  }
  const blink = ship.invulnerable > 0 && Math.floor(time * 12) % 2 === 0;
  ctx.globalAlpha = blink ? 0.35 : 1;
  ctx.fillStyle = PALETTE.ship;
  ctx.beginPath();
  ctx.moveTo(16, 0);
  ctx.lineTo(-11, 9);
  ctx.lineTo(-6, 0);
  ctx.lineTo(-11, -9);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#7ee0ff';
  ctx.beginPath();
  ctx.arc(4, 0, 3.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawEffects(ctx, effects, cam, w, h) {
  for (const ring of effects.rings) {
    const sx = ring.x - cam.x + w / 2;
    const sy = ring.y - cam.y + h / 2;
    ctx.globalAlpha = Math.max(0, ring.life);
    ctx.strokeStyle = ring.color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(sx, sy, ring.r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  for (const beam of effects.beams) {
    ctx.globalAlpha = Math.max(0, beam.life * 4);
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(beam.x1 - cam.x + w / 2, beam.y1 - cam.y + h / 2);
    ctx.lineTo(beam.x2 - cam.x + w / 2, beam.y2 - cam.y + h / 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  for (const spark of effects.sparks) {
    ctx.globalAlpha = Math.max(0, spark.life * 1.6);
    ctx.fillStyle = spark.color;
    ctx.fillRect(spark.x - cam.x + w / 2 - 2, spark.y - cam.y + h / 2 - 2, 4, 4);
  }
  ctx.globalAlpha = 1;
}

function bar(ctx, x, y, width, height, frac, color) {
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fillRect(x, y, width, height);
  ctx.fillStyle = color;
  ctx.fillRect(x, y, width * Math.max(0, Math.min(1, frac)), height);
}

function drawHud(ctx, game, w, h) {
  const ship = game.ship;
  const mapped = mappedCount(game.world);
  ctx.fillStyle = PALETTE.hudPanel;
  ctx.strokeStyle = PALETTE.hudBorder;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(14, 14, 268, 118, 10);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.hudText;
  ctx.fillText('FUEL', 28, 40);
  bar(ctx, 88, 29, 168, 12, ship.fuel / 100, ship.fuel < 25 ? PALETTE.bad : '#5aa9e6');
  ctx.fillText('HULL', 28, 66);
  bar(ctx, 88, 55, 168, 12, ship.hull / 100, ship.hull < 30 ? PALETTE.bad : PALETTE.good);
  ctx.font = '600 14px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.accent;
  ctx.fillText('ORE  ' + game.ore, 28, 94);
  ctx.fillStyle = PALETTE.hudText;
  ctx.fillText('WORLDS  ' + mapped + ' / 7', 150, 94);
  ctx.fillStyle = PALETTE.hudDim;
  ctx.fillText(formatClock(game.missionTime) + '   SCORE ' + game.score, 28, 118);

  // Scan progress + hint
  if (game.scanTarget) {
    const p = game.scanTarget;
    ctx.fillStyle = PALETTE.hudPanel;
    ctx.beginPath();
    ctx.roundRect(w / 2 - 170, h - 84, 340, 46, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = PALETTE.scanRing;
    ctx.font = '600 14px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Scanning ' + p.name + '… hold E', w / 2, h - 62);
    bar(ctx, w / 2 - 150, h - 52, 300, 8, game.scanHeld / 1.6, PALETTE.scanRing);
  } else if (game.screen === 'play') {
    const { planet, gap } = nearestPlanet(game.world, ship.x, ship.y);
    if (planet && !planet.mapped && gap < 320) {
      ctx.fillStyle = PALETTE.hudDim;
      ctx.font = '600 14px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Near ' + planet.name + ' — press E to scan', w / 2, h - 40);
    }
  }

  if (game.messageTimer > 0) {
    ctx.fillStyle = PALETTE.accent;
    ctx.font = '700 16px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(game.message, w / 2, 52);
  }

  // Discovery log
  ctx.fillStyle = PALETTE.hudPanel;
  ctx.beginPath();
  ctx.roundRect(14, h - 30 - game.log.length * 22 - 26, 410, game.log.length * 22 + 34, 10);
  ctx.fill();
  ctx.stroke();
  ctx.textAlign = 'left';
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.hudText;
  ctx.fillText('EXPEDITION LOG', 28, h - 30 - game.log.length * 22 - 6);
  ctx.font = '13px system-ui, sans-serif';
  game.log.forEach((entry, i) => {
    ctx.fillStyle = i === 0 ? PALETTE.hudText : PALETTE.hudDim;
    ctx.fillText(entry.time + '  ' + entry.text, 28, h - 30 - (game.log.length - 1 - i) * 22);
  });

  drawMinimap(ctx, game, w, h);
}

function drawMinimap(ctx, game, w, h) {
  const size = 148;
  const x0 = w - size - 16;
  const y0 = 16;
  const R = GAME.worldRadius;
  const scale = size / (R * 2);
  ctx.fillStyle = PALETTE.hudPanel;
  ctx.strokeStyle = PALETTE.hudBorder;
  ctx.beginPath();
  ctx.roundRect(x0, y0, size, size, 10);
  ctx.fill();
  ctx.stroke();
  ctx.save();
  ctx.beginPath();
  ctx.rect(x0, y0, size, size);
  ctx.clip();
  const px = (x) => x0 + size / 2 + x * scale;
  const py = (y) => y0 + size / 2 + y * scale;
  ctx.fillStyle = '#aee6ff';
  ctx.beginPath();
  ctx.arc(px(game.world.station.x), py(game.world.station.y), 4, 0, Math.PI * 2);
  ctx.fill();
  for (const planet of game.world.planets) {
    ctx.fillStyle = planet.mapped ? PALETTE.good : planet.color;
    ctx.beginPath();
    ctx.arc(px(planet.x), py(planet.y), planet.mapped ? 4 : 3, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const ore of game.world.ores) {
    if (ore.mined) continue;
    ctx.fillStyle = PALETTE.ore;
    ctx.fillRect(px(ore.x) - 1.5, py(ore.y) - 1.5, 3, 3);
  }
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(px(game.ship.x), py(game.ship.y), 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = '11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('KEPLER REACH', x0 + size / 2, y0 + size + 14);
}

function overlay(ctx, w, h) {
  ctx.fillStyle = 'rgba(3, 7, 20, 0.62)';
  ctx.fillRect(0, 0, w, h);
}

function drawTitle(ctx, game, w, h) {
  overlay(ctx, w, h);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.accent;
  ctx.font = '800 64px system-ui, sans-serif';
  ctx.fillText('STARWARD', w / 2, h / 2 - 110);
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = '600 24px system-ui, sans-serif';
  ctx.fillText('Survey of the Kepler Reach', w / 2, h / 2 - 70);
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillText('Pilot a survey ship across seven uncharted worlds.', w / 2, h / 2 - 28);
  ctx.fillText('Scan every planet, mine ore, mind your fuel — then dock home at Haven Station.', w / 2, h / 2 - 2);
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = '600 16px system-ui, sans-serif';
  ctx.fillText('Thrust  W / ↑      Steer  A D / ← →      Brake  S / ↓', w / 2, h / 2 + 42);
  ctx.fillText('Scan planet  E      Mine ore  F      Pause  P', w / 2, h / 2 + 68);
  ctx.fillStyle = PALETTE.good;
  ctx.font = '700 20px system-ui, sans-serif';
  ctx.fillText('Press SPACE or click to launch', w / 2, h / 2 + 116);
  if (game.bestScore > 0) {
    ctx.fillStyle = PALETTE.hudDim;
    ctx.font = '15px system-ui, sans-serif';
    ctx.fillText('Best expedition score: ' + game.bestScore, w / 2, h / 2 + 146);
  }
}

function drawPaused(ctx, w, h) {
  overlay(ctx, w, h);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = '800 48px system-ui, sans-serif';
  ctx.fillText('PAUSED', w / 2, h / 2 - 10);
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillText('Press P or Space to resume the survey', w / 2, h / 2 + 28);
}

function drawEnd(ctx, game, w, h, won) {
  overlay(ctx, w, h);
  const s = game.finalStats || { time: 'T+00:00', scanned: 0, ore: 0, hull: 0, score: 0, best: 0 };
  ctx.textAlign = 'center';
  ctx.fillStyle = won ? PALETTE.good : PALETTE.bad;
  ctx.font = '800 52px system-ui, sans-serif';
  ctx.fillText(won ? 'MISSION COMPLETE' : 'EXPEDITION LOST', w / 2, h / 2 - 120);
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = '600 20px system-ui, sans-serif';
  if (won) ctx.fillText('All seven worlds charted — welcome home, pilot.', w / 2, h / 2 - 82);
  else if (s.reason) ctx.fillText(s.reason, w / 2, h / 2 - 82);
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.hudDim;
  const rows = [
    'Mission time   ' + s.time,
    'Worlds mapped   ' + s.scanned + ' / 7',
    'Ore recovered   ' + s.ore,
    'Hull remaining   ' + s.hull + '%',
    'Score   ' + s.score + '      Best   ' + s.best,
  ];
  rows.forEach((row, i) => ctx.fillText(row, w / 2, h / 2 - 40 + i * 30));
  ctx.fillStyle = PALETTE.good;
  ctx.font = '700 19px system-ui, sans-serif';
  ctx.fillText('Press SPACE to fly again', w / 2, h / 2 + 140);
}

export function render(ctx, game, w, h, time) {
  const cam = { x: game.ship.x, y: game.ship.y };
  if (game.screen === 'title') {
    cam.x = 0;
    cam.y = 0;
  }
  drawBackground(ctx, game.world, cam, w, h, time);
  for (const planet of game.world.planets) drawPlanet(ctx, planet, cam, w, h, time);
  drawStation(ctx, game.world.station, cam, w, h, time);
  drawAsteroids(ctx, game.world, cam, w, h);
  drawOres(ctx, game.world, cam, w, h, time);
  if (game.screen !== 'title') drawShip(ctx, game.ship, cam, w, h, time);
  drawEffects(ctx, game.effects, cam, w, h);

  if (game.screen === 'title') {
    drawTitle(ctx, game, w, h);
  } else {
    drawHud(ctx, game, w, h);
    if (game.screen === 'paused') drawPaused(ctx, w, h);
    if (game.screen === 'victory') drawEnd(ctx, game, w, h, true);
    if (game.screen === 'lost') drawEnd(ctx, game, w, h, false);
  }
}
