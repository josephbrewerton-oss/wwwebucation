// scripts/invariants/sim-audio-mobile.ts
import assert from 'assert';
import fs from 'fs';
import path from 'path';
import {
  loadAstPlayerRuntimeIntoSandbox,
  loadSiteGesturesRuntimeIntoSandbox,
} from './harness';

export async function runAudioMobileInvariants(): Promise<number> {
  let passedTests = 0;

  // =========================================================================
  // 28. Mobile / Android PWA Cartridge Audio, Touch Activation & TTS Invariants
  // =========================================================================
  {
    // 28a. Verify VectorProceduralAudioSynth.unlock() does NOT poison _unlocked while suspended,
    // prefers iframe-local AudioContext over a suspended window.top context, and syncs mute state
    let localCtxCreated = 0;
    let silentBuffersPlayed = 0;
    let resumeCalls = 0;
    let allowResumeToRun = false;

    class MockAudioContext {
      state = 'suspended';
      currentTime = 0;
      destination = {};
      constructor() { localCtxCreated++; }
      resume() {
        resumeCalls++;
        if (allowResumeToRun) {
          this.state = 'running';
          return Promise.resolve();
        }
        return Promise.resolve();
      }
      createBuffer() { return {}; }
      createBufferSource() {
        return {
          buffer: null,
          connect() {},
          start() { silentBuffersPlayed++; },
        };
      }
      createOscillator() {
        return {
          type: 'sine',
          frequency: { setValueAtTime() {}, exponentialRampToValueAtTime() {} },
          connect() {},
          start() {},
          stop() {},
        };
      }
      createGain() {
        return {
          gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {} },
          connect() {},
        };
      }
    }

    const spokenOnIframe: any[] = [];
    const spokenOnTop: any[] = [];
    let cancelCountIframe = 0;
    const scheduledTimeouts: Array<{ fn: Function; ms: number }> = [];

    class MockUtterance {
      text: string;
      lang = '';
      rate = 1;
      pitch = 1;
      volume = 1;
      voice: any = null;
      onstart: any = null;
      onend: any = null;
      onerror: any = null;
      onboundary: any = null;
      constructor(text: string) { this.text = text; }
    }

    const iframeSpeechSynth: any = {
      speaking: false,
      pending: false,
      paused: false,
      getVoices: () => [
        { name: 'Google Cloud en-GB', lang: 'en-GB', localService: false },
        { name: 'Android Local en-GB', lang: 'en-GB', localService: true },
      ],
      cancel() {
        cancelCountIframe++;
        this.speaking = false;
        this.pending = false;
      },
      resume() { this.paused = false; },
      speak(u: any) {
        this.speaking = true;
        spokenOnIframe.push(u);
      },
    };

    const topSuspendedCtx = { state: 'suspended', resume: () => Promise.resolve() };
    const topWin: any = {
      location: { origin: 'https://example.test' },
      __astSharedAudioCtx: topSuspendedCtx,
      speechSynthesis: {
        speak(u: any) { spokenOnTop.push(u); },
        getVoices: () => [],
        cancel() {},
      },
      SpeechSynthesisUtterance: MockUtterance,
      addEventListener: () => {},
    };

    const audioWin: any = {
      location: { origin: 'https://example.test', search: '' },
      top: topWin,
      AudioContext: MockAudioContext,
      speechSynthesis: iframeSpeechSynth,
      SpeechSynthesisUtterance: MockUtterance,
      addEventListener: () => {},
    };

    const audioSb: any = {
      console, Math, Number, String, Boolean, Array, Object, Map, Set, WeakSet,
      ArrayBuffer, DataView, Float32Array, Float64Array, Int32Array, Uint8Array,
      TextDecoder, TextEncoder, RegExp, Error, JSON, URLSearchParams, Date, Function,
      parseInt, parseFloat, isNaN, isFinite,
      setTimeout: (fn: Function, ms = 0) => { scheduledTimeouts.push({ fn, ms }); return scheduledTimeouts.length; },
      clearTimeout: () => {},
      performance: { now: () => Date.now() },
      navigator: { userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) Chrome/125.0.0.0 Mobile Safari/537.36' },
      location: audioWin.location,
      window: audioWin,
    };
    audioSb.globalThis = audioSb;
    audioSb.self = audioWin;
    loadAstPlayerRuntimeIntoSandbox(audioSb);

    const MobileEngineCtor = audioSb.ASTVectorPlayerEngine || audioWin.ASTVectorPlayerEngine;
    const mobileEngine = new MobileEngineCtor({ muted: false, voiceEnabled: true });

    // First unlock during an unactivated touchstart/pointerdown: must NOT reuse suspended top ctx and must NOT set _unlocked = true
    const buffersBeforeFirst = silentBuffersPlayed;
    const firstUnlockOk = mobileEngine.audioSynth.unlock();
    assert.strictEqual(firstUnlockOk, false, 'unlock() must return false while AudioContext stays suspended');
    assert.strictEqual(mobileEngine.audioSynth._unlocked, false, 'unlock() must NOT poison _unlocked=true while AudioContext is suspended');
    assert.strictEqual(localCtxCreated, 1, 'Iframe audioSynth must create a local AudioContext rather than adopting a suspended window.top context');
    assert.strictEqual(silentBuffersPlayed, buffersBeforeFirst + 1, 'Suspended unlock attempt plays silent buffer without poisoning _unlocked');

    // Second unlock during a valid touchend/pointerup (resume transitions to running): must re-run silent buffer and mark _unlocked = true
    allowResumeToRun = true;
    const secondUnlockOk = mobileEngine.audioSynth.unlock();
    assert.strictEqual(secondUnlockOk, true, 'unlock() must return true once AudioContext transitions to running');
    assert.strictEqual(mobileEngine.audioSynth._unlocked, true, 'unlock() must mark _unlocked=true once running');
    assert.strictEqual(silentBuffersPlayed, buffersBeforeFirst + 2, 'Second unlock under valid gesture must re-play silent buffer because first did not poison _unlocked');

    // Third unlock after running: already unlocked, should not allocate extra silent buffers
    const thirdUnlockOk = mobileEngine.audioSynth.unlock();
    assert.strictEqual(thirdUnlockOk, true, 'Subsequent unlock() remains true once running');
    assert.strictEqual(silentBuffersPlayed, buffersBeforeFirst + 2, 'Already-unlocked running context must not replay silent buffer unnecessarily');

    // Mute & volume sync + toggleVoice(force) + _playSceneBootSound
    mobileEngine.setMuted(true);
    assert.strictEqual(mobileEngine.audioSynth.muted, true, 'engine.setMuted(true) must sync audioSynth.muted');
    mobileEngine.toggleMute();
    assert.strictEqual(mobileEngine.audioSynth.muted, false, 'engine.toggleMute() must sync audioSynth.muted');
    mobileEngine.setVolume(0);
    assert.strictEqual(mobileEngine.audioSynth.muted, true, 'engine.setVolume(0) must mute audioSynth');
    mobileEngine.setVolume(0.8);
    assert.strictEqual(mobileEngine.audioSynth.muted, false, 'engine.setVolume(0.8) must unmute audioSynth');
    assert.strictEqual(mobileEngine.toggleVoice(true), true, 'engine.toggleVoice(true) must honor force=true rather than flipping off');
    assert.strictEqual(mobileEngine.toggleVoice(false), false, 'engine.toggleVoice(false) must honor force=false');
    assert.strictEqual(mobileEngine.toggleVoice(true), true, 'engine.toggleVoice(true) must re-enable voice');

    // Boot sound via audioSynth.playTone must work without throwing
    assert.strictEqual(typeof mobileEngine.audioSynth.playTone, 'function', 'VectorProceduralAudioSynth must expose playTone()');
    mobileEngine._playSceneBootSound({ bootSound: '440' });

    // SpeechSynthesis inside iframe must use iframe's own window.speechSynthesis, prefer localService voice,
    // and on Android use a 25ms handoff when cancelling active speech
    mobileEngine.speak('Hello phonics', { immediate: true });
    assert.strictEqual(spokenOnTop.length, 0, 'Iframe speakText must NOT route away to window.top when iframe speechSynthesis exists');
    assert.strictEqual(spokenOnIframe.length, 1, 'First speakText must speak synchronously on iframe speechSynthesis');
    assert.strictEqual(spokenOnIframe[0].voice.localService, true, 'speakText must prefer localService=true voice on Android/PWA');

    // Second speak while first is still active on Android -> cancel() + 25ms deferred speak()
    scheduledTimeouts.length = 0;
    mobileEngine.speak('Second word', { immediate: true });
    assert.strictEqual(cancelCountIframe, 1, 'Interrupting active speech must call cancel()');
    assert.strictEqual(spokenOnIframe.length, 1, 'On Android, speak() after cancel() must wait for 25ms handoff instead of same-tick race');
    const handoff = scheduledTimeouts.find((t) => t.ms === 25);
    assert.ok(handoff, 'Android cancel->speak handoff must schedule a 25ms timeout');
    handoff!.fn();
    assert.strictEqual(spokenOnIframe.length, 2, '25ms handoff must execute speak() for the replacement utterance');
    assert.strictEqual(spokenOnIframe[1].text, 'Second word', 'Replacement utterance text must match');

    // 28b. Verify modular site-gestures runtime defers touch-tap audio/TTS to pointerup/touchend AND plays first :tone synchronously
    const siteTimeouts: Array<{ fn: Function; ms: number }> = [];
    const siteSpoken: string[] = [];
    const siteTones: number[] = [];
    let touchPreventDefaultCalled = false;

    const touchEl: any = {
      id: 'word-1',
      getAttribute: (a: string) => (a === 'data-word' ? 'cat' : null),
      hasAttribute: (a: string) => a === 'data-word',
      setAttribute: () => {},
      closest: (sel: string) => (sel === '.book-word' ? touchEl : null),
      style: {},
    };
    const mockStageSvg: any = {
      style: {},
      parentNode: null,
      hasAttribute: () => true,
      setAttribute: () => {},
      appendChild: () => {},
      getScreenCTM: () => null,
      createSVGPoint: () => ({ x: 0, y: 0, matrixTransform: () => ({ x: 0, y: 0 }) }),
      querySelectorAll: () => [],
      querySelector: () => null,
      addEventListener: () => {},
      removeEventListener: () => {},
      focus: () => {},
    };
    const siteEngineMock: any = {
      vars: { activeWord: '' },
      progress: 0,
      muted: false,
      volume: 1,
      audioSynth: { unlock: () => true },
      scene: {
        id: 'touch-audio-test',
        type: 'Slide',
        gestures: [
          { type: 'clickable', target: '.book-word', setVar: 'activeWord', fromAttr: 'data-word', speakAttr: 'data-word', tone: '523.25,659.25' },
        ],
      },
      setVar(k: string, v: any) { this.vars[k] = v; },
      applyBindings() {},
      speak(txt: string) { siteSpoken.push(txt); },
    };
    const sgWin: any = {
      addEventListener: () => {},
      focus: () => {},
    };
    const sgSb: any = {
      window: sgWin,
      document: {
        getElementById: () => null,
        querySelector: () => null,
        createElement: () => ({ setAttribute: () => {}, style: {}, appendChild: () => {}, classList: { add: () => {}, remove: () => {} } }),
        createElementNS: () => ({ setAttribute: () => {}, style: {}, appendChild: () => {}, replaceChildren: () => {} }),
      },
      performance: { now: () => 1000 },
      setTimeout: (fn: Function, ms = 0) => { siteTimeouts.push({ fn, ms }); return siteTimeouts.length; },
      clearTimeout: () => {},
      console, Math, Number, String, Boolean, Array, Object, Set, Map, Date, Function, parseFloat, parseInt, isNaN,
    };
    sgSb.globalThis = sgSb;
    sgSb.self = sgWin;
    loadSiteGesturesRuntimeIntoSandbox(sgSb);

    const sg = new sgSb.window.ASTDirectGestureSubsystem(siteEngineMock);
    sg.playAudioTone = (hz: number) => siteTones.push(hz);
    sg.createTouchRipple = () => {};
    sg.init(mockStageSvg, null);

    // Simulate Android touch tap: pointerdown (pointerType='touch') -> state updates immediately, audio/TTS queued for pointerup
    sg.handlePointerDown({
      target: touchEl,
      clientX: 50,
      clientY: 50,
      pointerId: 7,
      pointerType: 'touch',
      preventDefault: () => { touchPreventDefaultCalled = true; },
    });
    assert.strictEqual(siteEngineMock.vars.activeWord, 'cat', 'Touch pointerdown must still update cartridge state immediately');
    assert.strictEqual(touchPreventDefaultCalled, false, 'Pure :clickable touch tap must not call preventDefault() on pointerdown');
    assert.strictEqual(siteTones.length, 0, 'Touch pointerdown must defer audio tone until pointerup/touchend user activation');
    assert.strictEqual(siteSpoken.length, 0, 'Touch pointerdown must defer TTS speak until pointerup/touchend user activation');

    // Now lift finger (pointerup): first note of chord plays SYNCHRONOUSLY, second note scheduled at 70ms, TTS fires synchronously
    sg.handlePointerUp({ pointerId: 7, pointerType: 'touch' });
    assert.deepStrictEqual(siteTones, [523.25], 'First tone (idx===0) must play synchronously inside pointerup without setTimeout(0)');
    assert.deepStrictEqual(siteSpoken, ['cat'], 'Queued touch TTS must fire synchronously inside pointerup user activation');
    assert.ok(siteTimeouts.some((t) => t.ms === 70), 'Second arpeggio tone (idx===1) must schedule at 70ms');
    // Duplicate touchend after pointerup must NOT double-fire
    sg.handleTouchEnd();
    assert.strictEqual(siteSpoken.length, 1, 'Subsequent touchend must not double-fire already flushed audio/TTS');

    // 28c. Verify pending boot-sound replay on first unlock, muted speech skip, not-allowed top fallback,
    // Chromium desktop cancel->speak handoff, no double TOGGLE_PLAY, and parser gesture/bytecode fixes
    let oscStartedCount = 0;
    class ReplayAudioContext extends MockAudioContext {
      createOscillator() {
        return {
          type: 'square',
          frequency: { setValueAtTime() {}, exponentialRampToValueAtTime() {} },
          connect() {},
          start() { oscStartedCount++; },
          stop() {},
        };
      }
      createGain() {
        return {
          gain: { setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} },
          connect() {},
        };
      }
    }
    allowResumeToRun = false;
    audioWin.AudioContext = ReplayAudioContext;
    delete audioWin.__astSharedAudioCtx;
    const replayEngine = new MobileEngineCtor({ muted: false, voiceEnabled: true });
    replayEngine._playSceneBootSound({ bootSound: 'bbc-beep' });
    assert.strictEqual(oscStartedCount, 0, 'Boot sound must wait while AudioContext is suspended');
    allowResumeToRun = true;
    replayEngine.audioSynth.unlock();
    assert.strictEqual(oscStartedCount, 2, 'Queued BBC boot beep (2 oscillators) must replay once AudioContext unlocks');
    replayEngine.audioSynth.unlock();
    assert.strictEqual(oscStartedCount, 2, 'Replayed boot sound must not fire twice on subsequent unlock()');

    // Muted engine must skip queuing silent SpeechSynthesis utterances
    const spokenBeforeMute = spokenOnIframe.length;
    replayEngine.setMuted(true);
    replayEngine.speak('Should remain silent', { immediate: true });
    assert.strictEqual(spokenOnIframe.length, spokenBeforeMute, 'Muted engine must not enqueue silent SpeechSynthesis utterances');
    replayEngine.setMuted(false);

    // not-allowed error inside iframe with allowTopFallback must retry once on same-origin window.top.speechSynthesis
    const topSpokenBefore = spokenOnTop.length;
    replayEngine.speak('Host Play Narration', { immediate: true, allowTopFallback: true });
    const lastIframeUtt = spokenOnIframe[spokenOnIframe.length - 1];
    assert.ok(lastIframeUtt && typeof lastIframeUtt.onerror === 'function', 'Utterance must attach onerror handler');
    lastIframeUtt.onerror({ error: 'not-allowed' });
    assert.strictEqual(spokenOnTop.length, topSpokenBefore + 1, 'not-allowed iframe speech with parent activation must fall back to same-origin window.top.speechSynthesis');
    assert.strictEqual(spokenOnTop[spokenOnTop.length - 1].text, 'Host Play Narration', 'Fallback utterance text must match');

    // Desktop Chrome UA must also receive 25ms cancel->speak handoff
    audioSb.navigator.userAgent = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36';
    iframeSpeechSynth.speaking = true;
    scheduledTimeouts.length = 0;
    const spokenBeforeDesk = spokenOnIframe.length;
    replayEngine.speak('Desktop Chrome phrase', { immediate: true });
    assert.strictEqual(spokenOnIframe.length, spokenBeforeDesk, 'Desktop Chrome must defer speak() by 25ms after cancel() to avoid Chromium silent drop');
    const deskHandoff = scheduledTimeouts.find((t) => t.ms === 25);
    assert.ok(deskHandoff, 'Desktop Chrome cancel->speak handoff must schedule a 25ms timeout');
    deskHandoff!.fn();
    assert.strictEqual(spokenOnIframe.length, spokenBeforeDesk + 1, 'Desktop Chrome 25ms handoff must execute speak()');

    // Verify ast-parser.js extracts zero-JS gesture speech/attr slots on cartridge-level :gestures
    const parsedGestureScene = audioSb.parseAst(`(:scene :id "g-test" :type "Slide" :title "G"
      (:gestures (
        (:clickable :target ".word" :set-var "activeWord" :from-attr "data-word" :speak-attr "data-word" :speak-var "activeWord" :fallback-var "pageText" :clear-var "tmp" :count 5)
      ))
    )`);
    assert.ok(parsedGestureScene && parsedGestureScene.gestures && parsedGestureScene.gestures.length === 1, 'parseAst must parse cartridge-level :gestures');
    const g0 = parsedGestureScene.gestures[0];
    assert.strictEqual(g0.fromAttr, 'data-word', 'parseAst must extract :from-attr');
    assert.strictEqual(g0.speakAttr, 'data-word', 'parseAst must extract :speak-attr');
    assert.strictEqual(g0.speakVar, 'activeWord', 'parseAst must extract :speak-var');
    assert.strictEqual(g0.fallbackVar, 'pageText', 'parseAst must extract :fallback-var');
    assert.strictEqual(g0.clearVar, 'tmp', 'parseAst must extract :clear-var');
    assert.strictEqual(g0.count, 5, 'parseAst must extract :count');

    // Verify player-ui-events.js guards TOGGLE_PLAY when ast-bridge.js is active (no double-toggle)
    const uiEventsSrc = fs.readFileSync(path.join(process.cwd(), 'static', 'player', 'player-ui-events.js'), 'utf8');
    assert.ok(uiEventsSrc.includes('!window.__astBridgeActive'), 'player-ui-events.js must guard TOGGLE_PLAY/PLAY/PAUSE against double execution when ast-bridge.js is active');
    const bridgeSrc = fs.readFileSync(path.join(process.cwd(), 'static', 'player', 'ast-bridge.js'), 'utf8');
    assert.ok(bridgeSrc.includes('window.__astBridgeActive = true'), 'ast-bridge.js must mark window.__astBridgeActive = true on setup');

    console.log('[✅ PASS] Sim 28: Desktop, Android & iOS/PWA cartridge audio unlock, boot-sound replay, TTS fallbacks, no double TOGGLE_PLAY & touch activation verified.');
    passedTests++;
  }

  // =========================================================================
  // 29. Speech & BSL Cue Pacing Gate, Anti-Skip Clamping & Stale-Speech Guard
  // =========================================================================
  {
    let fakeNow = 10_000;
    const postedMessages: any[] = [];
    const spokenUtt: any[] = [];

    class PacingMockUtterance {
      text: string;
      lang = '';
      rate = 1;
      pitch = 1;
      volume = 1;
      voice: any = null;
      onstart: any = null;
      onend: any = null;
      onerror: any = null;
      onboundary: any = null;
      constructor(text: string) { this.text = text; }
    }

    const pacingSynth: any = {
      speaking: false,
      pending: false,
      paused: false,
      getVoices: () => [{ name: 'Local en-GB', lang: 'en-GB', localService: true }],
      cancel() {
        this.speaking = false;
        this.pending = false;
      },
      resume() { this.paused = false; },
      speak(u: any) {
        this.speaking = true;
        spokenUtt.push(u);
        if (typeof u.onstart === 'function') u.onstart();
      },
    };

    const pacingWin: any = {
      location: { origin: 'https://example.test', search: '' },
      parent: {
        postMessage(msg: any) { postedMessages.push(msg); },
      },
      speechSynthesis: pacingSynth,
      SpeechSynthesisUtterance: PacingMockUtterance,
      addEventListener: () => {},
    };
    pacingWin.top = pacingWin;

    const pacingSb: any = {
      console, Math, Number, String, Boolean, Array, Object, Map, Set, WeakSet,
      ArrayBuffer, DataView, Float32Array, Float64Array, Int32Array, Uint8Array,
      TextDecoder, TextEncoder, RegExp, Error, JSON, URLSearchParams, Function,
      parseInt, parseFloat, isNaN, isFinite,
      Date: { now: () => fakeNow },
      performance: { now: () => fakeNow },
      setTimeout: (fn: Function, ms = 0) => {
        // Execute short debounce / cancel-handoff timers immediately in deterministic pacing tests,
        // skip long stall watchdogs (>500ms) so we control onend explicitly
        if (ms <= 100) fn();
        return 1;
      },
      clearTimeout: () => {},
      requestAnimationFrame: () => 1,
      cancelAnimationFrame: () => {},
      navigator: { userAgent: 'Mozilla/5.0 (X11; Linux x86_64) Gecko/20100101 Firefox/126.0' },
      location: pacingWin.location,
      window: pacingWin,
    };
    pacingSb.globalThis = pacingSb;
    pacingSb.self = pacingWin;
    loadAstPlayerRuntimeIntoSandbox(pacingSb);

    const EngineCtor = pacingSb.ASTVectorPlayerEngine || pacingWin.ASTVectorPlayerEngine;
    const stationsSrc = fs.readFileSync(
      path.join(process.cwd(), 'static', 'cartridges', 'stations-of-the-cross.ast'),
      'utf8'
    );
    const stationsScene = pacingSb.parseAst(stationsSrc);
    assert.ok(stationsScene && stationsScene.subtitles && stationsScene.subtitles.length >= 15, 'stations-of-the-cross.ast must parse all stations');

    const eng = new EngineCtor({ muted: false, voiceEnabled: true, speed: 1.0 });
    eng.initScene(stationsScene);
    const cues = eng._getNarrativeCues();
    assert.ok(cues.length >= 15, 'stations-of-the-cross must expose >= 15 narrative cues');
    const st1End = cues[0].end;
    const st2Start = cues[1].start;
    const st2End = cues[1].end;

    // 29a. Speech hold: start playing Station I; while utterance is still speaking, timeline must HOLD before Station II
    eng.isPlaying = true;
    eng.lastTimestamp = fakeNow;
    eng._cueEnteredAtMs = fakeNow;
    eng.updateActiveKeyframeAndSpeech(false);
    assert.strictEqual(spokenUtt.length, 1, 'Station I speech must trigger immediately');
    assert.strictEqual(eng._isSpeechActive, true, 'Active utterance must set _isSpeechActive = true');

    // Advance 3.0 seconds in 50ms steps while Station I speech is still running (duration is 28s, so Station I would normally end in ~1.96s)
    for (let i = 0; i < 60; i++) {
      fakeNow += 50;
      eng.tick(fakeNow);
    }
    assert.ok(eng.progress < st1End, `Timeline must hold before Station II (${st1End.toFixed(4)}) while Station I speech is still active (got ${eng.progress.toFixed(4)})`);
    assert.ok(eng.progress >= st1End - 0.001, `Timeline must actually reach and hold at the Station I boundary (got ${eng.progress.toFixed(4)})`);
    assert.strictEqual(eng.lastSubtitleIndex, 0, 'Station I must remain active while speaking');

    // Finish Station I speech + pass 550ms breath pause -> must advance cleanly into Station II
    const utt1 = spokenUtt[0];
    pacingSynth.speaking = false;
    utt1.onend();
    assert.strictEqual(eng._isSpeechActive, false, 'onend of active utterance must clear _isSpeechActive');
    for (let i = 0; i < 16; i++) {
      fakeNow += 50;
      eng.tick(fakeNow);
    }
    assert.ok(eng.progress >= st2Start && eng.progress < st2End, `After speech + breath pause, timeline must enter Station II (got ${eng.progress.toFixed(4)})`);
    assert.strictEqual(eng.lastSubtitleIndex, 1, 'Station II subtitle index must be active');
    assert.strictEqual(spokenUtt.length, 2, 'Station II speech must trigger without skipping');

    // 29b. Stale utterance onerror('interrupted') guard:
    // Firing utt1.onerror AFTER utt2 started must NOT clear _isSpeechActive or emit stale SPEECH_END
    const speechEndsBefore = postedMessages.filter((m) => m && m.type === 'SPEECH_END').length;
    utt1.onerror({ error: 'interrupted' });
    assert.strictEqual(eng._isSpeechActive, true, 'Stale cancelled utterance onerror must NOT clear _isSpeechActive for utterance #2');
    const speechEndsAfter = postedMessages.filter((m) => m && m.type === 'SPEECH_END').length;
    assert.strictEqual(speechEndsAfter, speechEndsBefore, 'Stale cancelled utterance must NOT post SPEECH_END');

    // 29c. BSL signing hold: finish spoken Station II, but keep BSL actively signing -> must hold until BSL finishes
    const utt2 = spokenUtt[1];
    pacingSynth.speaking = false;
    utt2.onend();
    eng.setBslSigningState(true, true);
    for (let i = 0; i < 80; i++) {
      fakeNow += 50;
      eng.tick(fakeNow);
    }
    assert.ok(eng.progress < st2End, `Timeline must hold before Station III (${st2End.toFixed(4)}) while BSL interpreter is signing (got ${eng.progress.toFixed(4)})`);
    assert.ok(eng.progress >= st2End - 0.001, `Timeline must hold at Station II boundary while BSL is signing (got ${eng.progress.toFixed(4)})`);
    assert.strictEqual(eng.lastSubtitleIndex, 1, 'Station II must stay active while BSL is signing');

    // Release BSL signing + breath pause -> advances into Station III
    eng.setBslSigningState(true, false);
    for (let i = 0; i < 16; i++) {
      fakeNow += 50;
      eng.tick(fakeNow);
    }
    assert.strictEqual(eng.lastSubtitleIndex, 2, 'Station III must trigger cleanly after BSL finishes signing');

    // 29d. Fast Slide reading floor (even when voice & BSL are both OFF) + Anti-Skip clamping
    const silentEng = new EngineCtor({ muted: true, voiceEnabled: false, speed: 1.0 });
    silentEng.initScene(stationsScene);
    silentEng.isPlaying = true;
    silentEng.lastTimestamp = fakeNow;
    silentEng._cueEnteredAtMs = fakeNow;
    silentEng.updateActiveKeyframeAndSpeech(false);
    // Advance 2.2s in 50ms steps (longer than raw 1.96s Station I slice, shorter than readable floor)
    for (let i = 0; i < 44; i++) {
      fakeNow += 50;
      silentEng.tick(fakeNow);
    }
    assert.strictEqual(silentEng.lastSubtitleIndex, 0, 'Fast Slide deck must hold for readable floor even when voice & BSL are muted');

    // Explicit anti-skip clamp check: a high-speed short scene where a single 50ms frame at 5x speed
    // would advance progress by 0.25 (leaping straight over Cue 2 [0.10..0.20] into Cue 3 [0.20..0.30])
    const rapidScene = pacingSb.parseAst(`(:scene :id "rapid-skip" :type "Film" :title "Rapid" :duration 1.0
      (:subtitles
        (:start 0.00 :end 0.10 :en "One")
        (:start 0.10 :end 0.20 :en "Two")
        (:start 0.20 :end 0.30 :en "Three")
      )
    )`);
    const rapidEng = new EngineCtor({ muted: true, voiceEnabled: false, speed: 5.0 });
    rapidEng.initScene(rapidScene);
    rapidEng.isPlaying = true;
    rapidEng.lastTimestamp = fakeNow;
    rapidEng._cueEnteredAtMs = fakeNow - 10_000;
    rapidEng.updateActiveKeyframeAndSpeech(false);
    assert.strictEqual(rapidEng.lastSubtitleIndex, 0, 'Rapid scene starts at Cue 1');
    fakeNow += 50;
    rapidEng.tick(fakeNow);
    assert.strictEqual(rapidEng.lastSubtitleIndex, 1, 'Anti-skip clamp must land on immediate next cue (Cue 2) instead of leaping across to Cue 3');

    // 29e. Subtitles without matching keyframes must NEVER be silently skipped
    const subOnlyScene = pacingSb.parseAst(`(:scene :id "sub-only" :type "Slide" :title "Sub Only" :duration 9.0
      (:keyframes (
        (:t 0.0 :title "Intro" :rule "Only one keyframe")
      ))
      (:subtitles (
        (:start 0.00 :end 0.33 :en "First caption line.")
        (:start 0.33 :end 0.66 :en "Second caption without keyframe.")
        (:start 0.66 :end 1.00 :en "Third caption without keyframe.")
      ))
    )`);
    const subEng = new EngineCtor({ muted: false, voiceEnabled: true, speed: 1.0 });
    const spokenBeforeSub = spokenUtt.length;
    subEng.initScene(subOnlyScene);
    subEng.seek(0.0);
    subEng.seek(0.4);
    subEng.seek(0.7);
    const newlySpoken = spokenUtt.slice(spokenBeforeSub).map((u) => u.text);
    assert.deepStrictEqual(
      newlySpoken,
      ['First caption line.', 'Second caption without keyframe.', 'Third caption without keyframe.'],
      'All subtitles must fire speech and SUBTITLE_UPDATE even when no keyframe exists at that timestamp'
    );

    // 29f. Decodable book invariants: final page lands at 0.80 (not 1.00), word-tap pauses auto-play
    // and interactive speech does NOT prematurely satisfy timeline pacing
    const patSatSrc = fs.readFileSync(
      path.join(process.cwd(), 'static', 'cartridges', 'reader-pat-sat.ast'),
      'utf8'
    );
    const patSatScene = pacingSb.parseAst(patSatSrc);
    assert.strictEqual(patSatScene.keyframes[4].t, 0.8, 'reader-pat-sat Page 5 keyframe must align with Page 5 subtitle start (0.80)');
    assert.ok(patSatScene.duration >= 30, 'reader-pat-sat must have comfortable early-reader duration (>= 30s)');

    const bookEng = new EngineCtor({ muted: false, voiceEnabled: true, speed: 1.0 });
    bookEng.initScene(patSatScene);
    bookEng.isPlaying = true;
    bookEng._isSlideScene = true;
    bookEng._cueEnteredAtMs = fakeNow;
    bookEng._speechEndedAtMs = 0;

    // Interactive word-tap speech (opts.interactive = true) must NOT stamp _speechEndedAtMs on finish
    const spokenBeforeWord = spokenUtt.length;
    bookEng.speak('mat', { immediate: true, interactive: true });
    const wordUtt = spokenUtt[spokenBeforeWord];
    assert.ok(wordUtt, 'Interactive word tap must speak immediately');
    pacingSynth.speaking = false;
    wordUtt.onend();
    assert.strictEqual(bookEng._speechEndedAtMs, 0, 'Interactive word-tap speech must NOT stamp timeline _speechEndedAtMs');

    // _speakGestureText on an auto-playing Slide must pause auto-play before speaking
    let bookPausedCount = 0;
    const bookSgMockEngine: any = {
      isPlaying: true,
      _isSlideScene: true,
      progress: 0,
      vars: { page: 0, activeWord: '', activePhonemes: '' },
      scene: patSatScene,
      pause() { this.isPlaying = false; bookPausedCount++; },
      seek(t: number) { this.progress = t; },
      speak() {},
      setVar(k: string, v: any) { this.vars[k] = v; },
      applyBindings() {},
      updateComputedVars() {},
    };
    const bookSgWin: any = { addEventListener: () => {}, focus: () => {} };
    const bookSgSb: any = {
      window: bookSgWin,
      document: { getElementById: () => null, querySelector: () => null },
      performance: { now: () => fakeNow },
      setTimeout: (fn: Function) => { fn(); return 1; },
      clearTimeout: () => {},
      console, Math, Number, String, Boolean, Array, Object, Set, Map, Date, Function, parseFloat, parseInt, isNaN,
    };
    bookSgSb.globalThis = bookSgSb;
    bookSgSb.self = bookSgWin;
    loadSiteGesturesRuntimeIntoSandbox(bookSgSb);
    const bookSg = new bookSgSb.window.ASTDirectGestureSubsystem(bookSgMockEngine);
    bookSg._speakGestureText('mat', {});
    assert.strictEqual(bookPausedCount, 1, 'Tapping an interactive word/Sound Out during Slide auto-play must pause auto-play');
    assert.strictEqual(bookSgMockEngine.isPlaying, false, 'Slide must be paused after interactive word tap');

    // Stepping to Page 5 (index 4) of a 5-page subtitled decodable book must seek to 0.80 (not 1.00)
    bookSg._applyGesturePress({ action: 'goto-slide', val: 4, count: 5, var: 'page' }, null, patSatScene);
    assert.strictEqual(bookSgMockEngine.progress, 0.8, 'Jumping to Page 5 of 5 must seek to 0.80 (start of Page 5) instead of 1.00 end-of-book');

    // Verify BSL template keeps HUD telemetry in dedicated #bsl-telemetry-strip outside the avatar SVG overlay
    const bslTplSrc = fs.readFileSync(
      path.join(process.cwd(), 'src', 'surfaces', 'bsl', 'components', 'bsl', 'bslInterpreterTemplate.ts'),
      'utf8'
    );
    assert.ok(bslTplSrc.includes('id="bsl-telemetry-strip"'), 'BSL template must render telemetry in dedicated non-overlapping #bsl-telemetry-strip');
    assert.ok(!bslTplSrc.includes('position:absolute; top:6px;'), 'BSL template must NOT overlay position:absolute top HUD pills over the avatar face');

    console.log('[✅ PASS] Sim 29: Speech/BSL cue pacing hold, stale-speech sequence guard, anti-skip clamping, decodable book sync & unobstructed BSL layout verified.');
    passedTests++;
  }

  return passedTests;
}
