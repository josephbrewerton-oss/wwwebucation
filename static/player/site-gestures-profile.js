/**
 * static/player/site-gestures-profile.js
 *
 * St Joseph's Educational Media Suite — Gesture Profile AST Loader, Skill Compiler & Control Gates
 * Copyright (c) 2026 Joseph Brewerton.
 * SPDX-License-Identifier: AGPL-3.0-or-later OR Commercial-License
 *
 * Extracted peer module for ASTDirectGestureSubsystem (site-gestures.js).
 * Zero external dependencies; loaded strictly before site-gestures.js.
 * Pure generic VM — zero hardcoded cartridge or simulation data.
 * All methods execute with `this` bound to the ASTDirectGestureSubsystem instance.
 */

(function (global) {
  'use strict';

  // <GENERATED_PLAYER_GESTURES_AST_START>
  // Auto-synced from static/player/player-gestures.ast by scripts/sync-gesture-profile.mjs — DO NOT EDIT MANUALLY.
  const DEFAULT_PLAYER_GESTURES_AST = "(:player-gestures :id \"stj-player-gestures\" :version \"1.0\" :stage-space (:width 800 :height 480) (:defaults (:arrow-step :on) (:num-jump :on) (:scrub :on) (:space-play :on) (:quiz-keys :on) (:whiteboard :on) (:xray :on) (:audio :on) (:param-hud :on) (:player-keys :on) (:media-input :on)) (:primitives (:primitive :type \"clickable\" :actions (\"call\" \"step-slide\" \"goto-slide\" \"seek\" \"remediate\" \"reset-drop-zones\" \"viewport-zoom\" \"viewport-pan\" \"viewport-focus\" \"viewport-reset\" \"snapshot-save\" \"snapshot-undo\" \"snapshot-redo\" \"snapshot-clear\" \"fx-set\" \"fx-cycle\" \"fx-clear\" \"text-focus\" \"text-blur\" \"text-clear\" \"text-append\" \"text-backspace\" \"bit-set\" \"bit-clear\" \"bit-toggle\" \"store-save\" \"store-load\" \"store-clear\" \"store-select\" \"timeline-play\" \"timeline-stop\" \"timeline-toggle\" \"timeline-goto\" \"timeline-next\" \"timeline-prev\" \"navigate\" \"load-cartridge\" \"toggle-bsl\" \"toggle-sound\" \"open-tutor\" \"set-render-mode\" \"site-directive\" \"set-var\" \"toggle-var\" \"step-var\" \"speak-var\" \"fallback-var\" \"speak-attr\" \"tone\" \"speak\") :attrs (\"target\" \"when\" \"fn\" \"arg\" \"hit-target\" \"touch-pad\" \"drag-threshold\" \"from-attr\" \"hover-var\" \"press-var\" \"leave-val\" \"hover-tone\" \"on-val\" \"off-val\" \"hold-delay-ms\" \"repeat-ms\" \"hold-rate\" \"timeline\" \"frame\" \"frame-label\" \"play\" \"loop\" \"t\" \"rewind-to\" \"pieces\" \"zones\" \"count-var\" \"drop-var\" \"miss-var\" \"hover-zone-var\" \"zoom-var\" \"x-var\" \"y-var\" \"min-zoom\" \"max-zoom\" \"dx\" \"dy\" \"fx\" \"fy\" \"zoom\" \"width\" \"height\" \"cx\" \"cy\" \"undo-var\" \"redo-var\" \"vars\" \"fx-var\" \"fx-target\" \"presets\" \"text-var\" \"focus-var\" \"max-chars\" \"upper\" \"restrict\" \"bit\" \"mask\" \"slot\" \"slot-var\" \"slots\" \"slot-mask-var\" \"status-var\" \"score-var\" \"best-var\" \"namespace\" \"global\" \"autoload\" \"reset-empty\")) (:primitive :type \"holdable\" :actions (\"hold-var\" \"step-var\" \"timeline-play\" \"timeline-stop\" \"timeline-toggle\" \"timeline-goto\" \"timeline-next\" \"timeline-prev\" \"spawn\" \"grid-step\") :hold-delay-ms 160 :attrs (\"target\" \"when\" \"latch\" \"hover-var\" \"press-var\" \"hit-target\" \"touch-pad\" \"label\" \"state-button\" \"hold-delay-ms\" \"repeat-ms\" \"rate\" \"hold-rate\" \"timeline\" \"frame\" \"frame-label\" \"play\" \"loop\")) (:primitive :type \"hoverable\" :attrs (\"target\" \"when\" \"var\" \"hover-var\" \"press-var\" \"from-attr\" \"val\" \"leave-val\" \"hover-tone\" \"tone\")) (:primitive :type \"contextmenu\" :attrs (\"target\" \"when\" \"action\" \"var\" \"bit\" \"mask\" \"set-var\" \"toggle-var\" \"step-var\" \"from-attr\" \"tone\")) (:primitive :type \"draggable\" :axes (\"x\" \"y\" \"xy\") :modes (\"generic\" \"bind-input\") :attrs (\"target\" \"when\" \"track-target\" \"min-x\" \"max-x\" \"min-y\" \"max-y\" \"step\" \"fine-step\" \"coarse-step\" \"invert\" \"relative\" \"seek\" \"tone\" \"tone-range\" \"touch-pad\" \"touch-snag\" \"drag-threshold\" \"cancel-rollback\" \"label\" \"unit\" \"announce\")) (:primitive :type \"rotatable\" :attrs (\"target\" \"when\" \"cx\" \"cy\" \"var\" \"step\" \"fine-step\" \"coarse-step\" \"tone\" \"tone-range\" \"touch-pad\" \"touch-snag\" \"cancel-rollback\" \"label\" \"unit\" \"announce\")) (:primitive :type \"aimable\" :attrs (\"target\" \"when\" \"cx\" \"cy\" \"angle-var\" \"dist-var\" \"angle-offset\" \"min\" \"max\" \"target-min\" \"target-max\" \"in-zone-var\" \"sweep-var\" \"sweep-rate\" \"stage-aim\" \"track-hover\" \"no-transform\" \"touch-pad\" \"label\")) (:primitive :type \"drop-zone\" :attrs (\"target\" \"when\" \"zones\" \"snap\" \"snap-radius\" \"bring-to-front\" \"lock-on-drop\" \"match-attr\" \"return-on-miss\" \"hover-zone-var\" \"drop-var\" \"drop-val\" \"zone-attr\" \"count-var\" \"miss-var\" \"miss-delta\" \"drop-tone\" \"miss-tone\" \"touch-pad\" \"drag-threshold\" \"cancel-rollback\" \"label\" \"announce\")) (:primitive :type \"trackball\" :attrs (\"target\" \"when\" \"yaw-var\" \"pitch-var\" \"pitch-min\" \"pitch-max\") :default-pitch-min -65 :default-pitch-max 65) (:primitive :type \"key\" :attrs (\"code\" \"key\" \"when\" \"action\" \"fn\" \"arg\" \"delta\" \"count\" \"var\" \"bit\" \"mask\" \"slot\" \"slot-var\" \"slots\" \"slot-mask-var\" \"status-var\" \"score-var\" \"best-var\" \"namespace\" \"global\" \"autoload\" \"reset-empty\" \"timeline\" \"frame\" \"frame-label\" \"play\" \"loop\" \"t\" \"rewind-to\" \"route\" \"preset\" \"prompt\" \"set-var\" \"toggle-var\" \"step-var\" \"hold-var\" \"clear-var\" \"reset-var\" \"reset-val\" \"rate\" \"hold-rate\" \"hold-delay-ms\" \"repeat-ms\" \"tone\" \"speak\" \"speak-var\" \"dx\" \"dy\" \"fx\" \"fy\" \"zoom\" \"zoom-var\" \"x-var\" \"y-var\" \"undo-var\" \"redo-var\" \"vars\" \"fx-var\" \"fx-target\" \"presets\" \"text-var\" \"focus-var\" \"max-chars\" \"upper\" \"restrict\")) (:primitive :type \"sequence\" :attrs (\"id\" \"when\" \"from-target\" \"to-target\" \"from-attr\" \"from-var\" \"to-var\" \"progress-var\" \"timeout-ms\" \"cancel-on-miss\" \"allow-same\" \"action\" \"set-var\" \"toggle-var\" \"step-var\" \"val\" \"val-expr\" \"delta\" \"tone\" \"speak\" \"label\")) (:primitive :type \"chord\" :attrs (\"id\" \"when\" \"code\" \"key\" \"keys\" \"mod\" \"hold-target\" \"target\" \"from-attr\" \"armed-var\" \"chord-assist-ms\" \"action\" \"set-var\" \"toggle-var\" \"step-var\" \"val\" \"val-expr\" \"delta\" \"tone\" \"speak\" \"label\"))) (:media-routes (:route :event \"keydown\" :channel \"key-down\" :switch :media-input :gate \"focus\" :capture-keys (\"Space\" \"Tab\" \"Enter\" \"Backspace\" \"PageUp\" \"PageDown\" \"Home\" \"End\" \"ArrowLeft\" \"ArrowRight\" \"ArrowUp\" \"ArrowDown\")) (:route :event \"keyup\" :channel \"key-up\" :switch :media-input) (:route :event \"pointermove\" :channel \"pointer-move\" :switch :media-input :gate \"whiteboard\" :coords \"svg\" :throttle-ms 15) (:route :event \"pointerdown\" :channel \"pointer-down\" :switch :media-input :gate \"whiteboard\" :coords \"svg\") (:route :event \"pointerup\" :channel \"pointer-up\" :switch :media-input :gate \"whiteboard\" :coords \"svg\") (:route :event \"wheel\" :channel \"wheel\" :switch :media-input :gate \"whiteboard\") (:route :event \"pointercancel\" :channel \"release-all\" :switch :media-input) (:route :event \"blur\" :channel \"release-all\" :switch :media-input)) (:universal-keys (:key :code \"ArrowRight\" :switch :arrow-step :action \"step-primary-var\" :delta 1 :tone 440) (:key :code \"PageDown\" :switch :arrow-step :action \"step-primary-var\" :delta 1 :tone 440) (:key :code \"ArrowLeft\" :switch :arrow-step :action \"step-primary-var\" :delta -1 :tone 440) (:key :code \"PageUp\" :switch :arrow-step :action \"step-primary-var\" :delta -1 :tone 440) (:key :code \"Home\" :switch :arrow-step :action \"jump-primary-min\" :tone 523) (:key :code \"End\" :switch :arrow-step :action \"jump-primary-max\" :tone 523) (:key :code \"Digit1\" :switch :num-jump :action \"set-primary-var\" :val 1 :tone 440) (:key :code \"Digit2\" :switch :num-jump :action \"set-primary-var\" :val 2 :tone 440) (:key :code \"Digit3\" :switch :num-jump :action \"set-primary-var\" :val 3 :tone 440) (:key :code \"Digit4\" :switch :num-jump :action \"set-primary-var\" :val 4 :tone 440) (:key :code \"Digit5\" :switch :num-jump :action \"set-primary-var\" :val 5 :tone 440) (:key :code \"Digit6\" :switch :num-jump :action \"set-primary-var\" :val 6 :tone 440) (:key :code \"Digit7\" :switch :num-jump :action \"set-primary-var\" :val 7 :tone 440) (:key :code \"Digit8\" :switch :num-jump :action \"set-primary-var\" :val 8 :tone 440) (:key :code \"Digit9\" :switch :num-jump :action \"set-primary-var\" :val 9 :tone 440) (:key :code \"Space\" :switch :space-play :action \"toggle-play\") (:key :key \"w\" :switch :whiteboard :action \"toggle-pen\")) (:whiteboard (:tools (:tool :id \"pen\" :icon \"✏️\" :title \"Precision Pen (Smooth 2px-4px)\" :width 3.5 :opacity 1.0 :cap \"round\") (:tool :id \"marker\" :icon \"🖍️\" :title \"Whiteboard Marker (Rich 6px)\" :width 6.0 :opacity 0.92 :cap \"round\") (:tool :id \"highlighter\" :icon \"✨\" :title \"Pedagogical Highlighter (Soft Glow 12px)\" :width 12.0 :opacity 0.45 :cap \"square\" :blend \"multiply\") (:tool :id \"eraser\" :icon \"🧽\" :title \"Smart Stroke Eraser\" :width 24.0 :min-radius 16)) (:widths (2.5 5.5 11.0)) (:palette (:color :name \"Gold\" :hex \"#facc15\") (:color :name \"Cyan\" :hex \"#38bdf8\") (:color :name \"Green\" :hex \"#4ade80\") (:color :name \"Red\" :hex \"#f43f5e\") (:color :name \"Purple\" :hex \"#c084fc\") (:color :name \"White\" :hex \"#ffffff\") (:color :name \"Charcoal\" :hex \"#0f172a\"))) (:sonification (:tone :event \"click\" :freq 520 :wave \"sine\" :duration 0.04 :gain 0.10) (:tone :event \"key\" :freq 440 :wave \"triangle\" :duration 0.04 :gain 0.12) (:tone :event \"grab\" :freq 380 :wave \"triangle\" :duration 0.06 :gain 0.15) (:tone :event \"release\" :freq 440 :wave \"sine\" :duration 0.05 :gain 0.15) (:tone :event \"erase\" :freq 220 :wave \"sine\" :duration 0.04 :gain 0.15) (:tone :event \"undo\" :freq 330 :wave \"sine\" :duration 0.05 :gain 0.15) (:tone :event \"redo\" :freq 523 :wave \"sine\" :duration 0.05 :gain 0.15) (:tone :event \"success\" :freq 659 :wave \"sine\" :duration 0.09 :gain 0.14) (:tone :event \"error\" :freq 220 :wave \"sawtooth\" :duration 0.11 :gain 0.11) (:tone :event \"boundary\" :freq 155 :wave \"triangle\" :duration 0.04 :gain 0.12)) (:skills (:skill :id \"storybook-reader\" :pages 5 :prev-target \"#btn-prev-page\" :next-target \"#btn-next-page\" :dot-target \".page-dot\" :dot-attr \"data-page\" :read-target \"#btn-read-page\" :word-target \".book-word\" :sound-out-target \"#btn-sound-out\" :toggle-sb-target \"#btn-toggle-sb\" :sync-timeline-var \"page\" :sync-count \"{{pages}}\" :sync-clear-var \"activePhonemes\" :sync-reset-var \"activeWord\" :sync-reset-val \"{{hintDefault}}\" :hint-default \"Tap any word above to see & hear its sounds\" (:controls (:param-hud :off)) (:gestures (:key :code \"ArrowLeft\" :action \"step-slide\" :delta -1 :count \"{{pages}}\" :var \"page\" :clear-var \"activePhonemes\" :reset-var \"activeWord\" :reset-val \"{{hintDefault}}\" :tone \"392\") (:key :code \"ArrowRight\" :action \"step-slide\" :delta 1 :count \"{{pages}}\" :var \"page\" :clear-var \"activePhonemes\" :reset-var \"activeWord\" :reset-val \"{{hintDefault}}\" :tone \"523.25\") (:clickable :target \"{{prevTarget}}\" :action \"step-slide\" :delta -1 :count \"{{pages}}\" :var \"page\" :clear-var \"activePhonemes\" :reset-var \"activeWord\" :reset-val \"{{hintDefault}}\" :tone \"392\") (:clickable :target \"{{nextTarget}}\" :action \"step-slide\" :delta 1 :count \"{{pages}}\" :var \"page\" :clear-var \"activePhonemes\" :reset-var \"activeWord\" :reset-val \"{{hintDefault}}\" :tone \"523.25\") (:clickable :target \"{{dotTarget}}\" :action \"goto-slide\" :from-attr \"{{dotAttr}}\" :count \"{{pages}}\" :var \"page\" :clear-var \"activePhonemes\" :reset-var \"activeWord\" :reset-val \"{{hintDefault}}\" :tone \"440\") (:clickable :target \"{{toggleSbTarget}}\" :toggle-var \"showButtons\" :tone \"493.88\") (:clickable :target \"{{readTarget}}\" :speak-var \"pageText\" :tone \"523.25,659.25\") (:clickable :target \"{{wordTarget}}\" :set-var \"activeWord\" :from-attr \"data-hint\" :speak-attr \"data-word\" :tone \"523.25\") (:clickable :target \"{{wordTarget}}\" :set-var \"activePhonemes\" :from-attr \"data-phonemes\") (:clickable :target \"{{soundOutTarget}}\" :speak-var \"activePhonemes\" :fallback-var \"pageText\" :tone \"440,523.25,659.25\"))) (:skill :id \"stage-timeline\" :frames 2 :fps 60 :start-playing 1 (:vars (:var :name \"swf_frame\" :val 1 :min 1 :max \"{{frames}}\") (:var :name \"swf_playing\" :val \"{{startPlaying}}\" :min 0 :max 1) (:var :name \"swf_tick\" :val 0 :min 0 :max 1000000) (:var :name \"stage_anim_acc\" :val 0 :min 0 :max 10)) (:rules (:rule :var \"stage_anim_acc\" :when \"(= swf_playing 1)\" :expr \"(+ stage_anim_acc sim_dt)\") (:rule :var \"swf_frame\" :when \"(and (= swf_playing 1) (>= stage_anim_acc (- (/ 1 {{fps}}) 0.0001)))\" :expr \"(if (>= swf_frame {{frames}}) 1 (+ swf_frame 1))\") (:rule :var \"stage_anim_acc\" :when \"(and (= swf_playing 1) (>= stage_anim_acc (- (/ 1 {{fps}}) 0.0001)))\" :expr \"(- stage_anim_acc (- (/ 1 {{fps}}) 0.0001))\") (:rule :var \"swf_tick\" :expr \"(+ swf_tick 1)\"))) (:skill :id \"frame-timeline\" :timeline \"stage\" :frames 2 :fps 24 :start-frame 1 :start-playing 1 :loop 1 :labels \"\" (:vars (:var :name \"{{timeline}}_frame\" :val \"{{startFrame}}\") (:var :name \"{{timeline}}_playing\" :val \"{{startPlaying}}\") (:var :name \"{{timeline}}_loop\" :val \"{{loop}}\") (:var :name \"{{timeline}}_frames\" :val \"{{frames}}\") (:var :name \"{{timeline}}_tick\" :val 0) (:var :name \"{{timeline}}_acc\" :val 0)) (:rules (:rule :var \"{{timeline}}_acc\" :when \"(= {{timeline}}_playing 1)\" :expr \"(+ {{timeline}}_acc sim_dt)\") (:rule :var \"{{timeline}}_frame\" :when \"(and (= {{timeline}}_playing 1) (>= {{timeline}}_acc (- (/ 1 {{fps}}) 0.0001)))\" :expr \"(if (>= {{timeline}}_frame {{frames}}) (if (= {{timeline}}_loop 1) 1 {{frames}}) (+ {{timeline}}_frame 1))\") (:rule :var \"{{timeline}}_playing\" :when \"(and (= {{timeline}}_playing 1) (= {{timeline}}_loop 0) (>= {{timeline}}_frame {{frames}}))\" :expr \"0\") (:rule :var \"{{timeline}}_acc\" :when \"(or (= {{timeline}}_playing 0) (>= {{timeline}}_acc (- (/ 1 {{fps}}) 0.0001)))\" :expr \"(if (= {{timeline}}_playing 0) 0 (max 0 (- {{timeline}}_acc (- (/ 1 {{fps}}) 0.0001))))\") (:rule :var \"{{timeline}}_tick\" :expr \"(+ {{timeline}}_tick 1)\"))) (:skill :id \"mode-screens\" :mode-var \"mode\" :initial-mode 1 :max-mode 4 :screen1 \"#screen-1\" :screen2 \"#screen-2\" :screen3 \"#screen-3\" :screen4 \"#screen-4\" (:vars (:var :name \"{{modeVar}}\" :val \"{{initialMode}}\" :min 1 :max \"{{maxMode}}\" :step 1)) (:bindings (:target \"{{screen1}}\" :attr \"display\" :expr \"(if (= {{modeVar}} 1) 'inline' 'none')\") (:target \"{{screen2}}\" :attr \"display\" :expr \"(if (= {{modeVar}} 2) 'inline' 'none')\") (:target \"{{screen3}}\" :attr \"display\" :expr \"(if (= {{modeVar}} 3) 'inline' 'none')\") (:target \"{{screen4}}\" :attr \"display\" :expr \"(if (= {{modeVar}} 4) 'inline' 'none')\"))) (:skill :id \"hover-button\" :btn \"btn\" :target \"#{{btn}}\" :up-target \"#{{btn}}-up\" :over-target \"#{{btn}}-over\" :down-target \"#{{btn}}-down\" :hover-tone 660 (:vars (:var :name \"{{btn}}_hover\" :val 0 :min 0 :max 1) (:var :name \"{{btn}}_press\" :val 0 :min 0 :max 1)) (:bindings (:target \"{{upTarget}}\" :attr \"display\" :expr \"(if (and (= {{btn}}_hover 0) (= {{btn}}_press 0)) 'inline' 'none')\") (:target \"{{overTarget}}\" :attr \"display\" :expr \"(if (and (> {{btn}}_hover 0) (= {{btn}}_press 0)) 'inline' 'none')\") (:target \"{{downTarget}}\" :attr \"display\" :expr \"(if (> {{btn}}_press 0) 'inline' 'none')\")) (:gestures (:hoverable :target \"{{target}}\" :hover-var \"{{btn}}_hover\" :press-var \"{{btn}}_press\" :val 1 :leave-val 0 :hover-tone \"{{hoverTone}}\"))) (:skill :id \"state-button\" :btn \"btn\" :target \"#{{btn}}\" :up-target \"#{{btn}}-up\" :over-target \"#{{btn}}-over\" :down-target \"#{{btn}}-down\" :active-target \"#{{btn}}-active\" :hit-target \"#{{btn}}-hit\" :active-var \"{{btn}}_active\" :label \"\" :set-var \"\" :val 1 :toggle-var \"\" :step-var \"\" :delta 1 :action \"\" :timeline \"\" :frame \"\" :frame-label \"\" :play \"\" :tone \"\" :hover-tone 660 (:vars (:var :name \"{{btn}}_hover\" :val 0) (:var :name \"{{btn}}_press\" :val 0) (:var :name \"{{activeVar}}\" :val 0)) (:bindings (:target \"{{upTarget}}\" :attr \"display\" :expr \"(if (and (= {{btn}}_hover 0) (= {{btn}}_press 0) (not {{activeVar}})) 'inline' 'none')\") (:target \"{{overTarget}}\" :attr \"display\" :expr \"(if (and (> {{btn}}_hover 0) (= {{btn}}_press 0) (not {{activeVar}})) 'inline' 'none')\") (:target \"{{downTarget}}\" :attr \"display\" :expr \"(if (> {{btn}}_press 0) 'inline' 'none')\") (:target \"{{activeTarget}}\" :attr \"display\" :expr \"(if (and {{activeVar}} (= {{btn}}_press 0)) 'inline' 'none')\")) (:gestures (:hoverable :target \"{{target}}\" :hit-target \"{{hitTarget}}\" :hover-var \"{{btn}}_hover\" :press-var \"{{btn}}_press\" :val 1 :leave-val 0 :hover-tone \"{{hoverTone}}\") (:clickable :target \"{{target}}\" :hit-target \"{{hitTarget}}\" :state-button true :label \"{{label}}\" :press-var \"{{btn}}_press\" :active-var \"{{activeVar}}\" :set-var \"{{setVar}}\" :val \"{{val}}\" :toggle-var \"{{toggleVar}}\" :step-var \"{{stepVar}}\" :delta \"{{delta}}\" :action \"{{action}}\" :timeline \"{{timeline}}\" :frame \"{{frame}}\" :frame-label \"{{frameLabel}}\" :play \"{{play}}\" :tone \"{{tone}}\" :hold false))) (:skill :id \"hold-button\" :btn \"btn\" :target \"#{{btn}}\" :up-target \"#{{btn}}-up\" :over-target \"#{{btn}}-over\" :down-target \"#{{btn}}-down\" :hit-target \"#{{btn}}-hit\" :hold-var \"{{btn}}_held\" :label \"\" :code \"\" :key \"\" :val 1 :release-val 0 :step-var \"\" :delta 1 :rate \"\" :hold-delay-ms 160 :repeat-ms \"\" :action \"\" :timeline \"\" :frame \"\" :frame-label \"\" :play \"\" :loop \"\" :tone \"\" :hover-tone 660 (:vars (:var :name \"{{btn}}_hover\" :val 0) (:var :name \"{{btn}}_press\" :val 0) (:var :name \"{{holdVar}}\" :val \"{{releaseVal}}\")) (:bindings (:target \"{{upTarget}}\" :attr \"display\" :expr \"(if (and (= {{btn}}_hover 0) (= {{btn}}_press 0) (not (= {{holdVar}} {{val}}))) 'inline' 'none')\") (:target \"{{overTarget}}\" :attr \"display\" :expr \"(if (and (> {{btn}}_hover 0) (= {{btn}}_press 0) (not (= {{holdVar}} {{val}}))) 'inline' 'none')\") (:target \"{{downTarget}}\" :attr \"display\" :expr \"(if (or (> {{btn}}_press 0) (= {{holdVar}} {{val}})) 'inline' 'none')\")) (:gestures (:hoverable :target \"{{target}}\" :hit-target \"{{hitTarget}}\" :hover-var \"{{btn}}_hover\" :press-var \"{{btn}}_press\" :val 1 :leave-val 0 :hover-tone \"{{hoverTone}}\") (:holdable :target \"{{target}}\" :hit-target \"{{hitTarget}}\" :state-button true :label \"{{label}}\" :press-var \"{{btn}}_press\" :hold-var \"{{holdVar}}\" :val \"{{val}}\" :release-val \"{{releaseVal}}\" :step-var \"{{stepVar}}\" :delta \"{{delta}}\" :rate \"{{rate}}\" :hold-delay-ms \"{{holdDelayMs}}\" :repeat-ms \"{{repeatMs}}\" :action \"{{action}}\" :timeline \"{{timeline}}\" :frame \"{{frame}}\" :frame-label \"{{frameLabel}}\" :play \"{{play}}\" :loop \"{{loop}}\" :tone \"{{tone}}\") (:key :code \"{{code}}\" :key \"{{key}}\" :hold-var \"{{holdVar}}\" :val \"{{val}}\" :release-val \"{{releaseVal}}\" :step-var \"{{stepVar}}\" :delta \"{{delta}}\" :rate \"{{rate}}\" :hold-delay-ms \"{{holdDelayMs}}\" :repeat-ms \"{{repeatMs}}\" :action \"{{action}}\" :timeline \"{{timeline}}\" :frame \"{{frame}}\" :frame-label \"{{frameLabel}}\" :play \"{{play}}\" :loop \"{{loop}}\" :tone \"{{tone}}\"))) (:skill :id \"hold-axis\" :axis-name \"axis\" :var \"pos\" :start 0 :min 0 :max 100 :speed 120 :neg-code \"ArrowLeft\" :pos-code \"ArrowRight\" :neg-key \"\" :pos-key \"\" :neg-target \"#btn-{{axisName}}-neg\" :pos-target \"#btn-{{axisName}}-pos\" :neg-label \"Decrease\" :pos-label \"Increase\" (:vars (:var :name \"{{var}}\" :val \"{{start}}\") (:var :name \"{{axisName}}_neg\" :val 0) (:var :name \"{{axisName}}_pos\" :val 0) (:var :name \"{{axisName}}_dir\" :val 0)) (:rules (:rule :var \"{{axisName}}_dir\" :expr \"(- {{axisName}}_pos {{axisName}}_neg)\") (:rule :var \"{{var}}\" :when \"(not (= {{axisName}}_dir 0))\" :expr \"(clamp (+ {{var}} (* {{axisName}}_dir {{speed}} sim_dt)) {{min}} {{max}})\")) (:gestures (:key :code \"{{negCode}}\" :key \"{{negKey}}\" :hold-var \"{{axisName}}_neg\" :val 1 :release-val 0) (:key :code \"{{posCode}}\" :key \"{{posKey}}\" :hold-var \"{{axisName}}_pos\" :val 1 :release-val 0) (:holdable :target \"{{negTarget}}\" :state-button true :label \"{{negLabel}}\" :hold-var \"{{axisName}}_neg\" :val 1 :release-val 0) (:holdable :target \"{{posTarget}}\" :state-button true :label \"{{posLabel}}\" :hold-var \"{{axisName}}_pos\" :val 1 :release-val 0))) (:skill :id \"actor-2d\" :actor \"player\" :target \"#{{actor}}\" :start-x 320 :start-y 240 :min-x 20 :max-x 780 :min-y 20 :max-y 460 (:vars (:var :name \"{{actor}}_x\" :val \"{{startX}}\" :min \"{{minX}}\" :max \"{{maxX}}\") (:var :name \"{{actor}}_y\" :val \"{{startY}}\" :min \"{{minY}}\" :max \"{{maxY}}\") (:var :name \"{{actor}}_rotation\" :val 0 :min -3600 :max 3600) (:var :name \"{{actor}}_scale\" :val 1 :min 0.05 :max 10) (:var :name \"{{actor}}_alpha\" :val 100 :min 0 :max 100) (:var :name \"{{actor}}_visible\" :val 1 :min 0 :max 1)) (:bindings (:target \"{{target}}\" :attr \"transform\" :expr \"(str 'translate(' {{actor}}_x ', ' {{actor}}_y ') rotate(' {{actor}}_rotation ') scale(' {{actor}}_scale ')')\") (:target \"{{target}}\" :attr \"opacity\" :expr \"(/ {{actor}}_alpha 100)\") (:target \"{{target}}\" :attr \"display\" :expr \"(if (> {{actor}}_visible 0) 'inline' 'none')\"))) (:skill :id \"wasd-mover\" :extends \"actor-2d\" :speed 6 :key-prefix \"key\" (:controls (:space-play :off)) (:vars (:var :name \"{{keyPrefix}}_w\" :val 0 :min 0 :max 1) (:var :name \"{{keyPrefix}}_a\" :val 0 :min 0 :max 1) (:var :name \"{{keyPrefix}}_s\" :val 0 :min 0 :max 1) (:var :name \"{{keyPrefix}}_d\" :val 0 :min 0 :max 1)) (:rules (:rule :var \"{{actor}}_x\" :when \"(= {{keyPrefix}}_a 1)\" :expr \"(clamp (- {{actor}}_x (* {{speed}} sim_scale)) {{minX}} {{maxX}})\") (:rule :var \"{{actor}}_x\" :when \"(= {{keyPrefix}}_d 1)\" :expr \"(clamp (+ {{actor}}_x (* {{speed}} sim_scale)) {{minX}} {{maxX}})\") (:rule :var \"{{actor}}_y\" :when \"(= {{keyPrefix}}_w 1)\" :expr \"(clamp (- {{actor}}_y (* {{speed}} sim_scale)) {{minY}} {{maxY}})\") (:rule :var \"{{actor}}_y\" :when \"(= {{keyPrefix}}_s 1)\" :expr \"(clamp (+ {{actor}}_y (* {{speed}} sim_scale)) {{minY}} {{maxY}})\")) (:gestures (:key :code \"KeyA\" :hold-var \"{{keyPrefix}}_a\" :val 1 :release-val 0) (:key :code \"KeyD\" :hold-var \"{{keyPrefix}}_d\" :val 1 :release-val 0) (:key :code \"KeyW\" :hold-var \"{{keyPrefix}}_w\" :val 1 :release-val 0) (:key :code \"KeyS\" :hold-var \"{{keyPrefix}}_s\" :val 1 :release-val 0))) (:skill :id \"arrow-mover\" :extends \"actor-2d\" :speed 8 :key-prefix \"key\" (:controls (:arrow-step :off) (:space-play :off)) (:vars (:var :name \"{{keyPrefix}}_left\" :val 0 :min 0 :max 1) (:var :name \"{{keyPrefix}}_right\" :val 0 :min 0 :max 1) (:var :name \"{{keyPrefix}}_up\" :val 0 :min 0 :max 1) (:var :name \"{{keyPrefix}}_down\" :val 0 :min 0 :max 1)) (:rules (:rule :var \"{{actor}}_x\" :when \"(= {{keyPrefix}}_left 1)\" :expr \"(clamp (- {{actor}}_x (* {{speed}} sim_scale)) {{minX}} {{maxX}})\") (:rule :var \"{{actor}}_x\" :when \"(= {{keyPrefix}}_right 1)\" :expr \"(clamp (+ {{actor}}_x (* {{speed}} sim_scale)) {{minX}} {{maxX}})\") (:rule :var \"{{actor}}_y\" :when \"(= {{keyPrefix}}_up 1)\" :expr \"(clamp (- {{actor}}_y (* {{speed}} sim_scale)) {{minY}} {{maxY}})\") (:rule :var \"{{actor}}_y\" :when \"(= {{keyPrefix}}_down 1)\" :expr \"(clamp (+ {{actor}}_y (* {{speed}} sim_scale)) {{minY}} {{maxY}})\")) (:gestures (:key :code \"ArrowLeft\" :hold-var \"{{keyPrefix}}_left\" :val 1 :release-val 0) (:key :code \"ArrowRight\" :hold-var \"{{keyPrefix}}_right\" :val 1 :release-val 0) (:key :code \"ArrowUp\" :hold-var \"{{keyPrefix}}_up\" :val 1 :release-val 0) (:key :code \"ArrowDown\" :hold-var \"{{keyPrefix}}_down\" :val 1 :release-val 0))) (:skill :id \"health-combat\" :hp-var \"enemy_hp\" :ko-var \"ko\" :max-hp 100 :damage 25 :attack-btn \"#btn-attack\" :attack-key \"KeyJ\" :timeline \"swf\" :ko-frame-var \"{{timeline}}_frame\" :ko-playing-var \"{{timeline}}_playing\" :ko-frame 3 (:vars (:var :name \"{{hpVar}}\" :val \"{{maxHp}}\" :min -100 :max \"{{maxHp}}\") (:var :name \"{{koVar}}\" :val 0 :min 0 :max 1)) (:rules (:rule :var \"{{koVar}}\" :on-enter \"(< {{hpVar}} 1)\" :expr \"1\") (:rule :var \"{{koFrameVar}}\" :on-enter \"(< {{hpVar}} 1)\" :expr \"{{koFrame}}\") (:rule :var \"{{koPlayingVar}}\" :on-enter \"(< {{hpVar}} 1)\" :expr \"0\")) (:gestures (:clickable :target \"{{attackBtn}}\" :set-var \"{{hpVar}}\" :val-expr \"(- {{hpVar}} {{damage}})\") (:key :code \"{{attackKey}}\" :set-var \"{{hpVar}}\" :val-expr \"(- {{hpVar}} {{damage}})\"))) (:skill :id \"projectile-shooter\" :actor \"ship\" :proj \"bullet\" :proj-target \"#{{proj}}\" :enemy \"enemy\" :proj-speed 18 :hit-radius 32 :score-var \"score\" :points 10 :fire-key \"Space\" :fire-var \"key_fire\" (:vars (:var :name \"{{proj}}_x\" :val 0 :min -200 :max 1000) (:var :name \"{{proj}}_y\" :val 0 :min -200 :max 1000) (:var :name \"{{proj}}_visible\" :val 0 :min 0 :max 1) (:var :name \"{{scoreVar}}\" :val 0 :min 0 :max 999999) (:var :name \"{{fireVar}}\" :val 0 :min 0 :max 1)) (:bindings (:target \"{{projTarget}}\" :attr \"transform\" :expr \"(str 'translate(' {{proj}}_x ', ' {{proj}}_y ')')\") (:target \"{{projTarget}}\" :attr \"display\" :expr \"(if (> {{proj}}_visible 0) 'inline' 'none')\")) (:rules (:rule :var \"{{proj}}_x\" :when \"(and (= {{fireVar}} 1) (= {{proj}}_visible 0))\" :expr \"{{actor}}_x\") (:rule :var \"{{proj}}_y\" :when \"(and (= {{fireVar}} 1) (= {{proj}}_visible 0))\" :expr \"{{actor}}_y\") (:rule :var \"{{proj}}_visible\" :when \"(and (= {{fireVar}} 1) (= {{proj}}_visible 0))\" :expr \"1\") (:rule :var \"{{proj}}_y\" :when \"(> {{proj}}_visible 0)\" :expr \"(- {{proj}}_y (* {{projSpeed}} sim_scale))\") (:rule :var \"{{proj}}_visible\" :when \"(< {{proj}}_y -10)\" :expr \"0\") (:rule :var \"{{scoreVar}}\" :when \"(and (> {{proj}}_visible 0) (< (abs (- {{proj}}_x {{enemy}}_x)) {{hitRadius}}) (< (abs (- {{proj}}_y {{enemy}}_y)) {{hitRadius}}))\" :expr \"(+ {{scoreVar}} {{points}})\") (:rule :var \"{{proj}}_visible\" :when \"(and (> {{proj}}_visible 0) (< (abs (- {{proj}}_x {{enemy}}_x)) {{hitRadius}}) (< (abs (- {{proj}}_y {{enemy}}_y)) {{hitRadius}}))\" :expr \"0\")) (:gestures (:key :code \"{{fireKey}}\" :hold-var \"{{fireVar}}\" :val 1 :release-val 0))) (:skill :id \"entity-pool\" :actor \"ship\" :pool \"shot\" :enemy \"enemy\" :speed 14 :hit-radius 32 :score-var \"score\" :points 10 :fire-key \"Space\" :fire-var \"key_pool_fire\" :cooldown 0.15 (:vars (:var :name \"{{pool}}_idx\" :val 0 :min 0 :max 3) (:var :name \"{{pool}}_cd\" :val 0 :min 0 :max 10) (:var :name \"{{pool}}_fire_now\" :val 0 :min 0 :max 1) (:var :name \"{{pool}}_0_x\" :val 0 :min -200 :max 1000) (:var :name \"{{pool}}_0_y\" :val -100 :min -200 :max 1000) (:var :name \"{{pool}}_0_visible\" :val 0 :min 0 :max 1) (:var :name \"{{pool}}_1_x\" :val 0 :min -200 :max 1000) (:var :name \"{{pool}}_1_y\" :val -100 :min -200 :max 1000) (:var :name \"{{pool}}_1_visible\" :val 0 :min 0 :max 1) (:var :name \"{{pool}}_2_x\" :val 0 :min -200 :max 1000) (:var :name \"{{pool}}_2_y\" :val -100 :min -200 :max 1000) (:var :name \"{{pool}}_2_visible\" :val 0 :min 0 :max 1) (:var :name \"{{pool}}_3_x\" :val 0 :min -200 :max 1000) (:var :name \"{{pool}}_3_y\" :val -100 :min -200 :max 1000) (:var :name \"{{pool}}_3_visible\" :val 0 :min 0 :max 1) (:var :name \"{{scoreVar}}\" :val 0 :min 0 :max 999999) (:var :name \"{{fireVar}}\" :val 0 :min 0 :max 1)) (:bindings (:target \"#{{pool}}_0\" :attr \"transform\" :expr \"(str 'translate(' {{pool}}_0_x ', ' {{pool}}_0_y ')')\") (:target \"#{{pool}}_0\" :attr \"display\" :expr \"(if (> {{pool}}_0_visible 0) 'inline' 'none')\") (:target \"#{{pool}}_1\" :attr \"transform\" :expr \"(str 'translate(' {{pool}}_1_x ', ' {{pool}}_1_y ')')\") (:target \"#{{pool}}_1\" :attr \"display\" :expr \"(if (> {{pool}}_1_visible 0) 'inline' 'none')\") (:target \"#{{pool}}_2\" :attr \"transform\" :expr \"(str 'translate(' {{pool}}_2_x ', ' {{pool}}_2_y ')')\") (:target \"#{{pool}}_2\" :attr \"display\" :expr \"(if (> {{pool}}_2_visible 0) 'inline' 'none')\") (:target \"#{{pool}}_3\" :attr \"transform\" :expr \"(str 'translate(' {{pool}}_3_x ', ' {{pool}}_3_y ')')\") (:target \"#{{pool}}_3\" :attr \"display\" :expr \"(if (> {{pool}}_3_visible 0) 'inline' 'none')\")) (:rules (:rule :var \"{{pool}}_cd\" :when \"(> {{pool}}_cd 0)\" :expr \"(max 0 (- {{pool}}_cd sim_dt))\") (:rule :var \"{{pool}}_fire_now\" :expr \"(if (and (= {{fireVar}} 1) (<= {{pool}}_cd 0.0001)) 1 0)\") (:rule :var \"{{pool}}_0_x\" :when \"(and (= {{pool}}_fire_now 1) (= {{pool}}_idx 0))\" :expr \"{{actor}}_x\") (:rule :var \"{{pool}}_0_y\" :when \"(and (= {{pool}}_fire_now 1) (= {{pool}}_idx 0))\" :expr \"{{actor}}_y\") (:rule :var \"{{pool}}_0_visible\" :when \"(and (= {{pool}}_fire_now 1) (= {{pool}}_idx 0))\" :expr \"1\") (:rule :var \"{{pool}}_1_x\" :when \"(and (= {{pool}}_fire_now 1) (= {{pool}}_idx 1))\" :expr \"{{actor}}_x\") (:rule :var \"{{pool}}_1_y\" :when \"(and (= {{pool}}_fire_now 1) (= {{pool}}_idx 1))\" :expr \"{{actor}}_y\") (:rule :var \"{{pool}}_1_visible\" :when \"(and (= {{pool}}_fire_now 1) (= {{pool}}_idx 1))\" :expr \"1\") (:rule :var \"{{pool}}_2_x\" :when \"(and (= {{pool}}_fire_now 1) (= {{pool}}_idx 2))\" :expr \"{{actor}}_x\") (:rule :var \"{{pool}}_2_y\" :when \"(and (= {{pool}}_fire_now 1) (= {{pool}}_idx 2))\" :expr \"{{actor}}_y\") (:rule :var \"{{pool}}_2_visible\" :when \"(and (= {{pool}}_fire_now 1) (= {{pool}}_idx 2))\" :expr \"1\") (:rule :var \"{{pool}}_3_x\" :when \"(and (= {{pool}}_fire_now 1) (= {{pool}}_idx 3))\" :expr \"{{actor}}_x\") (:rule :var \"{{pool}}_3_y\" :when \"(and (= {{pool}}_fire_now 1) (= {{pool}}_idx 3))\" :expr \"{{actor}}_y\") (:rule :var \"{{pool}}_3_visible\" :when \"(and (= {{pool}}_fire_now 1) (= {{pool}}_idx 3))\" :expr \"1\") (:rule :var \"{{pool}}_idx\" :when \"(= {{pool}}_fire_now 1)\" :expr \"(% (+ {{pool}}_idx 1) 4)\") (:rule :var \"{{pool}}_cd\" :when \"(= {{pool}}_fire_now 1)\" :expr \"{{cooldown}}\") (:rule :var \"{{pool}}_0_y\" :when \"(> {{pool}}_0_visible 0)\" :expr \"(- {{pool}}_0_y (* {{speed}} sim_scale))\") (:rule :var \"{{pool}}_1_y\" :when \"(> {{pool}}_1_visible 0)\" :expr \"(- {{pool}}_1_y (* {{speed}} sim_scale))\") (:rule :var \"{{pool}}_2_y\" :when \"(> {{pool}}_2_visible 0)\" :expr \"(- {{pool}}_2_y (* {{speed}} sim_scale))\") (:rule :var \"{{pool}}_3_y\" :when \"(> {{pool}}_3_visible 0)\" :expr \"(- {{pool}}_3_y (* {{speed}} sim_scale))\") (:rule :var \"{{pool}}_0_visible\" :when \"(< {{pool}}_0_y -10)\" :expr \"0\") (:rule :var \"{{pool}}_1_visible\" :when \"(< {{pool}}_1_y -10)\" :expr \"0\") (:rule :var \"{{pool}}_2_visible\" :when \"(< {{pool}}_2_y -10)\" :expr \"0\") (:rule :var \"{{pool}}_3_visible\" :when \"(< {{pool}}_3_y -10)\" :expr \"0\") (:rule :var \"{{scoreVar}}\" :when \"(and (> {{pool}}_0_visible 0) (< (abs (- {{pool}}_0_x {{enemy}}_x)) {{hitRadius}}) (< (abs (- {{pool}}_0_y {{enemy}}_y)) {{hitRadius}}))\" :expr \"(+ {{scoreVar}} {{points}})\") (:rule :var \"{{pool}}_0_visible\" :when \"(and (> {{pool}}_0_visible 0) (< (abs (- {{pool}}_0_x {{enemy}}_x)) {{hitRadius}}) (< (abs (- {{pool}}_0_y {{enemy}}_y)) {{hitRadius}}))\" :expr \"0\") (:rule :var \"{{scoreVar}}\" :when \"(and (> {{pool}}_1_visible 0) (< (abs (- {{pool}}_1_x {{enemy}}_x)) {{hitRadius}}) (< (abs (- {{pool}}_1_y {{enemy}}_y)) {{hitRadius}}))\" :expr \"(+ {{scoreVar}} {{points}})\") (:rule :var \"{{pool}}_1_visible\" :when \"(and (> {{pool}}_1_visible 0) (< (abs (- {{pool}}_1_x {{enemy}}_x)) {{hitRadius}}) (< (abs (- {{pool}}_1_y {{enemy}}_y)) {{hitRadius}}))\" :expr \"0\") (:rule :var \"{{scoreVar}}\" :when \"(and (> {{pool}}_2_visible 0) (< (abs (- {{pool}}_2_x {{enemy}}_x)) {{hitRadius}}) (< (abs (- {{pool}}_2_y {{enemy}}_y)) {{hitRadius}}))\" :expr \"(+ {{scoreVar}} {{points}})\") (:rule :var \"{{pool}}_2_visible\" :when \"(and (> {{pool}}_2_visible 0) (< (abs (- {{pool}}_2_x {{enemy}}_x)) {{hitRadius}}) (< (abs (- {{pool}}_2_y {{enemy}}_y)) {{hitRadius}}))\" :expr \"0\") (:rule :var \"{{scoreVar}}\" :when \"(and (> {{pool}}_3_visible 0) (< (abs (- {{pool}}_3_x {{enemy}}_x)) {{hitRadius}}) (< (abs (- {{pool}}_3_y {{enemy}}_y)) {{hitRadius}}))\" :expr \"(+ {{scoreVar}} {{points}})\") (:rule :var \"{{pool}}_3_visible\" :when \"(and (> {{pool}}_3_visible 0) (< (abs (- {{pool}}_3_x {{enemy}}_x)) {{hitRadius}}) (< (abs (- {{pool}}_3_y {{enemy}}_y)) {{hitRadius}}))\" :expr \"0\")) (:gestures (:key :code \"{{fireKey}}\" :hold-var \"{{fireVar}}\" :val 1 :release-val 0))) (:skill :id \"arcade-shooter\" :extends (\"stage-timeline\" \"arrow-mover\" \"projectile-shooter\") :actor \"ship\" :target \"#ship\" :start-x 320 :start-y 400 :speed 8) (:skill :id \"arena-fighter\" :extends (\"stage-timeline\" \"wasd-mover\" \"health-combat\") :actor \"fighter1\" :target \"#fighter1\" :start-x 180 :start-y 300 :speed 10 :hp-var \"p2_hp\" :damage 35) (:skill :id \"actor-phase-rig\" :extends \"actor-2d\" :actor \"enemy\" :target \"#{{actor}}\" :phase-0 \"#{{actor}}-phase-0\" :phase-1 \"#{{actor}}-phase-1\" :phase-2 \"#{{actor}}-phase-2\" :phase-3 \"#{{actor}}-phase-3\" :phase-count 4 :max-phase 3 :initial-phase 0 :phase-dur 2.0 :auto-cycle 0 :loop 1 :step-key \"\" :step-target \"\" (:vars (:var :name \"{{actor}}_phase\" :val \"{{initialPhase}}\") (:var :name \"{{actor}}_phase_t\" :val 0) (:var :name \"{{actor}}_phase_auto\" :val \"{{autoCycle}}\")) (:bindings (:target \"{{phase0}}\" :attr \"display\" :expr \"(if (= {{actor}}_phase 0) 'inline' 'none')\") (:target \"{{phase1}}\" :attr \"display\" :expr \"(if (= {{actor}}_phase 1) 'inline' 'none')\") (:target \"{{phase2}}\" :attr \"display\" :expr \"(if (= {{actor}}_phase 2) 'inline' 'none')\") (:target \"{{phase3}}\" :attr \"display\" :expr \"(if (= {{actor}}_phase 3) 'inline' 'none')\")) (:rules (:rule :var \"{{actor}}_phase_t\" :when \"(= {{actor}}_phase_auto 1)\" :expr \"(+ {{actor}}_phase_t sim_dt)\") (:rule :var \"{{actor}}_phase\" :when \"(and (= {{actor}}_phase_auto 1) (>= {{actor}}_phase_t {{phaseDur}}))\" :expr \"(if (>= (+ {{actor}}_phase 1) {{phaseCount}}) (if (= {{loop}} 1) 0 {{maxPhase}}) (+ {{actor}}_phase 1))\") (:rule :var \"{{actor}}_phase_t\" :when \"(and (= {{actor}}_phase_auto 1) (>= {{actor}}_phase_t {{phaseDur}}))\" :expr \"0\")) (:gestures (:key :code \"{{stepKey}}\" :step-var \"{{actor}}_phase\" :delta 1 :min 0 :max \"{{maxPhase}}\") (:clickable :target \"{{stepTarget}}\" :step-var \"{{actor}}_phase\" :delta 1 :min 0 :max \"{{maxPhase}}\"))) (:skill :id \"morph-mask-reveal\" :mask \"beam\" :target \"#{{mask}}-path\" :start-d \"M 0 0 L 100 0 L 100 10 L 0 10 Z\" :end-d \"M 0 0 L 100 0 L 100 120 L 0 120 Z\" :speed 1.2 :auto-cycle 0 :initial-active 0 :trigger-key \"\" :trigger-target \"\" (:vars (:var :name \"{{mask}}_active\" :val \"{{initialActive}}\") (:var :name \"{{mask}}_dir\" :val 1) (:var :name \"{{mask}}_ratio\" :val 0)) (:bindings (:target \"{{target}}\" :attr \"d\" :expr \"(morph-path '{{startD}}' '{{endD}}' {{mask}}_ratio)\")) (:rules (:rule :var \"{{mask}}_ratio\" :when \"(and (= {{mask}}_active 1) (= {{autoCycle}} 0))\" :expr \"(clamp (+ {{mask}}_ratio (* {{speed}} sim_dt)) 0 1)\") (:rule :var \"{{mask}}_ratio\" :when \"(and (= {{mask}}_active 0) (= {{autoCycle}} 0) (> {{mask}}_ratio 0))\" :expr \"(clamp (- {{mask}}_ratio (* {{speed}} sim_dt)) 0 1)\") (:rule :var \"{{mask}}_ratio\" :when \"(= {{autoCycle}} 1)\" :expr \"(clamp (+ {{mask}}_ratio (* {{mask}}_dir {{speed}} sim_dt)) 0 1)\") (:rule :var \"{{mask}}_dir\" :when \"(and (= {{autoCycle}} 1) (>= {{mask}}_ratio 1))\" :expr \"-1\") (:rule :var \"{{mask}}_dir\" :when \"(and (= {{autoCycle}} 1) (<= {{mask}}_ratio 0))\" :expr \"1\")) (:gestures (:key :code \"{{triggerKey}}\" :toggle-var \"{{mask}}_active\") (:clickable :target \"{{triggerTarget}}\" :toggle-var \"{{mask}}_active\"))) (:skill :id \"arcade-wave-loop\" :extends (\"stage-timeline\" \"arrow-mover\" \"entity-pool\") :actor \"ship\" :target \"#ship\" :pool \"shot\" :enemy \"enemy\" :start-x 320 :start-y 400 :speed 8 :mode-var \"game_mode\" :lives-var \"lives\" :start-lives 3 :start-key \"Enter\" :enemy-hit-radius 28 (:vars (:var :name \"{{modeVar}}\" :val 1) (:var :name \"{{livesVar}}\" :val \"{{startLives}}\") (:var :name \"{{enemy}}_x\" :val 320) (:var :name \"{{enemy}}_y\" :val 80)) (:rules (:rule :var \"{{livesVar}}\" :on-enter \"(and (= {{modeVar}} 2) (< (abs (- {{actor}}_x {{enemy}}_x)) {{enemyHitRadius}}) (< (abs (- {{actor}}_y {{enemy}}_y)) {{enemyHitRadius}}))\" :expr \"(max 0 (- {{livesVar}} 1))\") (:rule :var \"{{modeVar}}\" :on-enter \"(and (= {{modeVar}} 2) (<= {{livesVar}} 0))\" :expr \"3\")) (:gestures (:key :code \"{{startKey}}\" :set-var \"{{modeVar}}\" :val 2))) (:skill :id \"stepped-pager\" :var \"slide\" :count 5 :prev-target \"#btn-prev-slide\" :next-target \"#btn-next-slide\" :dot-target \".slide-dot\" :dot-attr \"data-slide\" :read-target \"#btn-read-slide\" :speak-var \"slideText\" (:controls (:param-hud :off) (:space-play :off)) (:vars (:var :name \"{{var}}\" :val 0 :min 0 :max \"{{maxIndex}}\" :step 1)) (:gestures (:key :code \"ArrowLeft\" :action \"step-slide\" :delta -1 :count \"{{count}}\" :var \"{{var}}\" :tone \"392\") (:key :code \"PageUp\" :action \"step-slide\" :delta -1 :count \"{{count}}\" :var \"{{var}}\" :tone \"392\") (:key :code \"ArrowRight\" :action \"step-slide\" :delta 1 :count \"{{count}}\" :var \"{{var}}\" :tone \"523.25\") (:key :code \"PageDown\" :action \"step-slide\" :delta 1 :count \"{{count}}\" :var \"{{var}}\" :tone \"523.25\") (:key :code \"Home\" :action \"goto-slide\" :val 0 :count \"{{count}}\" :var \"{{var}}\" :tone \"440\") (:key :code \"End\" :action \"goto-slide\" :val \"{{maxIndex}}\" :count \"{{count}}\" :var \"{{var}}\" :tone \"587.33\") (:key :code \"KeyR\" :speak-var \"{{speakVar}}\" :tone \"523.25,659.25\") (:clickable :target \"{{prevTarget}}\" :action \"step-slide\" :delta -1 :count \"{{count}}\" :var \"{{var}}\" :tone \"392\") (:clickable :target \"{{nextTarget}}\" :action \"step-slide\" :delta 1 :count \"{{count}}\" :var \"{{var}}\" :tone \"523.25\") (:clickable :target \"{{dotTarget}}\" :action \"goto-slide\" :from-attr \"{{dotAttr}}\" :count \"{{count}}\" :var \"{{var}}\" :tone \"440\") (:clickable :target \"{{readTarget}}\" :speak-var \"{{speakVar}}\" :tone \"523.25,659.25\"))) (:skill :id \"slide-deck\" :extends \"stepped-pager\" :slides 5 :count \"{{slides}}\" :var \"slide\" :sync-timeline-var \"slide\" :sync-count \"{{slides}}\" :notes-default \"\" (:vars (:var :name \"showNotes\" :val 0 :min 0 :max 1)) (:gestures (:key :code \"KeyN\" :toggle-var \"showNotes\" :tone \"493.88\") (:clickable :target \"#btn-toggle-notes\" :toggle-var \"showNotes\" :tone \"493.88\"))) (:skill :id \"hotspot-diagram\" :pins 5 :prev-target \"#btn-prev-pin\" :next-target \"#btn-next-pin\" :pin-target \".hotspot-pin\" :read-target \"#btn-read-pin\" :reset-target \"#btn-reset-pins\" :hint-default \"Select any numbered hotspot to inspect its role and safety details.\" (:controls (:param-hud :off) (:space-play :off)) (:vars (:var :name \"activePin\" :val 1 :min 1 :max \"{{pins}}\" :step 1) (:var :name \"activeTitle\" :val \"Overview\") (:var :name \"activeDetail\" :val \"{{hintDefault}}\")) (:gestures (:key :code \"ArrowLeft\" :step-var \"activePin\" :delta -1 :hold false :tone \"392\") (:key :code \"ArrowRight\" :step-var \"activePin\" :delta 1 :hold false :tone \"523.25\") (:key :code \"KeyR\" :speak-var \"pinSpeakText\" :fallback-var \"activeDetail\" :tone \"523.25,659.25\") (:clickable :target \"{{prevTarget}}\" :step-var \"activePin\" :delta -1 :hold false :tone \"392\") (:clickable :target \"{{nextTarget}}\" :step-var \"activePin\" :delta 1 :hold false :tone \"523.25\") (:clickable :target \"{{pinTarget}}\" :set-var \"activePin\" :from-attr \"data-pin\" :tone \"523.25\") (:clickable :target \"{{pinTarget}}\" :set-var \"activeTitle\" :from-attr \"data-title\") (:clickable :target \"{{pinTarget}}\" :set-var \"activeDetail\" :from-attr \"data-detail\" :speak-attr \"data-title\") (:clickable :target \"{{readTarget}}\" :speak-var \"pinSpeakText\" :fallback-var \"activeDetail\" :tone \"523.25,659.25\") (:clickable :target \"{{resetTarget}}\" (:seq (:set-var \"activePin\" :val 1) (:set-var \"activeTitle\" :val \"Overview\") (:set-var \"activeDetail\" :val \"{{hintDefault}}\"))))) (:skill :id \"scenario-quiz\" :questions 4 :sync-timeline-var \"qIndex\" :sync-count \"{{questions}}\" :prompt-default \"Select the best response below to check your decision.\" (:controls (:param-hud :off) (:space-play :off) (:arrow-step :off) (:num-jump :off)) (:vars (:var :name \"qIndex\" :val 0 :min 0 :max \"{{maxIndex}}\" :step 1) (:var :name \"selectedOpt\" :val -1 :min -1 :max 4) (:var :name \"answered\" :val 0 :min 0 :max 1) (:var :name \"isCorrect\" :val 0 :min 0 :max 1) (:var :name \"score\" :val 0 :min 0 :max \"{{questions}}\") (:var :name \"completed\" :val 0 :min 0 :max \"{{questions}}\") (:var :name \"feedback\" :val \"{{promptDefault}}\")) (:gestures (:clickable :target \".choice-correct\" :if \"(= answered 0)\" :step-var \"score\" :delta 1 :hold false :tone \"523.25,659.25\") (:clickable :target \".choice-wrong\" :if \"(= answered 0)\" :tone \"220\") (:clickable :target \".choice-btn\" :if \"(= answered 0)\" :set-var \"selectedOpt\" :from-attr \"data-opt\") (:clickable :target \".choice-btn\" :if \"(= answered 0)\" :set-var \"isCorrect\" :from-attr \"data-correct\") (:clickable :target \".choice-btn\" :if \"(= answered 0)\" :set-var \"feedback\" :from-attr \"data-feedback\" :speak-attr \"data-feedback\") (:clickable :target \".choice-btn\" :if \"(= answered 0)\" :step-var \"completed\" :delta 1 :hold false) (:clickable :target \".choice-btn\" :if \"(= answered 0)\" :set-var \"answered\" :val 1) (:clickable :target \"#btn-next-q\" :action \"step-slide\" :delta 1 :count \"{{questions}}\" :var \"qIndex\" :reset-var \"feedback\" :reset-val \"{{promptDefault}}\" :tone \"440\") (:clickable :target \"#btn-next-q\" (:seq (:set-var \"answered\" :val 0) (:set-var \"selectedOpt\" :val -1) (:set-var \"isCorrect\" :val 0))) (:clickable :target \"#btn-prev-q\" :action \"step-slide\" :delta -1 :count \"{{questions}}\" :var \"qIndex\" :reset-var \"feedback\" :reset-val \"{{promptDefault}}\" :tone \"392\") (:clickable :target \"#btn-prev-q\" (:seq (:set-var \"answered\" :val 0) (:set-var \"selectedOpt\" :val -1) (:set-var \"isCorrect\" :val 0))) (:clickable :target \"#btn-read-q\" :speak-var \"questionText\" :tone \"523.25,659.25\") (:clickable :target \"#btn-reset-quiz\" :action \"goto-slide\" :val 0 :count \"{{questions}}\" :var \"qIndex\" :reset-var \"feedback\" :reset-val \"{{promptDefault}}\" :tone \"330\") (:clickable :target \"#btn-reset-quiz\" (:seq (:set-var \"score\" :val 0) (:set-var \"completed\" :val 0) (:set-var \"answered\" :val 0) (:set-var \"selectedOpt\" :val -1) (:set-var \"isCorrect\" :val 0))))) (:skill :id \"aim-target\" :target \"#aim-nozzle\" :cx 200 :cy 260 :angle-var \"aimAngle\" :dist-var \"aimDist\" :min -90 :max 90 :target-min -25 :target-max 25 :in-zone-var \"aimInZone\" :sweep-var \"aimSweep\" :sweep-rate 1.0 :stage-aim true :track-hover false :no-transform false (:vars (:var :name \"{{angleVar}}\" :val 0 :min \"{{min}}\" :max \"{{max}}\") (:var :name \"{{distVar}}\" :val 0 :min 0 :max 1200) (:var :name \"{{inZoneVar}}\" :val 0 :min 0 :max 1) (:var :name \"{{sweepVar}}\" :val 0 :min 0 :max 100)) (:gestures (:aimable :target \"{{target}}\" :cx \"{{cx}}\" :cy \"{{cy}}\" :angle-var \"{{angleVar}}\" :dist-var \"{{distVar}}\" :min \"{{min}}\" :max \"{{max}}\" :target-min \"{{targetMin}}\" :target-max \"{{targetMax}}\" :in-zone-var \"{{inZoneVar}}\" :sweep-var \"{{sweepVar}}\" :sweep-rate \"{{sweepRate}}\" :stage-aim \"{{stageAim}}\" :track-hover \"{{trackHover}}\" :no-transform \"{{noTransform}}\"))) (:skill :id \"stage-drop-zone\" :target \".draggable-item\" :zones \".drop-target\" :snap true :snap-radius 56 :bring-to-front false :lock-on-drop false :match-attr \"\" :return-on-miss true :hover-zone-var \"hoverZone\" :drop-var \"lastDrop\" :zone-attr \"data-zone\" :count-var \"\" :miss-var \"dropMisses\" :miss-delta 1 :drop-tone \"success\" :miss-tone \"error\" (:vars (:var :name \"{{hoverZoneVar}}\" :val \"\") (:var :name \"{{dropVar}}\" :val \"\") (:var :name \"{{missVar}}\" :val 0 :min 0 :max 999)) (:gestures (:drop-zone :target \"{{target}}\" :zones \"{{zones}}\" :snap \"{{snap}}\" :snap-radius \"{{snapRadius}}\" :bring-to-front \"{{bringToFront}}\" :lock-on-drop \"{{lockOnDrop}}\" :match-attr \"{{matchAttr}}\" :return-on-miss \"{{returnOnMiss}}\" :hover-zone-var \"{{hoverZoneVar}}\" :drop-var \"{{dropVar}}\" :zone-attr \"{{zoneAttr}}\" :count-var \"{{countVar}}\" :miss-var \"{{missVar}}\" :miss-delta \"{{missDelta}}\" :drop-tone \"{{dropTone}}\" :miss-tone \"{{missTone}}\"))) (:skill :id \"jigsaw-puzzle\" :extends \"stage-drop-zone\" :target \".puzzle-piece\" :zones \".puzzle-slot\" :match-attr \"data-piece\" :zone-attr \"data-piece\" :snap-radius 36 :bring-to-front true :lock-on-drop true :return-on-miss false :hover-zone-var \"hoverSlot\" :drop-var \"lastPiece\" :count-var \"placedCount\" :miss-var \"missCount\" :help-target \"#btn-puzzle-help\" :help-var \"showGuide\" :reset-target \"#btn-puzzle-reset\" (:vars (:var :name \"{{countVar}}\" :val 0 :min 0 :max 999) (:var :name \"{{helpVar}}\" :val 0 :min 0 :max 1)) (:gestures (:clickable :target \"{{helpTarget}}\" :toggle-var \"{{helpVar}}\" :tone \"493.88\") (:clickable :target \"{{resetTarget}}\" :action \"reset-drop-zones\" :pieces \"{{target}}\" :zones \"{{zones}}\" :count-var \"{{countVar}}\" :drop-var \"{{dropVar}}\" :miss-var \"{{missVar}}\" :hover-zone-var \"{{hoverZoneVar}}\" :tone \"330\"))) (:skill :id \"interactive-map\" :region-target \".map-region\" :pin-target \".map-pin\" :viewport-target \"#map-viewport\" :quiz-count 10 :default-title \"Interactive Atlas\" :default-group \"Explore Regions\" :default-fact \"Select any region on the map to inspect its key facts.\" (:controls (:param-hud :off) (:space-play :off) (:arrow-step :off) (:num-jump :off)) (:vars (:var :name \"mapMode\" :val 0 :min 0 :max 1) (:var :name \"mapLayer\" :val 0 :min 0 :max 3) (:var :name \"mapZoom\" :val 1.0 :min 1.0 :max 2.5) (:var :name \"mapHoverName\" :val \"\") (:var :name \"mapSelectedCode\" :val \"\") (:var :name \"mapSelectedName\" :val \"{{defaultTitle}}\") (:var :name \"mapSelectedCapital\" :val \"—\") (:var :name \"mapSelectedGroup\" :val \"{{defaultGroup}}\") (:var :name \"mapSelectedPop\" :val \"—\") (:var :name \"mapSelectedArea\" :val \"—\") (:var :name \"mapSelectedLang\" :val \"—\") (:var :name \"mapSelectedCurrency\" :val \"—\") (:var :name \"mapSelectedBloc\" :val \"Tap a region to inspect\") (:var :name \"mapSelectedFact\" :val \"{{defaultFact}}\") (:var :name \"mapFactLine1\" :val \"{{defaultFact}}\") (:var :name \"mapFactLine2\" :val \"\") (:var :name \"mapFactLine3\" :val \"\") (:var :name \"mapSpeakSummary\" :val \"{{defaultFact}}\") (:var :name \"mapVisitedCount\" :val 0 :min 0 :max 999) (:var :name \"mapTotalCount\" :val 0 :min 0 :max 999) (:var :name \"mapQuizStyle\" :val 0 :min 0 :max 1) (:var :name \"mapQuizIndex\" :val 1 :min 1 :max \"{{quizCount}}\") (:var :name \"mapQuizTotal\" :val \"{{quizCount}}\" :min 1 :max 100) (:var :name \"mapQuizScore\" :val 0 :min 0 :max 100) (:var :name \"mapQuizStreak\" :val 0 :min 0 :max 100) (:var :name \"mapQuizPrompt\" :val \"Tap Quiz Mode to test your knowledge!\") (:var :name \"mapQuizSubPrompt\" :val \"\") (:var :name \"mapQuizFeedback\" :val \"Tap the matching region on the map.\") (:var :name \"mapFeedbackLine1\" :val \"Tap the matching region on the map.\") (:var :name \"mapFeedbackLine2\" :val \"\") (:var :name \"mapQuizHintLevel\" :val 0 :min 0 :max 2) (:var :name \"mapQuizDone\" :val 0 :min 0 :max 1)) (:gestures (:hoverable :target \"{{regionTarget}}\" :hover-var \"mapHoverName\" :from-attr \"data-name\" :leave-val \"\") (:hoverable :target \"{{pinTarget}}\" :hover-var \"mapHoverName\" :from-attr \"data-name\" :leave-val \"\") (:clickable :target \"{{regionTarget}}\" :action \"map-select\" :region-target \"{{regionTarget}}\" :pin-target \"{{pinTarget}}\" :viewport-target \"{{viewportTarget}}\" :hold false) (:clickable :target \"{{pinTarget}}\" :action \"map-select\" :region-target \"{{regionTarget}}\" :pin-target \"{{pinTarget}}\" :viewport-target \"{{viewportTarget}}\" :hold false) (:clickable :target \"#btn-mode-explore\" :action \"map-mode\" :val 0 :region-target \"{{regionTarget}}\" :pin-target \"{{pinTarget}}\" :viewport-target \"{{viewportTarget}}\" :tone \"440\" :hold false) (:clickable :target \"#btn-mode-quiz\" :action \"map-mode\" :val 1 :count \"{{quizCount}}\" :region-target \"{{regionTarget}}\" :pin-target \"{{pinTarget}}\" :viewport-target \"{{viewportTarget}}\" :tone \"523.25\" :hold false) (:clickable :target \".map-layer-btn\" :action \"map-layer\" :from-attr \"data-layer\" :region-target \"{{regionTarget}}\" :pin-target \"{{pinTarget}}\" :viewport-target \"{{viewportTarget}}\" :tone \"493.88\" :hold false) (:clickable :target \"#btn-map-zoom-in\" :action \"map-zoom\" :delta 0.35 :viewport-target \"{{viewportTarget}}\" :tone \"587.33\" :hold false) (:clickable :target \"#btn-map-zoom-out\" :action \"map-zoom\" :delta -0.35 :viewport-target \"{{viewportTarget}}\" :tone \"392\" :hold false) (:clickable :target \"#btn-map-zoom-rst\" :action \"map-zoom\" :val 1.0 :viewport-target \"{{viewportTarget}}\" :tone \"440\" :hold false) (:clickable :target \"#btn-map-speak\" :action \"map-speak\" :tone \"523.25,659.25\" :hold false) (:clickable :target \"#btn-quiz-speak\" :action \"map-speak\" :tone \"523.25,659.25\" :hold false) (:clickable :target \"#btn-quiz-style\" :action \"map-quiz-style\" :tone \"493.88\" :hold false) (:clickable :target \"#btn-quiz-hint\" :action \"map-quiz-hint\" :tone \"440\" :hold false) (:clickable :target \"#btn-quiz-next\" :action \"map-quiz-next\" :tone \"392\" :hold false) (:clickable :target \"#btn-quiz-restart\" :action \"map-quiz-restart\" :count \"{{quizCount}}\" :tone \"523.25\" :hold false) (:key :code \"ArrowRight\" :action \"map-cycle\" :delta 1 :region-target \"{{regionTarget}}\" :pin-target \"{{pinTarget}}\" :viewport-target \"{{viewportTarget}}\" :hold false) (:key :code \"ArrowLeft\" :action \"map-cycle\" :delta -1 :region-target \"{{regionTarget}}\" :pin-target \"{{pinTarget}}\" :viewport-target \"{{viewportTarget}}\" :hold false) (:key :code \"KeyR\" :action \"map-speak\" :hold false) (:key :code \"KeyH\" :action \"map-quiz-hint\" :hold false) (:key :code \"Equal\" :action \"map-zoom\" :delta 0.35 :viewport-target \"{{viewportTarget}}\" :hold false) (:key :code \"Minus\" :action \"map-zoom\" :delta -0.35 :viewport-target \"{{viewportTarget}}\" :hold false) (:key :code \"Digit0\" :action \"map-zoom\" :val 1.0 :viewport-target \"{{viewportTarget}}\" :hold false))) (:skill :id \"scroll-viewport\" :target \"#viewport-content\" :cx 400 :cy 240 :width 800 :height 480 :min-zoom 1.0 :max-zoom 2.8 :zoom-step 0.4 :pan-step 45 :zoom-var \"vpZoom\" :x-var \"vpX\" :y-var \"vpY\" :zoom-in-target \"#btn-vp-zoom-in\" :zoom-out-target \"#btn-vp-zoom-out\" :reset-target \"#btn-vp-reset\" (:vars (:var :name \"{{zoomVar}}\" :val 1.0 :min \"{{minZoom}}\" :max \"{{maxZoom}}\") (:var :name \"{{xVar}}\" :val 0 :min -1200 :max 1200) (:var :name \"{{yVar}}\" :val 0 :min -1200 :max 1200)) (:bindings (:target \"{{target}}\" :attr \"transform\" :expr \"(str 'translate(' (+ {{cx}} {{xVar}}) ' ' (+ {{cy}} {{yVar}}) ') scale(' {{zoomVar}} ') translate(' (- 0 {{cx}}) ' ' (- 0 {{cy}}) ')')\")) (:gestures (:draggable :target \"{{target}}\" :when \"(> {{zoomVar}} 1.01)\" :axis \"xy\" :relative true :var-x \"{{xVar}}\" :var-y \"{{yVar}}\" :min-x -1200 :max-x 1200 :min-y -1200 :max-y 1200 :drag-threshold 6 :label \"Pan zoomed viewport\") (:clickable :target \"{{zoomInTarget}}\" :action \"viewport-zoom\" :delta \"{{zoomStep}}\" :zoom-var \"{{zoomVar}}\" :x-var \"{{xVar}}\" :y-var \"{{yVar}}\" :min-zoom \"{{minZoom}}\" :max-zoom \"{{maxZoom}}\" :width \"{{width}}\" :height \"{{height}}\" :tone \"587.33\" :hold false) (:clickable :target \"{{zoomOutTarget}}\" :action \"viewport-zoom\" :delta -0.4 :zoom-var \"{{zoomVar}}\" :x-var \"{{xVar}}\" :y-var \"{{yVar}}\" :min-zoom \"{{minZoom}}\" :max-zoom \"{{maxZoom}}\" :width \"{{width}}\" :height \"{{height}}\" :tone \"392\" :hold false) (:clickable :target \"{{resetTarget}}\" :action \"viewport-reset\" :zoom-var \"{{zoomVar}}\" :x-var \"{{xVar}}\" :y-var \"{{yVar}}\" :min-zoom \"{{minZoom}}\" :max-zoom \"{{maxZoom}}\" :width \"{{width}}\" :height \"{{height}}\" :tone \"440\" :hold false) (:key :code \"Equal\" :action \"viewport-zoom\" :delta \"{{zoomStep}}\" :zoom-var \"{{zoomVar}}\" :x-var \"{{xVar}}\" :y-var \"{{yVar}}\" :min-zoom \"{{minZoom}}\" :max-zoom \"{{maxZoom}}\" :width \"{{width}}\" :height \"{{height}}\" :tone \"587.33\" :hold false) (:key :code \"Minus\" :action \"viewport-zoom\" :delta -0.4 :zoom-var \"{{zoomVar}}\" :x-var \"{{xVar}}\" :y-var \"{{yVar}}\" :min-zoom \"{{minZoom}}\" :max-zoom \"{{maxZoom}}\" :width \"{{width}}\" :height \"{{height}}\" :tone \"392\" :hold false) (:key :code \"Digit0\" :action \"viewport-reset\" :zoom-var \"{{zoomVar}}\" :x-var \"{{xVar}}\" :y-var \"{{yVar}}\" :min-zoom \"{{minZoom}}\" :max-zoom \"{{maxZoom}}\" :width \"{{width}}\" :height \"{{height}}\" :tone \"440\" :hold false))) (:skill :id \"state-history\" :undo-target \"#btn-undo\" :redo-target \"#btn-redo\" :undo-var \"undoCount\" :redo-var \"redoCount\" :vars \"\" (:vars (:var :name \"{{undoVar}}\" :val 0 :min 0 :max 40) (:var :name \"{{redoVar}}\" :val 0 :min 0 :max 40)) (:gestures (:clickable :target \"{{undoTarget}}\" :action \"snapshot-undo\" :undo-var \"{{undoVar}}\" :redo-var \"{{redoVar}}\" :vars \"{{vars}}\" :hold false) (:clickable :target \"{{redoTarget}}\" :action \"snapshot-redo\" :undo-var \"{{undoVar}}\" :redo-var \"{{redoVar}}\" :vars \"{{vars}}\" :hold false) (:chord :id \"history-undo\" :keys (\"ctrl\" \"KeyZ\") :label \"Undo last step\" (:do (:action \"snapshot-undo\" :undo-var \"{{undoVar}}\" :redo-var \"{{redoVar}}\" :vars \"{{vars}}\"))) (:chord :id \"history-redo\" :keys (\"ctrl\" \"KeyY\") :label \"Redo step\" (:do (:action \"snapshot-redo\" :undo-var \"{{undoVar}}\" :redo-var \"{{redoVar}}\" :vars \"{{vars}}\"))))) (:skill :id \"color-fx\" :target \"#fx-stage\" :fx-var \"fxMode\" :presets \"none,fluorescence,high-contrast,grayscale,invert\" :cycle-target \"#btn-fx-cycle\" :reset-target \"#btn-fx-reset\" :cycle-key \"KeyV\" (:vars (:var :name \"{{fxVar}}\" :val \"none\")) (:bindings (:target \"{{target}}\" :attr \"fx\" :expr \"{{fxVar}}\")) (:gestures (:clickable :target \"{{cycleTarget}}\" :action \"fx-cycle\" :fx-var \"{{fxVar}}\" :presets \"{{presets}}\" :tone \"587.33\" :hold false) (:clickable :target \"{{resetTarget}}\" :action \"fx-clear\" :fx-var \"{{fxVar}}\" :tone \"440\" :hold false) (:key :code \"{{cycleKey}}\" :action \"fx-cycle\" :fx-var \"{{fxVar}}\" :presets \"{{presets}}\" :tone \"587.33\" :hold false))) (:skill :id \"text-box\" :target \"#text-box\" :text-target \"#text-box-value\" :clear-target \"#btn-text-clear\" :text-var \"textInput\" :focus-var \"textFocused\" :max-chars 64 :upper false (:vars (:var :name \"{{textVar}}\" :val \"\") (:var :name \"{{focusVar}}\" :val 0 :min 0 :max 1)) (:bindings (:target \"{{textTarget}}\" :attr \"wrapped-text\" :expr \"{{textVar}}\")) (:gestures (:clickable :target \"{{target}}\" :action \"text-focus\" :text-var \"{{textVar}}\" :focus-var \"{{focusVar}}\" :max-chars \"{{maxChars}}\" :upper \"{{upper}}\" :tone \"523.25\" :hold false) (:clickable :target \"{{clearTarget}}\" :action \"text-clear\" :text-var \"{{textVar}}\" :tone \"392\" :hold false))) (:skill :id \"ai-difficulty\" :var \"ai_level\" :initial 2 :target \"#btn-difficulty\" :bg-target \"#btn-difficulty-bg\" :label-target \"#btn-difficulty-txt\" :key \"KeyD\" :fn \"\" :p2-label \"2P\" :easy-label \"EASY\" :med-label \"MED\" :hard-label \"HARD\" (:vars (:var :name \"{{var}}\" :val \"{{initial}}\" :min 0 :max 3)) (:bindings (:target \"{{labelTarget}}\" :attr \"textContent\" :expr \"(if (= {{var}} 0) '{{p2Label}}' (if (= {{var}} 1) '{{easyLabel}}' (if (= {{var}} 2) '{{medLabel}}' '{{hardLabel}}')))\") (:target \"{{labelTarget}}\" :attr \"fill\" :expr \"(if (= {{var}} 0) '#d8b4fe' (if (= {{var}} 1) '#86efac' (if (= {{var}} 2) '#7dd3fc' '#fda4af')))\") (:target \"{{bgTarget}}\" :attr \"stroke\" :expr \"(if (= {{var}} 0) '#c084fc' (if (= {{var}} 1) '#4ade80' (if (= {{var}} 2) '#38bdf8' '#f43f5e')))\")) (:gestures (:clickable :target \"{{target}}\" :set-var \"{{var}}\" :val-expr \"(% (+ {{var}} 1) 4)\" :tone \"587.33\" :hold false (:action \"call\" :fn \"{{fn}}\")) (:key :code \"{{key}}\" :set-var \"{{var}}\" :val-expr \"(% (+ {{var}} 1) 4)\" :tone \"587.33\" :hold false (:action \"call\" :fn \"{{fn}}\")))) (:skill :id \"local-save\" :slot \"default\" :vars \"score\" :score-var \"score\" :best-var \"bestScore\" :save-target \"#btn-save\" :load-target \"#btn-load\" :clear-target \"#btn-save-clear\" :best-target \"#best-score-txt\" (:vars (:var :name \"{{bestVar}}\" :val 0 :min 0 :max 999999)) (:bindings (:target \"{{bestTarget}}\" :attr \"textContent\" :expr \"(str {{bestVar}})\")) (:gestures (:clickable :target \"{{saveTarget}}\" :action \"store-save\" :slot \"{{slot}}\" :vars \"{{vars}}\" :score-var \"{{scoreVar}}\" :best-var \"{{bestVar}}\" :tone \"523.25\" :hold false) (:clickable :target \"{{loadTarget}}\" :action \"store-load\" :slot \"{{slot}}\" :vars \"{{vars}}\" :best-var \"{{bestVar}}\" :tone \"440\" :hold false) (:clickable :target \"{{clearTarget}}\" :action \"store-clear\" :slot \"{{slot}}\" :best-var \"{{bestVar}}\" :tone \"330\" :hold false))) (:skill :id \"save-slots\" :slots \"0,1,2\" :slot-var \"saveSlot\" :slot-mask-var \"savedSlotsMask\" :status-var \"saveStatus\" :vars \"score,level,flags\" :score-var \"score\" :best-var \"bestScore\" :slot-target \"[data-save-slot]\" :slot-attr \"data-save-slot\" :save-target \"#btn-save\" :load-target \"#btn-load\" :clear-target \"#btn-save-clear\" :reset-empty true (:vars (:var :name \"{{slotVar}}\" :val 0 :min 0 :max 30) (:var :name \"{{slotMaskVar}}\" :val 0 :min 0 :max 2147483647) (:var :name \"{{statusVar}}\" :val 0 :min 0 :max 1) (:var :name \"{{bestVar}}\" :val 0 :min 0 :max 999999)) (:gestures (:clickable :target \"{{slotTarget}}\" :action \"store-select\" :from-attr \"{{slotAttr}}\" :slot-var \"{{slotVar}}\" :slots \"{{slots}}\" :slot-mask-var \"{{slotMaskVar}}\" :status-var \"{{statusVar}}\" :vars \"{{vars}}\" :best-var \"{{bestVar}}\" :reset-empty \"{{resetEmpty}}\" :tone \"587.33\" :hold false) (:clickable :target \"{{saveTarget}}\" :action \"store-save\" :slot-var \"{{slotVar}}\" :slots \"{{slots}}\" :slot-mask-var \"{{slotMaskVar}}\" :status-var \"{{statusVar}}\" :vars \"{{vars}}\" :score-var \"{{scoreVar}}\" :best-var \"{{bestVar}}\" :tone \"523.25\" :hold false) (:clickable :target \"{{loadTarget}}\" :action \"store-load\" :slot-var \"{{slotVar}}\" :slots \"{{slots}}\" :slot-mask-var \"{{slotMaskVar}}\" :status-var \"{{statusVar}}\" :vars \"{{vars}}\" :best-var \"{{bestVar}}\" :tone \"440\" :hold false) (:clickable :target \"{{clearTarget}}\" :action \"store-clear\" :slot-var \"{{slotVar}}\" :slots \"{{slots}}\" :slot-mask-var \"{{slotMaskVar}}\" :status-var \"{{statusVar}}\" :best-var \"{{bestVar}}\" :tone \"330\" :hold false))) (:skill :id \"flag-bits\" :var \"flags\" :count-var \"flagCount\" :toggle-target \"[data-flag-bit]\" :set-target \"[data-flag-set]\" :clear-target \"[data-flag-clear]\" :bit-attr \"data-flag-bit\" :reset-target \"#btn-flags-reset\" (:vars (:var :name \"{{var}}\" :val 0 :min -2147483648 :max 2147483647) (:var :name \"{{countVar}}\" :val 0 :min 0 :max 32)) (:rules (:rule :var \"{{countVar}}\" :expr \"(bit-count {{var}})\")) (:gestures (:clickable :target \"{{toggleTarget}}\" :action \"bit-toggle\" :var \"{{var}}\" :from-attr \"{{bitAttr}}\" :tone \"587.33\" :hold false) (:clickable :target \"{{setTarget}}\" :action \"bit-set\" :var \"{{var}}\" :from-attr \"{{bitAttr}}\" :tone \"659.25\" :hold false) (:clickable :target \"{{clearTarget}}\" :action \"bit-clear\" :var \"{{var}}\" :from-attr \"{{bitAttr}}\" :tone \"392\" :hold false) (:clickable :target \"{{resetTarget}}\" :set-var \"{{var}}\" :val 0 :tone \"330\" :hold false)))))";
  // <GENERATED_PLAYER_GESTURES_AST_END>

  const BASE_CONTROLS = Object.freeze({
    'arrow-step': true,
    'num-jump': true,
    'scrub': true,
    'space-play': true,
    'quiz-keys': true,
    'whiteboard': true,
    'xray': true,
    'audio': true,
    'param-hud': true,
    'player-keys': true,
    'media-input': true
  });

  // Resolve script base URL at load time so player-gestures.ast can be fetched reliably
  const PROFILE_SCRIPT_BASE_URL = (() => {
    try {
      if (typeof document !== 'undefined' && document.currentScript && document.currentScript.src) {
        return document.currentScript.src.replace(/[^/]+$/, '');
      }
    } catch {}
    return '';
  })();

  let _cachedDefaultProfile = null;
  function _getParsedDefaultProfile() {
    if (_cachedDefaultProfile) return _cachedDefaultProfile;
    const seed = {
      playerProfile: {
        defaults: { ...BASE_CONTROLS },
        primitives: [],
        universalKeys: [],
        mediaRoutes: [],
        whiteboard: { tools: [], widths: [], palette: [] },
        tones: {},
        skills: new Map()
      },
      _profileVersion: 0,
      _gestureCache: null,
      _stripSexpComments,
      _extractSexpBlock,
      _extractChildSexps,
      _extractAllSexpBlocks,
      _stripChildSexps,
      _kebabToCamel,
      _parseKeywordAttrs,
      _parseControlsBlock,
      _parseSkillStepSexp,
      _parseSkillsBlock
    };
    if (DEFAULT_PLAYER_GESTURES_AST) {
      _parsePlayerGesturesAST.call(seed, DEFAULT_PLAYER_GESTURES_AST);
    }
    _cachedDefaultProfile = seed.playerProfile;
    return _cachedDefaultProfile;
  }

  function createDefaultProfile() {
    const base = _getParsedDefaultProfile();
    const clonedSkills = new Map();
    if (base.skills instanceof Map) {
      base.skills.forEach((v, k) => clonedSkills.set(k, v));
    }
    return {
      defaults: { ...base.defaults },
      primitives: Array.isArray(base.primitives) ? base.primitives.map(p => ({ ...p })) : [],
      universalKeys: Array.isArray(base.universalKeys) ? base.universalKeys.map(k => ({ ...k })) : [],
      mediaRoutes: Array.isArray(base.mediaRoutes)
        ? base.mediaRoutes.map(r => ({ ...r, captureKeys: r.captureKeys ? [...r.captureKeys] : undefined }))
        : [],
      whiteboard: {
        tools: (base.whiteboard && Array.isArray(base.whiteboard.tools)) ? base.whiteboard.tools.map(t => ({ ...t })) : [],
        widths: (base.whiteboard && Array.isArray(base.whiteboard.widths)) ? [...base.whiteboard.widths] : [],
        palette: (base.whiteboard && Array.isArray(base.whiteboard.palette)) ? base.whiteboard.palette.map(c => ({ ...c })) : []
      },
      tones: { ...(base.tones || {}) },
      skills: clonedSkills
    };
  }

  async function loadPlayerGesturesProfile() {
    if (this._profileLoaded) return this.playerProfile;
    const customUrl = this.options && this.options.gesturesAstUrl;
    const forceFetch = Boolean(this.options && this.options.fetchProfile);
    // Embedded DEFAULT_PLAYER_GESTURES_AST is build-synced from player-gestures.ast
    // by scripts/sync-gesture-profile.mjs — skip the duplicate HTTP fetch & re-parse
    // unless a host explicitly passes a custom gesturesAstUrl or fetchProfile: true.
    if (DEFAULT_PLAYER_GESTURES_AST && !customUrl && !forceFetch) {
      this._profileLoaded = true;
      return this.playerProfile;
    }
    const baseUrl = this._scriptBaseUrl || PROFILE_SCRIPT_BASE_URL;
    const candidates = [
      customUrl,
      baseUrl ? `${baseUrl}player-gestures.ast` : null,
      'player-gestures.ast',
      '/static/player/player-gestures.ast'
    ].filter(Boolean);

    for (const url of candidates) {
      try {
        const res = await fetch(url);
        if (res && res.ok) {
          const text = await res.text();
          if (text && text.includes(':player-gestures')) {
            this._parsePlayerGesturesAST(text);
            this._profileLoaded = true;
            return this.playerProfile;
          }
        }
      } catch {
        // Try next candidate or keep built-in fallbacks (offline / file:// safe)
      }
    }
    this._profileLoaded = true;
    return this.playerProfile;
  }

  function _stripSexpComments(source) {
    if (!source || typeof source !== 'string') return '';
    let out = '';
    let inQuote = false;
    let escape = false;
    for (let i = 0; i < source.length; i++) {
      const ch = source[i];
      if (inQuote) {
        out += ch;
        if (escape) {
          escape = false;
        } else if (ch === '\\') {
          escape = true;
        } else if (ch === '"') {
          inQuote = false;
        }
        continue;
      }
      if (ch === '"') {
        inQuote = true;
        out += ch;
        continue;
      }
      if (ch === ';') {
        while (i < source.length && source[i] !== '\n') i++;
        if (i < source.length && source[i] === '\n') out += '\n';
        continue;
      }
      out += ch;
    }
    return out;
  }

  function _extractSexpBlock(source, headToken, directChildOnly = false) {
    if (!source || typeof source !== 'string' || !headToken) return null;
    const cleanSrc = _stripSexpComments(source);
    const tokenBody = headToken.replace(/^\(/, '');
    const escapedBody = tokenBody.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const headRegex = new RegExp(`^\\(\\s*${escapedBody}(?=[\\s)]|$)`, 'i');

    // Find first occurrence outside quotes (optionally constrained to direct children at depth === 1)
    let start = -1;
    let scanDepth = 0;
    let inQuote = false;
    let escape = false;
    for (let i = 0; i < cleanSrc.length; i++) {
      const ch = cleanSrc[i];
      if (escape) { escape = false; continue; }
      if (ch === '\\') { escape = true; continue; }
      if (ch === '"') { inQuote = !inQuote; continue; }
      if (!inQuote) {
        if (ch === '(') {
          if (!directChildOnly || scanDepth === 1) {
            const slice = cleanSrc.slice(i, i + headToken.length + 12);
            if (headRegex.test(slice)) {
              start = i;
              break;
            }
          }
          scanDepth++;
        } else if (ch === ')') {
          scanDepth = Math.max(0, scanDepth - 1);
        }
      }
    }
    if (start === -1) return null;

    let depth = 0;
    inQuote = false;
    escape = false;
    for (let i = start; i < cleanSrc.length; i++) {
      const ch = cleanSrc[i];
      if (escape) { escape = false; continue; }
      if (ch === '\\') { escape = true; continue; }
      if (ch === '"') { inQuote = !inQuote; continue; }
      if (!inQuote) {
        if (ch === '(') depth++;
        else if (ch === ')') {
          depth--;
          if (depth === 0) return cleanSrc.slice(start, i + 1);
        }
      }
    }
    return null;
  }

  function _extractChildSexps(block) {
    if (!block) return [];
    const results = [];
    let depth = 0;
    let inQuote = false;
    let escape = false;
    let childStart = -1;
    for (let i = 0; i < block.length; i++) {
      const ch = block[i];
      if (escape) { escape = false; continue; }
      if (ch === '\\') { escape = true; continue; }
      if (ch === '"') { inQuote = !inQuote; continue; }
      if (!inQuote) {
        if (ch === '(') {
          if (depth === 1) childStart = i;
          depth++;
        } else if (ch === ')') {
          depth--;
          if (depth === 1 && childStart !== -1) {
            results.push(block.slice(childStart, i + 1));
            childStart = -1;
          }
        }
      }
    }
    return results;
  }

  function _extractAllSexpBlocks(source, headToken) {
    if (!source || typeof source !== 'string' || !headToken) return [];
    const cleanSrc = _stripSexpComments(source);
    const tokenBody = headToken.replace(/^\(/, '');
    const escapedBody = tokenBody.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const headRegex = new RegExp(`^\\(\\s*${escapedBody}(?=[\\s)]|$)`, 'i');
    const results = [];
    let inQuote = false;
    let escape = false;

    for (let i = 0; i < cleanSrc.length; i++) {
      const ch = cleanSrc[i];
      if (escape) { escape = false; continue; }
      if (ch === '\\') { escape = true; continue; }
      if (ch === '"') { inQuote = !inQuote; continue; }
      if (!inQuote && ch === '(') {
        const slice = cleanSrc.slice(i, i + headToken.length + 12);
        if (headRegex.test(slice)) {
          let depth = 0;
          let q = false;
          let esc = false;
          for (let j = i; j < cleanSrc.length; j++) {
            const c2 = cleanSrc[j];
            if (esc) { esc = false; continue; }
            if (c2 === '\\') { esc = true; continue; }
            if (c2 === '"') { q = !q; continue; }
            if (!q) {
              if (c2 === '(') depth++;
              else if (c2 === ')') {
                depth--;
                if (depth === 0) {
                  results.push(cleanSrc.slice(i, j + 1));
                  i = j;
                  break;
                }
              }
            }
          }
        }
      }
    }
    return results;
  }

  function _stripChildSexps(block) {
    if (!block || typeof block !== 'string') return '';
    let out = '';
    let depth = 0;
    let inQuote = false;
    let escape = false;
    for (let i = 0; i < block.length; i++) {
      const ch = block[i];
      if (escape) {
        if (depth <= 1) out += ch;
        escape = false;
        continue;
      }
      if (ch === '\\') {
        if (depth <= 1) out += ch;
        escape = true;
        continue;
      }
      if (ch === '"') {
        inQuote = !inQuote;
        if (depth <= 1) out += ch;
        continue;
      }
      if (!inQuote) {
        if (ch === '(') {
          depth++;
          if (depth === 1) out += ch;
          continue;
        }
        if (ch === ')') {
          if (depth === 1) out += ch;
          depth = Math.max(0, depth - 1);
          continue;
        }
      }
      if (depth <= 1) out += ch;
    }
    return out;
  }

  function _kebabToCamel(key) {
    return String(key || '').replace(/-([a-z0-9])/gi, (_, ch) => ch.toUpperCase());
  }

  function _escapeTemplateValue(val) {
    if (typeof val === 'number') return Number.isFinite(val) ? String(val) : '0';
    if (typeof val === 'boolean') return val ? 'true' : 'false';
    return String(val)
      .replace(/\\/g, '\\\\')
      .replace(/'/g, "\\'")
      .replace(/\r/g, '\\r')
      .replace(/\n/g, '\\n');
  }

  function _resolveSkillParams(skillDef, usageParams) {
    const resolved = {};
    const assignParam = (k, v) => {
      resolved[k] = v;
      const camel = this._kebabToCamel(k);
      if (camel) resolved[camel] = v;
      const kebab = String(k || '').replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();
      if (kebab && kebab !== k) resolved[kebab] = v;
    };
    if (skillDef && skillDef.defaults) {
      Object.entries(skillDef.defaults).forEach(([k, v]) => assignParam(k, v));
    }
    if (usageParams && typeof usageParams === 'object') {
      Object.entries(usageParams).forEach(([k, v]) => assignParam(k, v));
    }
    const countKey =
      resolved.pages !== undefined ? 'pages' :
      resolved.slides !== undefined ? 'slides' :
      resolved.questions !== undefined ? 'questions' :
      resolved.count !== undefined ? 'count' : null;
    if (countKey) {
      const countNum = Number(resolved[countKey]);
      if (Number.isFinite(countNum) && countNum >= 1) {
        const roundedCount = Math.round(countNum);
        resolved[countKey] = roundedCount;
        if (resolved.maxIndex === undefined && resolved['max-index'] === undefined) {
          const maxIdx = Math.max(1, roundedCount - 1);
          resolved.maxIndex = maxIdx;
          resolved['max-index'] = maxIdx;
        }
      }
    }
    // Resolve chained parameter templates (e.g. :ko-frame-var "{{timeline}}_frame" -> "stage_frame") in up to 3 bounded passes
    for (let pass = 0; pass < 3; pass++) {
      let changed = false;
      Object.keys(resolved).forEach((k) => {
        const v = resolved[k];
        if (typeof v === 'string' && v.includes('{{')) {
          const next = this._expandSkillTemplate(v, resolved, false);
          if (next !== v) {
            resolved[k] = next;
            changed = true;
          }
        }
      });
      if (!changed) break;
    }
    return resolved;
  }

  function _expandSkillTemplate(raw, params, isJsExprField = false) {
    if (typeof raw !== 'string' || !raw.includes('{{')) return raw;
    // If the entire token is a single placeholder (e.g. :count "{{pages}}"), preserve its native type
    const exactMatch = raw.match(/^\{\{([a-zA-Z0-9_-]+)\}\}$/);
    if (exactMatch) {
      const key = exactMatch[1];
      let val = params[key];
      if (val === undefined) val = params[this._kebabToCamel(key)];
      if (val !== undefined) {
        return isJsExprField ? this._escapeTemplateValue(val) : val;
      }
      return raw;
    }
    return raw.replace(/\{\{([a-zA-Z0-9_-]+)\}\}/g, (match, key) => {
      let val = params[key];
      if (val === undefined) {
        val = params[this._kebabToCamel(key)];
      }
      if (val === undefined) return match;
      return isJsExprField ? this._escapeTemplateValue(val) : String(val);
    });
  }

  function _parseSkillStepSexp(stepSexp) {
    if (!stepSexp || typeof stepSexp !== 'string') return null;
    const headM = stepSexp.match(/^\(\s*:([a-zA-Z0-9_-]+)/i);
    if (!headM) return null;
    const kind = headM[1].toLowerCase();
    const children = this._extractChildSexps(stepSexp);
    const topAttrs = this._parseKeywordAttrs(this._stripChildSexps(stepSexp));
    if (kind === 'seq' || kind === 'do') {
      const steps = children.map(c => this._parseSkillStepSexp(c)).filter(Boolean);
      return steps.length > 0 ? { type: 'seq', steps } : null;
    }
    if (kind === 'if') {
      const topOnly = this._stripChildSexps(stepSexp);
      const condM = topOnly.match(/^\(\s*:if\s+(?::(?:cond|expr)\s+)?"((?:[^"\\]|\\.)*)"/i);
      const cond = condM ? condM[1].replace(/\\"/g, '"') : (topAttrs.cond || topAttrs.expr);
      const thenStep = children[0] ? this._parseSkillStepSexp(children[0]) : null;
      const elseStep = children[1] ? this._parseSkillStepSexp(children[1]) : null;
      return cond && thenStep ? { type: 'if', cond, then: thenStep, ...(elseStep ? { else: elseStep } : {}) } : null;
    }
    if (kind === 'set-var') {
      const posM = stepSexp.match(/^\(\s*:set-var\s+"((?:[^"\\]|\\.)*)"/i);
      const setVar = (posM ? posM[1].replace(/\\"/g, '"') : null) || topAttrs.var || topAttrs.name;
      const val = topAttrs.val;
      const valExpr = topAttrs['val-expr'] || topAttrs.valExpr || topAttrs.expr;
      const fromAttr = topAttrs['from-attr'] || topAttrs.fromAttr;
      return setVar ? { type: 'set-var', setVar, ...(val !== undefined ? { val } : {}), ...(valExpr !== undefined ? { valExpr } : {}), ...(fromAttr !== undefined ? { fromAttr } : {}) } : null;
    }
    if (kind === 'step-var') {
      const posM = stepSexp.match(/^\(\s*:step-var\s+"((?:[^"\\]|\\.)*)"/i);
      const stepVar = (posM ? posM[1].replace(/\\"/g, '"') : null) || topAttrs.var || topAttrs.name;
      const delta = topAttrs.delta !== undefined ? topAttrs.delta : 1;
      return stepVar ? { type: 'step-var', stepVar, delta } : null;
    }
    if (kind === 'toggle-var') {
      const posM = stepSexp.match(/^\(\s*:toggle-var\s+"((?:[^"\\]|\\.)*)"/i);
      const toggleVar = (posM ? posM[1].replace(/\\"/g, '"') : null) || topAttrs.var || topAttrs.name;
      return toggleVar ? { type: 'toggle-var', toggleVar } : null;
    }
    if (kind === 'clear-var') {
      const posM = stepSexp.match(/^\(\s*:clear-var\s+"((?:[^"\\]|\\.)*)"/i);
      const varName = (posM ? posM[1].replace(/\\"/g, '"') : null) || topAttrs.var || topAttrs.name;
      return varName ? { type: 'clear-var', var: varName } : null;
    }
    if (kind === 'reset-var') {
      const posM = stepSexp.match(/^\(\s*:reset-var\s+"((?:[^"\\]|\\.)*)"/i);
      const varName = (posM ? posM[1].replace(/\\"/g, '"') : null) || topAttrs.var || topAttrs.name;
      return varName ? { type: 'reset-var', var: varName, ...(topAttrs.val !== undefined ? { val: topAttrs.val } : {}) } : null;
    }
    if (kind === 'tone') {
      const posM = stepSexp.match(/^\(\s*:tone\s+(?:"((?:[^"\\]|\\.)*)"|(-?\d+(?:\.\d+)?))/i);
      const toneVal = posM ? (posM[1] !== undefined ? posM[1].replace(/\\"/g, '"') : posM[2]) : (topAttrs.val !== undefined ? String(topAttrs.val) : undefined);
      const toneExpr = topAttrs['tone-expr'] || topAttrs.toneExpr || topAttrs.expr;
      return (toneVal || toneExpr) ? { type: 'tone', ...(toneVal ? { tone: toneVal } : {}), ...(toneExpr ? { toneExpr } : {}) } : null;
    }
    if (kind === 'speak') {
      const posM = stepSexp.match(/^\(\s*:speak\s+"((?:[^"\\]|\\.)*)"/i);
      const speak = (posM ? posM[1].replace(/\\"/g, '"') : null) || topAttrs.text || topAttrs.val;
      const speakExpr = topAttrs['speak-expr'] || topAttrs.speakExpr || topAttrs.expr;
      return (speak || speakExpr) ? { type: 'speak', ...(speak ? { speak } : {}), ...(speakExpr ? { speakExpr } : {}) } : null;
    }
    if (kind === 'speak-var') {
      const posM = stepSexp.match(/^\(\s*:speak-var\s+"((?:[^"\\]|\\.)*)"/i);
      const speakVar = (posM ? posM[1].replace(/\\"/g, '"') : null) || topAttrs.var || topAttrs.name;
      return speakVar ? { type: 'speak-var', speakVar } : null;
    }
    if (kind === 'speak-attr') {
      const posM = stepSexp.match(/^\(\s*:speak-attr\s+"((?:[^"\\]|\\.)*)"/i);
      const speakAttr = (posM ? posM[1].replace(/\\"/g, '"') : null) || topAttrs.attr || topAttrs.name;
      return speakAttr ? { type: 'speak-attr', speakAttr } : null;
    }
    if (kind === 'action') {
      const posM = stepSexp.match(/^\(\s*:action\s+"((?:[^"\\]|\\.)*)"/i);
      const action = (posM ? posM[1].replace(/\\"/g, '"') : null) || topAttrs.name || topAttrs.id;
      if (!action) return null;
      const frameLabel = topAttrs['frame-label'] !== undefined ? topAttrs['frame-label'] : topAttrs.frameLabel;
      return {
        type: 'action',
        action,
        ...(topAttrs.timeline !== undefined ? { timeline: topAttrs.timeline } : {}),
        ...(topAttrs.frame !== undefined ? { frame: topAttrs.frame } : {}),
        ...(frameLabel !== undefined ? { frameLabel } : {}),
        ...(topAttrs.play !== undefined ? { play: topAttrs.play } : {}),
        ...(topAttrs.loop !== undefined ? { loop: topAttrs.loop } : {}),
        ...(topAttrs.var !== undefined ? { var: topAttrs.var } : {}),
        ...(topAttrs.val !== undefined ? { val: topAttrs.val } : {}),
        ...(topAttrs.t !== undefined ? { t: topAttrs.t } : {}),
        ...(topAttrs.delta !== undefined ? { delta: topAttrs.delta } : {}),
        ...(topAttrs.count !== undefined ? { count: topAttrs.count } : {}),
        ...(topAttrs.fn !== undefined ? { fn: topAttrs.fn } : {}),
        ...(topAttrs.arg !== undefined ? { arg: topAttrs.arg } : {}),
        ...(topAttrs['from-attr'] !== undefined ? { fromAttr: topAttrs['from-attr'] } : (topAttrs.fromAttr !== undefined ? { fromAttr: topAttrs.fromAttr } : {})),
        ...(topAttrs.attr !== undefined ? { attr: topAttrs.attr } : {}),
        ...(topAttrs.bit !== undefined ? { bit: topAttrs.bit } : {}),
        ...(topAttrs.mask !== undefined ? { mask: topAttrs.mask } : {}),
        ...(topAttrs.slot !== undefined ? { slot: topAttrs.slot } : {}),
        ...(topAttrs['slot-var'] !== undefined ? { slotVar: topAttrs['slot-var'] } : (topAttrs.slotVar !== undefined ? { slotVar: topAttrs.slotVar } : {})),
        ...(topAttrs.slots !== undefined ? { slots: topAttrs.slots } : {}),
        ...(topAttrs['slot-mask-var'] !== undefined ? { slotMaskVar: topAttrs['slot-mask-var'] } : (topAttrs.slotMaskVar !== undefined ? { slotMaskVar: topAttrs.slotMaskVar } : {})),
        ...(topAttrs['status-var'] !== undefined ? { statusVar: topAttrs['status-var'] } : (topAttrs.statusVar !== undefined ? { statusVar: topAttrs.statusVar } : {})),
        ...(topAttrs['score-var'] !== undefined ? { scoreVar: topAttrs['score-var'] } : (topAttrs.scoreVar !== undefined ? { scoreVar: topAttrs.scoreVar } : {})),
        ...(topAttrs['best-var'] !== undefined ? { bestVar: topAttrs['best-var'] } : (topAttrs.bestVar !== undefined ? { bestVar: topAttrs.bestVar } : {})),
        ...(topAttrs.vars !== undefined ? { vars: topAttrs.vars } : {}),
        ...(topAttrs.namespace !== undefined ? { namespace: topAttrs.namespace } : {}),
        ...(topAttrs.global !== undefined ? { global: topAttrs.global } : {}),
        ...(topAttrs.autoload !== undefined ? { autoload: topAttrs.autoload } : {}),
        ...(topAttrs['reset-empty'] !== undefined ? { resetEmpty: topAttrs['reset-empty'] } : (topAttrs.resetEmpty !== undefined ? { resetEmpty: topAttrs.resetEmpty } : {}))
      };
    }
    return null;
  }

  function _expandSkillStep(step, params) {
    if (!step || typeof step !== 'object') return step;
    const out = {};
    Object.entries(step).forEach(([k, v]) => {
      if (k === 'steps' && Array.isArray(v)) {
        out.steps = v.map(s => this._expandSkillStep(s, params));
      } else if ((k === 'then' || k === 'else') && v && typeof v === 'object') {
        out[k] = this._expandSkillStep(v, params);
      } else if (typeof v === 'string') {
        const isExpr = k === 'cond' || k === 'valExpr' || k === 'expr';
        out[k] = this._expandSkillTemplate(v, params, isExpr);
      } else {
        out[k] = v;
      }
    });
    return out;
  }

  function _parseSkillsBlock(skillsBlock) {
    const skillsMap = new Map();
    if (!skillsBlock) return skillsMap;
    const clean = this._stripSexpComments(skillsBlock);
    const rootBlock = clean.trim().startsWith('(:skills')
      ? clean.trim()
      : this._extractSexpBlock(clean, '(:skills');
    if (!rootBlock) return skillsMap;

    const unwrapChildren = (block) => {
      let children = this._extractChildSexps(block);
      if (children.length === 1 && !/^\(\s*:/i.test(children[0])) {
        children = this._extractChildSexps(children[0]);
      }
      return children;
    };

    const skillItems = unwrapChildren(rootBlock);
    for (const skillSexp of skillItems) {
      if (!/^\(\s*:skill(?:\s|$)/i.test(skillSexp)) continue;

      // Extract :extends / :inherits BEFORE stripping child sexps (supports single "id" or list ("a" "b"))
      const extendsList = [];
      const extListM = skillSexp.match(/:(?:extends|inherits)\s*\(([^)]+)\)/i);
      if (extListM) {
        const strRe = /"([^"]+)"|([a-zA-Z0-9_-]+)/g;
        let sm;
        while ((sm = strRe.exec(extListM[1])) !== null) {
          const parentId = sm[1] || sm[2];
          if (parentId && !extendsList.includes(parentId)) extendsList.push(parentId);
        }
      } else {
        const extSingleM = skillSexp.match(/:(?:extends|inherits)\s+"([^"]+)"/i);
        if (extSingleM && extSingleM[1]) extendsList.push(extSingleM[1]);
      }

      const withoutExtends = skillSexp.replace(/:(?:extends|inherits)\s*(?:\([^)]+\)|"[^"]*")/gi, ' ');
      const topOnly = this._stripChildSexps(withoutExtends);
      const topAttrs = this._parseKeywordAttrs(topOnly);
      const id = topAttrs.id;
      if (!id || typeof id !== 'string') continue;

      const defaults = {};
      Object.entries(topAttrs).forEach(([k, v]) => {
        if (k !== 'id' && k !== 'extends' && k !== 'inherits') defaults[k] = v;
      });

      const ctrlBlock = this._extractSexpBlock(skillSexp, '(:controls');
      const controls = ctrlBlock ? this._parseControlsBlock(ctrlBlock) : {};

      // Parse (:vars (:var :name "..." :val ... :min ... :max ... :step ...))
      const vars = [];
      const varsBlock = this._extractSexpBlock(skillSexp, '(:vars');
      if (varsBlock) {
        for (const vSexp of unwrapChildren(varsBlock)) {
          if (!/^\(\s*:var(?:\s|$)/i.test(vSexp)) continue;
          const vAttrs = this._parseKeywordAttrs(vSexp);
          if (vAttrs.name) {
            vars.push({
              name: vAttrs.name,
              val: vAttrs.val !== undefined ? vAttrs.val : 0,
              ...(vAttrs.min !== undefined ? { min: vAttrs.min } : {}),
              ...(vAttrs.max !== undefined ? { max: vAttrs.max } : {}),
              ...(vAttrs.step !== undefined ? { step: vAttrs.step } : {}),
              ...(vAttrs.unit !== undefined ? { unit: vAttrs.unit } : {}),
              ...(vAttrs.label !== undefined ? { label: vAttrs.label } : {})
            });
          }
        }
      }

      // Parse (:bindings (:target "..." :attr "..." :expr "..." [:when "..."]))
      const bindings = [];
      const bindingsBlock = this._extractSexpBlock(skillSexp, '(:bindings');
      if (bindingsBlock) {
        for (const bSexp of unwrapChildren(bindingsBlock)) {
          if (/^\(\s*:target(?:\s|$)/i.test(bSexp)) {
            const targetM = bSexp.match(/^\(\s*:target\s+"((?:[^"\\]|\\.)*)"/i);
            const bAttrs = this._parseKeywordAttrs(bSexp);
            const target = (targetM ? targetM[1].replace(/\\"/g, '"') : null) || bAttrs.target;
            if (target && bAttrs.attr && bAttrs.expr !== undefined) {
              bindings.push({
                type: '2d-attr',
                target,
                attr: bAttrs.attr,
                expr: String(bAttrs.expr),
                ...(bAttrs.when || bAttrs.if ? { when: String(bAttrs.when || bAttrs.if) } : {})
              });
            }
          } else if (/^\(\s*:(?:var|rule)(?:\s|$)/i.test(bSexp)) {
            const rAttrs = this._parseKeywordAttrs(bSexp);
            const varName = rAttrs.var || rAttrs.name;
            const onEnter = rAttrs['on-enter'] || rAttrs.onEnter;
            if (varName && rAttrs.expr !== undefined) {
              bindings.push({
                type: 'var-update',
                varName,
                expr: String(rAttrs.expr),
                ...(onEnter ? { onEnter: String(onEnter) } : (rAttrs.when || rAttrs.if ? { when: String(rAttrs.when || rAttrs.if) } : {}))
              });
            }
          }
        }
      }

      // Parse (:rules (:rule :var "..." :expr "..." [:when "..." | :on-enter "..."]))
      const rules = [];
      const rulesBlock = this._extractSexpBlock(skillSexp, '(:rules');
      if (rulesBlock) {
        for (const rSexp of unwrapChildren(rulesBlock)) {
          if (!/^\(\s*:(?:rule|var)(?:\s|$)/i.test(rSexp)) continue;
          const rAttrs = this._parseKeywordAttrs(rSexp);
          const varName = rAttrs.var || rAttrs.name;
          const onEnter = rAttrs['on-enter'] || rAttrs.onEnter;
          if (varName && rAttrs.expr !== undefined) {
            rules.push({
              type: 'var-update',
              varName,
              expr: String(rAttrs.expr),
              ...(onEnter ? { onEnter: String(onEnter) } : (rAttrs.when || rAttrs.if ? { when: String(rAttrs.when || rAttrs.if) } : {}))
            });
          }
        }
      }

      // Parse (:gestures ...) including nested :seq/:do/:if/:step/:set-var/:step-var/:toggle-var steps
      const gestures = [];
      const gesturesBlock = this._extractSexpBlock(skillSexp, '(:gestures');
      if (gesturesBlock) {
        const gestureChildren = unwrapChildren(gesturesBlock);
        for (const gSexp of gestureChildren) {
          const typeMatch = gSexp.match(/^\(\s*:([a-zA-Z0-9_-]+)/);
          if (!typeMatch) continue;
          const nestedSexps = this._extractChildSexps(gSexp);
          const steps = [];
          const seqSteps = [];
          for (const ns of nestedSexps) {
            if (/^\(\s*:step(?:\s|$)/i.test(ns)) {
              const sAttrs = this._parseKeywordAttrs(ns);
              seqSteps.push({
                ...(sAttrs.target ? { target: sAttrs.target } : {}),
                ...(sAttrs.code ? { code: sAttrs.code } : {}),
                ...(sAttrs.key ? { key: sAttrs.key } : {}),
                ...(sAttrs['from-attr'] || sAttrs.fromAttr ? { fromAttr: sAttrs['from-attr'] || sAttrs.fromAttr } : {}),
                ...(sAttrs['store-var'] || sAttrs.storeVar ? { storeVar: sAttrs['store-var'] || sAttrs.storeVar } : {}),
                ...(sAttrs.val !== undefined ? { val: sAttrs.val } : {}),
                ...(sAttrs.tone !== undefined ? { tone: String(sAttrs.tone) } : {}),
                ...(sAttrs.when ? { when: sAttrs.when } : {})
              });
            } else {
              const parsedStep = this._parseSkillStepSexp(ns);
              if (parsedStep) steps.push(parsedStep);
            }
          }
          // Extract :keys ("KeyA" "KeyB") list if present (for :chord)
          let chordKeys = null;
          const keysListM = gSexp.match(/:keys\s*\(([^)]+)\)/i);
          if (keysListM) {
            const kRe = /"([^"]+)"|([a-zA-Z0-9_-]+)/g;
            const list = [];
            let km;
            while ((km = kRe.exec(keysListM[1])) !== null) {
              const tok = km[1] || km[2];
              if (tok) list.push(tok);
            }
            if (list.length > 0) chordKeys = list;
          }
          const gAttrs = this._parseKeywordAttrs(this._stripChildSexps(gSexp));
          gAttrs.type = typeMatch[1];
          if (steps.length > 0) gAttrs.steps = steps;
          if (seqSteps.length > 0) gAttrs.seqSteps = seqSteps;
          if (chordKeys) gAttrs.keys = chordKeys;
          gestures.push(gAttrs);
        }
      }

      skillsMap.set(id, { id, extends: extendsList, defaults, controls, vars, bindings, rules, gestures });
    }
    return skillsMap;
  }

  let _cachedPluginSkillsVersion = -1;
  let _cachedPluginSkillsMap = null;

  function _getPluginSkillsMap() {
    const ctor = global.ASTDirectGestureSubsystem || (typeof window !== 'undefined' ? window.ASTDirectGestureSubsystem : null);
    if (!ctor || !Array.isArray(ctor._pluginSkillsAst) || ctor._pluginSkillsAst.length === 0) return null;
    const ver = ctor._pluginSkillsVersion || 0;
    if (_cachedPluginSkillsMap && _cachedPluginSkillsVersion === ver) {
      return _cachedPluginSkillsMap;
    }
    const merged = new Map();
    for (let i = 0; i < ctor._pluginSkillsAst.length; i++) {
      const parsed = _parseSkillsBlock.call(ASTGesturesProfile, ctor._pluginSkillsAst[i]);
      parsed.forEach((def, k) => merged.set(k, def));
    }
    _cachedPluginSkillsMap = merged;
    _cachedPluginSkillsVersion = ver;
    return merged;
  }

  /**
   * Builds a merged skill registry combining global player skills + lazy plugin skills + cartridge-local (:skills ...).
   */
  function _buildSceneSkillRegistry(scene, baseSkills) {
    const registry = new Map();
    const fallbackBase = baseSkills instanceof Map
      ? baseSkills
      : (this && this.playerProfile && this.playerProfile.skills instanceof Map
        ? this.playerProfile.skills
        : _getParsedDefaultProfile().skills);

    fallbackBase.forEach((def, k) => registry.set(k, def));

    const pluginSkills = _getPluginSkillsMap();
    if (pluginSkills) {
      pluginSkills.forEach((def, k) => {
        if (!registry.has(k)) registry.set(k, def);
      });
    }

    if (scene && scene.definedSkills) {
      if (typeof scene.definedSkills === 'string') {
        const localMap = _parseSkillsBlock.call(ASTGesturesProfile, scene.definedSkills);
        localMap.forEach((def, k) => registry.set(k, def));
      } else if (scene.definedSkills instanceof Map) {
        scene.definedSkills.forEach((def, k) => registry.set(k, def));
      } else if (Array.isArray(scene.definedSkills)) {
        for (const def of scene.definedSkills) {
          if (def && def.id) registry.set(def.id, def);
        }
      }
    }
    return registry;
  }

  /**
   * Resolves full skill inheritance chain (single, multiple, or diamond :extends) deterministically
   * with cycle protection and diamond deduplication. Every ancestor merges exactly once, base -> derived.
   */
  function _resolveSkillDefinition(skillId, registry) {
    if (!skillId || !(registry instanceof Map) || !registry.has(skillId)) return null;

    const chain = [];
    const finalized = new Set();
    const visiting = new Set();

    const visit = (id) => {
      if (!id || finalized.has(id) || visiting.has(id)) return;
      const def = registry.get(id);
      if (!def) return;
      visiting.add(id);
      const parents = Array.isArray(def.extends) ? def.extends : (def.extends ? [def.extends] : []);
      for (const pid of parents) {
        visit(pid);
      }
      visiting.delete(id);
      finalized.add(id);
      chain.push(id);
    };

    visit(skillId);
    if (chain.length === 0) return null;

    const defaults = {};
    const controls = {};
    const varsByName = new Map();
    const bindings = [];
    const rules = [];
    const gestures = [];

    for (const cid of chain) {
      const def = registry.get(cid);
      if (!def) continue;
      if (def.defaults) Object.assign(defaults, def.defaults);
      if (def.controls) Object.assign(controls, def.controls);
      if (Array.isArray(def.vars)) {
        for (const v of def.vars) {
          if (v && v.name) varsByName.set(v.name, { ...v });
        }
      }
      if (Array.isArray(def.bindings)) {
        for (const b of def.bindings) bindings.push({ ...b });
      }
      if (Array.isArray(def.rules)) {
        for (const r of def.rules) rules.push({ ...r });
      }
      if (Array.isArray(def.gestures)) {
        for (const g of def.gestures) gestures.push({ ...g });
      }
    }

    const rawSelf = registry.get(skillId);
    const selfParents = rawSelf && Array.isArray(rawSelf.extends) ? rawSelf.extends : [];
    return {
      id: skillId,
      extends: selfParents,
      chain,
      defaults,
      controls,
      vars: Array.from(varsByName.values()),
      bindings,
      rules,
      gestures
    };
  }

  /**
   * Expands all (:use-skill ...) declarations on a scene into scene.vars, scene.bindings (2D + var-update rules),
   * and scene.controls idempotently. Cartridge-explicit vars and controls always win over inherited skill defaults.
   */
  function expandSceneSkills(scene, baseSkills) {
    if (!scene || typeof scene !== 'object') return false;
    const host = (this && typeof this._expandSkillTemplate === 'function') ? this : ASTGesturesProfile;
    const usages = host._resolveSceneSkillUsages(scene);
    if (!Array.isArray(usages) || usages.length === 0) return false;

    const registry = host._buildSceneSkillRegistry(scene, baseSkills);
    if (!(scene._expandedSkillKeys instanceof Set)) {
      scene._expandedSkillKeys = new Set();
    }

    const coerceNumberIfNumeric = (val) => {
      if (typeof val === 'number') return val;
      if (typeof val === 'string' && /^-?\d+(?:\.\d+)?$/.test(val.trim())) {
        const n = Number(val.trim());
        return Number.isFinite(n) ? n : val;
      }
      return val;
    };

    let mutated = false;
    const prependedBindings = [];
    const prependedRules = [];
    const inheritedControls = {};

    for (let idx = 0; idx < usages.length; idx++) {
      const usage = usages[idx];
      if (!usage || !usage.id) continue;
      const usageKey = `${idx}:${usage.id}`;
      if (scene._expandedSkillKeys.has(usageKey)) continue;

      const resolvedDef = host._resolveSkillDefinition(usage.id, registry);
      if (!resolvedDef) continue;

      scene._expandedSkillKeys.add(usageKey);
      const params = host._resolveSkillParams(resolvedDef, usage.params);

      // 1. Merge inherited controls (cartridge controls override later)
      if (resolvedDef.controls) {
        Object.assign(inheritedControls, resolvedDef.controls);
      }

      // 1b. Parse declarative timeline named frame labels once at mount (e.g. :labels "menu=1,play=2,win=3")
      if (typeof params.labels === 'string' && params.labels.trim()) {
        const tlName = String(params.timeline || 'stage').trim() || 'stage';
        if (!scene._timelineLabels || typeof scene._timelineLabels !== 'object') {
          scene._timelineLabels = {};
        }
        const labelMap = scene._timelineLabels[tlName] || (scene._timelineLabels[tlName] = {});
        const parts = params.labels.split(',');
        for (let li = 0; li < parts.length; li++) {
          const pair = parts[li].trim();
          if (!pair) continue;
          const eqIdx = pair.indexOf('=');
          const sepIdx = eqIdx !== -1 ? eqIdx : pair.indexOf(':');
          if (sepIdx <= 0) continue;
          const lblKey = pair.slice(0, sepIdx).trim().toLowerCase();
          const frameNum = Number(pair.slice(sepIdx + 1).trim());
          if (lblKey && Number.isFinite(frameNum) && frameNum >= 1) {
            labelMap[lblKey] = Math.round(frameNum);
          }
        }
      }

      // 2. Inject inherited :vars (do NOT overwrite cartridge-explicit vars)
      if (Array.isArray(resolvedDef.vars) && resolvedDef.vars.length > 0) {
        if (!scene.vars || typeof scene.vars !== 'object') scene.vars = {};
        for (const vDef of resolvedDef.vars) {
          const vName = String(host._expandSkillTemplate(vDef.name, params, false)).trim();
          if (!vName || Object.prototype.hasOwnProperty.call(scene.vars, vName)) continue;

          const val = coerceNumberIfNumeric(host._expandSkillTemplate(vDef.val, params, false));
          const hasMin = vDef.min !== undefined;
          const hasMax = vDef.max !== undefined;
          if (hasMin && hasMax) {
            const minNum = Number(coerceNumberIfNumeric(host._expandSkillTemplate(vDef.min, params, false)));
            const maxNum = Number(coerceNumberIfNumeric(host._expandSkillTemplate(vDef.max, params, false)));
            const stepNum = vDef.step !== undefined ? Number(coerceNumberIfNumeric(host._expandSkillTemplate(vDef.step, params, false))) : 1;
            scene.vars[vName] = {
              val,
              min: Number.isFinite(minNum) ? minNum : -10000,
              max: Number.isFinite(maxNum) ? maxNum : 10000,
              step: Number.isFinite(stepNum) ? stepNum : 1,
              unit: vDef.unit ? String(host._expandSkillTemplate(vDef.unit, params, false)) : '',
              label: vDef.label ? String(host._expandSkillTemplate(vDef.label, params, false)) : vName
            };
          } else {
            scene.vars[vName] = val;
          }
          mutated = true;
        }
      }

      // 3. Expand inherited 2D SVG attribute bindings
      if (Array.isArray(resolvedDef.bindings) && resolvedDef.bindings.length > 0) {
        for (const bDef of resolvedDef.bindings) {
          if (bDef.type === 'var-update') {
            const varName = String(host._expandSkillTemplate(bDef.varName, params, false)).trim();
            const expr = String(host._expandSkillTemplate(bDef.expr, params, false));
            const onEnter = bDef.onEnter ? String(host._expandSkillTemplate(bDef.onEnter, params, false)) : undefined;
            const when = bDef.when ? String(host._expandSkillTemplate(bDef.when, params, false)) : undefined;
            if (varName && expr) {
              prependedRules.push({ type: 'var-update', varName, expr, ...(onEnter ? { onEnter } : (when ? { when } : {})) });
              mutated = true;
            }
          } else {
            const target = String(host._expandSkillTemplate(bDef.target, params, false)).trim();
            const attr = String(host._expandSkillTemplate(bDef.attr, params, false)).trim();
            const expr = String(host._expandSkillTemplate(bDef.expr, params, false));
            const when = bDef.when ? String(host._expandSkillTemplate(bDef.when, params, false)) : undefined;
            if (target && attr && expr) {
              prependedBindings.push({ type: '2d-attr', target, attr, expr, ...(when ? { when } : {}) });
              mutated = true;
            }
          }
        }
      }

      // 4. Expand inherited :rules (var-update bindings)
      if (Array.isArray(resolvedDef.rules) && resolvedDef.rules.length > 0) {
        for (const rDef of resolvedDef.rules) {
          const varName = String(host._expandSkillTemplate(rDef.varName, params, false)).trim();
          const expr = String(host._expandSkillTemplate(rDef.expr, params, false));
          const onEnter = rDef.onEnter ? String(host._expandSkillTemplate(rDef.onEnter, params, false)) : undefined;
          const when = rDef.when ? String(host._expandSkillTemplate(rDef.when, params, false)) : undefined;
          if (varName && expr) {
            prependedRules.push({ type: 'var-update', varName, expr, ...(onEnter ? { onEnter } : (when ? { when } : {})) });
            mutated = true;
          }
        }
      }
    }

    if (Object.keys(inheritedControls).length > 0) {
      scene.controls = { ...inheritedControls, ...(scene.controls || {}) };
    }

    if (prependedBindings.length > 0 || prependedRules.length > 0) {
      const existing = Array.isArray(scene.bindings) ? scene.bindings : [];
      scene.bindings = [...prependedBindings, ...prependedRules, ...existing];
      if (Array.isArray(scene.rawBindings) && scene.rawBindings.length > 0) {
        scene.rawBindings = [...prependedBindings, ...prependedRules, ...scene.rawBindings];
      }
    }

    return mutated;
  }

  function _parseKeywordAttrs(sexp) {
    const attrs = {};
    if (!sexp) return attrs;
    const clean = _stripSexpComments(sexp)
      .replace(/^\(\s*:[a-zA-Z0-9_-]+/, '')
      .replace(/\)$/, '');
    const tokenRegex = /:([a-zA-Z0-9_-]+)\s+("(?:[^"\\]|\\.)*"|:[a-zA-Z0-9_-]+|true|false|-?\d+(?:\.\d+)?)/gi;
    let m;
    while ((m = tokenRegex.exec(clean)) !== null) {
      const k = m[1];
      const rawVal = m[2];
      const lowerVal = rawVal.toLowerCase();
      if (rawVal.startsWith('"')) attrs[k] = rawVal.slice(1, -1).replace(/\\([\\"])/g, '$1');
      else if (lowerVal === ':on' || lowerVal === ':true' || lowerVal === 'true') attrs[k] = true;
      else if (lowerVal === ':off' || lowerVal === ':false' || lowerVal === 'false') attrs[k] = false;
      else if (rawVal.startsWith(':')) attrs[k] = rawVal.slice(1);
      else attrs[k] = Number(rawVal);
    }
    return attrs;
  }

  function _parseControlsBlock(blockText) {
    const parsed = {};
    if (!blockText) return parsed;
    const clean = _stripSexpComments(blockText);
    const pairRegex = /\(\s*:([a-zA-Z0-9_-]+)\s+(:on|:off|:true|:false|true|false)\s*\)/gi;
    let m;
    while ((m = pairRegex.exec(clean)) !== null) {
      const flag = m[1].toLowerCase();
      const valToken = m[2].toLowerCase();
      parsed[flag] = (valToken === ':on' || valToken === ':true' || valToken === 'true');
    }
    const plistBody = clean.replace(/^\(\s*:controls\b/i, '').replace(/\([^()]*\)/g, ' ');
    const plistRegex = /:([a-zA-Z0-9_-]+)\s+(:on|:off|:true|:false|true|false)(?=[\s)]|$)/gi;
    let pm;
    while ((pm = plistRegex.exec(plistBody)) !== null) {
      const flag = pm[1].toLowerCase();
      const valToken = pm[2].toLowerCase();
      parsed[flag] = (valToken === ':on' || valToken === ':true' || valToken === 'true');
    }
    return parsed;
  }

  function _parsePrimitivesBlock(primBlock) {
    if (!primBlock || typeof primBlock !== 'string') return [];
    const clean = this._stripSexpComments(primBlock);
    return this._extractChildSexps(clean)
      .map(item => {
        const entry = this._parseKeywordAttrs(item);
        const listRegex = /:([a-zA-Z0-9_-]+)\s+\(([^()]*)\)/g;
        let lm;
        while ((lm = listRegex.exec(item)) !== null) {
          const listKey = lm[1];
          const vals = (lm[2].match(/"((?:[^"\\]|\\.)*)"/g) || [])
            .map(s => s.slice(1, -1).replace(/\\([\\"])/g, '$1'));
          if (vals.length > 0) entry[listKey] = vals;
        }
        return entry;
      })
      .filter(p => p.type);
  }

  function _parsePlayerGesturesAST(astText) {
    const clean = this._stripSexpComments(astText);

    // 1. (:defaults ...)
    const defaultsBlock = this._extractSexpBlock(clean, '(:defaults', true);
    if (defaultsBlock) {
      this.playerProfile.defaults = {
        ...BASE_CONTROLS,
        ...this._parseControlsBlock(defaultsBlock)
      };
    }

    // 2. (:primitives ...) metadata for runtime capability introspection (includes list-valued :actions/:attrs/:axes/:modes)
    const primBlock = this._extractSexpBlock(clean, '(:primitives', true);
    if (primBlock) {
      this.playerProfile.primitives = _parsePrimitivesBlock.call(this, primBlock);
    }

    // 2b. (:media-routes ...) declarative browser-to-media-sink input route mapping
    const routesBlock = this._extractSexpBlock(clean, '(:media-routes', true);
    if (routesBlock) {
      const routeItems = this._extractChildSexps(routesBlock)
        .map(item => {
          const a = this._parseKeywordAttrs(item);
          const capMatch = item.match(/:capture-keys\s+\(([^)]+)\)/);
          const captureKeys = capMatch
            ? (capMatch[1].match(/"([^"]+)"/g) || []).map(s => s.slice(1, -1))
            : undefined;
          return {
            event: a.event || '',
            channel: a.channel || '',
            switch: a.switch || 'media-input',
            gate: a.gate || undefined,
            coords: a.coords || undefined,
            throttleMs: typeof a['throttle-ms'] === 'number' ? a['throttle-ms'] : (typeof a.throttleMs === 'number' ? a.throttleMs : undefined),
            captureKeys
          };
        })
        .filter(r => r.event && r.channel);
      if (routeItems.length > 0) {
        this.playerProfile.mediaRoutes = routeItems;
      }
    }

    // 3. (:universal-keys ...)
    const keysBlock = this._extractSexpBlock(clean, '(:universal-keys', true);
    if (keysBlock) {
      const keyItems = this._extractChildSexps(keysBlock)
        .map(item => this._parseKeywordAttrs(item))
        .filter(k => k.code || k.key);
      if (keyItems.length > 0) {
        this.playerProfile.universalKeys = keyItems;
      }
    }

    // 4. (:whiteboard ...)
    const wbBlock = this._extractSexpBlock(clean, '(:whiteboard', true);
    if (wbBlock) {
      const toolsBlock = this._extractSexpBlock(wbBlock, '(:tools', true);
      if (toolsBlock) {
        const existingTools = (this.playerProfile && this.playerProfile.whiteboard && Array.isArray(this.playerProfile.whiteboard.tools))
          ? this.playerProfile.whiteboard.tools
          : [];
        const parsedTools = this._extractChildSexps(toolsBlock).map(t => {
          const a = this._parseKeywordAttrs(t);
          const fallback = existingTools.find(dt => dt.id === a.id);
          return {
            id: a.id || 'pen',
            icon: a.icon || (fallback ? fallback.icon : '✏️'),
            title: a.title || (fallback ? fallback.title : a.id),
            width: typeof a.width === 'number' ? a.width : 3.5,
            opacity: a.opacity,
            cap: a.cap,
            blend: a.blend
          };
        });
        if (parsedTools.length > 0) this.playerProfile.whiteboard.tools = parsedTools;
      }

      const widthsMatch = wbBlock.match(/\(:widths\s+\(([^)]+)\)\)/);
      if (widthsMatch) {
        const wList = widthsMatch[1].trim().split(/\s+/).map(Number).filter(n => !Number.isNaN(n));
        if (wList.length > 0) this.playerProfile.whiteboard.widths = wList;
      }

      const paletteBlock = this._extractSexpBlock(wbBlock, '(:palette', true);
      if (paletteBlock) {
        const parsedPalette = this._extractChildSexps(paletteBlock)
          .map(c => this._parseKeywordAttrs(c))
          .filter(c => c.hex);
        if (parsedPalette.length > 0) this.playerProfile.whiteboard.palette = parsedPalette;
      }
    }

    // 5. (:sonification ...)
    const sonBlock = this._extractSexpBlock(clean, '(:sonification', true);
    if (sonBlock) {
      const toneItems = this._extractChildSexps(sonBlock).map(t => this._parseKeywordAttrs(t));
      toneItems.forEach(t => {
        if (t.event && typeof t.freq === 'number') {
          this.playerProfile.tones[t.event] = {
            freq: t.freq,
            wave: t.wave || 'sine',
            duration: typeof t.duration === 'number' ? t.duration : 0.05,
            gain: typeof t.gain === 'number' ? t.gain : 0.12
          };
        }
      });
    }

    // 6. (:skills ...) declarative reusable player skills
    const skillsBlock = this._extractSexpBlock(clean, '(:skills', true);
    if (skillsBlock) {
      const parsedSkills = this._parseSkillsBlock(skillsBlock);
      if (parsedSkills.size > 0) {
        this.playerProfile.skills = parsedSkills;
      }
    }
    this._profileVersion = (this._profileVersion || 0) + 1;
    this._gestureCache = null;
  }

  function _getRawCartridgeAst() {
    if (!this.engine) return '';
    const scene = this.engine.scene || {};
    return (
      scene.rawAst ||
      scene.astSource ||
      scene.source ||
      this.engine.rawAst ||
      this.engine.currentAstText ||
      this.engine.astText ||
      ''
    );
  }

  function _resolveSceneSkillUsages(scene) {
    if (scene && Array.isArray(scene.skills) && scene.skills.length > 0) {
      return scene.skills;
    }
    const rawAst = (scene && (scene.rawAst || scene.astSource || scene.source)) || this._getRawCartridgeAst();
    if (!rawAst) return [];
    const cleanAst = typeof this._stripSexpComments === 'function' ? this._stripSexpComments(rawAst) : rawAst;
    const blocks = this._extractAllSexpBlocks(cleanAst, '(:use-skill');
    const usages = [];
    for (const b of blocks) {
      const idMatch = b.match(/^\(\s*:use-skill\s+"([^"]+)"/i) || b.match(/:id\s+"([^"]+)"/i);
      if (!idMatch) continue;
      const attrs = this._parseKeywordAttrs(b);
      delete attrs.id;
      usages.push({ id: idMatch[1], params: attrs });
    }
    return usages;
  }

  function _resolveSkillGestures(scene) {
    if (!scene) return [];
    const usages = this._resolveSceneSkillUsages(scene);
    if (usages.length === 0) return [];
    const registry = this._buildSceneSkillRegistry(scene, this.playerProfile && this.playerProfile.skills);

    const expanded = [];
    for (const usage of usages) {
      if (!usage || !usage.id) continue;
      const skillDef = this._resolveSkillDefinition(usage.id, registry);
      if (!skillDef || !Array.isArray(skillDef.gestures)) continue;
      const resolvedParams = this._resolveSkillParams(skillDef, usage.params);
      for (const rawGesture of skillDef.gestures) {
        const clone = {};
        Object.entries(rawGesture).forEach(([k, v]) => {
          if (k === 'steps' && Array.isArray(v)) {
            clone.steps = v.map(st => this._expandSkillStep(st, resolvedParams));
          } else if (k === 'seqSteps' && Array.isArray(v)) {
            clone.seqSteps = v.map(st => this._expandSkillStep(st, resolvedParams));
          } else if (k === 'keys' && Array.isArray(v)) {
            clone.keys = v.map(item => typeof item === 'string' ? this._expandSkillTemplate(item, resolvedParams, false) : item);
          } else {
            const isJsExpr = k === 'expr' || k === 'if' || k === 'ifExpr' || k === 'when' || k.endsWith('Expr') || k.endsWith('-expr');
            clone[k] = typeof v === 'string' ? this._expandSkillTemplate(v, resolvedParams, isJsExpr) : v;
          }
        });
        expanded.push(this._normalizeGesture(clone));
      }
    }
    return expanded;
  }

  /**
   * Resolves declarative two-way timeline<->var synchronization metadata from any active AST skill
   * (e.g. :sync-timeline-var "page" :sync-count "{{pages}}"). Purely generic; zero hardcoded scene IDs.
   */
  function _getActiveTimelineSyncSpec(scene) {
    if (!scene) return null;
    const usages = this._resolveSceneSkillUsages(scene);
    if (usages.length === 0) return null;
    const registry = this._buildSceneSkillRegistry(scene, this.playerProfile && this.playerProfile.skills);
    for (const usage of usages) {
      if (!usage || !usage.id) continue;
      const skillDef = this._resolveSkillDefinition(usage.id, registry);
      if (!skillDef) continue;
      const resolvedParams = this._resolveSkillParams(skillDef, usage.params);
      const rawVar = resolvedParams.syncTimelineVar || resolvedParams['sync-timeline-var'];
      if (!rawVar) continue;

      const varName = String(this._expandSkillTemplate(String(rawVar), resolvedParams, false)).trim();
      if (!varName) continue;

      const rawCount = resolvedParams.syncCount !== undefined
        ? this._expandSkillTemplate(resolvedParams.syncCount, resolvedParams, false)
        : (resolvedParams['sync-count'] !== undefined
          ? this._expandSkillTemplate(resolvedParams['sync-count'], resolvedParams, false)
          : resolvedParams.pages);
      const keyframeCount = Array.isArray(scene.keyframes) && scene.keyframes.length >= 2
        ? scene.keyframes.length
        : 2;
      const parsedCount = Number(rawCount);
      const count = Number.isFinite(parsedCount) && parsedCount >= 2 ? Math.round(parsedCount) : keyframeCount;

      const rawClear = resolvedParams.syncClearVar || resolvedParams['sync-clear-var'] || '';
      const clearVar = rawClear ? String(this._expandSkillTemplate(String(rawClear), resolvedParams, false)).trim() : '';

      const rawReset = resolvedParams.syncResetVar || resolvedParams['sync-reset-var'] || '';
      const resetVar = rawReset ? String(this._expandSkillTemplate(String(rawReset), resolvedParams, false)).trim() : '';

      const rawResetVal = resolvedParams.syncResetVal !== undefined
        ? resolvedParams.syncResetVal
        : resolvedParams['sync-reset-val'];
      const resetVal = rawResetVal !== undefined
        ? this._expandSkillTemplate(rawResetVal, resolvedParams, false)
        : '';

      return {
        varName,
        count,
        maxIdx: Math.max(1, count - 1),
        clearVar,
        resetVar,
        resetVal
      };
    }
    return null;
  }

  /**
   * Keeps timeline progress (t) and a discrete page/step variable synchronized in both directions
   * without feedback loops whenever an active AST skill declares :sync-timeline-var.
   */
  function _bindTimelineVarSync() {
    if (this._timelineSyncBound || !this.engine || typeof this.engine.on !== 'function') return;
    this._timelineSyncBound = true;

    // 1. Timeline scrubbing / playback (t -> vars[syncVar])
    this.engine.on('timeupdate', (data) => {
      if (this._syncingTimelineVar) return;
      const spec = this._getActiveTimelineSyncSpec(this.engine.scene);
      if (!spec) return;

      const progress = data && typeof data.progress === 'number'
        ? data.progress
        : (this.engine.progress || 0);
      const sceneSubs = this.engine.scene && Array.isArray(this.engine.scene.subtitles) && this.engine.scene.subtitles.length === spec.count
        ? this.engine.scene.subtitles
        : null;
      let nextIdx = Math.max(0, Math.min(spec.maxIdx, Math.floor((progress || 0) * spec.count)));
      if (sceneSubs) {
        for (let i = 0; i < sceneSubs.length; i++) {
          const s = sceneSubs[i];
          const isLast = i === sceneSubs.length - 1;
          if (progress >= s.start && (progress < s.end || (isLast && progress <= s.end))) {
            nextIdx = i;
            break;
          }
        }
      }
      const rawCur = this.engine.vars ? this.engine.vars[spec.varName] : undefined;
      const curNum = Number(rawCur);
      const curIdx = Number.isFinite(curNum) ? Math.max(0, Math.min(spec.maxIdx, Math.round(curNum))) : -1;

      if (nextIdx !== curIdx) {
        this._syncingTimelineVar = true;
        try {
          this._lastSyncedTimelineVal = nextIdx;
          this._writeEngineVar(spec.varName, nextIdx);
          if (spec.clearVar) this._writeEngineVar(spec.clearVar, '');
          if (spec.resetVar) this._writeEngineVar(spec.resetVar, spec.resetVal);
        } finally {
          this._syncingTimelineVar = false;
        }
      }
    });

    // 2. Variable updates from Turn Page parameter control / WebMCP / buttons (vars[syncVar] -> t)
    this.engine.on('varchange', (data) => {
      if (this._syncingTimelineVar) return;
      const spec = this._getActiveTimelineSyncSpec(this.engine.scene);
      if (!spec || !data || data.name !== spec.varName) return;

      const rawVal = Number(data.value);
      const targetIdx = Math.max(0, Math.min(spec.maxIdx, Number.isFinite(rawVal) ? Math.round(rawVal) : 0));
      let targetProgress = targetIdx / spec.maxIdx;
      const sceneSubs = this.engine.scene && Array.isArray(this.engine.scene.subtitles) && this.engine.scene.subtitles.length === spec.count
        ? this.engine.scene.subtitles
        : null;
      if (sceneSubs && sceneSubs[targetIdx] && Number.isFinite(Number(sceneSubs[targetIdx].start))) {
        targetProgress = Math.max(0, Math.min(0.995, Number(sceneSubs[targetIdx].start)));
      }
      const needsClamp = !Number.isFinite(rawVal) || rawVal !== targetIdx;
      const pageChanged = this._lastSyncedTimelineVal !== targetIdx;
      const needsSeek = typeof this.engine.seek === 'function'
        && Math.abs((this.engine.progress || 0) - targetProgress) > 1e-4;

      if (!needsClamp && !pageChanged && !needsSeek) return;

      this._syncingTimelineVar = true;
      try {
        this._lastSyncedTimelineVal = targetIdx;
        if (needsClamp) {
          this._writeEngineVar(spec.varName, targetIdx);
        }
        if (pageChanged) {
          if (spec.clearVar) this._writeEngineVar(spec.clearVar, '');
          if (spec.resetVar) this._writeEngineVar(spec.resetVar, spec.resetVal);
        }
        if (needsSeek) {
          this.engine.seek(targetProgress);
        }
      } finally {
        this._syncingTimelineVar = false;
      }
    });
  }

  function _syncCartridgeControls() {
    const merged = { ...this.playerProfile.defaults };
    const scene = this.engine && this.engine.scene;

    // 0. For transpiled SWF cartridges (including previously cached Local Vault imports),
    // disable manual Parameters HUD and conflicting slide/scrub shortcuts by default so keys & clicks go straight to the SWF.
    const sceneVars = scene && scene.vars && typeof scene.vars === 'object' ? scene.vars : null;
    if (sceneVars && ('swf_frame' in sceneVars || 'swf_tick' in sceneVars || 'swf_playing' in sceneVars)) {
      merged['param-hud'] = false;
      merged['arrow-step'] = false;
      merged['num-jump'] = false;
      merged['space-play'] = false;
      merged['scrub'] = false;
    }

    // 1. Apply active AST skill controls (walking inherited skill chain) before cartridge-level overrides
    const skillUsages = this._resolveSceneSkillUsages(scene);
    if (skillUsages.length > 0) {
      const registry = this._buildSceneSkillRegistry(scene, this.playerProfile && this.playerProfile.skills);
      for (const usage of skillUsages) {
        const skillDef = this._resolveSkillDefinition(usage.id, registry);
        if (skillDef && skillDef.controls) {
          Object.assign(merged, skillDef.controls);
        }
      }
    }

    // 2. Check pre-parsed scene.controls if engine provides it
    const explicitOverrides = {};
    if (scene && scene.controls && typeof scene.controls === 'object') {
      Object.entries(scene.controls).forEach(([k, v]) => {
        const key = k.replace(/^:/, '').toLowerCase();
        if (typeof v === 'boolean') explicitOverrides[key] = v;
        else if (v === ':on' || v === 'on' || v === 'true') explicitOverrides[key] = true;
        else if (v === ':off' || v === 'off' || v === 'false') explicitOverrides[key] = false;
      });
    }

    // 3. Fallback: parse (:controls ...) directly from raw cartridge AST text
    const rawAst = this._getRawCartridgeAst();
    if (rawAst) {
      const ctrlBlock = this._extractSexpBlock(rawAst, '(:controls');
      if (ctrlBlock) {
        Object.assign(explicitOverrides, this._parseControlsBlock(ctrlBlock));
      }
    }

    Object.assign(merged, explicitOverrides);

    // 4. Generic single-switch opt-out: (:player-keys :off) disables inherited player navigation shortcuts
    // unless a cartridge explicitly re-enables an individual switch (:on).
    if (merged['player-keys'] === false) {
      const inheritedKeySwitches = ['arrow-step', 'num-jump', 'space-play', 'quiz-keys'];
      for (let i = 0; i < inheritedKeySwitches.length; i++) {
        const sw = inheritedKeySwitches[i];
        if (!(sw in explicitOverrides)) {
          merged[sw] = false;
        }
      }
    }

    // 5. Host Gesture Policy Envelope (strictly non-overridable by cartridge or skill :controls)
    const policy = this.gesturePolicy;
    if (policy && typeof policy === 'object') {
      if (policy.lockedControls && typeof policy.lockedControls === 'object') {
        Object.entries(policy.lockedControls).forEach(([flagKey, allowed]) => {
          if (allowed === false) {
            merged[flagKey] = false;
          }
        });
      }
      if (policy.readOnly === true) {
        merged.whiteboard = false;
        merged.scrub = false;
      }
    }

    this.activeControls = merged;
    let mask = 0;
    for (const flagKey in CONTROL_FLAG_BITS) {
      if (merged[flagKey] !== false) mask |= CONTROL_FLAG_BITS[flagKey];
    }
    this.controlMask = mask;
    this._applyControlVisibility();
  }

  const CONTROL_FLAG_BITS = Object.freeze({
    'arrow-step':  1 << 0,
    'num-jump':    1 << 1,
    'space-play':  1 << 2,
    'scrub':       1 << 3,
    'quiz-keys':   1 << 4,
    'whiteboard':  1 << 5,
    'xray':        1 << 6,
    'audio':       1 << 7,
    'param-hud':   1 << 8,
    'player-keys': 1 << 9,
    'media-input': 1 << 10
  });

  function _isControlEnabled(flagName) {
    if (this.gesturePolicy && this.gesturePolicy.lockedControls && this.gesturePolicy.lockedControls[flagName] === false) {
      return false;
    }
    const bit = CONTROL_FLAG_BITS[flagName];
    if (bit !== undefined && typeof this.controlMask === 'number') {
      return (this.controlMask & bit) !== 0;
    }
    return this.activeControls[flagName] !== false;
  }

  function _setElementControlVisibility(el, enabled) {
    if (!el || !el.style) return;
    if (!el.dataset) el.dataset = {};
    if (!enabled) {
      if (el.dataset.astCtlHidden !== '1') {
        el.dataset.astPrevDisplay = el.style.display || '';
        el.dataset.astCtlHidden = '1';
      }
      el.style.display = 'none';
    } else if (el.dataset.astCtlHidden === '1') {
      el.style.display = el.dataset.astPrevDisplay || '';
      delete el.dataset.astCtlHidden;
      delete el.dataset.astPrevDisplay;
    }
  }

  function _applyControlVisibility() {
    const wbOn = this._isControlEnabled('whiteboard');
    const xrayOn = this._isControlEnabled('xray');
    const audioOn = this._isControlEnabled('audio');
    const paramHudOn = this._isControlEnabled('param-hud');
    const scrubOn = this._isControlEnabled('scrub');
    const spacePlayOn = this._isControlEnabled('space-play');
    const arrowStepOn = this._isControlEnabled('arrow-step');

    if (!wbOn && this.isPenActive) {
      this.togglePen(false);
    }
    if (!xrayOn && this.isXRayActive) {
      this.isXRayActive = false;
      this.hideXRayPopup();
    }
    this.sonificationEnabled = audioOn;

    const penBtn = document.getElementById('stage-hud-pen-btn');
    const xrayBtn = document.getElementById('stage-hud-xray-btn');
    const soundBtn = document.getElementById('stage-hud-sound-btn');
    const glassHud = document.getElementById('stage-glass-hud-ui');

    if (penBtn) penBtn.style.display = wbOn ? 'flex' : 'none';
    if (xrayBtn) {
      xrayBtn.style.display = xrayOn ? 'flex' : 'none';
      xrayBtn.style.background = this.isXRayActive ? '#38bdf8' : 'rgba(255, 255, 255, 0.08)';
      xrayBtn.style.color = this.isXRayActive ? '#090d16' : '#ffffff';
    }
    if (soundBtn) {
      soundBtn.style.display = audioOn ? 'flex' : 'none';
      soundBtn.textContent = this.sonificationEnabled ? '🔊' : '🔇';
      soundBtn.style.opacity = this.sonificationEnabled ? '1.0' : '0.5';
    }
    if (glassHud) {
      glassHud.style.display = (wbOn || xrayOn || audioOn) ? 'flex' : 'none';
    }

    // Sync outer host player chrome controls with active :controls flags
    this._setElementControlVisibility(document.getElementById('btn-pen'), wbOn);
    this._setElementControlVisibility(document.getElementById('scrubber-box'), scrubOn);
    this._setElementControlVisibility(document.getElementById('btn-play'), spacePlayOn);
    this._setElementControlVisibility(document.getElementById('btn-header-play'), spacePlayOn);
    this._setElementControlVisibility(document.getElementById('btn-prev'), arrowStepOn);
    this._setElementControlVisibility(document.getElementById('btn-next'), arrowStepOn);

    const paramHud = document.getElementById('stage-sim-parameters');
    if (paramHud && !paramHudOn) {
      paramHud.style.display = 'none';
    }
    const projectedOverlay = document.getElementById('cartridge-controls-overlay');
    if (projectedOverlay && !paramHudOn) {
      projectedOverlay.classList.add('hidden');
    }
  }

  /**
   * Normalizes cartridge gesture dictionaries so both older (:clickable / :setVar)
   * and newer (:interactive / :action "set-var") syntaxes work identically.
   */
  function _normalizeGesture(g) {
    if (!g || typeof g !== 'object') return g;
    const norm = { ...g };

    if (norm.type === 'interactive' || norm.type === 'on-click') {
      norm.type = 'clickable';
    } else if (norm.type === 'on-key') {
      norm.type = 'key';
    } else if (norm.type === 'on-hover') {
      norm.type = 'hoverable';
    } else if (norm.type === 'on-context' || norm.type === 'contextmenu') {
      norm.type = 'contextmenu';
    }
    if (norm.action === 'set-var') {
      if (!norm.setVar && norm.var) norm.setVar = norm.var;
      if (norm.val === undefined && norm.value !== undefined) norm.val = norm.value;
    } else if (norm.action === 'step-var') {
      if (!norm.stepVar && norm.var) norm.stepVar = norm.var;
      if (norm.delta === undefined && norm.step !== undefined && typeof norm.step === 'number') {
        norm.delta = norm.step;
      }
    } else if (norm.action === 'toggle-var') {
      if (!norm.toggleVar && norm.var) norm.toggleVar = norm.var;
    }

    const ifExpr = norm.ifExpr !== undefined ? norm.ifExpr : norm.if;
    if (ifExpr !== undefined && norm.ifExpr === undefined) {
      norm.ifExpr = ifExpr;
    }
    if (norm.setVar === undefined && norm['set-var'] !== undefined) norm.setVar = norm['set-var'];
    if (norm.toggleVar === undefined && norm['toggle-var'] !== undefined) norm.toggleVar = norm['toggle-var'];
    if (norm.stepVar === undefined && norm['step-var'] !== undefined) norm.stepVar = norm['step-var'];
    if (norm.holdVar === undefined && norm['hold-var'] !== undefined) norm.holdVar = norm['hold-var'];
    if (norm.holdVar && norm.hold === undefined) norm.hold = true;
    if (norm.hoverVar === undefined && norm['hover-var'] !== undefined) norm.hoverVar = norm['hover-var'];
    if (norm.pressVar === undefined && norm['press-var'] !== undefined) norm.pressVar = norm['press-var'];
    if (norm.activeVar === undefined && norm['active-var'] !== undefined) norm.activeVar = norm['active-var'];
    if (norm.hitTarget === undefined && norm['hit-target'] !== undefined) norm.hitTarget = norm['hit-target'];
    if (norm.stateButton === undefined && norm['state-button'] !== undefined) norm.stateButton = norm['state-button'];
    if (norm.leaveVal === undefined && norm['leave-val'] !== undefined) norm.leaveVal = norm['leave-val'];
    if (norm.leaveAction === undefined && norm['leave-action'] !== undefined) norm.leaveAction = norm['leave-action'];
    if (norm.viewportTarget === undefined && norm['viewport-target'] !== undefined) norm.viewportTarget = norm['viewport-target'];
    if (norm.regionTarget === undefined && norm['region-target'] !== undefined) norm.regionTarget = norm['region-target'];
    if (norm.pinTarget === undefined && norm['pin-target'] !== undefined) norm.pinTarget = norm['pin-target'];
    if (norm.hoverTone === undefined && norm['hover-tone'] !== undefined) norm.hoverTone = norm['hover-tone'];
    if (norm.releaseVal === undefined && norm['release-val'] !== undefined) norm.releaseVal = norm['release-val'];
    if (norm.onVal === undefined && norm['on-val'] !== undefined) norm.onVal = norm['on-val'];
    if (norm.offVal === undefined && norm['off-val'] !== undefined) norm.offVal = norm['off-val'];
    if (norm.yawVar === undefined && norm['yaw-var'] !== undefined) norm.yawVar = norm['yaw-var'];
    if (norm.pitchVar === undefined && norm['pitch-var'] !== undefined) norm.pitchVar = norm['pitch-var'];
    if (norm.pitchMin === undefined && norm['pitch-min'] !== undefined) norm.pitchMin = norm['pitch-min'];
    if (norm.pitchMax === undefined && norm['pitch-max'] !== undefined) norm.pitchMax = norm['pitch-max'];
    if (norm.minX === undefined && norm['min-x'] !== undefined) norm.minX = norm['min-x'];
    if (norm.maxX === undefined && norm['max-x'] !== undefined) norm.maxX = norm['max-x'];
    if (norm.minY === undefined && norm['min-y'] !== undefined) norm.minY = norm['min-y'];
    if (norm.maxY === undefined && norm['max-y'] !== undefined) norm.maxY = norm['max-y'];
    if (norm.fromAttr === undefined && norm['from-attr'] !== undefined) norm.fromAttr = norm['from-attr'];
    if (norm.type === 'hoverable' && norm.fromAttr === undefined && norm.attr !== undefined) norm.fromAttr = norm.attr;
    if (norm.speakVar === undefined && norm['speak-var'] !== undefined) norm.speakVar = norm['speak-var'];
    if (norm.fallbackVar === undefined && norm['fallback-var'] !== undefined) norm.fallbackVar = norm['fallback-var'];
    if (norm.speakAttr === undefined && norm['speak-attr'] !== undefined) norm.speakAttr = norm['speak-attr'];
    if (norm.clearVar === undefined && norm['clear-var'] !== undefined) norm.clearVar = norm['clear-var'];
    if (norm.resetVar === undefined && norm['reset-var'] !== undefined) norm.resetVar = norm['reset-var'];
    if (norm.resetVal === undefined && norm['reset-val'] !== undefined) norm.resetVal = norm['reset-val'];
    if (norm.presetId === undefined && norm['preset-id'] !== undefined) norm.presetId = norm['preset-id'];
    if (norm.renderMode === undefined && norm['render-mode'] !== undefined) norm.renderMode = norm['render-mode'];
    if (norm.valExpr === undefined && norm['val-expr'] !== undefined) norm.valExpr = norm['val-expr'];
    if (norm.toneExpr === undefined && norm['tone-expr'] !== undefined) norm.toneExpr = norm['tone-expr'];
    if (norm.noteVar === undefined && norm['note-var'] !== undefined) norm.noteVar = norm['note-var'];
    if (norm.speakExpr === undefined && norm['speak-expr'] !== undefined) norm.speakExpr = norm['speak-expr'];
    if (norm.speakLang === undefined && norm['speak-lang'] !== undefined) norm.speakLang = norm['speak-lang'];
    if (norm.speakLangVar === undefined && norm['speak-lang-var'] !== undefined) norm.speakLangVar = norm['speak-lang-var'];
    if (norm.speakRate === undefined && norm['speak-rate'] !== undefined) norm.speakRate = norm['speak-rate'];
    if (norm.speakRateVar === undefined && norm['speak-rate-var'] !== undefined) norm.speakRateVar = norm['speak-rate-var'];
    if (norm.speakPitch === undefined && norm['speak-pitch'] !== undefined) norm.speakPitch = norm['speak-pitch'];
    if (norm.frameLabel === undefined && norm['frame-label'] !== undefined) norm.frameLabel = norm['frame-label'];
    if (norm.holdDelayMs === undefined && norm['hold-delay-ms'] !== undefined) norm.holdDelayMs = norm['hold-delay-ms'];
    if (norm.repeatMs === undefined && norm['repeat-ms'] !== undefined) norm.repeatMs = norm['repeat-ms'];
    if (norm.rate === undefined && norm.holdRate !== undefined) norm.rate = norm.holdRate;
    if (norm.rate === undefined && norm['hold-rate'] !== undefined) norm.rate = norm['hold-rate'];

    // Generic :aimable & :drop-zone gesture normalizations (keep legacy :drop-zone attr alias working silently)
    if (norm.angleVar === undefined && norm['angle-var'] !== undefined) norm.angleVar = norm['angle-var'];
    if (norm.distVar === undefined && norm['dist-var'] !== undefined) norm.distVar = norm['dist-var'];
    if (norm.angleOffset === undefined && norm['angle-offset'] !== undefined) norm.angleOffset = norm['angle-offset'];
    if (norm.targetMin === undefined && norm['target-min'] !== undefined) norm.targetMin = norm['target-min'];
    if (norm.targetMax === undefined && norm['target-max'] !== undefined) norm.targetMax = norm['target-max'];
    if (norm.inZoneVar === undefined && norm['in-zone-var'] !== undefined) norm.inZoneVar = norm['in-zone-var'];
    if (norm.sweepVar === undefined && norm['sweep-var'] !== undefined) norm.sweepVar = norm['sweep-var'];
    if (norm.sweepRate === undefined && norm['sweep-rate'] !== undefined) norm.sweepRate = norm['sweep-rate'];
    if (norm.stageAim === undefined && norm['stage-aim'] !== undefined) norm.stageAim = norm['stage-aim'];
    if (norm.trackHover === undefined && norm['track-hover'] !== undefined) norm.trackHover = norm['track-hover'];
    if (norm.noTransform === undefined && norm['no-transform'] !== undefined) norm.noTransform = norm['no-transform'];
    if (norm.dropZone === undefined && norm['drop-zone'] !== undefined) norm.dropZone = norm['drop-zone'];
    if (norm.zones === undefined && norm.dropZone !== undefined) norm.zones = norm.dropZone;
    if (norm.snapRadius === undefined && norm['snap-radius'] !== undefined) norm.snapRadius = norm['snap-radius'];
    if (norm.bringToFront === undefined && norm['bring-to-front'] !== undefined) norm.bringToFront = norm['bring-to-front'];
    if (norm.lockOnDrop === undefined && norm['lock-on-drop'] !== undefined) norm.lockOnDrop = norm['lock-on-drop'];
    if (norm.matchAttr === undefined && norm['match-attr'] !== undefined) norm.matchAttr = norm['match-attr'];
    if (norm.countVar === undefined && norm['count-var'] !== undefined) norm.countVar = norm['count-var'];
    if (norm.resetTarget === undefined && norm['reset-target'] !== undefined) norm.resetTarget = norm['reset-target'];
    if (norm.returnOnMiss === undefined && norm['return-on-miss'] !== undefined) norm.returnOnMiss = norm['return-on-miss'];
    if (norm.hoverZoneVar === undefined && norm['hover-zone-var'] !== undefined) norm.hoverZoneVar = norm['hover-zone-var'];
    if (norm.dropVar === undefined && norm['drop-var'] !== undefined) norm.dropVar = norm['drop-var'];
    if (norm.dropVal === undefined && norm['drop-val'] !== undefined) norm.dropVal = norm['drop-val'];
    if (norm.zoneAttr === undefined && norm['zone-attr'] !== undefined) norm.zoneAttr = norm['zone-attr'];
    if (norm.missVar === undefined && norm['miss-var'] !== undefined) norm.missVar = norm['miss-var'];
    if (norm.missDelta === undefined && norm['miss-delta'] !== undefined) norm.missDelta = norm['miss-delta'];
    if (norm.dropTone === undefined && norm['drop-tone'] !== undefined) norm.dropTone = norm['drop-tone'];
    if (norm.missTone === undefined && norm['miss-tone'] !== undefined) norm.missTone = norm['miss-tone'];
    if (norm.touchPad === undefined && norm['touch-pad'] !== undefined) norm.touchPad = norm['touch-pad'];
    if (norm.touchSnag === undefined && norm['touch-snag'] !== undefined) norm.touchSnag = norm['touch-snag'];
    if (norm.dragThreshold === undefined && norm['drag-threshold'] !== undefined) norm.dragThreshold = norm['drag-threshold'];
    if (norm.toneRange === undefined && norm['tone-range'] !== undefined) norm.toneRange = norm['tone-range'];
    if (norm.trackTarget === undefined && norm['track-target'] !== undefined) norm.trackTarget = norm['track-target'];
    if (norm.fineStep === undefined && norm['fine-step'] !== undefined) norm.fineStep = norm['fine-step'];
    if (norm.coarseStep === undefined && norm['coarse-step'] !== undefined) norm.coarseStep = norm['coarse-step'];
    if (norm.cancelRollback === undefined && norm['cancel-rollback'] !== undefined) norm.cancelRollback = norm['cancel-rollback'];

    // Compound Gesture AST normalizations (:when, :sequence, :chord)
    if (norm.timeoutMs === undefined && norm['timeout-ms'] !== undefined) norm.timeoutMs = norm['timeout-ms'];
    if (norm.cancelOnMiss === undefined && norm['cancel-on-miss'] !== undefined) norm.cancelOnMiss = norm['cancel-on-miss'];
    if (norm.allowSame === undefined && norm['allow-same'] !== undefined) norm.allowSame = norm['allow-same'];
    if (norm.fromTarget === undefined && norm['from-target'] !== undefined) norm.fromTarget = norm['from-target'];
    if (norm.toTarget === undefined && norm['to-target'] !== undefined) norm.toTarget = norm['to-target'];
    if (norm.fromVar === undefined && norm['from-var'] !== undefined) norm.fromVar = norm['from-var'];
    if (norm.toVar === undefined && norm['to-var'] !== undefined) norm.toVar = norm['to-var'];
    if (norm.progressVar === undefined && norm['progress-var'] !== undefined) norm.progressVar = norm['progress-var'];
    if (norm.holdTarget === undefined && norm['hold-target'] !== undefined) norm.holdTarget = norm['hold-target'];
    if (norm.armedVar === undefined && norm['armed-var'] !== undefined) norm.armedVar = norm['armed-var'];
    if (norm.chordAssistMs === undefined && norm['chord-assist-ms'] !== undefined) norm.chordAssistMs = norm['chord-assist-ms'];

    // Expand compact 2-step (:sequence :from-target ... :to-target ...) shorthand into canonical seqSteps
    if (norm.type === 'sequence' && (!Array.isArray(norm.seqSteps) || norm.seqSteps.length === 0) && norm.fromTarget && norm.toTarget) {
      norm.seqSteps = [
        {
          target: norm.fromTarget,
          ...(norm.fromAttr ? { fromAttr: norm.fromAttr } : {}),
          ...(norm.fromVar ? { storeVar: norm.fromVar } : {})
        },
        {
          target: norm.toTarget,
          ...(norm.fromAttr ? { fromAttr: norm.fromAttr } : {}),
          ...(norm.toVar ? { storeVar: norm.toVar } : {})
        }
      ];
    }

    // Normalize optional numeric hold/repeat fields (empty skill template strings -> undefined)
    const parseOptNum = (v) => {
      if (typeof v === 'number') return Number.isFinite(v) ? v : undefined;
      if (typeof v === 'string') {
        const s = v.trim();
        if (!s) return undefined;
        const n = Number(s);
        return Number.isFinite(n) ? n : undefined;
      }
      return undefined;
    };
    if (norm.holdDelayMs !== undefined) {
      const n = parseOptNum(norm.holdDelayMs);
      norm.holdDelayMs = n !== undefined && n >= 0 ? n : undefined;
    }
    if (norm.repeatMs !== undefined) {
      const n = parseOptNum(norm.repeatMs);
      norm.repeatMs = n !== undefined && n > 0 ? n : undefined;
    }
    if (norm.rate !== undefined) {
      norm.rate = parseOptNum(norm.rate);
    }
    if (norm.delta !== undefined && typeof norm.delta === 'string') {
      const n = parseOptNum(norm.delta);
      norm.delta = n !== undefined ? n : undefined;
    }
    if (norm.repeatMs !== undefined && norm.hold === undefined) {
      norm.hold = true;
    }

    const parseOptBool = (v) => {
      if (typeof v === 'boolean') return v;
      if (typeof v === 'string') {
        const s = v.trim().toLowerCase();
        if (s === 'true' || s === '1') return true;
        if (s === 'false' || s === '0') return false;
      }
      return undefined;
    };
    for (const nk of ['cx', 'cy', 'min', 'max', 'minX', 'maxX', 'minY', 'maxY', 'pitchMin', 'pitchMax', 'angleOffset', 'targetMin', 'targetMax', 'sweepRate', 'snapRadius', 'missDelta', 'touchPad', 'dragThreshold', 'fineStep', 'coarseStep', 'timeoutMs', 'chordAssistMs']) {
      if (norm[nk] !== undefined && typeof norm[nk] === 'string') {
        const n = parseOptNum(norm[nk]);
        norm[nk] = n !== undefined ? n : undefined;
      }
    }
    for (const bk of ['stageAim', 'trackHover', 'noTransform', 'snap', 'bringToFront', 'lockOnDrop', 'returnOnMiss', 'touchSnag', 'cancelRollback', 'announce', 'cancelOnMiss', 'allowSame', 'latch']) {
      if (norm[bk] !== undefined && typeof norm[bk] === 'string') {
        const b = parseOptBool(norm[bk]);
        if (b !== undefined) norm[bk] = b;
      }
    }

    return norm;
  }

  const _LEGACY_JS_EXPR_HINT = /\b(?:vars|el|engine|_attr|var|let|const|function|return)\b|[;{}]|=>/;
  const _EMPTY_MAP = new Map();
  const EMPTY_GESTURE_CACHE = Object.freeze({
    scene: null,
    profileVersion: -1,
    pluginSkillsVersion: -1,
    rawGesturesRef: null,
    rawGesturesLen: 0,
    skillsRef: null,
    skillsLen: 0,
    definedSkillsRef: null,
    all: Object.freeze([]),
    keys: Object.freeze([]),
    keysByCode: _EMPTY_MAP,
    keysByKey: _EMPTY_MAP,
    keysWildcard: Object.freeze([]),
    pointer: Object.freeze([]),
    hover: Object.freeze([]),
    hasHoverAction: false,
    context: Object.freeze([]),
    trackball: Object.freeze([]),
    aimable: Object.freeze([]),
    dropZones: Object.freeze([]),
    trackTargets: Object.freeze([]),
    sequences: Object.freeze([]),
    chords: Object.freeze([]),
    hasTouchSnag: false
  });

  function _tryPrecompileGestureExpr(compileFn, rawExpr) {
    if (!compileFn || !rawExpr || typeof rawExpr !== 'string') return null;
    const trimmed = rawExpr.trim();
    if (!trimmed) return null;
    if (_LEGACY_JS_EXPR_HINT.test(trimmed)) return null;
    if (trimmed.startsWith('(') && trimmed.endsWith(')')) {
      try {
        const fn = compileFn(trimmed);
        return typeof fn === 'function' ? fn : null;
      } catch (_) {
        return null;
      }
    }
    return null;
  }

  function _precompileGestureNode(node, compileFn) {
    if (!node || typeof node !== 'object' || !compileFn) return;
    if (typeof node.when === 'string' && node.when) {
      const fn = _tryPrecompileGestureExpr(compileFn, node.when);
      if (fn) node._compiledWhenFn = fn;
    }
    const condExpr = node.ifExpr !== undefined ? node.ifExpr : (node.if !== undefined ? node.if : node.cond);
    if (typeof condExpr === 'string' && condExpr) {
      const fn = _tryPrecompileGestureExpr(compileFn, condExpr);
      if (fn) node._compiledIfFn = fn;
    }
    if (typeof node.valExpr === 'string' && node.valExpr) {
      const fn = _tryPrecompileGestureExpr(compileFn, node.valExpr);
      if (fn) node._compiledValFn = fn;
    }
    if (typeof node.toneExpr === 'string' && node.toneExpr) {
      const fn = _tryPrecompileGestureExpr(compileFn, node.toneExpr);
      if (fn) node._compiledToneFn = fn;
    }
    if (typeof node.speakExpr === 'string' && node.speakExpr) {
      const fn = _tryPrecompileGestureExpr(compileFn, node.speakExpr);
      if (fn) node._compiledSpeakFn = fn;
    }
    if (Array.isArray(node.steps)) {
      for (let i = 0; i < node.steps.length; i++) {
        _precompileGestureNode(node.steps[i], compileFn);
      }
    }
    if (Array.isArray(node.seqSteps)) {
      for (let i = 0; i < node.seqSteps.length; i++) {
        _precompileGestureNode(node.seqSteps[i], compileFn);
      }
    }
    if (node.then && typeof node.then === 'object') _precompileGestureNode(node.then, compileFn);
    if (node.else && typeof node.else === 'object') _precompileGestureNode(node.else, compileFn);
  }

  function invalidateGestureCache() {
    this._profileVersion = (this._profileVersion || 0) + 1;
    this._gestureCache = null;
    this._lastHoverTargetEl = null;
    this._lastHoverCache = null;
  }

  function _getSceneGestureCache(scene) {
    if (!scene) return EMPTY_GESTURE_CACHE;
    const profileVersion = this._profileVersion || 0;
    const ctor = global.ASTDirectGestureSubsystem || (typeof window !== 'undefined' ? window.ASTDirectGestureSubsystem : null);
    const pluginSkillsVersion = ctor ? (ctor._pluginSkillsVersion || 0) : 0;
    const rawGesturesRef = Array.isArray(scene.gestures) ? scene.gestures : null;
    const rawGesturesLen = rawGesturesRef ? rawGesturesRef.length : 0;
    const skillsRef = Array.isArray(scene.skills) ? scene.skills : null;
    const skillsLen = skillsRef ? skillsRef.length : 0;
    const definedSkillsRef = scene.definedSkills || null;

    const cached = this._gestureCache;
    if (
      cached &&
      cached.scene === scene &&
      cached.profileVersion === profileVersion &&
      cached.pluginSkillsVersion === pluginSkillsVersion &&
      cached.rawGesturesRef === rawGesturesRef &&
      cached.rawGesturesLen === rawGesturesLen &&
      cached.skillsRef === skillsRef &&
      cached.skillsLen === skillsLen &&
      cached.definedSkillsRef === definedSkillsRef
    ) {
      return cached;
    }

    const skillGestures = this._resolveSkillGestures(scene);
    const all = [];
    for (let i = 0; i < skillGestures.length; i++) {
      all.push(skillGestures[i]);
    }
    if (rawGesturesRef) {
      for (let i = 0; i < rawGesturesRef.length; i++) {
        all.push(this._normalizeGesture(rawGesturesRef[i]));
      }
    }

    const compileFn = (this.engine && typeof this.engine.compileAstFn === 'function')
      ? this.engine.compileAstFn.bind(this.engine)
      : (typeof global !== 'undefined' && typeof global.compileAstFn === 'function' ? global.compileAstFn : null);

    const keys = [];
    const keysByCode = new Map();
    const keysByKey = new Map();
    const keysWildcard = [];
    const pointer = [];
    const hover = [];
    let hasHoverAction = false;
    const context = [];
    const trackball = [];
    const aimable = [];
    const dropZones = [];
    const trackTargets = [];
    const sequences = [];
    const chords = [];
    let hasTouchSnag = false;

    const indexKey = (map, k, g) => {
      let bucket = map.get(k);
      if (!bucket) {
        bucket = [];
        map.set(k, bucket);
      }
      bucket.push(g);
    };

    for (let i = 0; i < all.length; i++) {
      const g = all[i];
      if (!g || typeof g !== 'object') continue;
      if (compileFn) _precompileGestureNode(g, compileFn);

      // Precompute stable hold ID once per mount (zero string allocations on press/release)
      g._holdId = `${g.type || ''}|${g.code || ''}|${g.key || ''}|${g.target || ''}|${g.holdVar || ''}|${g.val !== undefined ? String(g.val) : ''}|${i}`;

      if (g.touchSnag === true) hasTouchSnag = true;
      if (g.trackTarget && g.target) trackTargets.push(g);

      if (g.type === 'sequence' && Array.isArray(g.seqSteps) && g.seqSteps.length > 0) {
        g._seqId = g.id || `seq_${i}`;
        sequences.push(g);
      } else if (g.type === 'chord' && (g.target || g.holdTarget || g.code || g.key || (Array.isArray(g.keys) && g.keys.length > 0))) {
        g._chordId = g.id || `chord_${i}`;
        chords.push(g);
      } else if (g.type === 'key') {
        if (g.code || g.key) {
          keys.push(g);
          let indexedExact = false;
          if (g.code && typeof g.code === 'string') {
            indexKey(keysByCode, g.code, g);
            indexedExact = true;
          }
          if (g.key && typeof g.key === 'string') {
            const ks = g.key;
            if (ks === '[A-Z]' || ks === '[0-9]' || ks === '[A-Za-z0-9]' || ks.indexOf('|') !== -1) {
              keysWildcard.push(g);
            } else {
              indexKey(keysByKey, ks.toLowerCase(), g);
              indexedExact = true;
            }
          }
          if (!indexedExact && keysWildcard.indexOf(g) === -1) {
            keysWildcard.push(g);
          }
        }
      } else if ((g.type === 'clickable' || g.type === 'holdable') && g.target) {
        pointer.push(g);
      } else if (g.type === 'contextmenu' && g.target) {
        context.push(g);
      } else if (g.type === 'trackball' && g.target) {
        trackball.push(g);
      } else if (g.type === 'aimable' && g.target) {
        aimable.push(g);
      } else if ((g.type === 'drop-zone' || (g.type === 'draggable' && (g.dropZone || g.zones))) && g.target) {
        dropZones.push(g);
      }

      const hv = g.type === 'hoverable' ? (g.hoverVar || g.var || g.setVar) : g.hoverVar;
      let addedToHover = false;
      if (hv && g.target) {
        const rawTone = g.hoverTone || (g.type === 'hoverable' ? g.tone : null);
        const parsedTone = rawTone !== null && rawTone !== undefined && rawTone !== '' ? parseFloat(String(rawTone)) : NaN;
        g._hoverSpec = {
          varName: hv,
          enterVal: g.type === 'hoverable' && g.val !== undefined ? g.val : 1,
          leaveVal: g.leaveVal !== undefined ? g.leaveVal : 0,
          fromAttr: g.fromAttr || null,
          toneHz: Number.isNaN(parsedTone) ? 0 : parsedTone
        };
        hover.push(g);
        addedToHover = true;
      }
      if (g.type === 'hoverable' && g.target && (g.action || g.leaveAction)) {
        g._hoverAction = g.action || null;
        g._hoverLeaveAction = g.leaveAction || null;
        hasHoverAction = true;
        if (!addedToHover) hover.push(g);
      }
    }

    const nextCache = {
      scene,
      profileVersion,
      pluginSkillsVersion,
      rawGesturesRef,
      rawGesturesLen,
      skillsRef,
      skillsLen,
      definedSkillsRef,
      all,
      keys,
      keysByCode,
      keysByKey,
      keysWildcard,
      pointer,
      hover,
      hasHoverAction,
      context,
      trackball,
      aimable,
      dropZones,
      trackTargets,
      sequences,
      chords,
      hasTouchSnag
    };
    this._gestureCache = nextCache;
    return nextCache;
  }

  function _getNormalizedSceneGestures(scene) {
    return this._getSceneGestureCache(scene).all;
  }

  /**
   * Finds the primary discrete stepped variable (:step 1) in the active scene
   */
  function _findPrimarySteppedVar(scene) {
    if (!scene || !scene.vars || typeof scene.vars !== 'object') return null;
    const entries = Object.entries(scene.vars);

    // 1. Prefer explicit numeric variable with :step 1
    for (const [name, meta] of entries) {
      if (meta && typeof meta === 'object' && meta.step === 1 && typeof meta.min === 'number' && typeof meta.max === 'number') {
        return { name, min: meta.min, max: meta.max, step: 1 };
      }
    }

    // 2. Fallback to any bounded integer variable
    for (const [name, meta] of entries) {
      if (meta && typeof meta === 'object' && typeof meta.min === 'number' && typeof meta.max === 'number') {
        return { name, min: meta.min, max: meta.max, step: typeof meta.step === 'number' ? meta.step : 1 };
      }
    }

    return null;
  }

  const ASTGesturesProfile = {
    DEFAULT_PLAYER_GESTURES_AST,
    get DEFAULT_CONTROLS() { return _getParsedDefaultProfile().defaults; },
    get DEFAULT_PRIMITIVES_AST() { return _extractSexpBlock(DEFAULT_PLAYER_GESTURES_AST, '(:primitives', true) || ''; },
    get DEFAULT_UNIVERSAL_KEYS() { return _getParsedDefaultProfile().universalKeys; },
    get DEFAULT_WHITEBOARD() { return _getParsedDefaultProfile().whiteboard; },
    get DEFAULT_TONES() { return _getParsedDefaultProfile().tones; },
    get DEFAULT_SKILLS_AST() { return _extractSexpBlock(DEFAULT_PLAYER_GESTURES_AST, '(:skills', true) || ''; },
    createDefaultProfile,
    loadPlayerGesturesProfile,
    _stripSexpComments,
    _extractSexpBlock,
    _extractChildSexps,
    _extractAllSexpBlocks,
    _stripChildSexps,
    _kebabToCamel,
    _escapeTemplateValue,
    _resolveSkillParams,
    _expandSkillTemplate,
    _parseSkillStepSexp,
    _expandSkillStep,
    _parseSkillsBlock,
    _buildSceneSkillRegistry,
    _resolveSkillDefinition,
    expandSceneSkills,
    _parseKeywordAttrs,
    _parseControlsBlock,
    _parsePrimitivesBlock,
    _parsePlayerGesturesAST,
    _getRawCartridgeAst,
    _resolveSceneSkillUsages,
    _resolveSkillGestures,
    _getActiveTimelineSyncSpec,
    _bindTimelineVarSync,
    _syncCartridgeControls,
    _isControlEnabled,
    _setElementControlVisibility,
    _applyControlVisibility,
    _normalizeGesture,
    invalidateGestureCache,
    _getSceneGestureCache,
    _getNormalizedSceneGestures,
    _findPrimarySteppedVar
  };

  global.ASTGesturesProfile = ASTGesturesProfile;
  if (typeof window !== 'undefined') {
    window.ASTGesturesProfile = ASTGesturesProfile;
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = ASTGesturesProfile;
  }
})(typeof window !== 'undefined' ? window : globalThis);
