/**
 * src/utils/swf/swfStageKeyBindings.ts
 *
 * Collects declarative SWF keyboard bindings across main action blocks, sprites,
 * timeline clipActions, DefineButton/2 shortcuts, active Tag 59 DoInitAction
 * class bodies (skipping stock Flash IDE UI framework classes), and editable
 * DefineEditText quiz inputs.
 */

import { inspectAvm1BytecodeKeyUsage } from "./swfActionAndTagDecoders";
import { mapFlashKeyCode } from "./swfBinaryReader";
import type {
  SwfActionRecord,
  SwfButtonDefinition as SwfButtonDef,
  SwfDisplayEntry,
  SwfEditTextDef,
  SwfKeyBindingSpec,
  SwfSpriteDefinition as SwfSpriteDef,
} from "./swfTypes";

export interface CollectSwfKeyBindingsInput {
  actionBlocks: SwfActionRecord[];
  sprites: Map<number, SwfSpriteDef>;
  timelineFrames: { frame: number; entries: Map<number, SwfDisplayEntry> }[];
  buttons: Map<number, SwfButtonDef>;
  initActions: { c: number; b64: string }[];
  exportsMap: Record<string, number>;
  symbolClassMap: Record<number, string>;
  editTexts: Map<number, SwfEditTextDef>;
  allUsedKeys: Map<number, SwfKeyBindingSpec>;
  registerUsedKeys: (keys?: SwfKeyBindingSpec[]) => void;
}

export interface CollectSwfKeyBindingsResult {
  gameplayStaticKeyCount: number;
  initActionHasKeyPolling: boolean;
  initActionOpaqueKeyWrapper: boolean;
}

const BTN_KEY_TO_FLASH: Record<number, number> = {
  1: 37,
  2: 39,
  3: 36,
  4: 35,
  5: 45,
  6: 46,
  8: 8,
  13: 13,
  14: 38,
  15: 40,
  16: 33,
  17: 34,
  18: 9,
  19: 27,
};

function isFrameworkExportName(name: string): boolean {
  return /^(?:__Packages\.)?(?:mx\.(?:managers|controls|core|skins|styles|events|effects|containers)\.|fl\.(?:controls|core|managers|containers)\.|FUIComponent|FStyleFormat|FScrollBar|FSelectableList|FTree|FListBox|FComboBox|FPushButton|FCheckBox|FRadioButton)/i.test(
    name.trim()
  );
}

function decodeBase64Bytes(b64: string): Uint8Array {
  if (typeof Buffer !== "undefined") return new Uint8Array(Buffer.from(b64, "base64"));
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let bi = 0; bi < bin.length; bi++) out[bi] = bin.charCodeAt(bi);
  return out;
}

export function collectSwfStageKeyBindings(
  input: CollectSwfKeyBindingsInput
): CollectSwfKeyBindingsResult {
  const {
    actionBlocks,
    sprites,
    timelineFrames,
    buttons,
    initActions,
    exportsMap,
    symbolClassMap,
    editTexts,
    allUsedKeys,
    registerUsedKeys,
  } = input;

  for (const ab of actionBlocks) {
    registerUsedKeys(ab.usedKeys);
  }
  sprites.forEach((sp) => {
    for (const ab of sp.actions) registerUsedKeys(ab.usedKeys);
    for (const snap of sp.frames) {
      snap.entries.forEach((e) => {
        if (e.clipActions) {
          for (const ca of e.clipActions) registerUsedKeys(ca.actionRecord?.usedKeys);
        }
      });
    }
  });
  for (const snap of timelineFrames) {
    snap.entries.forEach((e) => {
      if (e.clipActions) {
        for (const ca of e.clipActions) registerUsedKeys(ca.actionRecord?.usedKeys);
      }
    });
  }
  buttons.forEach((btn) => {
    for (const ba of btn.actions) {
      registerUsedKeys(ba.actionRecord?.usedKeys);
      if (ba.keyCode && ba.keyCode > 0) {
        let fk = BTN_KEY_TO_FLASH[ba.keyCode] || ba.keyCode;
        // DefineButton2 keyCode >= 32 encodes ASCII; map lowercase 'a'-'z' (97-122) to Flash keyCode 'A'-'Z' (65-90)
        if (!BTN_KEY_TO_FLASH[ba.keyCode] && fk >= 97 && fk <= 122) {
          fk -= 32;
        }
        const spec = mapFlashKeyCode(fk);
        if (spec) registerUsedKeys([spec]);
      }
    }
  });

  // Scan Tag 59 DoInitAction (AS2 class bodies) ONLY for active characters (placed on main/nested timelines
  // or exported as non-framework user classes) and skip stock Flash IDE UI framework classes (mx.*, FUIComponent*).
  let initActionHasKeyPolling = false;
  let initActionOpaqueKeyWrapper = false;
  if (initActions.length > 0) {
    const activeInitCharIds = new Set<number>();
    const pendingSprites: number[] = [];
    const markCharActive = (cid: number) => {
      if (!Number.isFinite(cid) || cid <= 0 || activeInitCharIds.has(cid)) return;
      activeInitCharIds.add(cid);
      if (sprites.has(cid)) pendingSprites.push(cid);
    };
    for (const snap of timelineFrames) {
      snap.entries.forEach((e) => markCharActive(e.characterId));
    }
    for (const [expName, cid] of Object.entries(exportsMap)) {
      if (!isFrameworkExportName(expName)) markCharActive(cid);
    }
    for (const [cidStr, symName] of Object.entries(symbolClassMap)) {
      if (!isFrameworkExportName(symName)) markCharActive(Number(cidStr));
    }
    while (pendingSprites.length > 0) {
      const sid = pendingSprites.pop()!;
      const sp = sprites.get(sid);
      if (!sp) continue;
      for (const sf of sp.frames) {
        sf.entries.forEach((e) => markCharActive(e.characterId));
      }
    }
    for (const ia of initActions) {
      if (ia.b64 && activeInitCharIds.has(ia.c)) {
        try {
          const initKeyInfo = inspectAvm1BytecodeKeyUsage(decodeBase64Bytes(ia.b64), {
            skipFrameworkClasses: true,
          });
          if (initKeyInfo.hasKeyPolling) initActionHasKeyPolling = true;
          if (initKeyInfo.hasOpaqueKeyWrapper) initActionOpaqueKeyWrapper = true;
          registerUsedKeys(initKeyInfo.keys);
        } catch {
          // Ignore malformed DoInitAction bytecode blocks
        }
      }
    }
  }
  const gameplayStaticKeyCount = allUsedKeys.size;

  // Educational quizzes & math input boxes (editable DefineEditText): auto-register Enter, Backspace & Tab
  // into declarative (:key-bindings ...) so keyboard quiz entry works seamlessly across host player bindings.
  let hasEditableText = false;
  editTexts.forEach((et) => {
    if (et.editable) hasEditableText = true;
  });
  if (hasEditableText) {
    for (const fk of [13, 8, 9]) {
      const spec = mapFlashKeyCode(fk);
      if (spec) registerUsedKeys([spec]);
    }
  }

  return {
    gameplayStaticKeyCount,
    initActionHasKeyPolling,
    initActionOpaqueKeyWrapper,
  };
}
