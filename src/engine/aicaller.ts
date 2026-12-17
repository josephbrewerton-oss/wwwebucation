// src/engine/aicaller.ts
import { edgeCognitiveEngine } from './EdgeCognitiveEngine';
import {
  validateStudentInput,
  sanitizeAiOutput,
  evaluateStreamSafety,
  CHILD_SAFEGUARDING_SYSTEM_PROMPT,
} from '../services/childSafetyFilter';
import {
  CONSENT_STORAGE_KEY,
  hasUserGrantedAiConsent,
  setUserAiConsent,
  isEcoModeActive,
  getLanguageModelRoot,
  probeNanoAvailability,
  getNanoStateSnapshot,
  type NanoAvailabilityStatus,
  type NanoStateSnapshot,
} from './nanoAvailability';

export {
  CONSENT_STORAGE_KEY,
  hasUserGrantedAiConsent,
  setUserAiConsent,
  isEcoModeActive,
  probeNanoAvailability,
  getNanoStateSnapshot,
};
export type { NanoAvailabilityStatus, NanoStateSnapshot };

export interface AiInferenceOptions {
  prompt: string;
  systemPrompt?: string;
  temperature?: number;
  topK?: number;
  /** Set to true to reuse the multi-turn session (e.g. for conversational chat). Default: false (stateless). */
  preserveContext?: boolean;
  onDownloadProgress?: (loaded: number, total: number) => void;
  /** Maximum inference timeout in milliseconds. Defaults to 12000ms. */
  timeoutMs?: number;
  /**
   * W3C Prompt API constrained sampling:
   * Accepts a RegExp object or JSON Schema to constrain token sampling logits directly.
   */
  responseConstraint?: RegExp | any;
  /**
   * Prevents the constraint definition itself from eating into Nano's context window.
   */
  omitResponseConstraintInput?: boolean;
}
export interface ModelAvailability {
  status: 'readily' | 'after-download' | 'downloading' | 'no';
  nanoStatus?: NanoAvailabilityStatus;
  tier?: 'chrome-builtin-nano' | 'webgpu-webllm' | 'rule-engine';
  maxTokens?: number;
  temperature?: number;
}

/**
 * Helper to extract or compile a RegExp from a responseConstraint parameter.
 */
export function resolveConstraintRegExp(constraint: any): RegExp | null {
  if (!constraint) return null;
  if (constraint instanceof RegExp) return constraint;
  if (typeof constraint === 'string') {
    try {
      return new RegExp(constraint);
    } catch {
      return null;
    }
  }
  if (typeof constraint === 'object') {
    const pattern = constraint.pattern || constraint.regex || constraint.source;
    if (pattern instanceof RegExp) return pattern;
    if (typeof pattern === 'string') {
      try {
        return new RegExp(pattern);
      } catch {
        return null;
      }
    }
  }
  return null;
}

/**
 * Validates text against a constraint RegExp, handling leading/trailing whitespace and regex state resets.
 */
export function testConstraintRegExp(regex: RegExp, text: string): boolean {
  if (typeof text !== 'string') return false;
  regex.lastIndex = 0;
  if (regex.test(text)) return true;
  regex.lastIndex = 0;
  return regex.test(text.trim());
}

class AiRuntimeCaller {
  private chatSession: any = null;
  private activeSystemPrompt: string = '';
  private cachedAvailability: ModelAvailability | null = null;
  private availabilityPromise: Promise<ModelAvailability> | null = null;

  /**
   * Safe accessor for the Prompt API root across modern Chromium revisions.
   * Standard W3C Prompt API: window.LanguageModel or self.LanguageModel.
   * Deprecated window.ai namespace has been retired.
   */
  private getAiRoot(): any {
    return getLanguageModelRoot();
  }

  /**
   * Synchronous check for native Prompt API presence (LanguageModel).
   * 0ms, zero overhead, safe for low-spec Chromebooks.
   */
  public hasNativePromptApi(): boolean {
    return this.getAiRoot() !== null;
  }

  /**
   * Check if WebLLM / WebGPU on-device neural fallback is available (Safari 18+, Firefox, non-Chromium)
   */
  public hasWebLlmFallback(): boolean {
    return edgeCognitiveEngine.isSupported();
  }

  /**
   * Identifies the active on-device engine tier, factoring in probed Gemini Nano status if available.
   */
  public getActiveEngineType(): 'chrome-builtin-nano' | 'webgpu-webllm' | 'rule-engine' {
    if (this.hasNativePromptApi()) {
      const snap = getNanoStateSnapshot();
      if (snap.lastCheckedAt !== null && snap.nanoStatus === 'unavailable') {
        return edgeCognitiveEngine.isSupported() ? 'webgpu-webllm' : 'rule-engine';
      }
      return 'chrome-builtin-nano';
    }
    if (edgeCognitiveEngine.isSupported()) return 'webgpu-webllm';
    return 'rule-engine';
  }

  /**
   * Synchronous check whether on-device AI (Native Prompt API or WebLLM fallback) is supported and consented to.
   */
  public isPromptApiAvailableSync(): boolean {
    if (!hasUserGrantedAiConsent()) return false;
    if (this.hasNativePromptApi()) {
      const snap = getNanoStateSnapshot();
      if (snap.lastCheckedAt !== null && snap.nanoStatus === 'unavailable') {
        return edgeCognitiveEngine.isSupported();
      }
      if (this.cachedAvailability && this.cachedAvailability.status === 'no') return false;
      return true;
    }
    // Safari / Firefox / non-Chromium WebLLM / WebGPU fallback path:
    if (edgeCognitiveEngine.isSupported()) return true;
    return false;
  }

  /**
   * Diagnostic check across Desktop & Mobile runtimes (hardware capability check only).
   * Preserves exact Gemini Nano ('available', 'downloadable', 'downloading', 'unavailable')
   * distinction alongside Tier-2 WebGPU fallback.
   */
  async checkAvailability(forceRefresh = false): Promise<ModelAvailability> {
    if (!forceRefresh && this.cachedAvailability) {
      return this.cachedAvailability;
    }

    if (!forceRefresh && this.availabilityPromise) {
      return this.availabilityPromise;
    }

    this.availabilityPromise = (async () => {
      try {
        const snap = await probeNanoAvailability(forceRefresh);

        if (snap.nanoStatus === 'available') {
          this.cachedAvailability = {
            status: 'readily',
            nanoStatus: 'available',
            tier: 'chrome-builtin-nano',
          };
          return this.cachedAvailability;
        }

        if (snap.nanoStatus === 'downloadable') {
          this.cachedAvailability = {
            status: 'after-download',
            nanoStatus: 'downloadable',
            tier: 'chrome-builtin-nano',
          };
          return this.cachedAvailability;
        }

        if (snap.nanoStatus === 'downloading') {
          this.cachedAvailability = {
            status: 'downloading',
            nanoStatus: 'downloading',
            tier: 'chrome-builtin-nano',
          };
          return this.cachedAvailability;
        }

        // Native Gemini Nano unavailable — check Tier-2 WebGPU fallback
        if (edgeCognitiveEngine.isSupported()) {
          this.cachedAvailability = {
            status: edgeCognitiveEngine.isReady() ? 'readily' : 'after-download',
            nanoStatus: 'unavailable',
            tier: 'webgpu-webllm',
            maxTokens: 4096,
            temperature: 0.2,
          };
          return this.cachedAvailability;
        }

        this.cachedAvailability = {
          status: 'no',
          nanoStatus: 'unavailable',
          tier: 'rule-engine',
        };
        return this.cachedAvailability;
      } catch {
        this.cachedAvailability = {
          status: 'no',
          nanoStatus: 'unavailable',
          tier: 'rule-engine',
        };
        return this.cachedAvailability;
      } finally {
        this.availabilityPromise = null;
      }
    })();

    return this.availabilityPromise;
  }

  /**
   * Creates a configured session instance respecting user consent
   */
  private async createSessionInstance(opts?: Partial<AiInferenceOptions>): Promise<any> {
    // UK GDPR & Children's Code Consent Gate:
    // If the user hasn't explicitly granted permission, do NOT spin up or download local neural weights
    if (!hasUserGrantedAiConsent()) {
      throw new Error('User has not consented to in-browser AI model execution/download.');
    }
    const lm = this.getAiRoot();
    if (!lm) {
      throw new Error('W3C LanguageModel API not supported in this environment.');
    }

    const systemPrompt = opts?.systemPrompt || 'You are an elite UK Curriculum Socratic educator.';

    // Fully-specified W3C Prompt API configuration
    const createOptions: any = {
      initialPrompts: [
        { role: 'system', content: systemPrompt }
      ],
      // Modern W3C spec: replaces numeric temperature/topK
      samplingMode: 'most-predictable',
      expectedInputs: [{ type: 'text', languages: ['en'] }],
      expectedOutputs: [{ type: 'text', languages: ['en'] }],
      outputLanguage: 'en',
      expectedInputLanguages: ['en'],
      expectedOutputLanguages: ['en'],
    };
    if (opts?.onDownloadProgress) {
      createOptions.monitor = (m: any) => {
        m.addEventListener('downloadprogress', (e: any) => {
          opts.onDownloadProgress?.(e.loaded, e.total);
        });
      };
    }

    const createPromise = (async () => {
      // 1. Try modern W3C Prompt API with samplingMode
      try {
        return await lm.create(createOptions);
      } catch {
        // 2. Fall back to numeric temperature/topK for older Chromium revisions
        try {
          return await lm.create({
            initialPrompts: [
              { role: 'system', content: systemPrompt }
            ],
            temperature: 0.1,
            topK: 1,
            outputLanguage: 'en',
            expectedInputLanguages: ['en'],
            expectedOutputLanguages: ['en'],
          });
        } catch {
          // 3. Minimal fallback
          return await lm.create({
            initialPrompts: [
              { role: 'system', content: systemPrompt }
            ],
            expectedInputLanguages: ['en'],
            expectedOutputLanguages: ['en'],
          });
        }
      }
    })();

    // Model weight downloading might take longer, allow 45s if monitoring progress, otherwise 25s
    const creationTimeoutMs = opts?.onDownloadProgress ? 45000 : 25000;
    let createTimer: ReturnType<typeof setTimeout> | null = null;
    const timeoutPromise = new Promise<never>((_, reject) => {
      createTimer = setTimeout(
        () => reject(new Error(`[AiCaller] Session initialization timed out after ${creationTimeoutMs}ms`)),
        creationTimeoutMs
      );
    });

    try {
      return await Promise.race([createPromise, timeoutPromise]);
    } finally {
      if (createTimer !== null) clearTimeout(createTimer);
    }
  }

  /**
   * Returns a stateful multi-turn session or an ephemeral single-task session
   */
  async getSession(opts?: Partial<AiInferenceOptions>): Promise<any> {
    const systemPrompt = opts?.systemPrompt || 'You are an elite UK Curriculum Socratic educator.';

    if (!opts?.preserveContext) {
      return await this.createSessionInstance(opts);
    }

    if (this.chatSession && this.activeSystemPrompt !== systemPrompt) {
      this.destroy();
    }

    if (!this.chatSession) {
      this.activeSystemPrompt = systemPrompt;
      this.chatSession = await this.createSessionInstance(opts);
    }

    return this.chatSession;
  }

  /**
   * Single prompt execution with strict timeout protection and WebLLM fallback
   */
  async promptText(opts: AiInferenceOptions): Promise<string> {
    if (!hasUserGrantedAiConsent()) {
      throw new Error('User has not consented to in-browser AI model execution.');
    }

    // Child safety check on input before calling any model
    const safetyCheck = validateStudentInput(opts.prompt);
    if (!safetyCheck.isSafe) {
      return safetyCheck.safeReplacementText || 'Let us keep our learning safe and focused on your school lessons.';
    }

    let rawOutput = '';

    // Tier 1: Chrome Native Prompt API
    if (this.hasNativePromptApi()) {
      const isEphemeral = !opts.preserveContext;
      let session = await this.getSession(opts);
      const timeoutMs = opts.timeoutMs ?? 25000;

const executeCall = async (s: any) => {
  let activeSession = s;

  const buildArgs = (includeConstraint: boolean) => {
    const args: any = { outputLanguage: 'en' };
    if (includeConstraint && opts.responseConstraint) {
      args.responseConstraint = opts.responseConstraint;
      if (opts.omitResponseConstraintInput !== undefined) {
        args.omitResponseConstraintInput = opts.omitResponseConstraintInput;
      }
    }
    return args;
  };

  const attemptPrompt = async (targetSession: any, useConstraint: boolean) => {
    const args = buildArgs(useConstraint);
    const constraintRegex = useConstraint ? resolveConstraintRegExp(opts.responseConstraint) : null;

    const callPromptOnce = async (): Promise<string> => {
      try {
        return await targetSession.prompt(opts.prompt, args);
      } catch (err: any) {
        // Fallback for older Chromium builds that reject options objects entirely
        if (err?.name === 'TypeError' || String(err?.message || '').includes('parameter')) {
          return await targetSession.prompt(opts.prompt);
        }
        throw err;
      }
    };

    let output = await callPromptOnce();

    // Client-side verification check directly after session.prompt()
    // Chromium Issue 576432037: responseConstraint RegExp bindings can be silently
    // bypassed by the engine without throwing an error. Test output string directly against
    // RegExp before downstream passing; retry or reject rather than letting dirty output through.
    if (constraintRegex) {
      if (!testConstraintRegExp(constraintRegex, output)) {
        console.warn(
          '[AiCaller] Chromium Issue 576432037: responseConstraint RegExp silently bypassed by engine. Output failed verification. Retrying prompt...',
          { preview: (output || '').slice(0, 80) }
        );

        let verified = false;
        const MAX_VERIFICATION_RETRIES = 2;
        for (let attempt = 1; attempt <= MAX_VERIFICATION_RETRIES; attempt++) {
          try {
            const retryOutput = await callPromptOnce();
            if (testConstraintRegExp(constraintRegex, retryOutput)) {
              output = retryOutput;
              verified = true;
              break;
            }
          } catch (retryErr) {
            console.warn(`[AiCaller] Constraint verification retry attempt ${attempt} failed:`, retryErr);
          }
        }

        if (!verified) {
          throw new Error(
            `[AiCaller] Chromium Issue 576432037: output failed responseConstraint RegExp verification after retries. Rejecting dirty output: "${(output || '').slice(0, 100)}..."`
          );
        }
      }
    }

    return output;
  };

  try {
    return await attemptPrompt(activeSession, true);
  } catch (err: any) {
    const isDestroyed =
      err?.name === 'InvalidStateError' ||
      String(err?.message || '').toLowerCase().includes('destroyed');

    // Case 1: Session died / invalidated -> Reinitialize and retry
    if (isDestroyed) {
      if (isEphemeral) {
        try { activeSession?.destroy?.(); } catch {}
      } else {
        this.destroy();
      }

      activeSession = await this.getSession(opts);
      session = activeSession; // keep outer reference in sync for final cleanup

      try {
        return await attemptPrompt(activeSession, true);
      } catch (retryErr: any) {
        throw retryErr;
      }
    }

    // Case 2: Verification failure for Chromium Issue 576432037 -> Reject immediately, never pass dirty output downstream
    const isVerificationFailure = String(err?.message || '').includes('Chromium Issue 576432037');
    if (isVerificationFailure) {
      throw err;
    }

    // Case 3: Constraint parameter unsupported by runtime -> Attempt unconstrained with strict client-side verification
    if (opts.responseConstraint) {
      console.warn('[AiCaller] Prompt options with responseConstraint failed at runtime, attempting unconstrained with strict verification:', err);
      const unconstrainedOutput = await attemptPrompt(activeSession, false);
      const fallbackRegex = resolveConstraintRegExp(opts.responseConstraint);
      if (fallbackRegex && !testConstraintRegExp(fallbackRegex, unconstrainedOutput)) {
        throw new Error(
          `[AiCaller] Chromium Issue 576432037: Unconstrained fallback failed responseConstraint RegExp verification. Rejecting dirty output.`
        );
      }
      return unconstrainedOutput;
    }

    throw err;
  }
};
      const inferencePromise = executeCall(session);
      let promptTimer: ReturnType<typeof setTimeout> | null = null;
      const timeoutPromise = new Promise<never>((_, reject) => {
        promptTimer = setTimeout(
          () => reject(new Error(`[AiCaller] Inference prompt timed out after ${timeoutMs}ms`)),
          timeoutMs
        );
      });

      try {
        rawOutput = await Promise.race([inferencePromise, timeoutPromise]);
      } catch (err) {
        if (!isEphemeral) this.destroy();
        console.warn('[AiCaller] Chrome AI prompt failed, invoking WebLLM fallback:', err);
        // Fall through to Tier 2
      } finally {
        if (promptTimer !== null) clearTimeout(promptTimer);
        if (isEphemeral && session?.destroy) {
          try { session.destroy(); } catch {}
        }
      }
    }

    // Tier 2: WebLLM / WebGPU neural execution for Safari 18+, Firefox, and non-Chromium
    if (!rawOutput && edgeCognitiveEngine.isSupported()) {
      const res = await edgeCognitiveEngine.infer(opts.prompt, opts.systemPrompt);
      rawOutput = res.output;
    }

    if (!rawOutput) {
      throw new Error('No on-device AI inference engine is available in this browser environment.');
    }

    // Sanitize output for child safety before returning
    return sanitizeAiOutput(rawOutput);
  }

  /**
   * Streaming prompt execution supporting native Chrome API and WebLLM WebGPU streams
   */
  async *promptStream(opts: AiInferenceOptions): AsyncGenerator<string, void, unknown> {
    if (!hasUserGrantedAiConsent()) {
      throw new Error('User has not consented to in-browser AI model execution.');
    }

    // Child safety check on streaming input
    const safetyCheck = validateStudentInput(opts.prompt);
    if (!safetyCheck.isSafe) {
      yield safetyCheck.safeReplacementText || 'Let us keep our learning safe and focused on your school lessons.';
      return;
    }

    // Helper: sanitizes streaming chunks across token boundaries so split tags like `<scr` + `ipt>`
    // or harmful/PII phrases are never leaked raw to downstream UI consumers.
    const STREAM_LOOKAHEAD_CHARS = 24;
    const drainSafeStream = async function* (
      sourceIter: AsyncIterable<string>
    ): AsyncGenerator<string, void, unknown> {
      let accumulated = '';
      let emittedLength = 0;

      for await (const rawDelta of sourceIter) {
        if (!rawDelta) continue;
        accumulated += rawDelta;

        const safety = evaluateStreamSafety(accumulated);
        if (!safety.safe) {
          if (emittedLength === 0) {
            yield safety.replacementText || sanitizeAiOutput('', 'your lesson');
          }
          return;
        }

        // Hold back tail while inside an unclosed '<' tag or within lookahead window for split schemes/words
        const lastOpenAngle = accumulated.lastIndexOf('<');
        const lastCloseAngle = accumulated.lastIndexOf('>');
        const insideTag = lastOpenAngle > lastCloseAngle;
        if (insideTag) continue;

        const safeText = safety.sanitizedText;
        const safeFlushEnd = Math.max(emittedLength, safeText.length - STREAM_LOOKAHEAD_CHARS);
        if (safeFlushEnd > emittedLength) {
          yield safeText.slice(emittedLength, safeFlushEnd);
          emittedLength = safeFlushEnd;
        }
      }

      if (accumulated.length > 0) {
        const finalCheck = evaluateStreamSafety(accumulated);
        if (!finalCheck.safe) {
          if (emittedLength === 0) {
            yield finalCheck.replacementText || sanitizeAiOutput('', 'your lesson');
          }
          return;
        }
        const finalText = finalCheck.sanitizedText;
        if (finalText.length > emittedLength) {
          yield finalText.slice(emittedLength);
        }
      }
    };

    // Tier 1: Chrome Native Prompt API Streaming
    if (this.hasNativePromptApi()) {
      const isEphemeral = !opts.preserveContext;
      let session = await this.getSession(opts);

      try {
        let stream: any = null;
        try {
          stream = session.promptStreaming ? session.promptStreaming(opts.prompt, { outputLanguage: 'en' }) : null;
        } catch {
          stream = session.promptStreaming ? session.promptStreaming(opts.prompt) : null;
        }

        if (!stream) {
          let text = '';
          try {
            text = await session.prompt(opts.prompt, { outputLanguage: 'en' });
          } catch {
            text = await session.prompt(opts.prompt);
          }
          const constraintRegex = resolveConstraintRegExp(opts.responseConstraint);
          if (constraintRegex && !testConstraintRegExp(constraintRegex, text)) {
            throw new Error('[AiCaller] Chromium Issue 576432037: Stream fallback output failed responseConstraint RegExp verification.');
          }
          yield sanitizeAiOutput(text);
          return;
        }

        if (Symbol.asyncIterator in stream) {
          const deltaSource = (async function* () {
            let previous = '';
            for await (const chunk of stream) {
              const s = String(chunk ?? '');
              const delta = s.startsWith(previous) ? s.slice(previous.length) : s;
              previous = s;
              yield delta;
            }
          })();
          yield* drainSafeStream(deltaSource);
        } else if (typeof stream.getReader === 'function') {
          const reader = stream.getReader();
          const deltaSource = (async function* () {
            let previous = '';
            try {
              while (true) {
                const { done, value } = await reader.read();
                if (done) break;
                const chunk = typeof value === 'string' ? value : new TextDecoder().decode(value);
                const delta = chunk.startsWith(previous) ? chunk.slice(previous.length) : chunk;
                previous = chunk;
                yield delta;
              }
            } finally {
              reader.releaseLock();
            }
          })();
          yield* drainSafeStream(deltaSource);
        }
        return;
      } catch (err) {
        if (!isEphemeral) this.destroy();
        console.warn('[AiCaller] Native stream failed, trying WebLLM streaming:', err);
        // Fall through to Tier 2
      } finally {
        if (isEphemeral && session?.destroy) {
          try { session.destroy(); } catch {}
        }
      }
    }

    // Tier 2: WebLLM / WebGPU real-time token stream
    if (edgeCognitiveEngine.isSupported()) {
      yield* drainSafeStream(edgeCognitiveEngine.inferStream(opts.prompt, opts.systemPrompt));
      return;
    }

    throw new Error('No on-device AI inference engine is available in this browser environment.');
  }

  /**
   * Token budget inspection
   */
  async getRemainingTokens(): Promise<number | null> {
    if (!this.chatSession?.tokensLeft) return null;
    return this.chatSession.tokensLeft;
  }

  /**
   * Explicit lifecycle cleanup
   */
  destroy() {
    if (this.chatSession) {
      try {
        this.chatSession.destroy?.();
      } catch {}
      this.chatSession = null;
      this.activeSystemPrompt = '';
    }
  }
}

export const aiCaller = new AiRuntimeCaller();

// ============================================================================
// GEMINI NANO × AST VECTOR PLAYER CO-PILOT RPC PROTOCOL (docs/internal/betaplans.md)
// ============================================================================

export interface PlayerSpatialTelemetry {
  sExpr?: string;
  rayHitSExpr?: string;
  cameraStateSExpr?: string;
  hit?: {
    target: string;
    dist: number;
    norm: [number, number, number];
    xyz: [number, number, number];
  } | null;
  camera?: {
    theta: number;
    phi: number;
    dist: number;
  };
  timestamp?: number;
}

export interface PlayerTelemetryEvent {
  type: 'PLAYER_TELEMETRY';
  sceneId: string;
  sceneTitle?: string;
  sceneStage?: string;
  sceneSource?: 'builtin' | 'imported' | 'user' | 'custom' | string;
  isImported?: boolean;
  progress: number;
  activeKeyframe: number;
  variables: Record<string, any>;
  availableSelectors?: string[];
  pedagogicalHints?: string[];
  skills?: string[];
  lastUserAction: string;
  lastErrorKey?: string;
  spatialTelemetry?: PlayerSpatialTelemetry;
  timestamp: number;
}

export type AiVisualAction =
  | { type: 'SEEK'; targetProgress: number; durationMs?: number }
  | { type: 'HIGHLIGHT'; selector: string; pulseColor?: string; durationMs?: number }
  | { type: 'SET_VARIABLE'; variable: string; value: number | string }
  | { type: 'STEP'; stepIndex: number }
  | { type: 'ANNOTATE'; targetSelector: string; labelText: string; arrowDirection?: 'up' | 'down' | 'left' | 'right' }
  | { type: 'NARRATE'; text: string; language?: string }
  | { type: 'ZOOM_ELEMENT'; selector: string; durationMs?: number }
  | { type: 'RESET_VIEW'; durationMs?: number }
  | { type: 'ROTATE_CAMERA'; theta?: number; phi?: number; deltaTheta?: number; deltaPhi?: number; durationMs?: number }
  | { type: 'NUDGE'; target: string; dxyz: [number, number, number]; durationMs?: number }
  | { type: 'PROBE_MOVE'; target: string; xyz: [number, number, number]; durationMs?: number }
  | { type: 'CAST_RAY'; screenX?: number; screenY?: number };

export interface AiVisualCommandPacket {
  type: 'AI_VISUAL_COMMAND';
  transactionId: string;
  actions: AiVisualAction[];
  pedagogicalIntent: 'EXPLAIN_MISCONCEPTION' | 'STEP_BY_STEP_DEMO' | 'ENCOURAGE';
  rawSExpr?: string;
  sayText?: string;
}

/**
 * Sanitizes an SVG CSS selector to guarantee zero script injection
 */
function sanitizeSvgSelector(rawSelector: string): string | null {
  if (!rawSelector || typeof rawSelector !== 'string') return null;
  const clean = rawSelector.trim().replace(/^['"]|['"]$/g, '');
  // Disallow colons (pseudo-classes), script tags, or dangerous syntax
  if (/[<>'"`;(){}:]/.test(clean) || clean.toLowerCase().includes('script')) {
    return null;
  }
  // Strictly allow simple ID (#id) or class (.cls) identifiers up to 64 chars
  if (/^[#\.]?[a-zA-Z_][a-zA-Z0-9_-]{0,63}$/.test(clean)) {
    return clean.startsWith('#') || clean.startsWith('.') ? clean : `#${clean}`;
  }
  return null;
}

/**
 * Parses Gemini Nano's concise Lisp-style S-Expression grammar:
 * (:act :seek <0.0-1.0> [:highlight "<svg-id>"] [:var "<name>" <val>] [:say "<text>"] [:zoom "<svg-id>"]
 *       [:orbit :theta <f> :phi <f>] [:nudge :target "<id>" :dxyz [<dx> <dy> <dz>]])
 */
export function parseAiActionTuples(nanoOutput: string): {
  actions: AiVisualAction[];
  sayText: string;
  rawSExpr: string;
} {
  const actions: AiVisualAction[] = [];
  let sayText = '';
  const sExprList: string[] = [];

  // 1. Match all (:act ...) blocks
  const actRegex = /\(:act\s+([^)]+)\)/gi;
  let match: RegExpExecArray | null;

  while ((match = actRegex.exec(nanoOutput)) !== null) {
    const rawTuple = match[0];
    const body = match[1];
    sExprList.push(rawTuple);

    // Parse :seek <float>
    const seekMatch = body.match(/:seek\s+([0-9.]+)/i);
    if (seekMatch) {
      const p = Math.max(0.0, Math.min(1.0, parseFloat(seekMatch[1])));
      if (!isNaN(p)) {
        actions.push({ type: 'SEEK', targetProgress: p, durationMs: 800 });
      }
    }

    // Parse :highlight / :spotlight "<selector>"
    const highlightMatch = body.match(/:(highlight|spotlight)\s+("([^"]+)"|'([^']+)'|([#a-zA-Z0-9_\-:]+))/i);
    if (highlightMatch) {
      const rawSel = highlightMatch[3] || highlightMatch[4] || highlightMatch[5];
      const validSel = sanitizeSvgSelector(rawSel);
      if (validSel) {
        actions.push({ type: 'HIGHLIGHT', selector: validSel, pulseColor: '#38bdf8', durationMs: 4500 });
      }
    }

    // Parse :zoom "<selector>"
    const zoomMatch = body.match(/:zoom\s+("([^"]+)"|'([^']+)'|([#a-zA-Z0-9_\-:]+))/i);
    if (zoomMatch) {
      const rawSel = zoomMatch[2] || zoomMatch[3] || zoomMatch[4];
      const validSel = sanitizeSvgSelector(rawSel);
      if (validSel) {
        actions.push({ type: 'ZOOM_ELEMENT', selector: validSel, durationMs: 700 });
      }
    }

    // Parse :orbit / :rotate-camera :theta <val> :phi <val>
    const orbitMatch = body.match(/:(?:orbit|rotate-camera|camera)\s+:theta\s+([0-9.-]+)\s+:phi\s+([0-9.-]+)/i);
    if (orbitMatch) {
      const theta = parseFloat(orbitMatch[1]);
      const phi = parseFloat(orbitMatch[2]);
      if (!isNaN(theta) && !isNaN(phi)) {
        actions.push({ type: 'ROTATE_CAMERA', theta, phi, durationMs: 700 });
      }
    }

    // Parse :nudge :target "<selector>" :dxyz [<dx> <dy> <dz>]
    const nudgeMatch = body.match(/:nudge\s+:target\s+("([^"]+)"|'([^']+)'|([#a-zA-Z0-9_\-:]+))\s+:dxyz\s+\[([0-9.-]+)\s+([0-9.-]+)\s+([0-9.-]+)\]/i);
    if (nudgeMatch) {
      const rawSel = nudgeMatch[2] || nudgeMatch[3] || nudgeMatch[4];
      const validSel = sanitizeSvgSelector(rawSel);
      const dx = parseFloat(nudgeMatch[5]);
      const dy = parseFloat(nudgeMatch[6]);
      const dz = parseFloat(nudgeMatch[7]);
      if (validSel && !isNaN(dx) && !isNaN(dy) && !isNaN(dz)) {
        actions.push({ type: 'NUDGE', target: validSel, dxyz: [dx, dy, dz], durationMs: 600 });
      }
    }

    // Parse :probe-move :target "<selector>" :xyz [<x> <y> <z>]
    const probeMatch = body.match(/:probe-move\s+:target\s+("([^"]+)"|'([^']+)'|([#a-zA-Z0-9_\-:]+))\s+:xyz\s+\[([0-9.-]+)\s+([0-9.-]+)\s+([0-9.-]+)\]/i);
    if (probeMatch) {
      const rawSel = probeMatch[2] || probeMatch[3] || probeMatch[4];
      const validSel = sanitizeSvgSelector(rawSel);
      const x = parseFloat(probeMatch[5]);
      const y = parseFloat(probeMatch[6]);
      const z = parseFloat(probeMatch[7]);
      if (validSel && !isNaN(x) && !isNaN(y) && !isNaN(z)) {
        actions.push({ type: 'PROBE_MOVE', target: validSel, xyz: [x, y, z], durationMs: 600 });
      }
    }

    // Parse :var "<name>" <val>
    const varMatch = body.match(/:var\s+("?([a-zA-Z0-9_]+)"?)\s+([0-9.-]+|"[^"]+"|'[^']+')/i);
    if (varMatch) {
      const varName = varMatch[2];
      const rawVal = varMatch[3].replace(/^['"]|['"]$/g, '');
      const numVal = parseFloat(rawVal);
      const finalVal = isNaN(numVal) ? rawVal : numVal;
      actions.push({ type: 'SET_VARIABLE', variable: varName, value: finalVal });
    }

    // Parse :step <int>
    const stepMatch = body.match(/:step\s+([0-9]+)/i);
    if (stepMatch) {
      actions.push({ type: 'STEP', stepIndex: parseInt(stepMatch[1], 10) });
    }

    // Parse :reset
    if (/:reset/i.test(body)) {
      actions.push({ type: 'RESET_VIEW' });
    }

    // Parse :say / :narrate "<text>"
    const sayMatch = body.match(/:(say|narrate)\s+("([^"]*)"|'([^']*)')/i);
    if (sayMatch) {
      const text = (sayMatch[3] !== undefined ? sayMatch[3] : sayMatch[4] || '').trim();
      if (text) {
        if (!sayText) sayText = text;
        actions.push({ type: 'NARRATE', text });
      }
    }
  }

  // 2. Parse standalone spatial action opcodes if not enclosed in (:act ...)
  const standaloneOrbit = nanoOutput.match(/\(:(?:rotate-camera|orbit|camera)\s+:theta\s+([0-9.-]+)\s+:phi\s+([0-9.-]+)\)/i);
  if (standaloneOrbit) {
    const theta = parseFloat(standaloneOrbit[1]);
    const phi = parseFloat(standaloneOrbit[2]);
    if (!isNaN(theta) && !isNaN(phi)) {
      actions.push({ type: 'ROTATE_CAMERA', theta, phi, durationMs: 700 });
      sExprList.push(standaloneOrbit[0]);
    }
  }

  const standaloneNudge = nanoOutput.match(/\(:nudge\s+:target\s+("([^"]+)"|'([^']+)'|([#a-zA-Z0-9_\-:]+))\s+:dxyz\s+\[([0-9.-]+)\s+([0-9.-]+)\s+([0-9.-]+)\]\)/i);
  if (standaloneNudge) {
    const rawSel = standaloneNudge[2] || standaloneNudge[3] || standaloneNudge[4];
    const validSel = sanitizeSvgSelector(rawSel);
    const dx = parseFloat(standaloneNudge[5]);
    const dy = parseFloat(standaloneNudge[6]);
    const dz = parseFloat(standaloneNudge[7]);
    if (validSel && !isNaN(dx) && !isNaN(dy) && !isNaN(dz)) {
      actions.push({ type: 'NUDGE', target: validSel, dxyz: [dx, dy, dz], durationMs: 600 });
      sExprList.push(standaloneNudge[0]);
    }
  }

  // 3. If no :say was found inside (:act ...), extract spoken explanation from text outside the S-Expr
  if (!sayText) {
    const textWithoutSExpr = nanoOutput.replace(/\(:[a-z\-]+\s+[^)]+\)/gi, '').replace(/```[a-z]*|```/gi, '').trim();
    sayText = textWithoutSExpr || 'Let us observe the visual demonstration on the simulation stage.';
    if (actions.length > 0) {
      actions.push({ type: 'NARRATE', text: sayText });
    }
  }

  // 4. Fallback: If no action was emitted at all, avoid fabricating unrelated built-in selectors
  if (actions.length === 0) {
    const lower = nanoOutput.toLowerCase();
    if (lower.includes('orbit') || lower.includes('camera') || lower.includes('angle') || lower.includes('rotate')) {
      actions.push({ type: 'ROTATE_CAMERA', theta: 25.0, phi: -10.0, durationMs: 700 });
      actions.push({ type: 'NARRATE', text: sayText });
      sExprList.push(`(:act :orbit :theta 25.0 :phi -10.0 :say "${sayText.slice(0, 60).replace(/"/g, "'")}")`);
    } else {
      const explicitHash = nanoOutput.match(/#([a-zA-Z_][a-zA-Z0-9_-]{0,63})/);
      if (explicitHash) {
        const sel = `#${explicitHash[1]}`;
        actions.push({ type: 'HIGHLIGHT', selector: sel, pulseColor: '#38bdf8', durationMs: 4000 });
        actions.push({ type: 'NARRATE', text: sayText });
        sExprList.push(`(:act :highlight "${sel}" :say "${sayText.slice(0, 80).replace(/"/g, "'")}")`);
      } else {
        actions.push({ type: 'NARRATE', text: sayText });
        sExprList.push(`(:act :say "${sayText.slice(0, 80).replace(/"/g, "'")}")`);
      }
    }
  }

  return {
    actions,
    sayText,
    rawSExpr: sExprList.join('\n') || `(:act :say "${sayText.slice(0, 60).replace(/"/g, "'")}")`,
  };
}

/**
 * Prompts Gemini Nano on-device to generate visual demonstration action tuples (:act)
 * conforming to the Co-Pilot specification in docs/internal/betaplans.md, with Proprioceptive Spatial Awareness.
 */
/**
 * Canonical regular expression constraining Gemini Nano's sampling logits directly
 * to single-level (:act ...) S-expression action tuples (Kenji / W3C Prompt API test case).
 */
export const NANO_ACT_TUPLE_REGEX =
  /^\s*\(:act(\s+:(seek\s+[0-1](\.\d+)?|highlight\s+"#[a-zA-Z0-9_\-:]+"|zoom\s+"#[a-zA-Z0-9_\-:]+"|orbit\s+:theta\s+-?\d+(\.\d+)?\s+:phi\s+-?\d+(\.\d+)?|nudge\s+:target\s+"#[a-zA-Z0-9_\-:]+"\s+:dxyz\s+\[-?\d+(\.\d+)?\s+-?\d+(\.\d+)?\s+-?\d+(\.\d+)?\]|probe-move\s+:target\s+"#[a-zA-Z0-9_\-:]+"\s+:xyz\s+\[-?\d+(\.\d+)?\s+-?\d+(\.\d+)?\s+-?\d+(\.\d+)?\]|var\s+"[a-zA-Z0-9_]+"\s+(-?\d+(\.\d+)?|"[^"]*")|step\s+\d+|reset|say\s+"[^"]*"))+\)\s*$/;

export interface AiCoPilotPromptOptions {
  targetScene?: string;
  sceneTitle?: string;
  sceneStage?: string;
  sceneDesc?: string;
  source?: 'builtin' | 'imported' | 'user' | 'custom' | string;
  isImported?: boolean;
  availableSelectors?: string[];
  pedagogicalHints?: string[];
  skills?: string[];
}

export async function promptAiCoPilotDemonstration(
  telemetry: Partial<PlayerTelemetryEvent>,
  pupilQuestion: string,
  opts?: AiCoPilotPromptOptions
): Promise<AiVisualCommandPacket> {
  // Deterministic safeguarding check before assembling prompt or calling on-device AI
  const safety = validateStudentInput(pupilQuestion || '');
  if (!safety.isSafe) {
    const safeSay =
      safety.safeReplacementText ||
      'Let us keep our learning safe and focused on your school lessons.';
    return {
      type: 'AI_VISUAL_COMMAND',
      transactionId: `nano_safe_${Date.now()}`,
      actions: [{ type: 'NARRATE', text: safeSay }],
      pedagogicalIntent: 'ENCOURAGE',
      rawSExpr: '',
      sayText: safeSay,
    };
  }

  const sceneId = opts?.targetScene || telemetry?.sceneId || 'simulation';
  const sceneTitle = opts?.sceneTitle || telemetry?.sceneTitle || sceneId;
  const sceneStage = opts?.sceneStage || telemetry?.sceneStage || '';
  const sceneDesc = (opts?.sceneDesc || '').trim().slice(0, 220);
  const resolvedSource = opts?.source || telemetry?.sceneSource || (opts?.isImported || telemetry?.isImported ? 'imported' : 'builtin');
  const isImported = opts?.isImported !== undefined
    ? Boolean(opts.isImported)
    : (telemetry?.isImported !== undefined ? Boolean(telemetry.isImported) : resolvedSource !== 'builtin');

  const progressPercent = Math.round((telemetry?.progress ?? 0) * 100);
  const varsObj = telemetry?.variables || {};
  const varsStr = JSON.stringify(varsObj).slice(0, 420);
  const keyframeIdx = telemetry?.activeKeyframe ?? 0;

  const selectors = (opts?.availableSelectors && opts.availableSelectors.length > 0
    ? opts.availableSelectors
    : (telemetry?.availableSelectors || [])
  ).slice(0, 18);
  const pedHints = (opts?.pedagogicalHints && opts.pedagogicalHints.length > 0
    ? opts.pedagogicalHints
    : (telemetry?.pedagogicalHints || [])
  ).slice(0, 8);
  const skills = (opts?.skills && opts.skills.length > 0 ? opts.skills : (telemetry?.skills || [])).slice(0, 8);

  // Only include 3D spatial ray telemetry when genuinely emitted by a 3D scene — NEVER fabricate #coil-core!
  const realSpatialToken = telemetry?.spatialTelemetry?.sExpr || telemetry?.spatialTelemetry?.rayHitSExpr || '';
  const realHitTarget = telemetry?.spatialTelemetry?.hit?.target || '';

  const provenanceBlock = isImported
    ? `CARTRIDGE PROVENANCE: USER-IMPORTED / CUSTOM CARTRIDGE (source="${resolvedSource}").
This cartridge was imported or created by the user — it is NOT one of the built-in curriculum presets.
Ground your response strictly in THIS cartridge's title ("${sceneTitle}"), description, live variables, and actual SVG targets listed below. NEVER confuse it with built-in labs or invent targets that are not listed.`
    : `CARTRIDGE PROVENANCE: BUILT-IN CURRICULUM CARTRIDGE (id="${sceneId}", title="${sceneTitle}"${sceneStage ? `, stage="${sceneStage}"` : ''}).`;

  const spatialBlock = realSpatialToken
    ? `\nPROPRIOCEPTIVE 3D SPATIAL TELEMETRY:\n${realSpatialToken}${realHitTarget ? `\nActive Hit Target: "${realHitTarget}".` : ''}\n`
    : '';

  const firstRealSelector = selectors[0] || realHitTarget || '#stage-main';
  const examplesBlock = realSpatialToken
    ? `EXAMPLES:
- Highlight target: (:act :highlight "${firstRealSelector}" :say "Highlighting ${firstRealSelector} on stage to examine its live state.")
- Orbit 3D view: (:act :orbit :theta 25.0 :phi -10.0 :say "Rotating the 3D view to inspect the geometry from another angle.")
- Explain concept: (:act :say "Adjusting the active variables directly changes the visual state on stage.")`
    : `EXAMPLES:
- Highlight target: (:act :highlight "${firstRealSelector}" :say "Look closely at ${firstRealSelector} on stage to see how this cartridge responds.")
- Explain concept: (:act :say "In ${sceneTitle.replace(/"/g, "'")}, the live stage updates directly from your interactions and variables.")`;

  const systemPrompt = `${CHILD_SAFEGUARDING_SYSTEM_PROMPT}
You are Gemini Nano, an on-device AI Co-Pilot embedded in the Lumina Vector Player.
${provenanceBlock}
CURRENT CARTRIDGE: id="${sceneId}" | title="${sceneTitle}"${sceneStage ? ` | stage="${sceneStage}"` : ''}${sceneDesc ? ` | about="${sceneDesc}"` : ''}
PROGRESS: ${progressPercent}% (Step #${keyframeIdx}) | LIVE VARIABLES: ${varsStr}${skills.length ? ` | SKILLS: ${skills.join(', ')}` : ''}
ACTUAL SVG ELEMENT IDs ON STAGE: ${selectors.length > 0 ? selectors.join(', ') : '(none reported — use :say without inventing SVG IDs)'}${pedHints.length > 0 ? `\nSTAGE ANNOTATIONS: ${pedHints.join(' ; ')}` : ''}${spatialBlock}
Output strictly an (:act ...) S-Expression tuple in your response:
(:act [:seek <0.0 to 1.0>] [:orbit :theta <deg> :phi <deg>] [:nudge :target "<id>" :dxyz [<dx> <dy> <dz>]] [:highlight "<svg-id>"] [:var "<name>" <val>] [:zoom "<svg-id>"] [:say "<1-2 sentence spoken explanation>"])

${examplesBlock}

RULES:
1. Output the (:act ...) S-Expression directly.
2. Explanations must be accurate to THIS cartridge ("${sceneTitle}"), age-appropriate, and under 35 words.
3. Only reference :highlight/:zoom/:nudge selectors from ACTUAL SVG ELEMENT IDs ON STAGE above (if none match, emit only :say).
4. Never pretend an imported/custom cartridge is a built-in lab.`;

  const userPrompt = realSpatialToken
    ? `Pupil asks about "${sceneTitle}" (${isImported ? 'user-imported cartridge' : 'built-in lab'}): "${pupilQuestion.trim().slice(0, 600)}". Spatial token: ${realSpatialToken}.`
    : `Pupil asks about "${sceneTitle}" (${isImported ? 'user-imported cartridge' : 'built-in lab'}): "${pupilQuestion.trim().slice(0, 600)}".`;

  // Execute on-device inference with RegExp sampling constraint
  const rawOutput = await aiCaller.promptText({
    prompt: userPrompt,
    systemPrompt,
    timeoutMs: 16000,
    responseConstraint: NANO_ACT_TUPLE_REGEX,
    omitResponseConstraintInput: true,
  });
  const parsed = parseAiActionTuples(rawOutput);
  const safeSayText = sanitizeAiOutput(parsed.sayText, sceneTitle);

  return {
    type: 'AI_VISUAL_COMMAND',
    transactionId: `nano_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    actions: parsed.actions.map((a) => (a.type === 'NARRATE' ? { ...a, text: sanitizeAiOutput(a.text, sceneTitle) } : a)),
    pedagogicalIntent: 'STEP_BY_STEP_DEMO',
    rawSExpr: parsed.rawSExpr,
    sayText: safeSayText,
  };
}
