// src/surfaces/bsl/contract.ts
/**
 * BSL Avatar / Interpreter Surface — Public Lightweight Contract
 *
 * All Lumina Player and Site surfaces communicate with the BSL/Makaton
 * subsystem through this thin contract (keeping heavy lexicon, rig, and
 * MediaPipe modules strictly lazy-loaded on demand).
 */

export * from './store/bslGlobalStore';

export async function loadBslPackTools() {
  const [store, lexicon, mapper] = await Promise.all([
    import('./store/customSignStore'),
    import('./engine/bslLexicon'),
    import('./engine/bslMediaPipeMapper'),
  ]);
  return { store, lexicon, mapper };
}

export async function loadCustomSignStore() {
  return import('./store/customSignStore');
}

export async function loadBslInterpreterElement() {
  return import('./components/NativeBslInterpreter');
}
