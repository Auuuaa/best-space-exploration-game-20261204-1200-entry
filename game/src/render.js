// Drawing only: the star system, the ship, the HUD, the expedition log, the
// minimap and every panel. It reads the world's state and paints it — it
// never changes it.
import { DOCK_RANGE, DOCK_SPEED, FONT, MISSION, PALETTE, SCOOP_RANGE, UPGRADES, VIEW } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';
export const SCREEN_WIN = 'win';

const CHART_EDGE = 2850;

export function createRenderer(canvas) {
  const g = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0, w: VIEW.width, h: VIEW.height };
  const typefaces = new Map();
  let shopButtons = [];

  function typeface(size) {
    if (!typefaces.has(size)) typefaces.set(size, `${size}px ${FONT}`);
    return typefaces.get(size);
  }

  function label(value, x, y, size, color, align, baseline) {
    g.font = typeface(size);
    g.fillStyle = color;
    g.textAlign = align ?? 'left';
    g.textBaseline = baseline ?? 'alphabetic';
    g.fillText(value, x, y);
  }

  function fit() {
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

  function loop(value, max) {
    return ((value % max) + max) % max;
  }

  function paintSpace(state, time) {
    const sky = g.createLinearGradient(0, 0, 0, VIEW.height);
    sky.addColorStop(0, PALETTE.spaceTop);
    sky.addColorStop(1, PALETTE.spaceBottom);
    g.fillStyle = sky;
    g.fillRect(0, 0, VIEW.width, VIEW.height);
    const camX = state.camera.x;
    const camY = state.camera.y;
    for (const cloud of state.system.nebulae) {
      const nx = cloud.x * VIEW.width - camX * 0.08;
      const ny = cloud.y * VIEW.height - camY * 0.08;
      const r = cloud.r * VIEW.width;
      const haze = g.createRadialGradient(nx, ny, 0, nx, ny, r);
      haze.addColorStop(0, PALETTE[cloud.color] + '55');
      haze.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = haze;
      g.fillRect(nx - r, ny - r, r * 2, r * 2);
    }
    for (const star of state.system.stars) {
      const sx = loop(star.x * VIEW.width - camX * star.depth * 0.12, VIEW.width);
      const sy = loop(star.y * VIEW.height - camY * star.depth * 0.12, VIEW.height);
      const alpha = 0.45 + 0.4 * Math.sin(time * 1.4 + star.twinkle);
      g.fillStyle = `rgba(220, 232, 255, ${alpha.toFixed(2)})`;
      g.beginPath();
      g.arc(sx, sy, star.size, 0, Math.PI * 2);
      g.fill();
    }
  }

  function paintSun() {
    const halo = g.createRadialGradient(0, 0, 0, 0, 0, 240);
    halo.addColorStop(0, 'rgba(255, 211, 130, 0.55)');
    halo.addColorStop(0.4, 'rgba(255, 170, 80, 0.18)');
    halo.addColorStop(1, 'rgba(255, 170, 80, 0)');
    g.fillStyle = halo;
    g.fillRect(-240, -240, 480, 480);
    const disc = g.createRadialGradient(-18, -18, 8, 0, 0, 92);
    disc.addColorStop(0, PALETTE.starCore);
    disc.addColorStop(0.55, PALETTE.star);
    disc.addColorStop(1, '#e08a2e');
    g.fillStyle = disc;
    g.beginPath();
    g.arc(0, 0, 92, 0, Math.PI * 2);
    g.fill();
  }

  function paintWorld(world, time) {
    const light = Math.atan2(-world.y, -world.x);
    const shade = g.createRadialGradient(
      Math.cos(light) * world.size * 0.4, Math.sin(light) * world.size * 0.4, world.size * 0.1,
      0, 0, world.size,
    );
    shade.addColorStop(0, world.color);
    shade.addColorStop(1, world.dark);
    g.fillStyle = shade;
    g.beginPath();
    g.arc(world.x, world.y, world.size, 0, Math.PI * 2);
    g.fill();
    if (world.id === 'mirell') {
      g.save();
      g.beginPath();
      g.arc(world.x, world.y, world.size, 0, Math.PI * 2);
      g.clip();
      g.fillStyle = 'rgba(255, 220, 170, 0.35)';
      for (let band = -2; band <= 2; band += 1) {
        g.fillRect(world.x - world.size, world.y + band * world.size * 0.36 - 4, world.size * 2, 8);
      }
      g.restore();
    }
    g.fillStyle = 'rgba(0, 0, 0, 0.28)';
    for (const mark of world.marks) {
      const mx = world.x + Math.cos(mark.a) * world.size * mark.r;
      const my = world.y + Math.sin(mark.a) * world.size * mark.r;
      g.beginPath();
      g.arc(mx, my, world.size * mark.size, 0, Math.PI * 2);
      g.fill();
    }
    g.strokeStyle = world.glow;
    g.globalAlpha = 0.5;
    g.lineWidth = 2;
    g.beginPath();
    g.arc(world.x, world.y, world.size + 3, 0, Math.PI * 2);
    g.stroke();
    g.globalAlpha = 1;
    if (world.charted) {
      g.strokeStyle = PALETTE.green;
      g.lineWidth = 2;
      g.beginPath();
      g.arc(world.x, world.y, world.size + 9, 0, Math.PI * 2);
      g.stroke();
      label('✓', world.x + world.size - 6, world.y - world.size - 8, 18, PALETTE.green, 'left', 'alphabetic');
    }
    label(world.name, world.x, world.y + world.size + 20, 15, PALETTE.text, 'center');
    if (world.id === 'mirell') {
      g.strokeStyle = 'rgba(240, 176, 112, 0.4)';
      g.setLineDash([6, 6]);
      g.beginPath();
      g.arc(world.x, world.y, world.size + SCOOP_RANGE - 60, 0, Math.PI * 2);
      g.stroke();
      g.setLineDash([]);
      label('SCOOP ZONE', world.x, world.y - world.size - SCOOP_RANGE + 66, 12, 'rgba(240,176,112,0.8)', 'center');
    }
  }

  function paintStation(station, time) {
    const blink = 0.5 + 0.5 * Math.sin(time * 3);
    g.save();
    g.translate(station.x, station.y);
    g.rotate(time * 0.15);
    g.fillStyle = '#c8d4ea';
    g.fillRect(-22, -4, 44, 8);
    g.fillRect(-4, -22, 8, 44);
    g.fillStyle = '#6ee7ff';
    g.beginPath();
    g.arc(0, 0, 11, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#0b1030';
    g.beginPath();
    g.arc(0, 0, 6, 0, Math.PI * 2);
    g.fill();
    g.restore();
    g.fillStyle = `rgba(255, 80, 80, ${0.4 + 0.6 * blink})`;
    g.beginPath();
    g.arc(station.x + 24, station.y - 24, 3, 0, Math.PI * 2);
    g.fill();
    label(station.name, station.x, station.y + 42, 15, PALETTE.text, 'center');
  }

  function paintAnomaly(anomaly, time) {
    const pulse = 0.6 + 0.4 * Math.sin(anomaly.pulse * 2.4);
    g.save();
    g.translate(anomaly.x, anomaly.y);
    g.rotate(Math.PI / 4);
    g.strokeStyle = `rgba(196, 168, 255, ${pulse})`;
    g.lineWidth = 2;
    g.strokeRect(-9, -9, 18, 18);
    g.restore();
    g.strokeStyle = `rgba(196, 168, 255, ${0.25 * pulse})`;
    g.beginPath();
    g.arc(anomaly.x, anomaly.y, 20 + 6 * pulse, 0, Math.PI * 2);
    g.stroke();
    if (anomaly.charted) {
      label('✓', anomaly.x + 14, anomaly.y - 14, 16, PALETTE.green, 'left');
    } else {
      label('?', anomaly.x, anomaly.y + 5, 15, '#c4a8ff', 'center');
    }
    label(anomaly.name, anomaly.x, anomaly.y + 38, 13, PALETTE.muted, 'center');
  }

  function paintRock(rock) {
    g.save();
    g.translate(rock.x, rock.y);
    g.rotate(rock.angle);
    g.fillStyle = `rgba(150, 150, 165, ${rock.shade})`;
    g.beginPath();
    for (let index = 0; index < rock.points.length; index += 1) {
      const a = (index / rock.points.length) * Math.PI * 2;
      const r = rock.radius * rock.points[index];
      if (index === 0) g.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else g.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    g.closePath();
    g.fill();
    g.restore();
  }

  function paintNode(node, time) {
    const glow = 0.6 + 0.4 * Math.sin(node.spin * 3);
    g.save();
    g.translate(node.x, node.y);
    g.rotate(node.spin);
    g.fillStyle = `rgba(255, 200, 87, ${glow})`;
    g.beginPath();
    g.moveTo(0, -11);
    g.lineTo(7, 0);
    g.lineTo(0, 11);
    g.lineTo(-7, 0);
    g.closePath();
    g.fill();
    g.restore();
  }

  function paintSalvage(item, time) {
    const bob = Math.sin(item.bob * 2) * 3;
    g.fillStyle = '#d8c28a';
    g.fillRect(item.x - 6, item.y - 6 + bob, 12, 12);
    g.strokeStyle = '#8a6f3a';
    g.lineWidth = 1.5;
    g.strokeRect(item.x - 6, item.y - 6 + bob, 12, 12);
  }

  function paintSparks(sparks) {
    for (const p of sparks) {
      g.globalAlpha = Math.max(0, p.life / p.max);
      g.fillStyle = p.color;
      g.beginPath();
      g.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      g.fill();
    }
    g.globalAlpha = 1;
  }

  function paintShip(ship, time) {
    g.save();
    g.translate(ship.x, ship.y);
    if (ship.invulnerable > 0 && Math.floor(ship.invulnerable * 10) % 2 === 0) g.globalAlpha = 0.35;
    if (ship.thrusting) {
      const flicker = 0.7 + 0.3 * Math.sin(time * 42);
      const flame = g.createLinearGradient(-12, 0, -30 * flicker, 0);
      flame.addColorStop(0, '#ffe9a8');
      flame.addColorStop(0.5, '#ff9a3c');
      flame.addColorStop(1, 'rgba(255, 80, 40, 0)');
      g.fillStyle = flame;
      g.beginPath();
      g.moveTo(-10, 6);
      g.lineTo(-30 * flicker, 0);
      g.lineTo(-10, -6);
      g.closePath();
      g.fill();
    }
    g.rotate(ship.angle);
    const hull = g.createLinearGradient(-12, 0, 16, 0);
    hull.addColorStop(0, '#8fa3c8');
    hull.addColorStop(0.6, '#dce8ff');
    hull.addColorStop(1, '#6ee7ff');
    g.fillStyle = hull;
    g.beginPath();
    g.moveTo(17, 0);
    g.lineTo(-9, 10);
    g.lineTo(-5, 0);
    g.lineTo(-9, -10);
    g.closePath();
    g.fill();
    g.fillStyle = '#0b1030';
    g.beginPath();
    g.arc(5, 0, 3.5, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = PALETTE.cyan;
    g.beginPath();
    g.arc(5, 0, 1.8, 0, Math.PI * 2);
    g.fill();
    g.restore();
  }

  function paintScanRing(state) {
    const target = state.scanTarget;
    if (target === null) return;
    const radius = (target.size ?? 0) + 26;
    g.strokeStyle = PALETTE.cyan;
    g.lineWidth = 3;
    g.beginPath();
    g.arc(target.x, target.y, radius, -Math.PI / 2, -Math.PI / 2 + state.scanProgress * Math.PI * 2);
    g.stroke();
    g.strokeStyle = 'rgba(110, 231, 255, 0.35)';
    g.lineWidth = 1.5;
    g.beginPath();
    g.arc(target.x, target.y, radius, 0, Math.PI * 2);
    g.stroke();
    g.setLineDash([4, 6]);
    g.strokeStyle = 'rgba(110, 231, 255, 0.7)';
    g.beginPath();
    g.moveTo(state.ship.x, state.ship.y);
    g.lineTo(target.x, target.y);
    g.stroke();
    g.setLineDash([]);
    label(`SCANNING ${target.name.toUpperCase()} ${Math.floor(state.scanProgress * 100)}%`, target.x, target.y - radius - 12, 14, PALETTE.cyan, 'center');
  }

  function paintNav(state) {
    const ship = state.ship;
    if (state.target !== null) {
      const body = state.target;
      g.strokeStyle = 'rgba(255, 200, 87, 0.8)';
      g.lineWidth = 1.5;
      g.setLineDash([8, 6]);
      g.beginPath();
      g.moveTo(ship.x, ship.y);
      g.lineTo(body.x, body.y);
      g.stroke();
      g.setLineDash([]);
      const radius = (body.size ?? 10) + 16;
      g.strokeStyle = PALETTE.gold;
      g.beginPath();
      g.arc(body.x, body.y, radius, 0, Math.PI * 2);
      g.stroke();
      const dist = Math.round(Math.hypot(body.x - ship.x, body.y - ship.y));
      label(`${body.name} — ${dist}u`, body.x, body.y - radius - 10, 13, PALETTE.gold, 'center');
    }
    if (state.waypoint !== null) {
      const wp = state.waypoint;
      g.strokeStyle = 'rgba(220, 232, 255, 0.6)';
      g.setLineDash([3, 7]);
      g.beginPath();
      g.moveTo(ship.x, ship.y);
      g.lineTo(wp.x, wp.y);
      g.stroke();
      g.setLineDash([]);
      g.strokeStyle = PALETTE.text;
      g.beginPath();
      g.moveTo(wp.x - 8, wp.y);
      g.lineTo(wp.x + 8, wp.y);
      g.moveTo(wp.x, wp.y - 8);
      g.lineTo(wp.x, wp.y + 8);
      g.stroke();
    }
  }

  function meter(x, y, width, caption, value, max, color) {
    g.fillStyle = 'rgba(255,255,255,0.12)';
    g.fillRect(x, y, width, 12);
    g.fillStyle = color;
    g.fillRect(x, y, Math.max(0, Math.min(1, value / max)) * width, 12);
    label(caption, x, y - 6, 12, PALETTE.muted, 'left', 'alphabetic');
    label(`${Math.ceil(value)} / ${max}`, x + width, y - 6, 12, PALETTE.text, 'right', 'alphabetic');
  }

  function clockText(seconds) {
    const minutes = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }

  function paintHud(state, shipApi) {
    const ship = state.ship;
    g.fillStyle = PALETTE.hudBack;
    g.fillRect(0, 0, VIEW.width, 58);
    g.strokeStyle = PALETTE.panelLine;
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(0, 58);
    g.lineTo(VIEW.width, 58);
    g.stroke();
    meter(20, 34, 170, 'FUEL', ship.fuel, shipApi.maxFuel(), PALETTE.fuel);
    meter(210, 34, 170, 'HULL', ship.hull, shipApi.maxHull(), PALETTE.hull);
    label(`ORE  ${state.ore}`, 410, 30, 17, PALETTE.ore, 'left', 'alphabetic');
    label(`DATA  ${state.data}`, 410, 50, 17, PALETTE.data, 'left', 'alphabetic');
    label(`SCORE  ${state.score}`, 640, 38, 22, PALETTE.text, 'center', 'alphabetic');
    label(`WORLDS  ${state.worldsCharted}/${MISSION.worlds}`, 1060, 30, 16, state.worldsCharted === MISSION.worlds ? PALETTE.green : PALETTE.text, 'right', 'alphabetic');
    label(`T+ ${clockText(state.elapsed)}`, 1060, 50, 16, PALETTE.muted, 'right', 'alphabetic');
    label('ANOMALIES  ' + state.anomaliesCharted + '/4', 1240, 30, 14, PALETTE.muted, 'right', 'alphabetic');
    if (state.bannerTimer > 0) {
      const alpha = Math.min(1, state.bannerTimer);
      g.globalAlpha = alpha;
      g.fillStyle = 'rgba(8, 14, 32, 0.85)';
      g.fillRect((VIEW.width - 460) / 2, 74, 460, 40);
      g.strokeStyle = PALETTE.gold;
      g.strokeRect((VIEW.width - 460) / 2, 74, 460, 40);
      label(state.banner, VIEW.width / 2, 101, 19, PALETTE.gold, 'center', 'alphabetic');
      g.globalAlpha = 1;
    }
    if (ship.fuel <= 0 && !state.docked) {
      const blink = Math.floor(state.elapsed * 4) % 2 === 0;
      if (blink) label('FUEL EMPTY — ADRIFT', VIEW.width / 2, 150, 24, PALETTE.red, 'center', 'alphabetic');
    }
  }

  function paintLog(state) {
    const lines = state.log;
    const width = 400;
    const height = 30 + lines.length * 20;
    const y = VIEW.height - height - 16;
    g.fillStyle = PALETTE.hudBack;
    g.fillRect(16, y, width, height);
    g.strokeStyle = PALETTE.panelLine;
    g.strokeRect(16, y, width, height);
    label('EXPEDITION LOG', 28, y + 20, 13, PALETTE.cyan, 'left', 'alphabetic');
    for (let index = 0; index < lines.length; index += 1) {
      const dim = index < lines.length - 1;
      label(lines[index], 28, y + 42 + index * 20, 13, dim ? PALETTE.muted : PALETTE.text, 'left', 'alphabetic');
    }
  }

  function paintChart(state) {
    const size = 190;
    const x = VIEW.width - size - 16;
    const y = VIEW.height - size - 16;
    const scale = (size / 2 - 8) / CHART_EDGE;
    const cx = x + size / 2;
    const cy = y + size / 2;
    g.fillStyle = PALETTE.hudBack;
    g.fillRect(x, y, size, size);
    g.strokeStyle = PALETTE.panelLine;
    g.strokeRect(x, y, size, size);
    label('STAR CHART', x + 8, y + 16, 12, PALETTE.cyan, 'left', 'alphabetic');
    g.fillStyle = PALETTE.star;
    g.beginPath();
    g.arc(cx, cy, 4, 0, Math.PI * 2);
    g.fill();
    for (const world of state.system.worlds) {
      g.fillStyle = world.charted ? PALETTE.green : world.color;
      g.beginPath();
      g.arc(cx + world.x * scale, cy + world.y * scale, world.charted ? 4 : 3, 0, Math.PI * 2);
      g.fill();
    }
    for (const anomaly of state.system.anomalies) {
      if (anomaly.charted) continue;
      g.fillStyle = '#c4a8ff';
      g.fillRect(cx + anomaly.x * scale - 2, cy + anomaly.y * scale - 2, 4, 4);
    }
    const station = state.system.station;
    g.strokeStyle = PALETTE.cyan;
    g.strokeRect(cx + station.x * scale - 4, cy + station.y * scale - 4, 8, 8);
    const ship = state.ship;
    g.save();
    g.translate(cx + ship.x * scale, cy + ship.y * scale);
    g.rotate(ship.angle);
    g.fillStyle = '#ffffff';
    g.beginPath();
    g.moveTo(6, 0);
    g.lineTo(-4, 4);
    g.lineTo(-4, -4);
    g.closePath();
    g.fill();
    g.restore();
    if (state.waypoint !== null) {
      g.strokeStyle = PALETTE.gold;
      g.beginPath();
      g.moveTo(cx + state.waypoint.x * scale - 3, cy + state.waypoint.y * scale);
      g.lineTo(cx + state.waypoint.x * scale + 3, cy + state.waypoint.y * scale);
      g.moveTo(cx + state.waypoint.x * scale, cy + state.waypoint.y * scale - 3);
      g.lineTo(cx + state.waypoint.x * scale, cy + state.waypoint.y * scale + 3);
      g.stroke();
    }
  }

  function hintLine(state, shipApi) {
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

  function paintHint(state, shipApi) {
    const line = hintLine(state, shipApi);
    if (line === '') return;
    g.font = typeface(15);
    const width = g.measureText(line).width + 36;
    g.fillStyle = 'rgba(6, 10, 24, 0.6)';
    g.fillRect((VIEW.width - width) / 2, VIEW.height - 40, width, 26);
    label(line, VIEW.width / 2, VIEW.height - 21, 15, PALETTE.muted, 'center', 'alphabetic');
  }

  function paintPanel(title, lines, prompt, accent, dy) {
    const width = 640;
    const height = 150 + lines.length * 32;
    const x = (VIEW.width - width) / 2;
    const y = (VIEW.height - height) / 2 + (dy ?? 0);
    g.fillStyle = PALETTE.panel;
    g.fillRect(x, y, width, height);
    g.strokeStyle = accent ?? PALETTE.panelLine;
    g.lineWidth = 2;
    g.strokeRect(x, y, width, height);
    label(title, VIEW.width / 2, y + 66, 46, PALETTE.text, 'center', 'alphabetic');
    for (let index = 0; index < lines.length; index += 1) {
      label(lines[index], VIEW.width / 2, y + 118 + index * 32, 18, PALETTE.muted, 'center', 'alphabetic');
    }
    label(prompt, VIEW.width / 2, y + height - 34, 20, PALETTE.gold, 'center', 'alphabetic');
  }

  function paintShop(state, shipApi) {
    const width = 620;
    const height = 330;
    const x = (VIEW.width - width) / 2;
    const y = (VIEW.height - height) / 2;
    g.fillStyle = PALETTE.panel;
    g.fillRect(x, y, width, height);
    g.strokeStyle = PALETTE.panelLine;
    g.lineWidth = 2;
    g.strokeRect(x, y, width, height);
    label('HAVEN STATION', VIEW.width / 2, y + 48, 32, PALETTE.text, 'center', 'alphabetic');
    label(`ORE ${state.ore}   —   FUEL ${Math.ceil(state.ship.fuel)}/${shipApi.maxFuel()}   —   HULL ${Math.ceil(state.ship.hull)}/${shipApi.maxHull()}`, VIEW.width / 2, y + 78, 16, PALETTE.muted, 'center', 'alphabetic');
    shopButtons = [];
    for (let index = 0; index < UPGRADES.length; index += 1) {
      const def = UPGRADES[index];
      const owned = state.ship.upgrades[def.id];
      const afford = state.ore >= def.cost;
      const by = y + 104 + index * 42;
      g.fillStyle = owned ? 'rgba(125, 255, 168, 0.12)' : afford ? 'rgba(110, 231, 255, 0.10)' : 'rgba(255,255,255,0.04)';
      g.fillRect(x + 24, by, width - 48, 34);
      g.strokeStyle = owned ? PALETTE.green : PALETTE.panelLine;
      g.strokeRect(x + 24, by, width - 48, 34);
      const caption = owned ? `${def.key}. ${def.name} — INSTALLED` : `${def.key}. ${def.name} — ${def.cost} ore`;
      label(caption, x + 38, by + 22, 16, owned ? PALETTE.green : afford ? PALETTE.text : PALETTE.dim, 'left', 'alphabetic');
      label(def.line, x + width - 38, by + 22, 13, PALETTE.muted, 'right', 'alphabetic');
      shopButtons.push({ x: x + 24, y: by, w: width - 48, h: 34, key: def.key });
    }
    const footer = state.worldsCharted === MISSION.worlds
      ? 'All worlds charted — dock here to complete the mission!'
      : 'R — repair hull (5 ore)      F — refuel (free)      SPACE — undock';
    label(footer, VIEW.width / 2, y + height - 22, 15, PALETTE.gold, 'center', 'alphabetic');
  }

  /** Paint one frame: the system, then the HUD, the log, the minimap and the screen's panel. */
  function draw(state, screen, best, shipApi, time) {
    const ship = state.ship;
    const camX = ship.x + (state.shake > 0 ? (Math.random() - 0.5) * state.shake * 14 : 0);
    const camY = ship.y + (state.shake > 0 ? (Math.random() - 0.5) * state.shake * 14 : 0);
    state.camera = { x: camX, y: camY };
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = PALETTE.spaceTop;
    g.fillRect(0, 0, view.w, view.h);
    g.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    paintSpace(state, time);
    g.save();
    g.translate(VIEW.width / 2 - camX, VIEW.height / 2 - camY);
    g.strokeStyle = 'rgba(110, 231, 255, 0.10)';
    g.lineWidth = 1;
    for (const world of state.system.worlds) {
      g.beginPath();
      g.arc(0, 0, world.orbit, 0, Math.PI * 2);
      g.stroke();
    }
    paintSun();
    for (const world of state.system.worlds) paintWorld(world, time);
    paintStation(state.system.station, time);
    for (const anomaly of state.system.anomalies) paintAnomaly(anomaly, time);
    for (const rock of state.system.rocks) paintRock(rock);
    for (const node of state.system.nodes) if (!node.taken) paintNode(node, time);
    for (const item of state.system.salvage) if (!item.taken) paintSalvage(item, time);
    paintSparks(state.particles);
    paintNav(state);
    paintScanRing(state);
    paintShip(ship, time);
    g.restore();

    if (screen === SCREEN_TITLE) {
      paintPanel('STARWARD', [
        'Survey of the Kepler Reach — chart all 7 worlds, then come home.',
        'Fly with W A S D or the arrow keys. Hold E to scan a world, mine a crystal, or dock.',
        'Watch your fuel: scoop hydrogen at Mirell, refuel free at Haven Station.',
        'Asteroids hurt. The Reach rewards the bold — and the careful.',
        best > 0 ? `Best score: ${best}` : '',
      ].filter((line) => line !== ''), 'Press SPACE or click to launch', undefined, -150);
      return;
    }
    paintHud(state, shipApi);
    paintLog(state);
    paintChart(state);
    paintHint(state, shipApi);
    if (screen === SCREEN_PAUSED) {
      paintPanel('Paused', ['The Reach will wait for you.'], 'Press P to resume');
    } else if (screen === SCREEN_OVER) {
      paintPanel('EXPEDITION LOST', [
        state.loseReason,
        `Score ${state.score}   —   Worlds charted ${state.worldsCharted}/${MISSION.worlds}`,
        `Best ${best}`,
      ], 'Press SPACE or click to fly again', PALETTE.red);
    } else if (screen === SCREEN_WIN) {
      paintPanel('MISSION COMPLETE', [
        'All seven worlds charted. The Reach is yours, Captain.',
        `Survey data ${state.data}   —   Ore hauled ${state.ore}`,
        `Time bonus +${state.timeBonus ?? 0}   —   Hull bonus +${state.hullBonus ?? 0}`,
        `SCORE ${state.score}   —   Best ${Math.max(best, state.score)}`,
      ], 'Press SPACE or click to fly again', PALETTE.green);
    }
    if (state.docked && !state.won) paintShop(state, shipApi);
  }

  fit();
  window.addEventListener('resize', fit);
  return {
    draw,
    stationButtons() {
      return shopButtons;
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
