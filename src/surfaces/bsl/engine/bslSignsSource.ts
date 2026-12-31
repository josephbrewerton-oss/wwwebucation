/**
 * src/utils/bslSignsSource.ts
 *
 * Dual-environment synchronous loader for the canonical BSL lexicon S-Expression corpus
 * (`static/lexicons/bsl-signs.ast`):
 * - In Vite (browser dev & production builds), `vite.config.ts` intercepts this module
 *   at load time and injects the raw AST corpus into the lazy `bsl-engine` chunk so no
 *   Node `fs` code enters the browser bundle.
 * - In Node.js (`npx tsx` test harnesses & CLI scripts), reads `static/lexicons/bsl-signs.ast`
 *   synchronously from disk so there is one canonical source of truth with zero duplication.
 */
import * as fs from 'node:fs';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const astPath = path.resolve(currentDir, '../../../../static/lexicons/bsl-signs.ast');

export const BSL_SIGNS_AST_SOURCE: string = fs.existsSync(astPath)
  ? fs.readFileSync(astPath, 'utf8')
  : '';
