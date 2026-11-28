// Feather Fugitive — the hand-in program for turkey-run-game-01.
// Node 22, standard library only. It mirrors this repository's game/
// and screenshots/ into the output directory (MAKEFUN_OUTPUT_DIR when
// set, /output in the grader) and writes dossier.json there using the
// vendored make.fun library, so the judge reads exactly these files.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoDir = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

function copyTree(from, to) {
  mkdirSync(to, { recursive: true });
  cpSync(from, to, { recursive: true });
}

copyTree(join(repoDir, 'game'), join(outputDir, 'game'));

const screenshotsFrom = join(repoDir, 'screenshots');
const screenshotsTo = join(outputDir, 'screenshots');
mkdirSync(screenshotsTo, { recursive: true });
if (existsSync(screenshotsFrom)) {
  cpSync(screenshotsFrom, screenshotsTo, { recursive: true });
}

// The caps mirror the gate's own limits: at most 4 screenshots of
// 256 KiB each, at most 993 entries and 48 MiB under game/, paths of
// at most 1000 bytes, and 160 KiB of dossier text.
const dossier = buildDossier(outputDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
});
writeFileSync(join(outputDir, 'dossier.json'), dossier);
