// src/engine/EdgeCognitiveEngine.ts
/**
 * Edge Cognitive Engine — Zero-Dependency On-Device Execution Substrate
 *
 * Supports:
 * Tier 1: Native Chrome Prompt API (window.LanguageModel / Gemini Nano)
 * Tier 2: Deterministic Offline Socratic Rule Synthesizer & AST fallback (0 bytes, works everywhere)
 */

import {
  saveVerifiedAST,
  getRandomCachedAST,
} from '../services/dbStore';
import { resolveSeedCoordinate } from '../../static/promptStrategies';
import { healSExprString } from '../utils/astQuestionExtractor';
import { parseAstNode, type ParsedAstNode } from '../utils/sexprParser';

export type { ParsedAstNode };

export interface EngineExecutionResult {
  output: string;
  source: 'chrome-builtin-nano' | 'webgpu-webllm' | 'daemon-channel' | 'rule-fallback';
  ast?: ParsedAstNode;
  correctionsCount: number;
}

export class AstParser {
  /**
   * Parses S-Expression into ParsedAstNode using robust recursive tokenizer.
   */
  static parse(sExpr: string): ParsedAstNode {
    return parseAstNode(sExpr);
  }
}

export interface InitProgressReport {
  text: string;
  progress: number;
}

export interface MemoryGuardStatus {
  isEligible: boolean;
  reason: string;
  deviceMemoryGb?: number;
  isIpadOrIos: boolean;
  webgpuSupported: boolean;
  hardwareConcurrency?: number;
}

export interface MemoryBudgetReport {
  engineState: 'unloaded' | 'loading' | 'loaded' | 'memory-guarded';
  selectedModel: string;
  estimatedWeightMb: number;
  estimatedKvBufferMb: number;
  totalEstimatedFootprintMb: number;
  unbudgetedBaselineFootprintMb: number;
  budgetSavedMb: number;
  idleTimeoutSeconds: number;
  contextWindowSize: number;
  slidingWindowSize: number;
  eligibility: MemoryGuardStatus;
}

export class EdgeCognitiveEngine {
  private hasChromeAI: boolean = false;
  public selectedModel: string = 'chrome-builtin-nano';

  constructor() {
    this.detectCapabilities();
  }

  private detectCapabilities(): void {
    if (typeof window === 'undefined') return;
    this.hasChromeAI = Boolean(
      (window as any).LanguageModel ||
      (typeof self !== 'undefined' && (self as any).LanguageModel)
    );
  }

  public calculateKvBudget(): {
    contextWindowSize: number;
    slidingWindowSize: number;
    estimatedKvMb: number;
    idleTimeoutMs: number;
  } {
    return {
      contextWindowSize: 1024,
      slidingWindowSize: 512,
      estimatedKvMb: 0,
      idleTimeoutMs: 180_000,
    };
  }

  public getMemoryBudgetReport(): MemoryBudgetReport {
    const eligibility = this.checkMemoryEligibility();
    const budget = this.calculateKvBudget();
    return {
      engineState: this.hasChromeAI ? 'loaded' : 'unloaded',
      selectedModel: this.hasChromeAI ? 'chrome-builtin-nano' : 'offline-socratic-rules',
      estimatedWeightMb: 0,
      estimatedKvBufferMb: 0,
      totalEstimatedFootprintMb: 0,
      unbudgetedBaselineFootprintMb: 630,
      budgetSavedMb: 630,
      idleTimeoutSeconds: Math.round(budget.idleTimeoutMs / 1000),
      contextWindowSize: budget.contextWindowSize,
      slidingWindowSize: budget.slidingWindowSize,
      eligibility,
    };
  }

  public async unload(): Promise<void> {
    // Zero GPU weights held in app memory; Chrome manages Gemini Nano lifecycle natively.
  }

  public checkMemoryEligibility(): MemoryGuardStatus {
    if (typeof window === 'undefined') {
      return { isEligible: true, reason: 'Server environment', isIpadOrIos: false, webgpuSupported: false };
    }
    const nav = typeof navigator !== 'undefined' ? navigator : ({} as any);
    const webgpuSupported = typeof nav.gpu !== 'undefined';
    const reportedMemory = typeof (nav as any).deviceMemory === 'number' ? (nav as any).deviceMemory : undefined;
    const cores = typeof nav.hardwareConcurrency === 'number' ? nav.hardwareConcurrency : undefined;
    const isIpadOrIos = Boolean(
      /iPad|iPhone|iPod/.test(nav.userAgent || '') ||
      (nav.platform === 'MacIntel' && (nav.maxTouchPoints || 0) > 1)
    );

    return {
      isEligible: this.hasChromeAI,
      reason: this.hasChromeAI
        ? 'Native browser Gemini Nano available (0 MB app download).'
        : 'Using 0-byte offline Socratic Rule Engine (no heavy model downloads).',
      deviceMemoryGb: reportedMemory,
      isIpadOrIos,
      webgpuSupported,
      hardwareConcurrency: cores,
    };
  }

  public getMemoryGuardStatus(): { tripped: boolean; reason: string; eligibility: MemoryGuardStatus } {
    const eligibility = this.checkMemoryEligibility();
    return {
      tripped: !this.hasChromeAI,
      reason: eligibility.reason,
      eligibility,
    };
  }

  /**
   * Diagnostic check: is browser-native on-device AI supported without external model downloads?
   */
  public isSupported(): boolean {
    this.detectCapabilities();
    return this.hasChromeAI;
  }

  /**
   * Checks if browser-native Chrome AI is ready for instant inference.
   */
  public isReady(): boolean {
    this.detectCapabilities();
    return this.hasChromeAI;
  }

  public async init(
    onProgress?: (report: InitProgressReport) => void,
    modelId?: string
  ): Promise<void> {
    this.detectCapabilities();
    if (modelId) {
      this.selectedModel = modelId;
    }
    onProgress?.({
      text: this.hasChromeAI
        ? 'Chrome Gemini Nano available natively'
        : 'Operating in 0-byte Offline Socratic Rule Synthesizer',
      progress: 1.0,
    });
  }

  /**
   * Single-turn inference dispatch (Chrome Native Prompt API -> 0-byte Socratic Rule Fallback)
   */
  public async infer(
    prompt: string,
    systemPrompt?: string
  ): Promise<{ output: string; source: EngineExecutionResult['source'] }> {
    this.detectCapabilities();

    if (this.hasChromeAI) {
      try {
        const win = window as any;
        const lm = win.LanguageModel || (typeof self !== 'undefined' ? (self as any).LanguageModel : null);
        if (lm) {
          const session = await lm.create({
            initialPrompts: [
              { role: 'system', content: systemPrompt || 'You are an elite Socratic school tutor. Guide the student concisely.' }
            ],
            outputLanguage: 'en',
          });
          const result = await session.prompt(prompt);
          if (session.destroy) session.destroy();
          return { output: result, source: 'chrome-builtin-nano' };
        }
      } catch (err) {
        console.warn('[EdgeCognitiveEngine] Chrome AI invocation failed, falling back to offline rule engine:', err);
      }
    }

    const fallbackText = generateSocraticResponse(prompt, systemPrompt);
    return { output: fallbackText, source: 'rule-fallback' };
  }

  /**
   * Streaming inference dispatch (Chrome Native Prompt API -> 0-byte Socratic Rule Fallback)
   */
  public async *inferStream(
    prompt: string,
    systemPrompt?: string
  ): AsyncGenerator<string, void, unknown> {
    this.detectCapabilities();

    if (this.hasChromeAI) {
      try {
        const win = window as any;
        const lm = win.LanguageModel || (typeof self !== 'undefined' ? (self as any).LanguageModel : null);
        if (lm) {
          const session = await lm.create({
            initialPrompts: [
              { role: 'system', content: systemPrompt || 'You are an elite Socratic school tutor. Guide the student concisely.' }
            ],
            outputLanguage: 'en',
          });

          if (session.promptStreaming) {
            const stream = session.promptStreaming(prompt);
            let prevLen = 0;
            for await (const chunk of stream) {
              const delta = chunk.slice(prevLen);
              prevLen = chunk.length;
              yield delta;
            }
            if (session.destroy) session.destroy();
            return;
          }
        }
      } catch (err) {
        console.warn('[EdgeCognitiveEngine] Chrome streaming failed, falling back to offline rule engine:', err);
      }
    }

    const fallback = generateSocraticResponse(prompt, systemPrompt);
    const words = fallback.split(' ');
    for (const word of words) {
      yield word + ' ';
      await new Promise((r) => setTimeout(r, 15));
    }
  }

  /**
   * Self-correcting AST compiler loop
   */
  public async executeAstWithSelfCorrection(
    prompt: string,
    systemPrompt: string,
    maxRetries = 2
  ): Promise<EngineExecutionResult> {
    let attempts = 0;
    let currentPrompt = prompt;

    while (attempts <= maxRetries) {
      const { output, source } = await this.infer(currentPrompt, systemPrompt);
      try {
        const ast = AstParser.parse(output);
        return { output, source, ast, correctionsCount: attempts };
      } catch (err: any) {
        attempts++;
        currentPrompt = `${prompt}\nRepair S-Expression syntax error: ${err.message}\nOutput valid S-expression only.`;
      }
    }

    throw new Error(`AST self-correction failed after ${maxRetries} feedback iterations.`);
  }

  public destroy(): void {
    void this.unload();
  }
}

export const edgeCognitiveEngine = new EdgeCognitiveEngine();

export function generateContextualFallback(topicKey: string, isQuiz: boolean): string {
  const seed = resolveSeedCoordinate(topicKey);

  if (isQuiz) {
    return `(:route "quiz:mcq" :scratchpad "${seed.axiom}" :prompt "${seed.pivot}" :options (list "${seed.axiom}" "Incorrect alternative 1" "Incorrect alternative 2" "Incorrect alternative 3") :hint "Consider the core principle." :answer-key 0)`;
  }

  return `(:route "lesson:view" :axiom "${seed.axiom}" :trap "${seed.trap}" :pivot "${seed.pivot}")`;
}

function generateSocraticResponse(prompt: string, _systemPrompt?: string): string {
  const lower = prompt.toLowerCase();
  if (lower.includes('atom') || lower.includes('proton') || lower.includes('electron')) {
    return 'What subatomic particles reside in the nucleus, and what charges do they carry?';
  }
  if (lower.includes('force') || lower.includes('motion') || lower.includes('gravity')) {
    return "Think about Newton's laws. What happens to an object when the forces acting upon it are balanced?";
  }
  if (lower.includes('communion') || lower.includes('eucharist') || lower.includes('sacrament')) {
    return 'During the Last Supper, what words did Jesus say over the bread and wine to transform them?';
  }
  if (lower.includes('plant') || lower.includes('photosynthesis') || lower.includes('root')) {
    return 'Which part of the plant absorbs water and minerals from the soil to support growth?';
  }
  return 'Let us look at the key principle here. What is the fundamental definition you learned for this concept?';
}

export async function runLocalInference(
  prompt: string,
  systemPrompt?: string,
  topicKey: string = 'ks3:sci:atomic'
): Promise<string> {
  const isQuizRequest = prompt.includes('quiz:mcq') || !prompt.includes('lesson:view');
  let fallbackAST = generateContextualFallback(topicKey, isQuizRequest);

  try {
    const cached = await getRandomCachedAST(topicKey.toLowerCase());
    if (cached) fallbackAST = cached;
  } catch {
    // Memory-only fallback
  }

  if (edgeCognitiveEngine.isSupported()) {
    try {
      const defaultSys = "You are an expert Oak Curriculum compiler. Output ONLY a valid Lisp S-expression. Never output markdown backticks or conversational text.";
      const res = await edgeCognitiveEngine.infer(prompt, systemPrompt || defaultSys);
      let sanitized = healSExprString(res.output || '');

      const firstParen = sanitized.indexOf('(');
      const lastParen = sanitized.lastIndexOf(')');

      if (firstParen !== -1 && lastParen !== -1 && lastParen > firstParen) {
        sanitized = sanitized.substring(firstParen, lastParen + 1);
      }

      const hasPrompt = sanitized.includes(':prompt') || sanitized.includes(':q') || sanitized.includes(':question');
      const hasOptions = sanitized.includes(':options') || sanitized.includes(':opts') || sanitized.includes(':choices');
      const isQuizValid = hasPrompt && hasOptions;
      const isLessonValid = sanitized.includes(':axiom') && sanitized.includes(':trap');

      if (isQuizValid || isLessonValid) {
        saveVerifiedAST(topicKey.toLowerCase(), sanitized).catch(() => {});
        return sanitized;
      }
    } catch (err) {
      console.warn('[runLocalInference] Neural execution error, returning verified AST fallback:', err);
    }
  }

  return fallbackAST;
}
