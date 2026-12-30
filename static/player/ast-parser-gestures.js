/**
 * static/player/ast-parser-gestures.js
 * Declarative Gesture & Keyboard Binding Parser peer for ast-parser.js.
 * Zero-dependency UMD/IIFE peer module loaded strictly before ast-parser.js.
 */
(function (global) {
  'use strict';

  function parseGesturesAndKeys(astContent, helpers) {
    const {
      extractSlot,
      extractQuoted,
      extractSexprBlocks,
      extractKeywordBlocks,
      extractChildForms,
      extractSlotValue
    } = helpers;

    // Direct Manipulation & Keyboard Gestures (100% Declarative S-Expression VM)
    // Supports :draggable, :interactive, :clickable, :holdable, :trackball, :rotatable, :key
    // Plus nested pure-AST action trees: (:seq ...), (:if "<cond>" <then> [<else>]), (:set-var ...), (:step-var ...), (:toggle-var ...), (:action ...), (:tone ...), (:speak ...)
    const parseGestureStepForm = (stepForm) => {
      if (!stepForm || typeof stepForm !== 'string') return null;
      const headM = stepForm.match(/^\(\s*:([a-zA-Z0-9_-]+)/);
      if (!headM) return null;
      const kind = headM[1].toLowerCase();
      const subForms = extractChildForms(stepForm);
      let hdr = stepForm;
      for (let si = 0; si < subForms.length; si++) hdr = hdr.replace(subForms[si], ' ');

      if (kind === 'seq' || kind === 'do') {
        const steps = subForms.map(parseGestureStepForm).filter(Boolean);
        return steps.length > 0 ? { type: kind, steps } : null;
      }
      if (kind === 'if') {
        const condM = hdr.match(/^\(\s*:if\s+(?::(?:cond|expr)\s+)?"((?:[^"\\]|\\.)*)"/i);
        const cond = condM ? condM[1].replace(/\\"/g, '"') : (extractQuoted(hdr, 'cond') || extractQuoted(hdr, 'expr'));
        const thenStep = subForms[0] ? parseGestureStepForm(subForms[0]) : null;
        const elseStep = subForms[1] ? parseGestureStepForm(subForms[1]) : null;
        if (!cond || !thenStep) return null;
        return { type: 'if', cond, then: thenStep, else: elseStep || null };
      }

      const firstArgM = hdr.match(/^\(\s*:[a-zA-Z0-9_-]+\s+"((?:[^"\\]|\\.)*)"/i);
      const firstStr = firstArgM ? firstArgM[1].replace(/\\"/g, '"') : null;
      const firstNumM = !firstStr ? hdr.match(/^\(\s*:[a-zA-Z0-9_-]+\s+(-?\d+(?:\.\d+)?)\b/) : null;
      const firstVal = firstStr !== null ? firstStr : (firstNumM ? Number(firstNumM[1]) : undefined);

      if (kind === 'set-var') {
        const varName = firstStr || extractQuoted(hdr, 'var') || extractQuoted(hdr, 'name');
        if (!varName) return null;
        return {
          type: 'set-var',
          setVar: varName,
          val: extractSlotValue(hdr, 'val'),
          fromAttr: extractQuoted(hdr, 'from-attr') || extractQuoted(hdr, 'fromAttr') || undefined,
          attr: extractQuoted(hdr, 'attr') || undefined,
          valExpr: extractQuoted(hdr, 'val-expr') || extractQuoted(hdr, 'valExpr') || undefined,
          expr: extractQuoted(hdr, 'expr') || undefined,
        };
      }
      if (kind === 'toggle-var') {
        const varName = firstStr || extractQuoted(hdr, 'var') || extractQuoted(hdr, 'name');
        return varName ? { type: 'toggle-var', toggleVar: varName } : null;
      }
      if (kind === 'step-var') {
        const varName = firstStr || extractQuoted(hdr, 'var') || extractQuoted(hdr, 'name');
        if (!varName) return null;
        const deltaStr = extractSlot.call(null, hdr, /:delta\s+([\d\.\-]+)/i);
        const minStr = extractSlot.call(null, hdr, /:min\s+([\d\.\-]+)/i);
        const maxStr = extractSlot.call(null, hdr, /:max\s+([\d\.\-]+)/i);
        return {
          type: 'step-var',
          stepVar: varName,
          delta: deltaStr !== null ? parseFloat(deltaStr) : 1,
          min: minStr !== null ? parseFloat(minStr) : undefined,
          max: maxStr !== null ? parseFloat(maxStr) : undefined,
        };
      }
      if (kind === 'clear-var') {
        const varName = firstStr || extractQuoted(hdr, 'var') || extractQuoted(hdr, 'name');
        return varName ? { type: 'clear-var', var: varName } : null;
      }
      if (kind === 'reset-var') {
        const varName = firstStr || extractQuoted(hdr, 'var') || extractQuoted(hdr, 'name');
        return varName ? { type: 'reset-var', var: varName, val: extractSlotValue(hdr, 'val') } : null;
      }
      if (kind === 'action') {
        const actionName = firstStr || extractQuoted(hdr, 'name') || extractQuoted(hdr, 'id');
        if (!actionName) return null;
        const deltaStr = extractSlot.call(null, hdr, /:delta\s+([\d\.\-]+)/i);
        const countRaw = extractSlotValue(hdr, 'count');
        const stepTimeline = extractQuoted(hdr, 'timeline') || undefined;
        const stepFrame = extractSlotValue(hdr, 'frame');
        const stepFrameLabel = extractQuoted(hdr, 'frame-label') || extractQuoted(hdr, 'frameLabel') || undefined;
        const stepPlay = extractSlotValue(hdr, 'play');
        const stepLoop = extractSlotValue(hdr, 'loop');
        const stepT = extractSlotValue(hdr, 't');
        return {
          type: 'action',
          action: actionName,
          var: extractQuoted(hdr, 'var') || undefined,
          delta: deltaStr !== null ? parseFloat(deltaStr) : undefined,
          count: typeof countRaw === 'number' ? countRaw : undefined,
          val: extractSlotValue(hdr, 'val'),
          ...(typeof stepT === 'number' ? { t: stepT } : {}),
          attr: extractQuoted(hdr, 'attr') || undefined,
          clearVar: extractQuoted(hdr, 'clear-var') || undefined,
          resetVar: extractQuoted(hdr, 'reset-var') || undefined,
          resetVal: extractSlotValue(hdr, 'reset-val'),
          route: extractQuoted(hdr, 'route') || undefined,
          preset: extractQuoted(hdr, 'preset') || undefined,
          prompt: extractQuoted(hdr, 'prompt') || undefined,
          mode: extractQuoted(hdr, 'mode') || undefined,
          enabled: extractSlotValue(hdr, 'enabled'),
          directive: extractQuoted(hdr, 'directive') || undefined,
          ...(stepTimeline ? { timeline: stepTimeline } : {}),
          ...(stepFrame !== undefined ? { frame: stepFrame } : {}),
          ...(stepFrameLabel ? { frameLabel: stepFrameLabel } : {}),
          ...(stepPlay !== undefined ? { play: stepPlay } : {}),
          ...(stepLoop !== undefined ? { loop: stepLoop } : {}),
          ...(extractSlotValue(hdr, 'bit') !== undefined ? { bit: extractSlotValue(hdr, 'bit') } : {}),
          ...(extractSlotValue(hdr, 'mask') !== undefined ? { mask: extractSlotValue(hdr, 'mask') } : {}),
          ...(extractSlotValue(hdr, 'slot') !== undefined ? { slot: extractSlotValue(hdr, 'slot') } : {}),
          ...(extractQuoted(hdr, 'slot-var') || extractQuoted(hdr, 'slotVar') ? { slotVar: extractQuoted(hdr, 'slot-var') || extractQuoted(hdr, 'slotVar') } : {}),
          ...(extractQuoted(hdr, 'slots') ? { slots: extractQuoted(hdr, 'slots') } : {}),
          ...(extractQuoted(hdr, 'slot-mask-var') || extractQuoted(hdr, 'slotMaskVar') ? { slotMaskVar: extractQuoted(hdr, 'slot-mask-var') || extractQuoted(hdr, 'slotMaskVar') } : {}),
          ...(extractQuoted(hdr, 'status-var') || extractQuoted(hdr, 'statusVar') ? { statusVar: extractQuoted(hdr, 'status-var') || extractQuoted(hdr, 'statusVar') } : {}),
          ...(extractQuoted(hdr, 'score-var') || extractQuoted(hdr, 'scoreVar') ? { scoreVar: extractQuoted(hdr, 'score-var') || extractQuoted(hdr, 'scoreVar') } : {}),
          ...(extractQuoted(hdr, 'best-var') || extractQuoted(hdr, 'bestVar') ? { bestVar: extractQuoted(hdr, 'best-var') || extractQuoted(hdr, 'bestVar') } : {}),
          ...(extractQuoted(hdr, 'vars') ? { vars: extractQuoted(hdr, 'vars') } : {}),
          ...(extractQuoted(hdr, 'namespace') ? { namespace: extractQuoted(hdr, 'namespace') } : {}),
          ...(extractSlotValue(hdr, 'global') !== undefined ? { global: extractSlotValue(hdr, 'global') } : {}),
          ...(extractSlotValue(hdr, 'autoload') !== undefined ? { autoload: extractSlotValue(hdr, 'autoload') } : {}),
          ...(extractSlotValue(hdr, 'reset-empty') !== undefined ? { resetEmpty: extractSlotValue(hdr, 'reset-empty') } : (extractSlotValue(hdr, 'resetEmpty') !== undefined ? { resetEmpty: extractSlotValue(hdr, 'resetEmpty') } : {})),
        };
      }
      if (kind === 'tone') {
        const toneVal = firstVal !== undefined ? String(firstVal) : (extractSlotValue(hdr, 'val') !== undefined ? String(extractSlotValue(hdr, 'val')) : null);
        const toneExpr = extractQuoted(hdr, 'expr') || extractQuoted(hdr, 'tone-expr') || undefined;
        return (toneVal || toneExpr) ? { type: 'tone', tone: toneVal, toneExpr } : null;
      }
      if (kind === 'speak') {
        const text = firstStr || extractQuoted(hdr, 'text') || extractQuoted(hdr, 'val');
        const speakExpr = extractQuoted(hdr, 'expr') || undefined;
        const speakRateVar = extractQuoted(hdr, 'rate-var') || extractQuoted(hdr, 'speak-rate-var') || undefined;
        const speakRateRaw = extractSlotValue(hdr, 'rate');
        const speakLang = extractQuoted(hdr, 'lang') || extractQuoted(hdr, 'speak-lang') || undefined;
        const speakLangVar = extractQuoted(hdr, 'lang-var') || extractQuoted(hdr, 'speak-lang-var') || undefined;
        const speakPitchRaw = extractSlotValue(hdr, 'pitch');
        return (text || speakExpr) ? { type: 'speak', speak: text, speakExpr, speakLang, speakLangVar, speakRate: typeof speakRateRaw === 'number' ? speakRateRaw : undefined, speakRateVar, speakPitch: typeof speakPitchRaw === 'number' ? speakPitchRaw : undefined } : null;
      }
      if (kind === 'speak-var') {
        const varName = firstStr || extractQuoted(hdr, 'var') || extractQuoted(hdr, 'name');
        const fallbackVar = extractQuoted(hdr, 'fallback-var') || extractQuoted(hdr, 'fallback') || undefined;
        const speakLang = extractQuoted(hdr, 'lang') || extractQuoted(hdr, 'speak-lang') || undefined;
        const speakLangVar = extractQuoted(hdr, 'lang-var') || extractQuoted(hdr, 'speak-lang-var') || undefined;
        const speakRateRaw = extractSlotValue(hdr, 'rate');
        return varName ? { type: 'speak-var', speakVar: varName, fallbackVar, speakLang, speakLangVar, speakRate: typeof speakRateRaw === 'number' ? speakRateRaw : undefined } : null;
      }
      if (kind === 'speak-attr') {
        const attrName = firstStr || extractQuoted(hdr, 'attr') || extractQuoted(hdr, 'name');
        return attrName ? { type: 'speak-attr', speakAttr: attrName } : null;
      }
      return null;
    };

    const gestures = [];
    const gestureBlocks = extractKeywordBlocks(astContent, ':gestures');
    const gestureEntries = [];
    if (gestureBlocks.length > 0) {
      gestureBlocks.forEach(gBlock => {
        extractChildForms(gBlock).forEach(entry => gestureEntries.push(entry));
      });
    }
    const topLevelOnClick = extractSexprBlocks(astContent, ':on-click');
    const topLevelOnKey = extractSexprBlocks(astContent, ':on-key');
    const topLevelHoverable = extractSexprBlocks(astContent, ':hoverable');
    const topLevelAimable = extractSexprBlocks(astContent, ':aimable');
    const topLevelDropZone = extractSexprBlocks(astContent, ':drop-zone');
    const topLevelSequence = extractSexprBlocks(astContent, ':sequence');
    const topLevelChord = extractSexprBlocks(astContent, ':chord');
    const seenGestureTexts = new Set(gestureEntries);
    topLevelOnClick.concat(topLevelOnKey, topLevelHoverable, topLevelAimable, topLevelDropZone, topLevelSequence, topLevelChord).forEach(entry => {
      if (!seenGestureTexts.has(entry)) {
        seenGestureTexts.add(entry);
        gestureEntries.push(entry);
      }
    });
    if (gestureEntries.length > 0) {
      gestureEntries.forEach(gText => {
        if (gText.startsWith('(:interactive (') || gText.startsWith('(:interactive\n')) return;
        const isDraggable = /^\(\s*:draggable\b/i.test(gText);
        const isRotatable = /^\(\s*:rotatable\b/i.test(gText);
        const isAimable = /^\(\s*:aimable\b/i.test(gText);
        const isDropZone = /^\(\s*:drop-zone\b/i.test(gText);
        const isTrackball = /^\(\s*:trackball\b/i.test(gText);
        const isClickable = /^\(\s*:(?:clickable|on-click)\b/i.test(gText);
        const isHoldable = /^\(\s*:holdable\b/i.test(gText);
        const isHoverable = /^\(\s*:(?:hoverable|on-hover)\b/i.test(gText);
        const isContextMenu = /^\(\s*:(?:contextmenu|on-context)\b/i.test(gText);
        const isKey = /^\(\s*:(?:key|on-key)\b/i.test(gText);
        const isSequence = /^\(\s*:sequence\b/i.test(gText);
        const isChord = /^\(\s*:chord\b/i.test(gText);
        const isInteractive = /^\(\s*:interactive\b/i.test(gText);
        if (!isDraggable && !isRotatable && !isAimable && !isDropZone && !isTrackball && !isClickable && !isHoldable && !isHoverable && !isContextMenu && !isKey && !isSequence && !isChord && !isInteractive) return;

        // Extract (:keys ("KeyA" "KeyB")) list before stripping child forms
        let chordKeys = null;
        if (isChord) {
          const keysListM = gText.match(/:keys\s+\(([^)]+)\)/i);
          if (keysListM) {
            const parsedKeys = [];
            const kRe = /"([^"]+)"|([^\s\)]+)/g;
            let km;
            while ((km = kRe.exec(keysListM[1])) !== null) {
              parsedKeys.push(km[1] !== undefined ? km[1] : km[2]);
            }
            if (parsedKeys.length > 0) chordKeys = parsedKeys;
          }
        }

        // Extract nested step forms (:step for :sequence, plus :do/:seq/:if/:set-var/... action trees)
        const nestedStepForms = extractChildForms(gText);
        const seqSteps = [];
        const steps = [];
        for (let si = 0; si < nestedStepForms.length; si++) {
          const nf = nestedStepForms[si];
          if (/^\(\s*:step\b/i.test(nf)) {
            const stBody = nf.replace(/^\(\s*:step\b/i, '(');
            const stTarget = extractSlot.call(null, stBody, /:target\s+"([^"]+)"/i) || extractSlot.call(null, stBody, /:target\s+([^\s\)]+)/i);
            const stCode = extractSlot.call(null, stBody, /:code\s+"([^"]+)"/i) || extractSlot.call(null, stBody, /:code\s+([^\s\)]+)/i);
            const stKey = extractSlot.call(null, stBody, /:key\s+"([^"]+)"/i) || extractSlot.call(null, stBody, /:key\s+([^\s\)]+)/i);
            const stFromAttr = extractQuoted(stBody, 'from-attr') || extractQuoted(stBody, 'fromAttr') || undefined;
            const stStoreVar = extractQuoted(stBody, 'store-var') || extractQuoted(stBody, 'storeVar') || undefined;
            const stVal = extractSlotValue(stBody, 'val');
            const stToneRaw = extractSlotValue(stBody, 'tone');
            const stTone = stToneRaw !== undefined && stToneRaw !== null ? String(stToneRaw) : undefined;
            const stWhen = extractQuoted(stBody, 'when') || undefined;
            const stLabel = extractQuoted(stBody, 'label') || undefined;
            if (stTarget || stCode || stKey) {
              seqSteps.push({
                ...(stTarget ? { target: stTarget } : {}),
                ...(stCode ? { code: stCode } : {}),
                ...(stKey ? { key: stKey } : {}),
                ...(stFromAttr ? { fromAttr: stFromAttr } : {}),
                ...(stStoreVar ? { storeVar: stStoreVar } : {}),
                ...(stVal !== undefined ? { val: stVal } : {}),
                ...(stTone ? { tone: stTone } : {}),
                ...(stWhen ? { when: stWhen } : {}),
                ...(stLabel ? { label: stLabel } : {}),
              });
            }
          } else {
            const parsed = parseGestureStepForm(nf);
            if (parsed) steps.push(parsed);
          }
        }
        let headerText = gText;
        for (let si = 0; si < nestedStepForms.length; si++) {
          headerText = headerText.replace(nestedStepForms[si], ' ');
        }

        const bodyText = headerText.replace(/^\(\s*:[a-zA-Z0-9_-]+/, '(');
        const target = extractSlot.call(null, bodyText, /:target\s+"([^"]+)"/i) || extractSlot.call(null, bodyText, /:target\s+([^\s\)]+)/i);
        const code = extractSlot.call(null, bodyText, /:code\s+"([^"]+)"/i) || extractSlot.call(null, bodyText, /:code\s+([^\s\)]+)/i);
        const key = extractSlot.call(null, bodyText, /:key\s+"([^"]+)"/i) || extractSlot.call(null, bodyText, /:key\s+([^\s\)]+)/i);
        const axis = extractSlot.call(null, bodyText, /:axis\s+"([^"]+)"/i) || (isTrackball ? 'trackball' : 'xy');
        const action = extractSlot.call(null, bodyText, /:action\s+"([^"]+)"/i);
        const fnName = extractQuoted(bodyText, 'fn') || extractQuoted(bodyText, 'func') || undefined;
        const callArg = extractSlotValue(bodyText, 'arg');

        const minStr = extractSlot.call(null, bodyText, /:min\s+([\d\.\-]+)/i);
        const maxStr = extractSlot.call(null, bodyText, /:max\s+([\d\.\-]+)/i);
        const useDragDefaults = isDraggable || isRotatable || isInteractive;
        const min = minStr !== null ? parseFloat(minStr) : (useDragDefaults ? 0 : undefined);
        const max = maxStr !== null ? parseFloat(maxStr) : (useDragDefaults ? 800 : undefined);

        const minXStr = extractSlot.call(null, bodyText, /:min-?x\s+([\d\.\-]+)/i);
        const maxXStr = extractSlot.call(null, bodyText, /:max-?x\s+([\d\.\-]+)/i);
        const minYStr = extractSlot.call(null, bodyText, /:min-?y\s+([\d\.\-]+)/i);
        const maxYStr = extractSlot.call(null, bodyText, /:max-?y\s+([\d\.\-]+)/i);
        const minX = minXStr !== null ? parseFloat(minXStr) : min;
        const maxX = maxXStr !== null ? parseFloat(maxXStr) : max;
        const minY = minYStr !== null ? parseFloat(minYStr) : min;
        const maxY = maxYStr !== null ? parseFloat(maxYStr) : max;

        const cxStr = extractSlot.call(null, bodyText, /:cx\s+([\d\.\-]+)/i);
        const cyStr = extractSlot.call(null, bodyText, /:cy\s+([\d\.\-]+)/i);
        const cx = cxStr !== null ? parseFloat(cxStr) : undefined;
        const cy = cyStr !== null ? parseFloat(cyStr) : undefined;

        const varName = extractQuoted(bodyText, 'var') || extractQuoted(bodyText, 'bind-var');
        const varX = extractQuoted(bodyText, 'var-x') || extractQuoted(bodyText, 'varX');
        const varY = extractQuoted(bodyText, 'var-y') || extractQuoted(bodyText, 'varY');
        const yawVar = extractSlot.call(null, bodyText, /:yaw-?var\s+"([^"]+)"/i) || null;
        const pitchVar = extractSlot.call(null, bodyText, /:pitch-?var\s+"([^"]+)"/i) || null;
        const pitchMin = parseFloat(extractSlot.call(null, bodyText, /:pitch-?min\s+([\d\.\-]+)/i) || '-65');
        const pitchMax = parseFloat(extractSlot.call(null, bodyText, /:pitch-?max\s+([\d\.\-]+)/i) || '65');

        const toggleVar = extractSlot.call(null, bodyText, /:toggle-var\s+"([^"]+)"/i)
          || extractSlot.call(null, bodyText, /:toggle-var\s+([^\s\)]+)/i)
          || extractSlot.call(null, bodyText, /:toggle\s+"([^"]+)"/i)
          || extractSlot.call(null, bodyText, /:toggle\s+([^\s\)]+)/i);
        const setVar = extractSlot.call(null, bodyText, /:set-var\s+"([^"]+)"/i)
          || extractSlot.call(null, bodyText, /:set-var\s+([^\s\)]+)/i)
          || extractSlot.call(null, bodyText, /:set\s+"([^"]+)"/i)
          || extractSlot.call(null, bodyText, /:set\s+([^\s\)]+)/i);
        const rawStepAttr = extractSlotValue(bodyText, 'step');
        const stepVar = extractQuoted(bodyText, 'step-var')
          || (typeof rawStepAttr === 'string' ? rawStepAttr : null);
        const step = typeof rawStepAttr === 'number' ? rawStepAttr : undefined;
        const holdVar = extractSlot.call(null, bodyText, /:hold-var\s+"([^"]+)"/i)
          || extractSlot.call(null, bodyText, /:hold-var\s+([^\s\)]+)/i);

        const expr = extractQuoted(bodyText, 'expr');
        const condExpr = extractQuoted(bodyText, 'if');
        const valExpr = extractQuoted(bodyText, 'val-expr') || extractQuoted(bodyText, 'valExpr');
        const toneRaw = extractSlotValue(bodyText, 'tone');
        const tone = toneRaw !== undefined && toneRaw !== null ? String(toneRaw) : null;
        const toneExpr = extractQuoted(bodyText, 'tone-expr') || extractQuoted(bodyText, 'toneExpr');
        const noteVar = extractQuoted(bodyText, 'note-var') || extractQuoted(bodyText, 'noteVar');
        const speak = extractQuoted(bodyText, 'speak');
        const speakExpr = extractQuoted(bodyText, 'speak-expr') || extractQuoted(bodyText, 'speakExpr');
        const speakAttr = extractQuoted(bodyText, 'speak-attr') || extractQuoted(bodyText, 'speakAttr');
        const speakVar = extractQuoted(bodyText, 'speak-var') || extractQuoted(bodyText, 'speakVar');
        const fallbackVar = extractQuoted(bodyText, 'fallback-var') || extractQuoted(bodyText, 'fallbackVar');
        const fromAttr = extractQuoted(bodyText, 'from-attr') || extractQuoted(bodyText, 'fromAttr');
        const clearVar = extractQuoted(bodyText, 'clear-var') || extractQuoted(bodyText, 'clearVar');
        const resetVar = extractQuoted(bodyText, 'reset-var') || extractQuoted(bodyText, 'resetVar');
        const resetVal = extractSlotValue(bodyText, 'reset-val');
        const countRaw = extractSlotValue(bodyText, 'count');
        const count = typeof countRaw === 'number' ? countRaw : undefined;
        const speakLang = extractQuoted(bodyText, 'speak-lang') || extractQuoted(bodyText, 'speakLang') || undefined;
        const speakLangVar = extractQuoted(bodyText, 'speak-lang-var') || extractQuoted(bodyText, 'speakLangVar') || undefined;
        const speakRateRaw = extractSlotValue(bodyText, 'speak-rate');
        const speakRateAlt = speakRateRaw === undefined ? extractSlotValue(bodyText, 'speakRate') : speakRateRaw;
        const speakRate = typeof speakRateAlt === 'number' ? speakRateAlt : undefined;
        const speakRateVar = extractQuoted(bodyText, 'speak-rate-var') || extractQuoted(bodyText, 'speakRateVar');
        const speakPitchRaw = extractSlotValue(bodyText, 'speak-pitch');
        const speakPitchAlt = speakPitchRaw === undefined ? extractSlotValue(bodyText, 'speakPitch') : speakPitchRaw;
        const speakPitch = typeof speakPitchAlt === 'number' ? speakPitchAlt : undefined;

        const val = extractSlotValue(bodyText, 'val');
        const releaseVal = extractSlotValue(bodyText, 'release-val');
        const onValRaw = extractSlotValue(bodyText, 'on-val');
        const onVal = onValRaw !== undefined ? onValRaw : extractSlotValue(bodyText, 'onVal');
        const offValRaw = extractSlotValue(bodyText, 'off-val');
        const offVal = offValRaw !== undefined ? offValRaw : extractSlotValue(bodyText, 'offVal');
        const hoverVar = extractQuoted(bodyText, 'hover-var') || extractQuoted(bodyText, 'hoverVar');
        const pressVar = extractQuoted(bodyText, 'press-var') || extractQuoted(bodyText, 'pressVar');
        const leaveVal = extractSlotValue(bodyText, 'leave-val');
        const hoverToneRaw = extractSlotValue(bodyText, 'hover-tone');
        const hoverTone = hoverToneRaw !== undefined && hoverToneRaw !== null ? String(hoverToneRaw) : null;
        const holdRaw = extractSlotValue(bodyText, 'hold');
        const holdDelayRaw = extractSlotValue(bodyText, 'hold-delay-ms');
        const holdDelayAlt = holdDelayRaw === undefined ? extractSlotValue(bodyText, 'holdDelayMs') : holdDelayRaw;
        const holdDelayMs = typeof holdDelayAlt === 'number' && Number.isFinite(holdDelayAlt) && holdDelayAlt >= 0 ? holdDelayAlt : undefined;
        const repeatRaw = extractSlotValue(bodyText, 'repeat-ms');
        const repeatAlt = repeatRaw === undefined ? extractSlotValue(bodyText, 'repeatMs') : repeatRaw;
        const repeatMs = typeof repeatAlt === 'number' && Number.isFinite(repeatAlt) && repeatAlt > 0 ? repeatAlt : undefined;
        const hold = (isHoldable || holdRaw === true || Boolean(holdVar) || repeatMs !== undefined)
          ? true
          : (holdRaw === false ? false : undefined);
        const invert = extractSlotValue(bodyText, 'invert') === true;
        const relative = extractSlotValue(bodyText, 'relative') === true;
        const seek = extractSlotValue(bodyText, 'seek') === true;
        const deltaStr = extractSlot.call(null, bodyText, /:delta\s+([\d\.\-]+)/i);
        const delta = deltaStr !== null ? parseFloat(deltaStr) : 1;
        const rateStr = extractSlot.call(null, bodyText, /:(?:hold-)?rate\s+([\d\.\-]+)/i);
        const rate = rateStr !== null ? parseFloat(rateStr) : undefined;
        const attr = extractSlot.call(null, bodyText, /:attr\s+"([^"]+)"/i);
        const flashKeyRaw = extractSlotValue(bodyText, 'flash-key');
        const keyCodeRaw = flashKeyRaw !== undefined ? flashKeyRaw : extractSlotValue(bodyText, 'key-code');
        const flashKey = typeof keyCodeRaw === 'number' ? keyCodeRaw : undefined;
        const labelStr = extractQuoted(bodyText, 'label');
        const snapRadiusStr = extractSlot.call(null, bodyText, /:snap-?radius\s+([\d\.\-]+)/i);
        const snapRadius = snapRadiusStr !== null ? parseFloat(snapRadiusStr) : undefined;
        const activeVar = extractQuoted(bodyText, 'active-var') || extractQuoted(bodyText, 'activeVar');
        const hitTarget = extractQuoted(bodyText, 'hit-target') || extractQuoted(bodyText, 'hitTarget');
        const stateButton = extractSlotValue(bodyText, 'state-button') === true || extractSlotValue(bodyText, 'stateButton') === true;
        const bubble = extractSlotValue(bodyText, 'bubble') === true;
        const angleOffsetStr = extractSlot.call(null, bodyText, /:angle-?offset\s+([\d\.\-]+)/i);
        const angleOffset = angleOffsetStr !== null ? parseFloat(angleOffsetStr) : undefined;

        // Declarative :aimable & :drop-zone slots
        const angleVar = extractQuoted(bodyText, 'angle-var') || extractQuoted(bodyText, 'angleVar');
        const distVar = extractQuoted(bodyText, 'dist-var') || extractQuoted(bodyText, 'distVar');
        const targetMinStr = extractSlot.call(null, bodyText, /:target-?min\s+([\d\.\-]+)/i);
        const targetMin = targetMinStr !== null ? parseFloat(targetMinStr) : undefined;
        const targetMaxStr = extractSlot.call(null, bodyText, /:target-?max\s+([\d\.\-]+)/i);
        const targetMax = targetMaxStr !== null ? parseFloat(targetMaxStr) : undefined;
        const inZoneVar = extractQuoted(bodyText, 'in-zone-var') || extractQuoted(bodyText, 'inZoneVar');
        const sweepVar = extractQuoted(bodyText, 'sweep-var') || extractQuoted(bodyText, 'sweepVar');
        const sweepRateStr = extractSlot.call(null, bodyText, /:sweep-?rate\s+([\d\.\-]+)/i);
        const sweepRate = sweepRateStr !== null ? parseFloat(sweepRateStr) : undefined;
        const stageAim = extractSlotValue(bodyText, 'stage-aim') === true || extractSlotValue(bodyText, 'stageAim') === true;
        const trackHover = extractSlotValue(bodyText, 'track-hover') === true || extractSlotValue(bodyText, 'trackHover') === true;
        const noTransform = extractSlotValue(bodyText, 'no-transform') === true || extractSlotValue(bodyText, 'noTransform') === true;
        const dropZone = extractQuoted(bodyText, 'drop-zone') || extractQuoted(bodyText, 'dropZone');
        const zones = extractQuoted(bodyText, 'zones');
        const snapRaw = extractSlotValue(bodyText, 'snap');
        const snap = typeof snapRaw === 'boolean' ? snapRaw : undefined;
        const bringToFrontRaw = extractSlotValue(bodyText, 'bring-to-front');
        const bringToFrontAlt = bringToFrontRaw === undefined ? extractSlotValue(bodyText, 'bringToFront') : bringToFrontRaw;
        const bringToFront = typeof bringToFrontAlt === 'boolean' ? bringToFrontAlt : undefined;
        const lockOnDropRaw = extractSlotValue(bodyText, 'lock-on-drop');
        const lockOnDropAlt = lockOnDropRaw === undefined ? extractSlotValue(bodyText, 'lockOnDrop') : lockOnDropRaw;
        const lockOnDrop = typeof lockOnDropAlt === 'boolean' ? lockOnDropAlt : undefined;
        const matchAttr = extractQuoted(bodyText, 'match-attr') || extractQuoted(bodyText, 'matchAttr');
        const countVar = extractQuoted(bodyText, 'count-var') || extractQuoted(bodyText, 'countVar');
        const piecesSel = extractQuoted(bodyText, 'pieces');
        const resetTargetSel = extractQuoted(bodyText, 'reset-target') || extractQuoted(bodyText, 'resetTarget');
        const returnOnMissRaw = extractSlotValue(bodyText, 'return-on-miss');
        const returnOnMissAlt = returnOnMissRaw === undefined ? extractSlotValue(bodyText, 'returnOnMiss') : returnOnMissRaw;
        const returnOnMiss = typeof returnOnMissAlt === 'boolean' ? returnOnMissAlt : undefined;
        const hoverZoneVar = extractQuoted(bodyText, 'hover-zone-var') || extractQuoted(bodyText, 'hoverZoneVar');
        const dropVar = extractQuoted(bodyText, 'drop-var') || extractQuoted(bodyText, 'dropVar');
        const dropValRaw = extractSlotValue(bodyText, 'drop-val');
        const dropVal = dropValRaw !== undefined ? dropValRaw : extractSlotValue(bodyText, 'dropVal');
        const zoneAttr = extractQuoted(bodyText, 'zone-attr') || extractQuoted(bodyText, 'zoneAttr');
        const missVar = extractQuoted(bodyText, 'miss-var') || extractQuoted(bodyText, 'missVar');
        const missDeltaStr = extractSlot.call(null, bodyText, /:miss-?delta\s+([\d\.\-]+)/i);
        const missDelta = missDeltaStr !== null ? parseFloat(missDeltaStr) : undefined;
        const dropToneRaw = extractSlotValue(bodyText, 'drop-tone');
        const dropToneAlt = dropToneRaw === undefined ? extractSlotValue(bodyText, 'dropTone') : dropToneRaw;
        const dropTone = dropToneAlt !== undefined && dropToneAlt !== null ? String(dropToneAlt) : null;
        const missToneRaw = extractSlotValue(bodyText, 'miss-tone');
        const missToneAlt = missToneRaw === undefined ? extractSlotValue(bodyText, 'missTone') : missToneRaw;
        const missTone = missToneAlt !== undefined && missToneAlt !== null ? String(missToneAlt) : null;

        // Declarative Arcade & Timeline Runtime action slots (:action "spawn" | "despawn" | "grid-*" | "clip-*" | "timeline-*")
        const poolId = extractQuoted(bodyText, 'pool');
        const gridId = extractQuoted(bodyText, 'grid');
        const clipId = extractQuoted(bodyText, 'clip');
        const timelineId = extractQuoted(bodyText, 'timeline');
        const frameLabel = extractQuoted(bodyText, 'frame-label') || extractQuoted(bodyText, 'frameLabel');
        const actPlay = extractSlotValue(bodyText, 'play');
        const actLoop = extractSlotValue(bodyText, 'loop');
        const actCol = extractSlotValue(bodyText, 'col');
        const actRow = extractSlotValue(bodyText, 'row');
        const actFrame = extractSlotValue(bodyText, 'frame');
        const actX = extractSlotValue(bodyText, 'x');
        const actY = extractSlotValue(bodyText, 'y');
        const actVx = extractSlotValue(bodyText, 'vx');
        const actVy = extractSlotValue(bodyText, 'vy');
        const actTtl = extractSlotValue(bodyText, 'ttl');
        const actHp = extractSlotValue(bodyText, 'hp');
        const actRadius = extractSlotValue(bodyText, 'radius');
        const actRot = extractSlotValue(bodyText, 'rot');
        const actScale = extractSlotValue(bodyText, 'scale');
        const actT = extractSlotValue(bodyText, 't');

        // Declarative Bitmask & Multi-Slot Persistence action slots (:bit, :mask, :slot, :slot-var, :slots, :slot-mask-var, :status-var, :vars, :score-var, :best-var, :namespace, :global, :autoload, :reset-empty)
        const bitRaw = extractSlotValue(bodyText, 'bit');
        const maskRaw = extractSlotValue(bodyText, 'mask');
        const slotVal = extractSlotValue(bodyText, 'slot');
        const slotVar = extractQuoted(bodyText, 'slot-var') || extractQuoted(bodyText, 'slotVar') || undefined;
        const slotsList = extractQuoted(bodyText, 'slots') || undefined;
        const slotMaskVar = extractQuoted(bodyText, 'slot-mask-var') || extractQuoted(bodyText, 'slotMaskVar') || undefined;
        const statusVar = extractQuoted(bodyText, 'status-var') || extractQuoted(bodyText, 'statusVar') || undefined;
        const scoreVar = extractQuoted(bodyText, 'score-var') || extractQuoted(bodyText, 'scoreVar') || undefined;
        const bestVar = extractQuoted(bodyText, 'best-var') || extractQuoted(bodyText, 'bestVar') || undefined;
        const storeVars = extractQuoted(bodyText, 'vars') || undefined;
        const storeNamespace = extractQuoted(bodyText, 'namespace') || undefined;
        const storeGlobal = extractSlotValue(bodyText, 'global');
        const storeAutoload = extractSlotValue(bodyText, 'autoload');
        const storeResetEmptyRaw = extractSlotValue(bodyText, 'reset-empty');
        const storeResetEmpty = storeResetEmptyRaw !== undefined ? storeResetEmptyRaw : extractSlotValue(bodyText, 'resetEmpty');

        // Compound Gesture AST slots (:when, :sequence, :chord)
        const gestureId = extractQuoted(bodyText, 'id') || undefined;
        const whenExpr = extractQuoted(bodyText, 'when') || undefined;
        const fromTarget = extractQuoted(bodyText, 'from-target') || extractQuoted(bodyText, 'fromTarget') || undefined;
        const toTarget = extractQuoted(bodyText, 'to-target') || extractQuoted(bodyText, 'toTarget') || undefined;
        const fromVar = extractQuoted(bodyText, 'from-var') || extractQuoted(bodyText, 'fromVar') || undefined;
        const toVar = extractQuoted(bodyText, 'to-var') || extractQuoted(bodyText, 'toVar') || undefined;
        const progressVar = extractQuoted(bodyText, 'progress-var') || extractQuoted(bodyText, 'progressVar') || undefined;
        const timeoutMsRaw = extractSlotValue(bodyText, 'timeout-ms');
        const timeoutMsAlt = timeoutMsRaw === undefined ? extractSlotValue(bodyText, 'timeoutMs') : timeoutMsRaw;
        const timeoutMs = typeof timeoutMsAlt === 'number' && Number.isFinite(timeoutMsAlt) ? timeoutMsAlt : undefined;
        const cancelOnMissRaw = extractSlotValue(bodyText, 'cancel-on-miss');
        const cancelOnMissAlt = cancelOnMissRaw === undefined ? extractSlotValue(bodyText, 'cancelOnMiss') : cancelOnMissRaw;
        const cancelOnMiss = typeof cancelOnMissAlt === 'boolean' ? cancelOnMissAlt : undefined;
        const allowSameRaw = extractSlotValue(bodyText, 'allow-same');
        const allowSameAlt = allowSameRaw === undefined ? extractSlotValue(bodyText, 'allowSame') : allowSameRaw;
        const allowSame = typeof allowSameAlt === 'boolean' ? allowSameAlt : undefined;
        const chordMod = extractQuoted(bodyText, 'mod') || undefined;
        const holdTarget = extractQuoted(bodyText, 'hold-target') || extractQuoted(bodyText, 'holdTarget') || undefined;
        const armedVar = extractQuoted(bodyText, 'armed-var') || extractQuoted(bodyText, 'armedVar') || undefined;
        const chordAssistRaw = extractSlotValue(bodyText, 'chord-assist-ms');
        const chordAssistAlt = chordAssistRaw === undefined ? extractSlotValue(bodyText, 'chordAssistMs') : chordAssistRaw;
        const chordAssistMs = typeof chordAssistAlt === 'number' && Number.isFinite(chordAssistAlt) ? chordAssistAlt : undefined;
        const latchRaw = extractSlotValue(bodyText, 'latch');
        const latch = typeof latchRaw === 'boolean' ? latchRaw : undefined;

        const isValidSequence = isSequence && (seqSteps.length > 0 || (fromTarget && toTarget));
        const isValidChord = isChord && Boolean(target || holdTarget || code || key || (chordKeys && chordKeys.length > 0));
        if ((isKey && (code || key)) || target || isValidSequence || isValidChord) {
          let gestureType = 'draggable';
          if (isSequence) gestureType = 'sequence';
          else if (isChord) gestureType = 'chord';
          else if (isKey) gestureType = 'key';
          else if (isAimable) gestureType = 'aimable';
          else if (isDropZone) gestureType = 'drop-zone';
          else if (isHoverable) gestureType = 'hoverable';
          else if (isContextMenu) gestureType = 'contextmenu';
          else if (isHoldable) gestureType = 'holdable';
          else if (isClickable) gestureType = 'clickable';
          else if (isTrackball) gestureType = 'trackball';
          else if (isRotatable) gestureType = 'rotatable';
          else if (!isDraggable) gestureType = 'interactive';

          const gObj = {
            type: gestureType,
            ...(gestureId ? { id: gestureId } : {}),
            ...(whenExpr ? { when: whenExpr } : {}),
            target,
            code,
            key,
            axis,
            action,
            ...(fnName ? { fn: fnName } : {}),
            ...(callArg !== undefined ? { arg: callArg } : {}),
            min,
            max,
            minX,
            maxX,
            minY,
            maxY,
            cx,
            cy,
            var: varName,
            varX,
            varY,
            yawVar,
            pitchVar,
            pitchMin,
            pitchMax,
            toggleVar,
            setVar,
            stepVar,
            step,
            holdVar,
            hoverVar,
            pressVar,
            leaveVal,
            hoverTone,
            expr,
            ifExpr: condExpr,
            valExpr,
            tone,
            toneExpr,
            ...(noteVar ? { noteVar } : {}),
            speak,
            speakExpr,
            speakAttr,
            speakVar,
            fallbackVar,
            fromAttr,
            clearVar,
            resetVar,
            resetVal,
            count,
            speakLang,
            speakLangVar,
            speakRate,
            speakRateVar,
            speakPitch,
            val,
            releaseVal,
            ...(onVal !== undefined ? { onVal } : {}),
            ...(offVal !== undefined ? { offVal } : {}),
            hold,
            ...(holdDelayMs !== undefined ? { holdDelayMs } : {}),
            ...(repeatMs !== undefined ? { repeatMs } : {}),
            invert,
            relative,
            seek,
            delta,
            rate,
            attr,
            ...(flashKey !== undefined ? { flashKey, keyCode: flashKey } : {}),
            ...(labelStr ? { label: labelStr } : {}),
            ...(snapRadius !== undefined ? { snapRadius } : {}),
            ...(activeVar ? { activeVar } : {}),
            ...(hitTarget ? { hitTarget } : {}),
            ...(stateButton ? { stateButton: true } : {}),
            ...(bubble ? { bubble: true } : {}),
            ...(angleOffset !== undefined ? { angleOffset } : {}),
            ...(angleVar ? { angleVar } : {}),
            ...(distVar ? { distVar } : {}),
            ...(targetMin !== undefined ? { targetMin } : {}),
            ...(targetMax !== undefined ? { targetMax } : {}),
            ...(inZoneVar ? { inZoneVar } : {}),
            ...(sweepVar ? { sweepVar } : {}),
            ...(sweepRate !== undefined ? { sweepRate } : {}),
            ...(stageAim ? { stageAim: true } : {}),
            ...(trackHover ? { trackHover: true } : {}),
            ...(noTransform ? { noTransform: true } : {}),
            ...(dropZone ? { dropZone } : {}),
            ...(zones ? { zones } : {}),
            ...(snap !== undefined ? { snap } : {}),
            ...(bringToFront !== undefined ? { bringToFront } : {}),
            ...(lockOnDrop !== undefined ? { lockOnDrop } : {}),
            ...(matchAttr ? { matchAttr } : {}),
            ...(countVar ? { countVar } : {}),
            ...(piecesSel ? { pieces: piecesSel } : {}),
            ...(resetTargetSel ? { resetTarget: resetTargetSel } : {}),
            ...(returnOnMiss !== undefined ? { returnOnMiss } : {}),
            ...(hoverZoneVar ? { hoverZoneVar } : {}),
            ...(dropVar ? { dropVar } : {}),
            ...(dropVal !== undefined ? { dropVal } : {}),
            ...(zoneAttr ? { zoneAttr } : {}),
            ...(missVar ? { missVar } : {}),
            ...(missDelta !== undefined ? { missDelta } : {}),
            ...(dropTone ? { dropTone } : {}),
            ...(missTone ? { missTone } : {}),
            ...(poolId ? { pool: poolId } : {}),
            ...(gridId ? { grid: gridId } : {}),
            ...(clipId ? { clip: clipId } : {}),
            ...(timelineId ? { timeline: timelineId } : {}),
            ...(gText.includes(':palette') ? { palette: extractQuoted(gText, 'palette') || undefined } : {}),
            ...(gText.includes(':coroutine') ? { coroutine: extractQuoted(gText, 'coroutine') || undefined } : {}),
            ...(frameLabel ? { frameLabel } : {}),
            ...(actPlay !== undefined ? { play: actPlay } : {}),
            ...(actLoop !== undefined ? { loop: actLoop } : {}),
            ...(actCol !== undefined ? { col: actCol } : {}),
            ...(actRow !== undefined ? { row: actRow } : {}),
            ...(actFrame !== undefined ? { frame: actFrame } : {}),
            ...(actX !== undefined ? { x: actX } : {}),
            ...(actY !== undefined ? { y: actY } : {}),
            ...(actVx !== undefined ? { vx: actVx } : {}),
            ...(actVy !== undefined ? { vy: actVy } : {}),
            ...(actTtl !== undefined ? { ttl: actTtl } : {}),
            ...(actHp !== undefined ? { hp: actHp } : {}),
            ...(actRadius !== undefined ? { radius: actRadius } : {}),
            ...(actRot !== undefined ? { rot: actRot } : {}),
            ...(actScale !== undefined ? { scale: actScale } : {}),
            ...(typeof actT === 'number' ? { t: actT } : {}),
            ...(bitRaw !== undefined ? { bit: bitRaw } : {}),
            ...(maskRaw !== undefined ? { mask: maskRaw } : {}),
            ...(slotVal !== undefined ? { slot: slotVal } : {}),
            ...(slotVar ? { slotVar } : {}),
            ...(slotsList ? { slots: slotsList } : {}),
            ...(slotMaskVar ? { slotMaskVar } : {}),
            ...(statusVar ? { statusVar } : {}),
            ...(scoreVar ? { scoreVar } : {}),
            ...(bestVar ? { bestVar } : {}),
            ...(storeVars ? { vars: storeVars } : {}),
            ...(storeNamespace ? { namespace: storeNamespace } : {}),
            ...(storeGlobal !== undefined ? { global: storeGlobal } : {}),
            ...(storeAutoload !== undefined ? { autoload: storeAutoload } : {}),
            ...(storeResetEmpty !== undefined ? { resetEmpty: storeResetEmpty } : {}),
            ...(fromTarget ? { fromTarget } : {}),
            ...(toTarget ? { toTarget } : {}),
            ...(fromVar ? { fromVar } : {}),
            ...(toVar ? { toVar } : {}),
            ...(progressVar ? { progressVar } : {}),
            ...(timeoutMs !== undefined ? { timeoutMs } : {}),
            ...(cancelOnMiss !== undefined ? { cancelOnMiss } : {}),
            ...(allowSame !== undefined ? { allowSame } : {}),
            ...(chordMod ? { mod: chordMod } : {}),
            ...(holdTarget ? { holdTarget } : {}),
            ...(armedVar ? { armedVar } : {}),
            ...(chordAssistMs !== undefined ? { chordAssistMs } : {}),
            ...(latch !== undefined ? { latch } : {}),
            ...(chordKeys && chordKeys.length > 0 ? { keys: chordKeys } : {}),
            ...(seqSteps.length > 0 ? { seqSteps } : {})
          };
          if (steps.length > 0) {
            gObj.steps = steps;
          }
          gestures.push(gObj);
        }
      });
    }

    // Declarative Keyboard Binding Map (:key-bindings ((:bind :code "ArrowLeft" :key "ArrowLeft" :flash-key 37 :var "key_left") ...))
    const keyBindings = [];
    const seenKeyBindings = new Set();
    const kbBlocks = [
      ...extractKeywordBlocks(astContent, ':key-bindings'),
      ...extractKeywordBlocks(astContent, ':keyboard')
    ];
    kbBlocks.forEach(kbText => {
      const entries = [
        ...extractSexprBlocks(kbText, ':bind'),
        ...extractSexprBlocks(kbText, ':key'),
        ...extractSexprBlocks(kbText, ':on-key')
      ];
      entries.forEach(entry => {
        const kbCode = extractSlot.call(null, entry, /:code\s+"([^"]+)"/i) || extractSlot.call(null, entry, /:code\s+([^\s\)]+)/i);
        const kbKey = extractSlot.call(null, entry, /:key\s+"([^"]+)"/i) || extractSlot.call(null, entry, /:key\s+([^\s\)]+)/i);
        if (!kbCode && !kbKey) return;
        const fkRaw = extractSlotValue(entry, 'flash-key');
        const kcRaw = fkRaw !== undefined ? fkRaw : extractSlotValue(entry, 'key-code');
        const flashKey = typeof kcRaw === 'number' ? kcRaw : undefined;
        const kbVar = extractQuoted(entry, 'var') || extractQuoted(entry, 'hold-var') || extractQuoted(entry, 'set-var') || null;
        const kbPressVar = extractQuoted(entry, 'press-var') || extractQuoted(entry, 'edge-var') || null;
        const kbAction = extractQuoted(entry, 'action') || null;
        const kbLabel = extractQuoted(entry, 'label') || null;
        const kbVal = extractSlotValue(entry, 'val');
        const kbReleaseVal = extractSlotValue(entry, 'release-val');
        const kbLatchRaw = extractSlotValue(entry, 'latch');
        const kbLatch = kbLatchRaw === true;
        const sig = `${kbCode || ''}|${kbKey || ''}|${kbVar || ''}|${kbPressVar || ''}|${flashKey ?? ''}`;
        if (seenKeyBindings.has(sig)) return;
        seenKeyBindings.add(sig);
        const bindingObj = {
          code: kbCode || null,
          key: kbKey || null,
          ...(flashKey !== undefined ? { flashKey, keyCode: flashKey } : {}),
          var: kbVar,
          ...(kbPressVar ? { pressVar: kbPressVar } : {}),
          ...(kbLatch ? { latch: true } : {}),
          action: kbAction,
          label: kbLabel,
          val: kbVal !== undefined ? kbVal : 1,
          releaseVal: kbReleaseVal !== undefined ? kbReleaseVal : 0,
          stateBinding: Boolean(kbVar),
          explicit: true
        };
        keyBindings.push(bindingObj);

        // Auto-wire reactive :key gesture if not already declared in (:gestures ...)
        if (kbVar || kbAction) {
          const alreadyGesture = gestures.some(
            g => g.type === 'key' && ((kbCode && g.code === kbCode) || (kbKey && g.key === kbKey)) && ((kbVar && (g.holdVar === kbVar || g.var === kbVar || g.setVar === kbVar)) || (kbAction && g.action === kbAction))
          );
          if (!alreadyGesture) {
            gestures.push({
              type: 'key',
              target: null,
              code: kbCode || null,
              key: kbKey || null,
              holdVar: kbVar || null,
              var: kbVar || null,
              ...(kbPressVar ? { pressVar: kbPressVar } : {}),
              ...(kbLatch ? { latch: true } : {}),
              action: kbAction,
              val: bindingObj.val,
              releaseVal: bindingObj.releaseVal,
              hold: Boolean(kbVar),
              ...(flashKey !== undefined ? { flashKey, keyCode: flashKey } : {}),
              ...(kbLabel ? { label: kbLabel } : {})
            });
          }
        }
      });
    });

    // Mirror explicit (:gestures (:key ...)) entries into scene.keyBindings for unified runtime introspection
    gestures.forEach(g => {
      if (!g || g.type !== 'key') return;
      const gVar = g.holdVar || g.var || g.setVar || g.stepVar || g.toggleVar || null;
      const gPressVar = g.pressVar || null;
      const sig = `${g.code || ''}|${g.key || ''}|${gVar || ''}|${gPressVar || ''}|${g.flashKey ?? ''}`;
      if (seenKeyBindings.has(sig)) return;
      seenKeyBindings.add(sig);
      const isStateHold = Boolean(g.holdVar || (g.var && !g.toggleVar && !g.stepVar && !g.setVar));
      keyBindings.push({
        code: g.code || null,
        key: g.key || null,
        ...(g.flashKey !== undefined ? { flashKey: g.flashKey, keyCode: g.flashKey } : {}),
        var: gVar,
        ...(gPressVar ? { pressVar: gPressVar } : {}),
        ...(g.latch === true ? { latch: true } : {}),
        action: g.action || null,
        label: g.label || null,
        val: g.val !== undefined ? g.val : 1,
        releaseVal: g.releaseVal !== undefined ? g.releaseVal : 0,
        stateBinding: isStateHold
      });
    });


    return { gestures, keyBindings };
  }

  const ASTParserGestures = { parseGesturesAndKeys };
  global.ASTParserGestures = ASTParserGestures;
  if (typeof window !== 'undefined') {
    window.ASTParserGestures = ASTParserGestures;
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = ASTParserGestures;
  }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this));
