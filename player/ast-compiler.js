(function(e){"use strict";class t{static compile(e,t=``){let n=[],r=[];if(!e||typeof e!=`string`)return{ast:``,svg:t||this.generateDefaultSvg(`empty-slide`,`New Slide`),parsed:null,errors:[`Empty Slide-Script provided.`],warnings:[]};let i=e.split(/\r?\n/),a=`header`,o=null,s=null,c={id:``,title:``,stage:`CURRICULUM`,duration:10,shapes:[],keyframes:[],subtitles:[],bindings:[],checkpoints:[],emitters:[],bindInputs:[],stateMachines:[],currentStateMachine:null};for(let e=0;e<i.length;e++){let t=i[e].trim(),n=e+1;if(!t||t.startsWith(`//`))continue;if(t.startsWith(`# `)){c.title=t.slice(2).trim(),c.id||=c.title.toLowerCase().replace(/[^a-z0-9]+/g,`-`).replace(/^-|-$/g,``)||`custom-slide`,a=`header`;continue}if(a===`header`||!o){let e=t.match(/^(?:type|kind):\s*(.+)$/i);if(e){let t=e[1].trim().toLowerCase();c.type=t===`sim`||t===`simulation`?`Sim`:t===`app`||t===`application`?`App`:`Slide`;continue}let n=t.match(/^id:\s*(.+)$/i);if(n){c.id=n[1].trim().toLowerCase().replace(/[^a-z0-9_-]/g,``);continue}let r=t.match(/^stage:\s*(.+)$/i);if(r){c.stage=r[1].trim().toUpperCase();continue}let i=t.match(/^(?:duration|time):\s*([\d\.]+)\s*s?/i);if(i){c.duration=Math.max(1,parseFloat(i[1]));continue}let a=t.match(/^gravity:\s*([\d\.\-]+)/i);if(a){c.gravity=parseFloat(a[1]);continue}}let l=t.match(/^emitter:\s*(#[a-z0-9_-]+)\s*(.*)$/i);if(l){let e=l[1].replace(/^#/,``),t=this._parseKeyValuePairs(l[2]);c.emitters.push({id:e,count:Number(t.count)||80,speed:Number(t.speed)||120,radius:Number(t.radius)||4,fill:t.fill||`#38bdf8`,wrap:t.wrap||`bounce`,gravity:Number(t.gravity)||0});continue}let u=t.match(/^(?:slider|bind-input):\s*(#[a-z0-9_-]+)\s*(.*)$/i);if(u){let e=u[1],t=this._parseKeyValuePairs(u[2]);c.bindInputs.push({target:e,var:t.var||`val`,min:Number(t.min===void 0?0:t.min),max:Number(t.max===void 0?100:t.max),axis:t.axis||`x`,trackMin:Number(t.trackMin||t.minX||60),trackMax:Number(t.trackMax||t.maxX||440)});continue}let d=t.match(/^state-machine:\s*([a-z0-9_-]+)\s*(.*)$/i);if(d){let e=d[1],t=this._parseKeyValuePairs(d[2]);c.currentStateMachine={id:e,initial:t.initial||`default`,dwell:Number(t.dwell)||.25,states:[],transitions:[]},c.stateMachines.push(c.currentStateMachine);continue}let f=t.match(/^state:\s*([a-z0-9_-]+)\s*(.*)$/i);if(f&&c.currentStateMachine){let e=f[1],t=this._parseKeyValuePairs(f[2]),n={name:e,fill:t.fill,emitterSet:t.emitter?{target:t.emitter,speed:Number(t.speed)||120,count:Number(t.count)||80,gravity:Number(t.gravity)||0}:null};c.currentStateMachine.states.push(n);continue}let p=t.match(/^transition:\s*(.*)$/i);if(p&&c.currentStateMachine){let e=this._parseKeyValuePairs(p[1]);c.currentStateMachine.transitions.push({from:e.from||`*`,to:e.to,trigger:e.trigger||`true`,duration:Number(e.duration)||.5,dwell:Number(e.dwell)||.3});continue}let m=t.match(/^shape:\s*([a-z]+)\s+(#[a-z0-9_-]+)\s*(.*)$/i);if(m){let e=m[1].toLowerCase(),t=m[2].replace(/^#/,``),n=m[3];c.shapes.push(this._parseShapeDirective(e,t,n));continue}let h=t.match(/^##\s*step\s*(?:\d+)?\s*:?\s*([^\(]+)(?:\(([\d\.]+)\s*s?\))?/i);if(h){o&&this._finalizeStep(o,c),s&&this._finalizeCheckpoint(s,c),s=null;let e=h[1].trim(),t=h[2]?parseFloat(h[2]):null,n=0;n=t===null?c.keyframes.length===0?0:Math.min(1,c.keyframes.length*.33):t>1?t/c.duration:t,o={t:Math.min(1,Math.max(0,n)),title:e,rule:``,subtitlesEn:``,subtitlesEs:``,actions:[]},a=`step`;continue}let g=t.match(/^##\s*checkpoint\s*:?\s*([^\(]+)(?:\(([\d\.]+)\s*s?\))?/i);if(g){o&&this._finalizeStep(o,c),s&&this._finalizeCheckpoint(s,c),o=null;let e=g[1].trim(),t=g[2]?parseFloat(g[2]):.5,n=t>1?t/c.duration:t;s={t:Math.min(1,Math.max(0,n)),title:e,prompt:``,options:[],answer:0,explanation:``},a=`checkpoint`}else{if(a===`step`&&o){let e=t.match(/^rule:\s*(.+)$/i);if(e){o.rule=e[1].trim();continue}let i=t.match(/^(?:subtitles?\s*\(es\)|subtitles?\s*es):\s*(.+)$/i);if(i){o.subtitlesEs=i[1].trim();continue}let a=t.match(/^(?:subtitles?|narration):\s*(.+)$/i);if(a){o.subtitlesEn=a[1].trim();continue}let s=this._parseAnimationAction(t,n,r);if(s){o.actions.push(s);continue}}if(a===`checkpoint`&&s){let e=t.match(/^(?:question|prompt):\s*(.+)$/i);if(e){s.prompt=e[1].trim();continue}let n=t.match(/^[-*•]\s*(.+)$/);if(n){let e=n[1].trim(),t=/\[(?:correct|x|true|\*)\]/i.test(e)||/\(correct\)/i.test(e);e=e.replace(/\[(?:correct|x|true|\*)\]|\(correct\)/gi,``).trim();let r=s.options.length;s.options.push(e),t&&(s.answer=r);continue}let r=t.match(/^(?:explain|explanation|feedback):\s*(.+)$/i);if(r){s.explanation=r[1].trim();continue}}}}o&&this._finalizeStep(o,c),s&&this._finalizeCheckpoint(s,c),c.keyframes.length===0&&c.keyframes.push({t:0,title:c.title||`Start`,rule:`Core curriculum concept introduction.`}),this._compileStepActionsToBindings(c);let l=this._generateSvgMarkup(c,t);return{ast:this._generateAstSexpr(c),svg:l,parsed:c,errors:n,warnings:r}}static _parseAnimationAction(e,t,n){let r=e.match(/^(?:move|animate)\s+(#[a-z0-9_-]+)\s+(?:to\s+)?(?:x:\s*([\d\.-]+))?(?:,?\s*y:\s*([\d\.-]+))?/i);return r?{type:`move`,target:r[1],x:r[2]===void 0?null:parseFloat(r[2]),y:r[3]===void 0?null:parseFloat(r[3])}:(r=e.match(/^rotate\s+(#[a-z0-9_-]+)\s+(?:to|by)?\s*([\d\.-]+)\s*(?:deg)?/i))?{type:`rotate`,target:r[1],angle:parseFloat(r[2])}:(r=e.match(/^(?:fade|opacity)\s+(#[a-z0-9_-]+)\s+(?:to\s+)?([\d\.]+)/i))?{type:`fade`,target:r[1],opacity:Math.min(1,Math.max(0,parseFloat(r[2])))}:(r=e.match(/^text\s+(#[a-z0-9_-]+)\s+(?:to\s+)?["'](.*?)["']/i))?{type:`text`,target:r[1],text:r[2]}:(r=e.match(/^(?:binding|bind):\s*(#[a-z0-9_-]+)\s+([a-z0-9_\.-]+)\s*=\s*["'](.*?)["']/i))?{type:`raw`,target:r[1],attr:r[2],expr:r[3]}:null}static _parseKeyValuePairs(e){let t={};if(!e)return t;let n=/([a-z0-9_-]+)=(?:"([^"]*)"|'([^']*)'|([^\s]+))/gi,r;for(;(r=n.exec(e))!==null;){let e=r[1];t[e]=r[2]===void 0?r[3]===void 0?r[4]:r[3]:r[2]}return t}static _parseShapeDirective(e,t,n){let r=(e,t=``)=>{let r=n.match(RegExp(`(?:^|\\s)${e}=["']?([^" '\\s]+)["']?`,`i`));return r?r[1]:t},i={type:e,id:t,fill:r(`fill`,`#38bdf8`),stroke:r(`stroke`,`none`),strokeWidth:r(`stroke-width`,`1`),opacity:r(`opacity`,`1`)};if(e===`circle`)i.cx=parseFloat(r(`cx`,`400`)),i.cy=parseFloat(r(`cy`,`240`)),i.r=parseFloat(r(`r`,`20`));else if(e===`rect`)i.x=parseFloat(r(`x`,`300`)),i.y=parseFloat(r(`y`,`200`)),i.w=parseFloat(r(`w`,`200`)),i.h=parseFloat(r(`h`,`100`)),i.rx=parseFloat(r(`rx`,`4`));else if(e===`line`)i.x1=parseFloat(r(`x1`,`100`)),i.y1=parseFloat(r(`y1`,`240`)),i.x2=parseFloat(r(`x2`,`700`)),i.y2=parseFloat(r(`y2`,`240`));else if(e===`text`){i.x=parseFloat(r(`x`,`400`)),i.y=parseFloat(r(`y`,`240`));let e=n.match(/text=["']([^"']+)["']/i);i.text=e?e[1]:r(`text`,`Label`),i.fontSize=parseFloat(r(`font-size`,`16`)),i.textAnchor=r(`text-anchor`,`middle`)}return i}static _finalizeStep(e,t){t.keyframes.push({t:Number(e.t.toFixed(3)),title:e.title,rule:e.rule||`Key concept transition at ${Math.round(e.t*100)}%`}),e.subtitlesEn&&t.subtitles.push({start:Number(e.t.toFixed(3)),end:1,en:e.subtitlesEn,es:e.subtitlesEs||void 0})}static _finalizeCheckpoint(e,t){e.prompt||=`Class Checkpoint: What core principle is demonstrated at ${Math.round(e.t*100)}%?`,e.options.length===0&&(e.options=[`Understood & confirmed`,`Needs re-examination`],e.answer=0),t.checkpoints.push({t:Number(e.t.toFixed(3)),title:e.title||`Check for Understanding`,prompt:e.prompt,options:e.options,answer:e.answer||0,explanation:e.explanation||`Review the previous keyframe to reinforce understanding.`})}static _compileStepActionsToBindings(e){for(let t=0;t<e.subtitles.length;t++)t<e.subtitles.length-1?e.subtitles[t].end=e.subtitles[t+1].start:e.subtitles[t].end=1;e.keyframes.forEach(e=>{}),e.shapes.forEach(t=>{(t.id===`piston`||t.id===`piston-bar`)&&e.bindings.push({target:`#${t.id}`,attr:`transform`,expr:`'translate(0, ' + (t * 80) + ')'`})})}static _generateSvgMarkup(e,t=``){if(t&&t.trim().startsWith(`<svg`)){if(e.shapes.length>0){let n=e.shapes.map(e=>this._renderShapeXml(e)).join(`
    `);return t.replace(/<\/svg>/i,`  <!-- Auto-compiled Slide-Script Shapes -->\n  <g id="slidescript-shapes">\n    ${n}\n  </g>\n</svg>`)}return t}let n=e.shapes.map(e=>this._renderShapeXml(e)).join(`
    `);return`<svg viewBox="0 0 800 480" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="grad-accent" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#38bdf8" />
      <stop offset="100%" stop-color="#0284c7" />
    </linearGradient>
    <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
      <feGaussianBlur stdDeviation="3" result="blur" />
      <feComposite in="SourceGraphic" in2="blur" operator="over" />
    </filter>
  </defs>

  <!-- Slide Stage Background Card -->
  <rect width="800" height="480" fill="#0b0f19" />
  <rect x="20" y="20" width="760" height="440" rx="16" fill="#0f172a" stroke="#1e293b" stroke-width="1.5" />

  <!-- Slide Title Header -->
  <text x="40" y="58" fill="#f8fafc" font-size="20" font-weight="700">${this._escapeXml(e.title||`Curriculum Slide`)}</text>
  <rect x="40" y="70" width="80" height="22" rx="4" fill="rgba(56, 189, 248, 0.15)" stroke="#38bdf8" stroke-width="1" />
  <text x="80" y="85" fill="#38bdf8" font-size="11" font-weight="700" text-anchor="middle">${this._escapeXml(e.stage||`CURRICULUM`)}</text>

  <!-- Scene Elements Layer -->
  <g id="scene-root">
    ${n||`
    <!-- Default Placeholder Vector Stage -->
    <circle id="core-node" cx="400" cy="240" r="48" fill="url(#grad-accent)" filter="url(#glow)" />
    <circle cx="400" cy="240" r="130" fill="none" stroke="#334155" stroke-dasharray="6 6" stroke-width="2" />
    <circle id="orbit-node" cx="530" cy="240" r="16" fill="#10b981" />
    <text id="status-txt" x="400" y="410" fill="#94a3b8" font-size="15" text-anchor="middle">Active Teaching Stage Ready</text>
    `}
  </g>
</svg>`}static _renderShapeXml(e){return e.type===`circle`?`<circle id="${e.id}" cx="${e.cx}" cy="${e.cy}" r="${e.r}" fill="${e.fill}" stroke="${e.stroke}" stroke-width="${e.strokeWidth}" opacity="${e.opacity}" />`:e.type===`rect`?`<rect id="${e.id}" x="${e.x}" y="${e.y}" width="${e.w}" height="${e.h}" rx="${e.rx||0}" fill="${e.fill}" stroke="${e.stroke}" stroke-width="${e.strokeWidth}" opacity="${e.opacity}" />`:e.type===`line`?`<line id="${e.id}" x1="${e.x1}" y1="${e.y1}" x2="${e.x2}" y2="${e.y2}" stroke="${e.stroke===`none`?e.fill:e.stroke}" stroke-width="${e.strokeWidth||2}" />`:e.type===`text`?`<text id="${e.id}" x="${e.x}" y="${e.y}" fill="${e.fill}" font-size="${e.fontSize||16}" font-weight="bold" text-anchor="${e.textAnchor||`middle`}">${this._escapeXml(e.text)}</text>`:``}static _generateAstSexpr(e){let t=e.type||`Slide`,n=`(:scene :id "${e.id||`slide`}" :type "${t}" :title "${this._escapeQuotes(e.title||`Slide`)}" :stage "${e.stage||`CURRICULUM`}" :duration ${e.duration.toFixed(1)}\n`,r=new Set;e.bindings&&e.bindings.length>0?e.bindings.forEach(e=>r.add(e.target)):(r.add(`#orbit-node`),r.add(`#status-txt`));let i=(e.shapes||[]).filter(e=>!r.has(`#${e.id}`));return i.length>0&&(n+=`  (:static (
`,i.forEach(e=>{n+=`    (:element :target "#${e.id}" :cache true)\n`}),n+=`  ))
`),n+=`  (:actors (
`,r.forEach(e=>{n+=`    (:actor :target "${e}" :kinematic true :will-change true)\n`}),n+=`  ))
`,n+=`  (:keyframes (
`,e.keyframes.forEach(e=>{n+=`    (:t ${e.t.toFixed(2)} :title "${this._escapeQuotes(e.title)}" :rule "${this._escapeQuotes(e.rule)}")\n`}),n+=`  ))
`,e.subtitles.length>0&&(n+=`  (:subtitles (
`,e.subtitles.forEach(e=>{let t=`    (:start ${e.start.toFixed(2)} :end ${e.end.toFixed(2)} :en "${this._escapeQuotes(e.en)}"`;e.es&&(t+=` :es "${this._escapeQuotes(e.es)}"`),t+=`)
`,n+=t}),n+=`  ))
`),e.bindings.length>0?(n+=`  (:bindings (
`,e.bindings.forEach(e=>{n+=`    (:target "${e.target}" :attr "${e.attr}" :expr "${this._escapeQuotes(e.expr)}")\n`}),n+=`  ))
`):(n+=`  (:bindings (
`,n+=`    (:target "#orbit-node" :attr "cx" :expr "400 + Math.cos(t * Math.PI * 2) * 130")
`,n+=`    (:target "#orbit-node" :attr "cy" :expr "240 + Math.sin(t * Math.PI * 2) * 130")
`,n+=`    (:target "#status-txt" :attr "textContent" :expr "'Keyframe Cycle: ' + Math.round(t * 100) + '%'")
`,n+=`  ))
`),e.checkpoints.length>0&&(n+=`  (:checkpoints (
`,e.checkpoints.forEach(e=>{let t=e.options.map(e=>`"${this._escapeQuotes(e)}"`).join(` `);n+=`    (:t ${e.t.toFixed(2)} :title "${this._escapeQuotes(e.title)}" :prompt "${this._escapeQuotes(e.prompt)}" :options (${t}) :answer ${e.answer} :explanation "${this._escapeQuotes(e.explanation)}")\n`}),n+=`  ))
`),e.emitters&&e.emitters.length>0&&(n+=`  (:emitters (
`,e.emitters.forEach(e=>{n+=`    (:emitter :id "${e.id}" :count ${e.count||80} :speed ${e.speed||120} :radius ${e.radius||4} :fill "${e.fill||`#38bdf8`}" :wrap "${e.wrap||`bounce`}")\n`}),n+=`  ))
`),e.bindInputs&&e.bindInputs.length>0&&(n+=`  (:bind-inputs (
`,e.bindInputs.forEach(e=>{n+=`    (:bind-input :target "${e.target}" :var "${e.var}" :min ${e.min} :max ${e.max} :axis "${e.axis||`x`}" :track-min ${e.trackMin||60} :track-max ${e.trackMax||440})\n`}),n+=`  ))
`),e.stateMachines&&e.stateMachines.length>0&&(n+=`  (:state-machines (
`,e.stateMachines.forEach(e=>{n+=`    (:state-machine :id "${e.id}" :initial "${e.initial}" :dwell ${e.dwell||.25}\n`,n+=`      (:states (
`,(e.states||[]).forEach(e=>{n+=`        (:state :name "${e.name}"`,e.fill&&(n+=` (:attr :target "#phase-pill" :attr "fill" :val "${e.fill}")`),e.emitterSet&&(n+=` (:emitter-set :target "${e.emitterSet.target}" :speed ${e.emitterSet.speed||120} :count ${e.emitterSet.count||80} :gravity ${e.emitterSet.gravity||0})`),n+=`)
`}),n+=`      ))
`,n+=`      (:transitions (
`,(e.transitions||[]).forEach(e=>{n+=`        (:transition :from "${e.from}" :to "${e.to}" :trigger "${this._escapeQuotes(e.trigger)}" :duration ${e.duration||.5} :dwell ${e.dwell||.3})\n`}),n+=`      ))
`,n+=`    )
`}),n+=`  ))
`),e.gravity!==void 0&&(n+=`  (:physics (:gravity ${e.gravity} :friction 0.985 :ground 420))\n`),n+=`)
`}static toSlideScript(e){if(!e)return``;let t=`# ${e.title||`Untitled Curriculum Slide`}\n`;t+=`Stage: ${e.stage||`KS3 SCIENCE`}\n`,t+=`Duration: ${e.duration||10}s\n\n`,e.emitters&&e.emitters.length>0&&(e.emitters.forEach(e=>{t+=`Emitter: #${e.id} count=${e.count||80} speed=${e.speed||120} radius=${e.radius||4} fill=${e.fill||`#38bdf8`} wrap=${e.wrap||`bounce`}\n`}),t+=`
`),e.bindInputs&&e.bindInputs.length>0&&(e.bindInputs.forEach(e=>{t+=`Slider: ${e.target} var=${e.var} min=${e.min} max=${e.max} axis=${e.axis||`x`}\n`}),t+=`
`);let n=e.keyframes||[],r=e.subtitles||[],i=e.interactive&&e.interactive.checkpoints||e.checkpoints||[];return n.forEach((n,i)=>{t+=`## Step ${i+1}: ${n.title} (${(n.t*(e.duration||10)).toFixed(1)}s)\n`,n.rule&&(t+=`Rule: ${n.rule}\n`);let a=r.find(e=>Math.abs(e.start-n.t)<.1||e.start<=n.t&&e.end>n.t);a&&a.en&&(t+=`Subtitles: ${a.en}\n`,a.es&&(t+=`Subtitles (es): ${a.es}\n`)),t+=`
`}),i.forEach((n,r)=>{t+=`## Checkpoint: ${n.title||`Check for Understanding`} (${(n.t*(e.duration||10)).toFixed(1)}s)\n`,t+=`Question: ${n.prompt}\n`,(n.options||[]).forEach((e,r)=>{let i=r===n.answer;t+=`- ${e}${i?` [correct]`:``}\n`}),n.explanation&&(t+=`Explain: ${n.explanation}\n`),t+=`
`}),t}static _escapeQuotes(e){return e?String(e).replace(/\\/g,`\\\\`).replace(/"/g,`\\"`):``}static _escapeXml(e){return e?String(e).replace(/&/g,`&amp;`).replace(/</g,`&lt;`).replace(/>/g,`&gt;`).replace(/"/g,`&quot;`):``}}t.TEMPLATES={"phase-change":{id:`phase-change`,title:`🧊 Phase Changes: Solid, Liquid & Gas Thermodynamics`,stage:`KS3/KS4 CHEMISTRY & PHYSICS`,desc:`Dynamic state machine transitions, multi-entity particle emitter boiling/freezing, and interactive bidirectional thermal slider.`,script:`# Thermodynamic Phase Transitions: Kinetic Theory
Stage: KS3/KS4 CHEMISTRY & PHYSICS
Duration: 12s

Shape: rect #chamber x=180 y=100 w=440 h=250 rx=12 fill=#0b1120 stroke=#38bdf8 stroke-width=3
Shape: rect #phase-pill x=340 y=370 w=120 h=32 rx=8 fill=#3b82f6
Shape: text #phase-label x=400 y=391 text="PHASE ACTIVE" fill="#ffffff" font-size=12
Shape: rect #slider-track x=240 y=420 w=320 h=8 rx=4 fill=#1e293b stroke=#334155
Shape: circle #temp-knob cx=400 cy=424 r=12 fill=#ef4444 stroke=#ffffff stroke-width=2

Emitter: #matter-particles count=80 speed=90 radius=5 fill=#38bdf8 wrap=bounce
Slider: #temp-knob var=temp min=90 max=600 axis=x trackMin=240 trackMax=560

State-Machine: matter-phase initial=liquid dwell=0.3
State: solid fill=#22c55e emitter=matter-particles speed=15 count=60 gravity=60
State: liquid fill=#3b82f6 emitter=matter-particles speed=90 count=80 gravity=180
State: gas fill=#ef4444 emitter=matter-particles speed=320 count=120 gravity=0
Transition: from=solid to=liquid trigger="temp >= 273.15" duration=0.5
Transition: from=liquid to=gas trigger="temp >= 373.15" duration=0.5
Transition: from=gas to=liquid trigger="temp < 373.15" duration=0.5
Transition: from=liquid to=solid trigger="temp < 273.15" duration=0.5

## Step 1: Liquid State Equilibrium (0s)
Rule: In liquid phase, intermolecular forces permit fluid sliding flow past one another under gravity.
Subtitles: At room temperature (300 K), particles flow fluidly under gravity with moderate kinetic velocity.

## Step 2: Thermal Boiling Vaporization (4s)
Rule: Heating past boiling point (373.15 K) overcomes intermolecular attraction, causing rapid expansion.
Subtitles: Notice the temperature rise past 373 K: boiling triggers rapid particle acceleration into chaotic gas motion!

## Step 3: Cryogenic Solid Condensation (8s)
Rule: Cryogenic cooling drops molecular kinetic energy, freezing molecules into vibrating crystal lattice sites.
Subtitles: Freezing point reached: thermal speed drops drastically as molecules lock into crystalline lattice vibration.

## Checkpoint: Latent Heat & Phase Transition (10s)
Question: Why does temperature remain constant during a pure substance phase change despite ongoing heating?
- Heat energy is absorbed as latent heat to break intermolecular bonds [correct]
- Particles stop moving entirely during transition
- Heat is converted into gravitational mass
Explain: Latent heat of vaporization breaks intermolecular bonds rather than increasing molecular kinetic energy (v_rms), keeping temperature constant until the phase shift completes.`},"boyle-law":{id:`boyle-law`,title:`🔬 Boyle's Gas Law & Compression`,stage:`KS4 PHYSICS`,desc:`Piston compression, pressure gauge doubling, particle collision rate, and formative quiz.`,script:`# Boyle's Gas Law: Pressure vs Volume
Stage: KS4 PHYSICS
Duration: 10s

Shape: rect #chamber x=240 y=140 w=320 h=240 rx=8 fill=#0f172a stroke=#38bdf8 stroke-width=3
Shape: rect #piston x=245 y=150 w=310 h=36 rx=4 fill=#64748b stroke=#94a3b8 stroke-width=2
Shape: circle #gauge-body cx=640 cy=240 r=46 fill=#1e293b stroke=#f59e0b stroke-width=3
Shape: line #gauge-needle x1=640 y1=240 x2=640 y2=205 stroke=#ef4444 stroke-width=3
Shape: text #pressure-txt x=640 y=310 text="1.0 atm" fill="#f59e0b" font-size=18

Emitter: #gas-particles count=70 speed=140 radius=4 fill=#38bdf8 wrap=bounce
Slider: #piston var=volume min=0.35 max=1.0 axis=x trackMin=245 trackMax=480

## Step 1: Baseline Volume (0s)
Rule: In a large volume, gas particles collide infrequently with the container walls.
Subtitles: Look at the open cylinder: at maximum volume, gas particles exert a steady baseline pressure of 1.0 atm.

## Step 2: Mechanical Compression (3.5s)
Rule: Decreasing volume forces particles closer together, increasing impact rate.
Subtitles: Watch the piston compress downward, reducing the gas volume by exactly half.

## Step 3: Doubled Pressure (7.0s)
Rule: Halving the volume doubles the pressure: P1 · V1 = P2 · V2 (Boyle's Law).
Subtitles: Notice the gauge spike to 2.0 atm! Twice as many particle impacts against the walls per second.

## Checkpoint: Predictive Gas Law Challenge (8.5s)
Question: If a trapped gas cylinder is compressed to one-third (1/3) of its initial volume, what happens to the gas pressure?
- It reduces to one-third (1/3)
- It triples to three times (3×) [correct]
- It remains completely unchanged
Explain: Boyle's Law states that Pressure is inversely proportional to Volume (P · V = constant). If volume divides by 3, pressure must multiply by 3.`},"force-vectors":{id:`force-vectors`,title:`🏎️ Resultant Force Vectors & Acceleration`,stage:`KS3 PHYSICS`,desc:`Free-body diagram with thrust, friction, resultant force vector, and Newton second law check.`,script:`# Resultant Forces & Acceleration
Stage: KS3 PHYSICS
Duration: 10s

Shape: rect #road x=40 y=320 w=720 h=6 fill=#334155
Shape: rect #vehicle x=320 y=260 w=160 h=60 rx=10 fill=#2563eb stroke=#60a5fa stroke-width=3
Shape: circle #wheel1 cx=360 cy=320 r=18 fill=#0f172a stroke=#94a3b8 stroke-width=3
Shape: circle #wheel2 cx=440 cy=320 r=18 fill=#0f172a stroke=#94a3b8 stroke-width=3
Shape: line #thrust-vec x1=480 y1=290 x2=620 y2=290 stroke=#10b981 stroke-width=5
Shape: line #friction-vec x1=320 y1=290 x2=240 y2=290 stroke=#ef4444 stroke-width=4
Shape: text #vec-txt x=400 y=210 text="Thrust > Friction: Resultant Force Accelerates Vehicle" fill="#38bdf8" font-size=16

## Step 1: Balanced Stationary State (0s)
Rule: When opposing forces are equal, resultant force = 0 N (Newton's 1st Law).
Subtitles: When the car engine is off and brakes are on, forces are balanced. The vehicle remains stationary.

## Step 2: Engine Thrust Engaged (3.5s)
Rule: Unbalanced forward thrust creates a positive net resultant force vector.
Subtitles: The engine applies 600 N of thrust forward, overcoming 200 N of road friction and air resistance.

## Step 3: Forward Acceleration (7.0s)
Rule: Resultant Force = Mass × Acceleration (F_net = m · a).
Subtitles: Net forward force is 400 N! The car steadily increases its velocity down the road.

## Checkpoint: Newton's Second Law Check (8.5s)
Question: If engine thrust equals friction exactly (Thrust = 400 N, Friction = 400 N), what will the car do?
- Immediately decelerate and stop
- Travel at a constant, steady cruising speed [correct]
- Accelerate uncontrollably
Explain: When forces are balanced (resultant force = 0 N), an object in motion continues moving at a constant speed in a straight line (Newton's First Law).`},osmosis:{id:`osmosis`,title:`💧 Osmosis & Semi-Permeable Membranes`,stage:`KS3 BIOLOGY`,desc:`Water molecule diffusion down water potential gradient through selectively permeable membrane.`,script:`# Osmosis Across a Partially Permeable Membrane
Stage: KS3 BIOLOGY
Duration: 10s

Shape: rect #beaker x=200 y=120 w=400 h=280 rx=12 fill=#0f172a stroke=#38bdf8 stroke-width=3
Shape: line #membrane x1=400 y1=120 x2=400 y2=400 stroke=#f59e0b stroke-width=4 stroke-dasharray="8 6"
Shape: text #label-left x=300 y=100 text="Dilute Solution (High Water)" fill="#38bdf8" font-size=14
Shape: text #label-right x=500 y=100 text="Concentrated Sugar (Low Water)" fill="#f59e0b" font-size=14
Shape: circle #w1 cx=260 cy=200 r=8 fill=#38bdf8
Shape: circle #w2 cx=320 cy=280 r=8 fill=#38bdf8
Shape: circle #w3 cx=280 cy=340 r=8 fill=#38bdf8
Shape: circle #sugar1 cx=480 cy=220 r=18 fill="#e11d48"
Shape: circle #sugar2 cx=520 cy=310 r=18 fill="#e11d48"

## Step 1: Initial Concentration Imbalance (0s)
Rule: Dilute solutions have a higher water potential than concentrated solutions.
Subtitles: The left chamber has pure water; the right chamber contains large dissolved sugar molecules.

## Step 2: Selective Permeability (4.0s)
Rule: Small water molecules pass freely through membrane pores; large solute molecules cannot pass.
Subtitles: Watch water molecules diffuse across the pores down their concentration gradient into the sugar solution.

## Step 3: Dynamic Equilibrium (7.5s)
Rule: Osmosis continues until water concentration reaches equilibrium across both sides.
Subtitles: Liquid level rises on the right side as net water movement balances solute concentration!

## Checkpoint: Osmosis Definition Check (8.5s)
Question: In osmosis, water molecules diffuse across a partially permeable membrane from:
- A concentrated solution to a dilute solution
- A region of higher water potential (dilute) to lower water potential (concentrated) [correct]
- Through active transport using cellular ATP energy
Explain: Osmosis is the passive net diffusion of water molecules from a high water potential (dilute) to a low water potential (concentrated) across a partially permeable membrane.`},"pythagoras-proof":{id:`pythagoras-proof`,title:`📐 Pythagoras Theorem & Geometric Area Conservation`,stage:`KS3 GEOMETRY`,desc:`Interactive right-triangle legs with direct vertex dragging, square area conservation (a² + b² = c²), and integer triples.`,script:`# Pythagoras Theorem: Visual Area Conservation Proof
Stage: KS3 GEOMETRY
Duration: 11s

Shape: rect #eq-banner x=180 y=20 w=440 h=44 rx=10 fill=#0f172a stroke=#38bdf8 stroke-width=2
Shape: text #eq-txt x=400 y=48 text="a² + b² = c²  ➔  3² + 4² = 9 + 16 = 25" fill="#f8fafc" font-size=15
Shape: polygon #pyth-triangle points="290,270 370,270 290,210" fill=#0f172a stroke=#38bdf8 stroke-width=3
Shape: polygon #sq-a fill=#10b981 opacity=0.8 stroke=#34d399 stroke-width=2
Shape: polygon #sq-b fill=#3b82f6 opacity=0.8 stroke=#60a5fa stroke-width=2
Shape: polygon #sq-c fill=#f59e0b opacity=0.8 stroke=#fbbf24 stroke-width=2
Shape: circle #handle-a cx=290 cy=210 r=12 fill=#10b981 stroke=#ffffff stroke-width=2
Shape: circle #handle-b cx=370 cy=270 r=12 fill=#3b82f6 stroke=#ffffff stroke-width=2

Slider: #handle-a var=sideA min=2 max=8 axis=y trackMin=110 trackMax=230
Slider: #handle-b var=sideB min=2 max=10 axis=x trackMin=330 trackMax=490

## Step 1: The 3-4-5 Right Triangle (0s)
Rule: In any right-angled triangle, squares erected on the legs equal the square on the hypotenuse.
Subtitles: Look at the right triangle: leg a = 3 units, leg b = 4 units, forming hypotenuse c.

## Step 2: Summing Areas a² and b² (3.5s)
Rule: Square a has area 3² = 9; square b has area 4² = 16. Sum = 25 square units.
Subtitles: Notice the green and blue squares: 9 unit blocks + 16 unit blocks = 25 total blocks!

## Step 3: Exact Hypotenuse Conservation (7.0s)
Rule: Hypotenuse square c² = 25 ➔ c = √25 = 5.00 units. Q.E.D.
Subtitles: The golden square on the hypotenuse contains exactly 25 units! Area is strictly conserved.

## Checkpoint: Pythagorean Conservation Calculation (9.0s)
Question: If leg a has square area 9 and leg b has square area 16, what is the side length c of the hypotenuse?
- c = 5 (since √25 = 5) [correct]
- c = 7 (since 3 + 4 = 7)
- c = 25
Explain: The area of the square on the hypotenuse is 9 + 16 = 25. Therefore the length of the hypotenuse is √25 = 5.`}},e.ASTSlideScriptCompiler=t})(typeof window<`u`?window:globalThis);