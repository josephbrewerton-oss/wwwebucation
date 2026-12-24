// src/services/customCartridgeFactory.ts
/**
 * Lightweight synchronous custom cartridge factory for Studio & Tool Bus.
 * Kept separate from `cartridgeImporter.ts` (44 KB multi-format SWF/AST/JSON importer)
 * so importing `cartridgeStore` never pulls the heavy file importer into `cartridge-vault`.
 */

import {
  type DataCartridgePayload,
  serializeDataCartridgeToAst,
} from '../utils/astQuestionExtractor';
import type { CartridgeDefinition } from '../data/player/builtinCartridgeCatalog';

export type SaveCartridgeCallback = (cartridge: CartridgeDefinition) => void;

export interface CreateCustomCartridgeInput {
  title: string;
  category: string;
  stage: string;
  desc?: string;
  icon?: string;
  type?: 'Sim' | 'Slide' | 'App' | 'Film' | 'Data';
  dataPayload?: DataCartridgePayload;
  svgMarkup?: string;
  astSource?: string;
}

export function escapeSvgText(raw: string): string {
  return String(raw || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function sanitizeId(raw: string, fallbackPrefix = 'cartridge'): string {
  const cleaned = String(raw || '')
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
  if (!cleaned || cleaned === '__proto__' || cleaned === 'constructor' || cleaned === 'prototype') {
    return `${fallbackPrefix}-${Date.now().toString(36)}`;
  }
  return cleaned;
}

/**
 * Creates a brand new cartridge from teacher/student form inputs
 */
export function createCustomCartridgeWithSaver(
  input: CreateCustomCartridgeInput,
  saveCartridge: SaveCartridgeCallback
): CartridgeDefinition {
  const cleanId = sanitizeId(input.title, 'cartridge');
  const isData = input.type === 'Data' || Boolean(input.dataPayload);
  const resolvedType = isData ? 'Data' : input.type || 'Sim';
  const safeTitle = escapeSvgText(input.title);

  const defaultSvg = isData
    ? `<svg viewBox="0 0 800 480" xmlns="http://www.w3.org/2000/svg"><defs><radialGradient id="data-custom" cx="50%" cy="40%" r="65%"><stop offset="0%" stop-color="#1e293b"/><stop offset="100%" stop-color="#090d16"/></radialGradient></defs><rect width="800" height="480" fill="url(#data-custom)" rx="16"/><text x="400" y="220" fill="#38bdf8" font-size="24" font-weight="900" text-anchor="middle">${safeTitle}</text><text x="400" y="260" fill="#f8fafc" font-size="14" font-weight="700" text-anchor="middle">📊 ${input.dataPayload?.questions.length || 0} QUESTIONS</text></svg>`
    : `<svg viewBox="0 0 800 480" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <radialGradient id="custom-glow" cx="50%" cy="50%" r="60%">
      <stop offset="0%" stop-color="#1e293b" />
      <stop offset="100%" stop-color="#090d16" />
    </radialGradient>
  </defs>
  <rect width="800" height="480" fill="url(#custom-glow)" />
  <g id="apparatus-root">
    <text x="400" y="60" fill="#38bdf8" font-size="22" font-weight="900" text-anchor="middle">${safeTitle}</text>
    <circle id="probe" cx="400" cy="240" r="40" fill="#3b82f6" stroke="#60a5fa" stroke-width="4" />
    <text id="probe-label" x="400" y="246" fill="#ffffff" font-size="16" font-weight="800" text-anchor="middle">Interactive</text>
  </g>
</svg>`;

  const defaultAst =
    isData && input.dataPayload
      ? serializeDataCartridgeToAst(input.dataPayload, cleanId, input.title)
      : `(:scene :id "${cleanId}" :title "${input.title.replace(/"/g, "'")}" :stage "${input.stage.replace(/"/g, "'")}" :duration 12.0
  (:vars (
    (:var :name "magnitude" :val 5 :min 1 :max 10 :step 1 :label "Magnitude")
  ))
  (:inputs (
    (:slider :var "magnitude" :label "Magnitude" :min 1 :max 10 :step 1)
  ))
  (:subtitles (
    (:start 0.00 :end 6.00 :en "Welcome to this interactive decentralized cartridge." :es "Bienvenido a este cartucho interactivo descentralizado.")
    (:start 6.00 :end 12.00 :en "Observe real-time vector transformations and physical invariants." :es "Observa las transformaciones vectoriales y los invariantes físicos.")
  ))
  (:keyframes (
    (:t 0.00 :title "Apparatus Init" :rule "Deterministic zero-cloud vector loop initialized.")
    (:t 0.50 :title "Conservation State" :rule "Reactive bindings execute at 60 FPS.")
  ))
  (:bindings (
    (:target "#probe" :attr "r" :expr "30 + vars.magnitude * 3")
  ))
)`;

  const newCart: CartridgeDefinition = {
    id: cleanId,
    title: input.title,
    stage: input.stage || 'CUSTOM APPARATUS',
    category: input.category || (isData ? 'Curriculum Data' : 'General'),
    type: resolvedType,
    dataPayload: input.dataPayload,
    desc:
      input.desc ||
      (isData ? 'Custom authored decentralized question bank cartridge.' : 'Custom authored decentralized vector cartridge.'),
    icon: input.icon || (isData ? '📊' : '📐'),
    source: 'user',
    svgMarkup: input.svgMarkup || defaultSvg,
    astSource: input.astSource || defaultAst,
    author: 'Classroom Educator',
    version: '1.0.0',
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };

  saveCartridge(newCart);
  return newCart;
}
