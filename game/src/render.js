// Drawing only: the star system, the ship, the HUD, the expedition log, the minimap
// and every panel. It reads the world's state and paints it — it never changes it.
import { DOCK_RANGE, DOCK_SPEED, FONT, MISSION, PALETTE, SCOOP_RANGE, UPGRADES, VIEW } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';
export const SCREEN_WIN = 'win';

const WORLD_EDGE = 2850;

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0, w: VIEW.width, h: VIEW.height };
  const fonts = new Map();
  let stationButtons = [];

  function font(size) {
    if (!fonts.has(size)) fonts.set(size, `${size}px ${FONT}`);
    return fonts.get(size);
  }

  function text(value, x, y, size, color, align, baseline) {
    context.font = font(size);
    context.fillStyle = color;
    context.textAlign = align ?? 'left';
    context.textBaseline = baseline ?? 'alphabetic';
    context.fillText(value, x, y);
  }

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / VIEW.width, height / VIEW.height);
    view.x = (width - VIEW.width * view.scale) / 2;
    view.y = (height - VIEW.height * view.scale) / 2;
    view.w = width;
    view.h = height;
  }

  function wrap(value, max) {
    return ((value % max) + max) % max;
  }

  function drawBackground(state, time) {
    const gradient = context.createLinearGradient(0, 0, 0, VIEW.height);
    gradient.addColorStop(0, PALETTE.spaceTop);
    gradient.addColorStop(1, PALETTE.spaceBottom);
    context.fillStyle = gradient;
    context.fillRect(0, 0, VIEW.width, VIEW.height);
    const camX = state.camera.x;
    const camY = state.camera.y;
    for (const nebula of state.system.nebulae) {
      const nx = nebula.x * VIEW.width - camX * 0.08;
      const ny = nebula.y * VIEW.height - camY * 0.08;
      const r = nebula.r * VIEW.width;
      const glow = context.createRadialGradient(nx, ny, 0, nx, ny, r);
      glow.addColorStop(0, PALETTE[nebula.color] + '55');
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      context.fillStyle = glow;
      context.fillRect(nx - r, ny - r, r * 2, r * 2);
    }
    for (const star of state.system.stars) {
      const sx = wrap(star.x * VIEW.width - camX * star.depth * 0.12, VIEW.width);
      const sy = wrap(star.y * VIEW.height - camY * star.depth * 0.12, VIEW.height);
      const alpha = 0.45 + 0.4 * Math.sin(time * 1.4 + star.twinkle);
      context.fillStyle = `rgba(220, 232, 255, ${alpha.toFixed(2)})`;
      context.beginPath();
      context.arc(sx, sy, star.size, 0, Math.PI * 2);
      context.fill();
    }
  }

  function drawStar() {
    const glow = context.createRadialGradient(0, 0, 0, 0, 0, 240);
    glow.addColorStop(0, 'rgba(255, 211, 130, 0.55)');
    glow.addColorStop(0.4, 'rgba(255, 170, 80, 0.18)');
    glow.addColorStop(1, 'rgba(255, 170, 80, 0)');
    context.fillStyle = glow;
    context.fillRect(-240, -240, 480, 480);
    const body = context.createRadialGradient(-18, -18, 8, 0, 0, 92);
    body.addColorStop(0, PALETTE.starCore);
    body.addColorStop(0.55, PALETTE.star);
    body.addColorStop(1, '#e08a2e');
    context.fillStyle = body;
    context.beginPath();
    context.arc(0, 0, 92, 0, Math.PI * 2);
    context.fill();
  }

  function drawWorld(world, time) {
    const light = Math.atan2(-world.y, -world.x);
    const grad = context.createRadialGradient(
      Math.cos(light) * world.size * 0.4, Math.sin(light) * world.size * 0.4, world.size * 0.1,
      0, 0, world.size,
    );
    grad.addColorStop(0, world.color);
    grad.addColorStop(1, world.dark);
    context.fillStyle = grad;
    context.beginPath();
    context.arc(world.x, world.y, world.size, 0, Math.PI * 2);
    context.fill();
    if (world.id === 'mirell') {
      context.save();
      context.beginPath();
      context.arc(world.x, world.y, world.size, 0, Math.PI * 2);
      context.clip();
      context.fillStyle = 'rgba(255, 220, 170, 0.35)';
      for (let band = -2; band <= 2; band += 1) {
        context.fillRect(world.x - world.size, world.y + band * world.size * 0.36 - 4, world.size * 2, 8);
      }
      context.restore();
    }
    context.fillStyle = 'rgba(0, 0, 0, 0.28)';
    for (const mark of world.marks) {
      const mx = world.x + Math.cos(mark.a) * world.size * mark.r;
      const my = world.y + Math.sin(mark.a) * world.size * mark.r;
      context.beginPath();
      context.arc(mx, my, world.size * mark.size, 0, Math.PI * 2);
      context.fill();
    }
    context.strokeStyle = world.glow;
    context.globalAlpha = 0.5;
    context.lineWidth = 2;
    context.beginPath();
    context.arc(world.x, world.y, world.size + 3, 0, Math.PI * 2);
    context.stroke();
    context.globalAlpha = 1;
    if (world.charted) {
      context.strokeStyle = PALETTE.green;
      context.lineWidth = 2;
      context.beginPath();
      context.arc(world.x, world.y, world.size + 9, 0, Math.PI * 2);
      context.stroke();
      text('✓', world.x + world.size - 6, world.y - world.size - 8, 18, PALETTE.green, 'left', 'alphabetic');
    }
    text(world.name, world.x, world.y + world.size + 20, 15, PALETTE.text, 'center');
    if (world.id === 'mirell') {
      context.strokeStyle = 'rgba(240, 176, 112, 0.4)';
      context.setLineDash([6, 6]);
      context.beginPath();
      context.arc(world.x, world.y, world.size + SCOOP_RANGE - 60, 0, Math.PI * 2);
      context.stroke();
      context.setLineDash([]);
      text('SCOOP ZONE', world.x, world.y - world.size - SCOOP_RANGE + 66, 12, 'rgba(240,176,112,0.8)', 'center');
    }
  }

  function drawStation(station, time) {
    const blink = 0.5 + 0.5 * Math.sin(time * 3);
    context.save();
    context.translate(station.x, station.y);
    context.rotate(time * 0.15);
    context.fillStyle = '#c8d4ea';
    context.fillRect(-22, -4, 44, 8);
    context.fillRect(-4, -22, 8, 44);
    context.fillStyle = '#6ee7ff';
    context.beginPath();
    context.arc(0, 0, 11, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#0b1030';
    context.beginPath();
    context.arc(0, 0, 6, 0, Math.PI * 2);
    context.fill();
    context.restore();
    context.fillStyle = `rgba(255, 80, 80, ${0.4 + 0.6 * blink})`;
    context.beginPath();
    context.arc(station.x + 24, station.y - 24, 3, 0, Math.PI * 2);
    context.fill();
    text(station.name, station.x, station.y + 42, 15, PALETTE.text, 'center');
  }

  function drawAnomaly(anomaly, time) {
    const pulse = 0.6 + 0.4 * Math.sin(anomaly.pulse * 2.4);
    context.save();
    context.translate(anomaly.x, anomaly.y);
    context.rotate(Math.PI / 4);
    context.strokeStyle = `rgba(196, 168, 255, ${pulse})`;
    context.lineWidth = 2;
    context.strokeRect(-9, -9, 18, 18);
    context.restore();
    context.strokeStyle = `rgba(196, 168, 255, ${0.25 * pulse})`;
    context.beginPath();
    context.arc(anomaly.x, anomaly.y, 20 + 6 * pulse, 0, Math.PI * 2);
    context.stroke();
    if (anomaly.charted) {
      text('✓', anomaly.x + 14, anomaly.y - 14, 16, PALETTE.green, 'left');
    } else {
      text('?', anomaly.x, anomaly.y + 5, 15, '#c4a8ff', 'center');
    }
    text(anomaly.name, anomaly.x, anomaly.y + 38, 13, PALETTE.muted, 'center');
  }

  function drawRock(rock) {
    context.save();
    context.translate(rock.x, rock.y);
    context.rotate(rock.angle);
    context.fillStyle = `rgba(150, 150, 165, ${rock.shade})`;
    context.beginPath();
    for (let index = 0; index < rock.points.length; index += 1) {
      const a = (index / rock.points.length) * Math.PI * 2;
      const r = rock.radius * rock.points[index];
      if (index === 0) context.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else context.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    context.closePath();
    context.fill();
    context.restore();
  }

  function drawNode(node, time) {
    const glow = 0.6 + 0.4 * Math.sin(node.spin * 3);
    context.save();
    context.translate(node.x, node.y);
    context.rotate(node.spin);
    context.fillStyle = `rgba(255, 200, 87, ${glow})`;
    context.beginPath();
    context.moveTo(0, -11);
    context.lineTo(7, 0);
    context.lineTo(0, 11);
    context.lineTo(-7, 0);
    context.closePath();
    context.fill();
    context.restore();
  }

  function drawSalvage(item, time) {
    const bob = Math.sin(item.bob * 2) * 3;
    context.fillStyle = '#d8c28a';
    context.fillRect(item.x - 6, item.y - 6 + bob, 12, 12);
    context.strokeStyle = '#8a6f3a';
    context.lineWidth = 1.5;
    context.strokeRect(item.x - 6, item.y - 6 + bob, 12, 12);
  }

  function drawParticles(particles) {
    for (const p of particles) {
      context.globalAlpha = Math.max(0, p.life / p.max);
      context.fillStyle = p.color;
      context.beginPath();
      context.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      context.fill();
    }
    context.globalAlpha = 1;
  }

  function drawShip(ship, time) {
    context.save();
    context.translate(ship.x, ship.y);
    if (ship.invulnerable > 0 && Math.floor(ship.invulnerable * 10) % 2 === 0) context.globalAlpha = 0.35;
    if (ship.thrusting) {
      const flicker = 0.7 + 0.3 * Math.sin(time * 42);
      const flame = context.createLinearGradient(-12, 0, -30 * flicker, 0);
      flame.addColorStop(0, '#ffe9a8');
      flame.addColorStop(0.5, '#ff9a3c');
      flame.addColorStop(1, 'rgba(255, 80, 40, 0)');
      context.fillStyle = flame;
      context.beginPath();
      context.moveTo(-10, 6);
      context.lineTo(-30 * flicker, 0);
      context.lineTo(-10, -6);
      context.closePath();
      context.fill();
    }
    context.rotate(ship.angle);
    const hull = context.createLinearGradient(-12, 0, 16, 0);
    hull.addColorStop(0, '#8fa3c8');
    hull.addColorStop(0.6, '#dce8ff');
    hull.addColorStop(1, '#6ee7ff');
    context.fillStyle = hull;
    context.beginPath();
    context.moveTo(17, 0);
    context.lineTo(-9, 10);
    context.lineTo(-5, 0);
    context.lineTo(-9, -10);
    context.closePath();
    context.fill();
    context.fillStyle = '#0b1030';
    context.beginPath();
    context.arc(5, 0, 3.5, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.cyan;
    context.beginPath();
    context.arc(5, 0, 1.8, 0, Math.PI * 2);
    context.fill();
    context.restore();
  }

  function drawScan(state) {
    const target = state.scanTarget;
    if (target === null) return;
    const radius = (target.size ?? 0) + 26;
    context.strokeStyle = PALETTE.cyan;
    context.lineWidth = 3;
    context.beginPath();
    context.arc(target.x, target.y, radius, -Math.PI / 2, -Math.PI / 2 + state.scanProgress * Math.PI * 2);
    context.stroke();
    context.strokeStyle = 'rgba(110, 231, 255, 0.35)';
    context.lineWidth = 1.5;
    context.beginPath();
    context.arc(target.x, target.y, radius, 0, Math.PI * 2);
    context.stroke();
    context.setLineDash([4, 6]);
    context.strokeStyle = 'rgba(110, 231, 255, 0.7)';
    context.beginPath();
    context.moveTo(state.ship.x, state.ship.y);
    context.lineTo(target.x, target.y);
    context.stroke();
    context.setLineDash([]);
    text(`SCANNING ${target.name.toUpperCase()} ${Math.floor(state.scanProgress * 100)}%`, target.x, target.y - radius - 12, 14, PALETTE.cyan, 'center');
  }

  function drawNav(state) {
    const ship = state.ship;
    if (state.target !== null) {
      const body = state.target;
      context.strokeStyle = 'rgba(255, 200, 87, 0.8)';
      context.lineWidth = 1.5;
      context.setLineDash([8, 6]);
      context.beginPath();
      context.moveTo(ship.x, ship.y);
      context.lineTo(body.x, body.y);
      context.stroke();
      context.setLineDash([]);
      const radius = (body.size ?? 10) + 16;
      context.strokeStyle = PALETTE.gold;
      context.beginPath();
      context.arc(body.x, body.y, radius, 0, Math.PI * 2);
      context.stroke();
      const dist = Math.round(Math.hypot(body.x - ship.x, body.y - ship.y));
      text(`${body.name} — ${dist}u`, body.x, body.y - radius - 10, 13, PALETTE.gold, 'center');
    }
    if (state.waypoint !== null) {
      const wp = state.waypoint;
      context.strokeStyle = 'rgba(220, 232, 255, 0.6)';
      context.setLineDash([3, 7]);
      context.beginPath();
      context.moveTo(ship.x, ship.y);
      context.lineTo(wp.x, wp.y);
      context.stroke();
      context.setLineDash([]);
      context.strokeStyle = PALETTE.text;
      context.beginPath();
      context.moveTo(wp.x - 8, wp.y);
      context.lineTo(wp.x + 8, wp.y);
      context.moveTo(wp.x, wp.y - 8);
      context.lineTo(wp.x, wp.y + 8);
      context.stroke();
    }
  }

  function bar(x, y, width, label, value, max, color) {
    context.fillStyle = 'rgba(255,255,255,0.12)';
    context.fillRect(x, y, width, 12);
    context.fillStyle = color;
    context.fillRect(x, y, Math.max(0, Math.min(1, value / max)) * width, 12);
    text(label, x, y - 6, 12, PALETTE.muted, 'left', 'alphabetic');
    text(`${Math.ceil(value)} / ${max}`, x + width, y - 6, 12, PALETTE.text, 'right', 'alphabetic');
  }

  function clock(seconds) {
    const minutes = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }

  function drawHud(state, shipApi) {
    const ship = state.ship;
    context.fillStyle = PALETTE.hudBack;
    context.fillRect(0, 0, VIEW.width, 58);
    context.strokeStyle = PALETTE.panelLine;
    context.lineWidth = 1;
    context.beginPath();
    context.moveTo(0, 58);
    context.lineTo(VIEW.width, 58);
    context.stroke();
    bar(20, 34, 170, 'FUEL', ship.fuel, shipApi.maxFuel(), PALETTE.fuel);
    bar(210, 34, 170, 'HULL', ship.hull, shipApi.maxHull(), PALETTE.hull);
    text(`ORE  ${state.ore}`, 410, 30, 17, PALETTE.ore, 'left', 'alphabetic');
    text(`DATA  ${state.data}`, 410, 50, 17, PALETTE.data, 'left', 'alphabetic');
    text(`SCORE  ${state.score}`, 640, 38, 22, PALETTE.text, 'center', 'alphabetic');
    text(`WORLDS  ${state.worldsCharted}/${MISSION.worlds}`, 1060, 30, 16, state.worldsCharted === MISSION.worlds ? PALETTE.green : PALETTE.text, 'right', 'alphabetic');
    text(`T+ ${clock(state.elapsed)}`, 1060, 50, 16, PALETTE.muted, 'right', 'alphabetic');
    text('ANOMALIES  ' + state.anomaliesCharted + '/4', 1240, 30, 14, PALETTE.muted, 'right', 'alphabetic');
    if (state.bannerTimer > 0) {
      const alpha = Math.min(1, state.bannerTimer);
      context.globalAlpha = alpha;
      context.fillStyle = 'rgba(8, 14, 32, 0.85)';
      context.fillRect((VIEW.width - 460) / 2, 74, 460, 40);
      context.strokeStyle = PALETTE.gold;
      context.strokeRect((VIEW.width - 460) / 2, 74, 460, 40);
      text(state.banner, VIEW.width / 2, 101, 19, PALETTE.gold, 'center', 'alphabetic');
      context.globalAlpha = 1;
    }
    if (ship.fuel <= 0 && !state.docked) {
      const blink = Math.floor(state.elapsed * 4) % 2 === 0;
      if (blink) text('FUEL EMPTY — ADRIFT', VIEW.width / 2, 150, 24, PALETTE.red, 'center', 'alphabetic');
    }
  }

  function drawLog(state) {
    const lines = state.log;
    const width = 400;
    const height = 30 + lines.length * 20;
    const y = VIEW.height - height - 16;
    context.fillStyle = PALETTE.hudBack;
    context.fillRect(16, y, width, height);
    context.strokeStyle = PALETTE.panelLine;
    context.strokeRect(16, y, width, height);
    text('EXPEDITION LOG', 28, y + 20, 13, PALETTE.cyan, 'left', 'alphabetic');
    for (let index = 0; index < lines.length; index += 1) {
      const dim = index < lines.length - 1;
      text(lines[index], 28, y + 42 + index * 20, 13, dim ? PALETTE.muted : PALETTE.text, 'left', 'alphabetic');
    }
  }

  function drawMinimap(state) {
    const size = 190;
    const x = VIEW.width - size - 16;
    const y = VIEW.height - size - 16;
    const scale = (size / 2 - 8) / WORLD_EDGE;
    const cx = x + size / 2;
    const cy = y + size / 2;
    context.fillStyle = PALETTE.hudBack;
    context.fillRect(x, y, size, size);
    context.strokeStyle = PALETTE.panelLine;
    context.strokeRect(x, y, size, size);
    text('STAR CHART', x + 8, y + 16, 12, PALETTE.cyan, 'left', 'alphabetic');
    context.fillStyle = PALETTE.star;
    context.beginPath();
    context.arc(cx, cy, 4, 0, Math.PI * 2);
    context.fill();
    for (const world of state.system.worlds) {
      context.fillStyle = world.charted ? PALETTE.green : world.color;
      context.beginPath();
      context.arc(cx + world.x * scale, cy + world.y * scale, world.charted ? 4 : 3, 0, Math.PI * 2);
      context.fill();
    }
    for (const anomaly of state.system.anomalies) {
      if (anomaly.charted) continue;
      context.fillStyle = '#c4a8ff';
      context.fillRect(cx + anomaly.x * scale - 2, cy + anomaly.y * scale - 2, 4, 4);
    }
    const station = state.system.station;
    context.strokeStyle = PALETTE.cyan;
    context.strokeRect(cx + station.x * scale - 4, cy + station.y * scale - 4, 8, 8);
    const ship = state.ship;
    context.save();
    context.translate(cx + ship.x * scale, cy + ship.y * scale);
    context.rotate(ship.angle);
    context.fillStyle = '#ffffff';
    context.beginPath();
    context.moveTo(6, 0);
    context.lineTo(-4, 4);
    context.lineTo(-4, -4);
    context.closePath();
    context.fill();
    context.restore();
    if (state.waypoint !== null) {
      context.strokeStyle = PALETTE.gold;
      context.beginPath();
      context.moveTo(cx + state.waypoint.x * scale - 3, cy + state.waypoint.y * scale);
      context.lineTo(cx + state.waypoint.x * scale + 3, cy + state.waypoint.y * scale);
      context.moveTo(cx + state.waypoint.x * scale, cy + state.waypoint.y * scale - 3);
      context.lineTo(cx + state.waypoint.x * scale, cy + state.waypoint.y * scale + 3);
      context.stroke();
    }
  }

  function promptLine(state, shipApi) {
    const ship = state.ship;
    if (state.won || state.lost) return '';
    if (state.docked) return 'Docked — buy with 1-4, R repair, F refuel, SPACE undock';
    if (ship.fuel <= 0) return 'Out of fuel — drifting…';
    const station = state.system.station;
    if (Math.hypot(ship.x - station.x, ship.y - station.y) < DOCK_RANGE) {
      return shipApi.speed() < DOCK_SPEED
        ? 'Hold E to dock at Haven Station'
        : 'Slow down below 70 to dock — hold S to brake';
    }
    if (state.scanTarget !== null) return `Scanning ${state.scanTarget.name} — keep holding E`;
    if (state.mineTarget !== null) return 'Mining crystal — keep holding E';
    const mirell = state.system.worlds[3];
    if (ship.fuel < 25 && Math.hypot(ship.x - mirell.x, ship.y - mirell.y) - mirell.size < SCOOP_RANGE + 80) {
      return 'Scooping hydrogen from Mirell…';
    }
    if (ship.fuel < 25) return 'LOW FUEL — scoop at Mirell (gas giant) or dock at Haven Station';
    if (state.worldsCharted === MISSION.worlds) return 'All worlds charted — return to Haven Station and dock!';
    return 'W A S D / arrows to fly — hold E near a world to scan it, click a world to target it';
  }

  function drawPrompt(state, shipApi) {
    const line = promptLine(state, shipApi);
    if (line === '') return;
    context.font = font(15);
    const width = context.measureText(line).width + 36;
    context.fillStyle = 'rgba(6, 10, 24, 0.6)';
    context.fillRect((VIEW.width - width) / 2, VIEW.height - 40, width, 26);
    text(line, VIEW.width / 2, VIEW.height - 21, 15, PALETTE.muted, 'center', 'alphabetic');
  }

  function drawPanel(title, lines, prompt, accent, dy) {
    const width = 640;
    const height = 150 + lines.length * 32;
    const x = (VIEW.width - width) / 2;
    const y = (VIEW.height - height) / 2 + (dy ?? 0);
    context.fillStyle = PALETTE.panel;
    context.fillRect(x, y, width, height);
    context.strokeStyle = accent ?? PALETTE.panelLine;
    context.lineWidth = 2;
    context.strokeRect(x, y, width, height);
    text(title, VIEW.width / 2, y + 66, 46, PALETTE.text, 'center', 'alphabetic');
    for (let index = 0; index < lines.length; index += 1) {
      text(lines[index], VIEW.width / 2, y + 118 + index * 32, 18, PALETTE.muted, 'center', 'alphabetic');
    }
    text(prompt, VIEW.width / 2, y + height - 34, 20, PALETTE.gold, 'center', 'alphabetic');
  }

  function drawStationPanel(state, shipApi) {
    const width = 620;
    const height = 330;
    const x = (VIEW.width - width) / 2;
    const y = (VIEW.height - height) / 2;
    context.fillStyle = PALETTE.panel;
    context.fillRect(x, y, width, height);
    context.strokeStyle = PALETTE.panelLine;
    context.lineWidth = 2;
    context.strokeRect(x, y, width, height);
    text('HAVEN STATION', VIEW.width / 2, y + 48, 32, PALETTE.text, 'center', 'alphabetic');
    text(`ORE ${state.ore}   —   FUEL ${Math.ceil(state.ship.fuel)}/${shipApi.maxFuel()}   —   HULL ${Math.ceil(state.ship.hull)}/${shipApi.maxHull()}`, VIEW.width / 2, y + 78, 16, PALETTE.muted, 'center', 'alphabetic');
    stationButtons = [];
    for (let index = 0; index < UPGRADES.length; index += 1) {
      const def = UPGRADES[index];
      const owned = state.ship.upgrades[def.id];
      const afford = state.ore >= def.cost;
      const by = y + 104 + index * 42;
      context.fillStyle = owned ? 'rgba(125, 255, 168, 0.12)' : afford ? 'rgba(110, 231, 255, 0.10)' : 'rgba(255,255,255,0.04)';
      context.fillRect(x + 24, by, width - 48, 34);
      context.strokeStyle = owned ? PALETTE.green : PALETTE.panelLine;
      context.strokeRect(x + 24, by, width - 48, 34);
      const label = owned ? `${def.key}. ${def.name} — INSTALLED` : `${def.key}. ${def.name} — ${def.cost} ore`;
      text(label, x + 38, by + 22, 16, owned ? PALETTE.green : afford ? PALETTE.text : PALETTE.dim, 'left', 'alphabetic');
      text(def.line, x + width - 38, by + 22, 13, PALETTE.muted, 'right', 'alphabetic');
      stationButtons.push({ x: x + 24, y: by, w: width - 48, h: 34, key: def.key });
    }
    const footer = state.worldsCharted === MISSION.worlds
      ? 'All worlds charted — dock here to complete the mission!'
      : 'R — repair hull (5 ore)      F — refuel (free)      SPACE — undock';
    text(footer, VIEW.width / 2, y + height - 22, 15, PALETTE.gold, 'center', 'alphabetic');
  }

  /** Paint one frame: the system, then the HUD, the log, the minimap and the screen's panel. */
  function draw(state, screen, best, shipApi, time) {
    const ship = state.ship;
    const camX = ship.x + (state.shake > 0 ? (Math.random() - 0.5) * state.shake * 14 : 0);
    const camY = ship.y + (state.shake > 0 ? (Math.random() - 0.5) * state.shake * 14 : 0);
    state.camera = { x: camX, y: camY };
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.spaceTop;
    context.fillRect(0, 0, view.w, view.h);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawBackground(state, time);
    context.save();
    context.translate(VIEW.width / 2 - camX, VIEW.height / 2 - camY);
    context.strokeStyle = 'rgba(110, 231, 255, 0.10)';
    context.lineWidth = 1;
    for (const world of state.system.worlds) {
      context.beginPath();
      context.arc(0, 0, world.orbit, 0, Math.PI * 2);
      context.stroke();
    }
    drawStar();
    for (const world of state.system.worlds) drawWorld(world, time);
    drawStation(state.system.station, time);
    for (const anomaly of state.system.anomalies) drawAnomaly(anomaly, time);
    for (const rock of state.system.rocks) drawRock(rock);
    for (const node of state.system.nodes) if (!node.taken) drawNode(node, time);
    for (const item of state.system.salvage) if (!item.taken) drawSalvage(item, time);
    drawParticles(state.particles);
    drawNav(state);
    drawScan(state);
    drawShip(ship, time);
    context.restore();

    if (screen === SCREEN_TITLE) {
      drawPanel('STARWARD', [
        'Survey of the Kepler Reach — chart all 7 worlds, then come home.',
        'Fly with W A S D or the arrow keys. Hold E to scan a world, mine a crystal, or dock.',
        'Watch your fuel: scoop hydrogen at Mirell, refuel free at Haven Station.',
        'Asteroids hurt. The Reach rewards the bold — and the careful.',
        best > 0 ? `Best score: ${best}` : '',
      ].filter((line) => line !== ''), 'Press SPACE or click to launch', undefined, -150);
      return;
    }
    drawHud(state, shipApi);
    drawLog(state);
    drawMinimap(state);
    drawPrompt(state, shipApi);
    if (screen === SCREEN_PAUSED) {
      drawPanel('Paused', ['The Reach will wait for you.'], 'Press P to resume');
    } else if (screen === SCREEN_OVER) {
      drawPanel('EXPEDITION LOST', [
        state.loseReason,
        `Score ${state.score}   —   Worlds charted ${state.worldsCharted}/${MISSION.worlds}`,
        `Best ${best}`,
      ], 'Press SPACE or click to fly again', PALETTE.red);
    } else if (screen === SCREEN_WIN) {
      drawPanel('MISSION COMPLETE', [
        'All seven worlds charted. The Reach is yours, Captain.',
        `Survey data ${state.data}   —   Ore hauled ${state.ore}`,
        `Time bonus +${state.timeBonus ?? 0}   —   Hull bonus +${state.hullBonus ?? 0}`,
        `SCORE ${state.score}   —   Best ${Math.max(best, state.score)}`,
      ], 'Press SPACE or click to fly again', PALETTE.green);
    }
    if (state.docked && !state.won) drawStationPanel(state, shipApi);
  }

  resize();
  window.addEventListener('resize', resize);
  return {
    draw,
    stationButtons() {
      return stationButtons;
    },
    /** Convert a click in canvas CSS pixels to logical 1280x720 coordinates. */
    toLogical(px, py) {
      const rect = canvas.getBoundingClientRect();
      return {
        x: ((px - rect.left) / rect.width) * VIEW.width,
        y: ((py - rect.top) / rect.height) * VIEW.height,
      };
    },
  };
}
