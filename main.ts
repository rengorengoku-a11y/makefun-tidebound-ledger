// TIDEBOUND LEDGER — hand-in program (Node 22, standard library only).
// Copies game/ and screenshots/ to $MAKEFUN_OUTPUT_DIR (default /output) in sorted
// order and writes dossier.json via the kit's buildDossier. Deterministic: no
// timestamps, no randomness — two runs produce byte-identical output.
import { cpSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoDir = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

mkdirSync(outputDir, { recursive: true });
for (const part of ['game', 'screenshots']) {
  cpSync(join(repoDir, part), join(outputDir, part), { recursive: true, force: true });
}

const dossier = buildDossier(repoDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
});
writeFileSync(join(outputDir, 'dossier.json'), dossier);
console.log(`TIDEBOUND LEDGER handed in: game/ + screenshots/ + dossier.json (${dossier.length} bytes) -> ${outputDir}`);
