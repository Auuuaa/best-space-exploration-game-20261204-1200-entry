// STARWARD — the hand-in script for this entry (Node 22, stdlib only).
// The game itself is a bundle of static files under game/: an index.html
// page plus plain ES modules, no libraries and no network traffic. This
// script stages game/ together with screenshots/ into the output folder
// and asks the vendored make.fun helper to write dossier.json, the summary
// the judges read.
//
// Try it locally with `node serve.ts`, then open the local page in your browser.
// When MAKEFUN_OUTPUT_DIR is set it replaces /output (the grader's folder):
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { closeSync, cpSync, existsSync, lstatSync, mkdirSync, openSync, readdirSync, readSync, writeFileSync } from 'node:fs';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

// Where this script sits, and where the finished entry should land.
const scriptDir = new URL('.', import.meta.url).pathname;
const destDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's own limits, mirrored here so a refusal can be explained in
// full: text_max_bytes is the only one that changes the bytes; the others
// reject an entry the scorer would reject (more than 4 screenshots, or one
// over 256 KiB; more than 993 entries inside game/, or 48 MiB of game files
// in total, or a game/ path longer than 1000 bytes).
const limits: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

stageEntry();
writeDossier();

function stageEntry(): void {
  mkdirSync(destDir, { recursive: true });
  cpSync(`${scriptDir}game`, `${destDir}/game`, { recursive: true });
  mkdirSync(`${destDir}/screenshots`, { recursive: true });
  if (existsSync(`${scriptDir}screenshots`)) {
    cpSync(`${scriptDir}screenshots`, `${destDir}/screenshots`, { recursive: true });
  }
}

function writeDossier(): void {
  try {
    writeFileSync(`${destDir}/dossier.json`, buildDossier(destDir, limits));
    console.log(`dossier written to ${destDir}/dossier.json`);
  } catch (caught) {
    if (!(caught instanceof DossierError)) throw caught;
    console.error(explainRefusal(destDir, limits, caught));
    process.exitCode = 1;
  }
}

/**
 * Lists every refusal buildDossier could raise for `dir`, one line per
 * problem — buildDossier itself bails at the first one it meets. Each line
 * names the cap and the path over it, or the rule a file breaks. Only
 * directory listings and the first 8 bytes of each screenshot are read, so
 * this stays quick even on a large tree.
 */
function explainRefusal(dir: string, limits: DossierCaps, err: Error): string {
  const problems: string[] = [];
  const fmt = (value: number): string => value.toLocaleString('en-US');
  const gameDir = `${dir}/game`;
  const shotsDir = `${dir}/screenshots`;

  // game/: plain files and folders only, inside the file, byte and path caps.
  try {
    let seen = 0;
    let bytesTotal = 0;
    let indexSize = -1;
    const walk = (rel: string): void => {
      const abs = rel === '' ? gameDir : `${gameDir}/${rel}`;
      for (const entry of readdirSync(abs, { withFileTypes: true })) {
        const relPath = rel === '' ? entry.name : `${rel}/${entry.name}`;
        seen += 1;
        const pathBytes = Buffer.byteLength(relPath);
        const pathCap = limits.game_path_max_bytes ?? 1000;
        if (pathBytes > pathCap) {
          problems.push(`dossier cap: game/${relPath} is a path of ${fmt(pathBytes)} bytes (max ${fmt(pathCap)})`);
        }
        const info = lstatSync(`${gameDir}/${relPath}`);
        if (info.isDirectory()) walk(relPath);
        else if (info.isFile()) {
          bytesTotal += info.size;
          if (relPath === 'index.html') indexSize = info.size;
        } else {
          problems.push(`dossier: game/${relPath} is a symbolic link or special file (game/ holds plain files and directories only)`);
        }
      }
    };
    walk('');
    const fileCap = limits.game_max_files ?? 993;
    if (seen > fileCap) {
      problems.push(`dossier cap: game/ has ${fmt(seen)} files and directories (max ${fmt(fileCap)})`);
    }
    const bytesCap = limits.game_max_bytes ?? 50331648;
    if (bytesTotal > bytesCap) {
      problems.push(`dossier cap: game/'s files come to ${fmt(bytesTotal)} bytes (max ${fmt(bytesCap)})`);
    }
    if (indexSize === -1) {
      problems.push(`dossier: game/index.html is missing (the page a browser opens, at game/'s root)`);
    } else if (indexSize > 1048576) {
      problems.push(`dossier cap: game/index.html is ${fmt(indexSize)} bytes (max 1,048,576)`);
    }
  } catch {
    problems.push('dossier: game/ cannot be read');
  }

  // screenshots/: a few PNG or JPEG files, each one inside its size cap.
  // The first file by name becomes the cover image.
  try {
    const maxCount = limits.screenshots?.max ?? 4;
    const maxBytes = limits.screenshots?.max_bytes ?? 262144;
    const shots = readdirSync(shotsDir, { withFileTypes: true })
      .filter((entry) => entry.isFile() && !entry.name.startsWith('.'))
      .map((entry) => entry.name)
      .sort();
    if (shots.length === 0) {
      problems.push('dossier: screenshots/ holds no image (the first by name is the cover)');
    }
    if (shots.length > maxCount) {
      problems.push(`dossier cap: screenshots/ has ${fmt(shots.length)} files (max ${fmt(maxCount)})`);
    }
    const pngMagic = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    for (const name of shots) {
      const shotPath = `${shotsDir}/${name}`;
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
        problems.push(`dossier: screenshots/${name}: a name is letters, digits and . _ -, 1 to 128 characters, not starting with . or -`);
      }
      const shotSize = lstatSync(shotPath).size;
      if (shotSize > maxBytes) {
        problems.push(`dossier cap: screenshots/${name} is ${fmt(shotSize)} bytes (max ${fmt(maxBytes)})`);
      }
      const head = Buffer.alloc(8);
      const fd = openSync(shotPath, 'r');
      try {
        readSync(fd, head, 0, 8, 0);
      } finally {
        closeSync(fd);
      }
      const isPng = head.equals(pngMagic);
      const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
      if (!isPng && !isJpeg) {
        problems.push(`dossier: screenshots/${name} is neither a PNG nor a JPEG`);
      }
    }
  } catch {
    problems.push('dossier: screenshots/ is missing or not a directory (it holds your PNG or JPEG screenshots, the first by name the cover)');
  }

  if (problems.length === 0) return `main.ts: no dossier.json written: ${err.message}`;
  const countWord = problems.length === 1 ? '1 reason' : `${problems.length} reasons`;
  return [
    `main.ts: no dossier.json written: buildDossier refuses this entry (${countWord}):`,
    ...problems.map((line) => `  ${line}`),
    `(buildDossier stopped at the first it met: ${err.message})`,
  ].join('\n');
}
