// Lantern Drift: Kuroshio Night Market — Static entry hand-in script for make.fun (Node 22).
// Copies static game/ files and screenshots/ to the output directory and writes dossier.json.

import {
  closeSync,
  cpSync,
  existsSync,
  lstatSync,
  mkdirSync,
  openSync,
  readdirSync,
  readSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildDossier,
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  DossierError,
  GAME_PATH_MAX_BYTES,
  INDEX_HTML_MAX_BYTES,
  type DossierCaps,
} from './vendor/makefun-game.ts';

const ROOT_DIR = fileURLToPath(new URL('.', import.meta.url));
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const SCORER_CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyDirectoryClean(src: string, dst: string): void {
  if (existsSync(dst)) {
    rmSync(dst, { recursive: true, force: true });
  }
  mkdirSync(dst, { recursive: true });
  if (existsSync(src)) {
    cpSync(src, dst, { recursive: true });
  }
}

function inspectRefusals(dir: string, caps: DossierCaps): string[] {
  const issues: string[] = [];
  const fmt = (v: number): string => v.toLocaleString('en-US');

  const gameDir = join(dir, 'game');
  if (!existsSync(gameDir) || !lstatSync(gameDir).isDirectory()) {
    issues.push('dossier: game/ directory is missing');
  } else {
    let entries = 0;
    let totalBytes = 0;
    const stack = [''];
    let hasIndex = false;
    while (stack.length > 0) {
      const rel = stack.pop()!;
      const cur = rel === '' ? gameDir : join(gameDir, rel);
      for (const entry of readdirSync(cur, { withFileTypes: true })) {
        const relPath = rel === '' ? entry.name : `${rel}/${entry.name}`;
        entries++;
        if (Buffer.byteLength(relPath) > (caps.game_path_max_bytes ?? GAME_PATH_MAX_BYTES)) {
          issues.push(`dossier cap: game/${relPath} path exceeds max bytes`);
        }
        const st = lstatSync(join(gameDir, relPath));
        if (st.isDirectory()) {
          stack.push(relPath);
        } else if (st.isFile()) {
          totalBytes += st.size;
          if (relPath === 'index.html') {
            hasIndex = true;
            if (st.size > INDEX_HTML_MAX_BYTES) {
              issues.push(`dossier cap: game/index.html is ${fmt(st.size)} bytes`);
            }
          }
        } else {
          issues.push(`dossier: game/${relPath} is not a regular file or directory`);
        }
      }
    }
    if (!hasIndex) issues.push('dossier: game/index.html is missing');
    if (entries > (caps.game_max_files ?? Infinity)) {
      issues.push(`dossier cap: game/ has ${fmt(entries)} entries`);
    }
    if (totalBytes > (caps.game_max_bytes ?? Infinity)) {
      issues.push(`dossier cap: game/ total size ${fmt(totalBytes)} bytes`);
    }
  }

  const shotsDir = join(dir, 'screenshots');
  const maxShots = Math.min(caps.screenshots?.max ?? DOSSIER_MAX_IMAGES, DOSSIER_MAX_IMAGES);
  const maxShotBytes = Math.min(caps.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES, DOSSIER_MAX_BYTES);
  if (!existsSync(shotsDir) || !lstatSync(shotsDir).isDirectory()) {
    issues.push('dossier: screenshots/ directory is missing');
  } else {
    const names = readdirSync(shotsDir, { withFileTypes: true })
      .filter((e) => e.isFile() && !e.name.startsWith('.'))
      .map((e) => e.name)
      .sort();
    if (names.length < 3 || names.length > maxShots) {
      issues.push(`dossier cap: screenshots/ has ${names.length} files (expected 3..${maxShots})`);
    }
    const pngSig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    for (const name of names) {
      const full = join(shotsDir, name);
      const size = lstatSync(full).size;
      if (size > maxShotBytes) {
        issues.push(`dossier cap: screenshots/${name} is ${fmt(size)} bytes (max ${fmt(maxShotBytes)})`);
      }
      const head = Buffer.alloc(8);
      const fd = openSync(full, 'r');
      try {
        readSync(fd, head, 0, 8, 0);
      } finally {
        closeSync(fd);
      }
      const isPng = head.equals(pngSig);
      const isJpg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
      if (!isPng && !isJpg) {
        issues.push(`dossier: screenshots/${name} is neither PNG nor JPEG`);
      }
    }
  }
  return issues;
}

function publishEntry(): void {
  mkdirSync(OUTPUT_DIR, { recursive: true });
  copyDirectoryClean(join(ROOT_DIR, 'game'), join(OUTPUT_DIR, 'game'));
  copyDirectoryClean(join(ROOT_DIR, 'screenshots'), join(OUTPUT_DIR, 'screenshots'));

  try {
    const dossierJson = buildDossier(OUTPUT_DIR, SCORER_CAPS);
    writeFileSync(join(OUTPUT_DIR, 'dossier.json'), dossierJson);
  } catch (err) {
    if (!(err instanceof DossierError)) throw err;
    const details = inspectRefusals(OUTPUT_DIR, SCORER_CAPS);
    console.error('main.ts: buildDossier failed:', err.message);
    for (const line of details) {
      console.error('  ', line);
    }
    process.exitCode = 1;
  }
}

publishEntry();
