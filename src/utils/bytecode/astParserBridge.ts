// src/utils/bytecode/astParserBridge.ts
/**
 * Dual-environment synchronous loader for the single authoritative S-Expression
 * parser (`static/player/ast-parser.js`):
 * - In Vite (browser dev & production builds), `vite.config.ts` intercepts this
 *   module and wraps `static/player/ast-parser.js` into a pure ESM module with
 *   zero Node built-ins and zero parser duplication.
 * - In Node.js (`npx tsx` CLI scripts & test harnesses), loads `parseAst` directly
 *   via `createRequire` with zero `vm` sandbox overhead.
 */
import { createRequire } from 'node:module';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const parserPath = path.resolve(currentDir, '../../../static/player/ast-parser.js');
const req = createRequire(import.meta.url);
const mod = req(parserPath) as { parseAst?: (astText: string) => any };

if (!mod || typeof mod.parseAst !== 'function') {
  throw new Error(`Failed to load authoritative parseAst from ${parserPath}`);
}

export const parseAstSource: (astText: string) => any = mod.parseAst;
