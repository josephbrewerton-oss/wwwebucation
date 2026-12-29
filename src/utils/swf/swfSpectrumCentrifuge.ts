/**
 * src/utils/swf/swfSpectrumCentrifuge.ts
 *
 * Deterministic SWF Spectrum Centrifuge (Signal vs. Suspect vs. Sludge verdict),
 * key-binding diagnostics, and opt-in global debug report registration.
 * Extracted from swfStageEmitter.ts.
 */

import type {
  SwfActionRecord,
  SwfCentrifugeReport,
  SwfCentrifugeVerdict,
  SwfKeyBindingSpec,
  SwfMetadata,
  SwfParsedStageContext,
} from "./swfTypes";

export interface SwfCentrifugeInput {
  ctx: SwfParsedStageContext;
  isActionScript3: boolean;
  totalShapeCount: number;
  totalFrames: number;
  dynamicRulesCount: number;
  stateMachinesMeta: any[] | undefined;
  varMapSize: number;
  cachedShapeDefCount: number;
  allUsedKeys: Map<number, SwfKeyBindingSpec>;
  gameplayStaticKeyCount: number;
  initActionHasKeyPolling: boolean;
  initActionOpaqueKeyWrapper: boolean;
  omitSwfVm: boolean;
}

export interface SwfCentrifugeOutput {
  centrifuge: SwfCentrifugeReport;
  totalActionCount: number;
  importDebugSummary: NonNullable<SwfMetadata['importDebugSummary']>;
  keyBindingDiagnostics: NonNullable<SwfMetadata['keyBindingDiagnostics']>;
}

const EXT_DEP_PATTERNS: Array<{ re: RegExp; label: string }> = [
  { re: /\bloadMovie(?:Num)?\b/i, label: 'loadMovie' },
  { re: /\bURLLoader\b|\bLoader\b/i, label: 'Loader/URLLoader' },
  { re: /\bExternalInterface\b/i, label: 'ExternalInterface' },
  { re: /\bnavigateToURL\b|\bgetURL\b/i, label: 'getURL/navigateToURL' },
  { re: /\bXMLSocket\b|\bNetConnection\b/i, label: 'NetworkSocket' },
];

const SPONSOR_PATTERNS: Array<{ re: RegExp; label: string }> = [
  { re: /\bmochi(?:ads|bot|services)?\b/i, label: 'mochi' },
  { re: /\barmor\s*games\b/i, label: 'armor-games' },
  { re: /\bkongregate\b/i, label: 'kongregate' },
  { re: /\bnewgrounds\b/i, label: 'newgrounds' },
  { re: /\bminiclip\b/i, label: 'miniclip' },
  { re: /\bmore\s+games\b|\bsponsor(?:ed)?\b/i, label: 'sponsor-chrome' },
];

const AVM1_BC_EXT_PATTERNS: Array<{ re: RegExp; label: string }> = [
  { re: /\bloadMovie(?:Num)?\b|\bMovieClipLoader\b/i, label: 'loadMovie' },
  { re: /\bURLLoader\b/i, label: 'Loader/URLLoader' },
  { re: /\bExternalInterface\b/i, label: 'ExternalInterface' },
  { re: /\bnavigateToURL\b|\bgetURL\b/i, label: 'getURL/navigateToURL' },
  { re: /\bXMLSocket\b|\bNetConnection\b/i, label: 'NetworkSocket' },
  { re: /[A-Za-z0-9_./-]+\.swf\b/i, label: 'external-swf' },
];

export function runSwfSpectrumCentrifuge(input: SwfCentrifugeInput): SwfCentrifugeOutput {
  const {
    ctx,
    isActionScript3,
    totalShapeCount,
    totalFrames,
    dynamicRulesCount,
    stateMachinesMeta,
    varMapSize,
    cachedShapeDefCount,
    allUsedKeys,
    gameplayStaticKeyCount,
    initActionHasKeyPolling,
    initActionOpaqueKeyWrapper,
    omitSwfVm,
  } = input;

  const {
    documentClass,
    labels,
    abcTraits,
    exportsMap,
    symbolClassMap,
    editTexts,
    actionBlocks,
    sprites,
    buttons,
    initActions,
    morphShapes,
    bucketErrors,
    binaryDataTagCount,
    binaryDataBytes,
    binaryDatas,
    scriptLimits,
    hasXmlMetadata,
    totalTagsParsed,
    skippedTagIdSet,
    timelineFrames,
  } = ctx;

  const skippedTagIds = Array.from(skippedTagIdSet).sort((a, b) => a - b);

  const extDepSet = new Set<string>();
  const sponsorSet = new Set<string>();
  const inspectCorpus: string[] = [];
  if (documentClass) inspectCorpus.push(documentClass);
  for (const lbl of labels) inspectCorpus.push(lbl.name);
  for (const tr of abcTraits) inspectCorpus.push(tr.name);
  for (const expName of Object.keys(exportsMap)) inspectCorpus.push(expName);
  for (const symName of Object.values(symbolClassMap)) inspectCorpus.push(symName);
  for (const ed of editTexts.values()) {
    if (ed.text) inspectCorpus.push(ed.text);
    if (ed.varName) inspectCorpus.push(ed.varName);
  }

  const inspectActionRecord = (ab: SwfActionRecord | undefined) => {
    if (!ab) return;
    if (ab.gotoLabels) {
      for (const gl of ab.gotoLabels) inspectCorpus.push(gl);
    }
    if (ab.setVariables) {
      for (const sv of ab.setVariables.slice(0, 64)) {
        if (sv.name) inspectCorpus.push(sv.name);
        if (typeof sv.value === 'string') inspectCorpus.push(sv.value);
      }
    }
    if (ab.referencedProps) {
      for (const prop of ab.referencedProps) inspectCorpus.push(prop);
    }
    if (ab.unliftedReasons) {
      for (const reason of ab.unliftedReasons) inspectCorpus.push(reason);
    }
  };

  const bcB64Seen = new Set<string>();
  const collectBcB64 = (b64: string | undefined) => {
    if (b64 && bcB64Seen.size < 256) bcB64Seen.add(b64);
  };
  for (const ab of actionBlocks) {
    inspectActionRecord(ab);
    collectBcB64(ab.rawBytecodeB64);
  }
  sprites.forEach((sp) => {
    for (const ab of sp.actions || []) {
      inspectActionRecord(ab);
      collectBcB64(ab.rawBytecodeB64);
    }
  });
  buttons.forEach((btn) => {
    for (const ba of btn.actions || []) {
      inspectActionRecord(ba.actionRecord);
      collectBcB64(ba.actionRecord?.rawBytecodeB64);
    }
  });
  for (const ia of initActions) {
    collectBcB64(ia.b64);
  }

  for (const sample of inspectCorpus) {
    for (const pat of EXT_DEP_PATTERNS) {
      if (pat.re.test(sample)) extDepSet.add(pat.label);
    }
    for (const pat of SPONSOR_PATTERNS) {
      if (pat.re.test(sample)) sponsorSet.add(pat.label);
    }
  }

  // Scan AVM1 bytecode constant-pool / literal strings for high-signal external hooks
  // (avoiding generic words like "Loader" that match local preloader clips).
  if (typeof atob === 'function') {
    bcB64Seen.forEach((b64) => {
      try {
        const bin = atob(b64);
        let cur = '';
        const flushRun = () => {
          if (cur.length >= 6) {
            for (const pat of AVM1_BC_EXT_PATTERNS) {
              if (pat.re.test(cur)) extDepSet.add(pat.label);
            }
            for (const pat of SPONSOR_PATTERNS) {
              if (pat.re.test(cur)) sponsorSet.add(pat.label);
            }
          }
          cur = '';
        };
        for (let i = 0; i < bin.length; i++) {
          const c = bin.charCodeAt(i);
          if (c >= 32 && c <= 126) {
            cur += bin[i];
          } else if (cur.length > 0) {
            flushRun();
          }
        }
        if (cur.length > 0) flushRun();
      } catch {
        // Ignore malformed base64 snippets
      }
    });
  }

  const externalDependencyHits = Array.from(extDepSet);
  const sponsorSignalHits = Array.from(sponsorSet);
  const signalReasons: string[] = [];
  const suspectReasons: string[] = [];
  const sludgeReasons: string[] = [];

  const drawableAssetCount = totalShapeCount + sprites.size + buttons.size + editTexts.size + morphShapes.length;
  const totalActionCount =
    actionBlocks.length +
    Array.from(sprites.values()).reduce((a, sp) => a + (sp.actions ? sp.actions.length : 0), 0) +
    Array.from(buttons.values()).reduce((a, b) => a + (b.actions ? b.actions.length : 0), 0);
  const totalBucketErrors = bucketErrors.config + bucketErrors.assets + bucketErrors.code + bucketErrors.display;

  if (drawableAssetCount > 0) signalReasons.push(`${drawableAssetCount} vector/display definitions extracted`);
  if (buttons.size > 0 || allUsedKeys.size > 0) {
    signalReasons.push(`interactive triggers (${buttons.size} buttons, ${allUsedKeys.size} keys)`);
  }
  if (dynamicRulesCount > 0 || (Array.isArray(stateMachinesMeta) && stateMachinesMeta.length > 0) || totalActionCount > 0) {
    signalReasons.push(`behavioral core (${totalActionCount} action blocks, ${dynamicRulesCount} rules)`);
  }
  if (labels.length > 0) signalReasons.push(`${labels.length} frame labels`);
  if (ctx.unwrappedFrom) {
    const kindLabel =
      ctx.unwrappedFrom.wrapperKind === 'mochicrypt'
        ? 'MochiCrypt preloader'
        : ctx.unwrappedFrom.wrapperKind === 'zlib-embedded-swf'
        ? 'zlib-embedded SWF wrapper'
        : 'embedded SWF wrapper';
    signalReasons.push(
      `auto-unwrapped ${kindLabel}${ctx.unwrappedFrom.outerDocumentClass ? ` (${ctx.unwrappedFrom.outerDocumentClass})` : ''} -> ${(ctx.unwrappedFrom.innerBytes / 1024).toFixed(1)} KB inner SWF`
    );
  }

  if (binaryDataTagCount > 0 && binaryDatas.size < binaryDataTagCount) {
    suspectReasons.push(`Tag 87 DefineBinaryData (${binaryDataTagCount - binaryDatas.size} oversized payload(s) truncated)`);
  }
  if (totalBucketErrors > 0) {
    suspectReasons.push(`${totalBucketErrors} tag decode error(s) recovered safely`);
  }
  if (externalDependencyHits.length > 0) {
    suspectReasons.push(`external dependency hooks detected: ${externalDependencyHits.join(', ')}`);
  }
  if (sponsorSignalHits.length > 0) {
    suspectReasons.push(`sponsor/portal branding markers: ${sponsorSignalHits.join(', ')}`);
  }

  if (drawableAssetCount === 0) {
    sludgeReasons.push('zero surviving displayable assets after Frame 1 commit');
  }
  const isLoaderOnlyStub =
    externalDependencyHits.some((h) => h === 'loadMovie' || h === 'Loader/URLLoader' || h === 'NetworkSocket') &&
    totalShapeCount <= 2 &&
    sprites.size === 0 &&
    buttons.size === 0 &&
    dynamicRulesCount === 0;
  if (isLoaderOnlyStub) {
    sludgeReasons.push('external loader stub without self-contained interactive core');
  }
  const isSponsorShellOnly =
    sponsorSignalHits.length > 0 &&
    totalFrames <= 2 &&
    sprites.size === 0 &&
    dynamicRulesCount === 0 &&
    varMapSize === 0;
  if (isSponsorShellOnly) {
    sludgeReasons.push('sponsor/preloader shell without substantive multi-state content');
  }

  const centrifugeVerdict: SwfCentrifugeVerdict =
    sludgeReasons.length > 0
      ? 'reject-low-value'
      : suspectReasons.length > 0
      ? 'suspect'
      : 'signal';

  const centrifuge: SwfCentrifugeReport = {
    verdict: centrifugeVerdict,
    signalReasons,
    suspectReasons,
    sludgeReasons,
    bucketErrors,
    binaryDataTagCount,
    binaryDataBytes,
    externalDependencyHits,
    sponsorSignalHits,
    scriptLimits,
    hasXmlMetadata,
  };

  const importDebugSummary = {
    totalTagsParsed,
    cachedDefsShapes: cachedShapeDefCount,
    skippedTagIds,
    bucketErrors,
    centrifugeVerdict,
  };

  // Update opt-in global diagnostic import summary without adding per-frame overhead
  try {
    const g: any = typeof window !== 'undefined' ? window : globalThis;
    if (typeof g.__SWF_DEBUG__ === 'undefined') g.__SWF_DEBUG__ = false;
    if (!g.__SWF_DEBUG_STATE__) {
      g.__SWF_DEBUG_STATE__ = { importSummary: importDebugSummary, activeRuntime: null };
    } else {
      g.__SWF_DEBUG_STATE__.importSummary = importDebugSummary;
    }
    if (typeof g.__getSwfDebugReport !== 'function') {
      g.__getSwfDebugReport = () => {
        const st = g.__SWF_DEBUG_STATE__;
        if (st?.activeRuntime && typeof st.activeRuntime.getDebugReport === 'function') {
          return st.activeRuntime.getDebugReport();
        }
        const imp = st?.importSummary || { totalTagsParsed: 0, cachedDefsShapes: 0, skippedTagIds: [] };
        return {
          enabled: g.__SWF_DEBUG__ === true,
          importSummary: {
            totalTagsParsed: imp.totalTagsParsed || 0,
            cachedDefsShapes: imp.cachedDefsShapes || 0,
            skippedTagIds: Array.isArray(imp.skippedTagIds) ? imp.skippedTagIds.slice() : [],
            bucketErrors: imp.bucketErrors || { config: 0, assets: 0, code: 0, display: 0 },
            centrifugeVerdict: imp.centrifugeVerdict || 'signal',
          },
          avm1Faults: { unhandledOpcodes: [], nanProperties: [] },
          frameTiming: { sampleCount: 0, avgAvm1ExecMs: 0, avgSvgRenderMs: 0, activeDynamicDomNodes: 0 },
        };
      };
    }
  } catch {
    // Ignore restricted global environments
  }

  const allActionRecsForKeyDiag = [
    ...actionBlocks,
    ...Array.from(sprites.values()).flatMap((sp) => sp.actions || []),
    ...Array.from(buttons.values()).flatMap((b) => b.actions.map((ba) => ba.actionRecord)),
    ...timelineFrames.flatMap((tf) =>
      Array.from(tf.entries.values()).flatMap((e) => (e.clipActions || []).map((ca) => ca.actionRecord))
    ),
  ];
  const abcSignalList = ctx.abcSignals || [];
  const hasRuntimeKeyboardApi =
    initActionHasKeyPolling ||
    abcSignalList.includes('KeyboardEvent') ||
    allActionRecsForKeyDiag.some((r) => Boolean(r?.usesRuntimeKeyboardApi));
  const opaqueKeyWrapper = Boolean(
    hasRuntimeKeyboardApi &&
    (gameplayStaticKeyCount === 0 ||
      initActionOpaqueKeyWrapper ||
      allActionRecsForKeyDiag.some((r) => Boolean(r?.hasOpaqueKeyWrapper)))
  );
  const packedOrObfuscatedAs3 = Boolean(
    abcSignalList.includes('PackedSWF') ||
    abcSignalList.includes('ObfuscatedABC') ||
    (isActionScript3 && binaryDataTagCount > 0 && abcSignalList.includes('loadBytes') && !ctx.unwrappedFrom)
  );
  const runtimePassthroughActive = !omitSwfVm;
  let keyDiagNote: string | undefined;
  if (packedOrObfuscatedAs3 && gameplayStaticKeyCount === 0) {
    keyDiagNote = runtimePassthroughActive
      ? 'Packed or obfuscated AS3 detected with 0 statically enumerable keys; full live VM keyboard passthrough is active.'
      : 'Packed or obfuscated AS3 detected with 0 statically enumerable keys.';
  } else if (opaqueKeyWrapper && gameplayStaticKeyCount === 0) {
    keyDiagNote = runtimePassthroughActive
      ? 'Custom/dynamic keyboard wrapper detected with 0 statically enumerable keys; full live VM keyboard passthrough is active.'
      : 'Custom/dynamic keyboard wrapper detected with 0 statically enumerable keys.';
  }
  const keyBindingDiagnostics = {
    declaredCount: allUsedKeys.size,
    hasRuntimeKeyboardApi,
    opaqueKeyWrapper: Boolean(opaqueKeyWrapper && gameplayStaticKeyCount === 0),
    packedOrObfuscatedAs3,
    runtimePassthroughActive,
    ...(keyDiagNote ? { note: keyDiagNote } : {}),
  };

  return {
    centrifuge,
    totalActionCount,
    importDebugSummary,
    keyBindingDiagnostics,
  };
}
