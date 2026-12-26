import{B as e,C as t,I as n,T as r,Y as i,at as a,p as o}from"./ai-core-ABXbY853.js";import{n as s,r as c}from"./astBytecode-CvozXN33.js";import{C as l,_ as u,v as d}from"./boot-core-CzZS680E.js";import{n as f,r as p}from"./media-player-B4lYTUyZ.js";var m=`epp_last_telemetry_dossier`,h=`(:scene :id "hooke-spring-bench" :title "Hooke's Law Oscillator" :stage "KS4 PHYSICS" :type "Sim" :duration 12.0
  (:physics :substeps 4 :restitution 0.85 :friction 0.04)
  (:vars
    ((:var :name "k" :label "Spring k (N/m)" :val 24 :min 5 :max 80 :step 1)
     (:var :name "mass" :label "Mass (kg)" :val 2.0 :min 0.5 :max 10 :step 0.5)
     (:var :name "disp" :label "Displacement (m)" :val 0.45 :min -1.0 :max 1.0 :step 0.05)))
  (:computed
    ((:val :name "epElastic" :expr "0.5 * vars.k * vars.disp * vars.disp")
     (:val :name "omega" :expr "Math.sqrt(vars.k / Math.max(0.1, vars.mass))")))
  (:spring :target "#mass-bob" :stiffness "vars.k" :damping 0.15 :rest-length 120)
  (:bindings
    ((:bind :target "#spring-coil" :attr "y2" :expr "180 + vars.disp * 90")
     (:bind :target "#mass-bob" :attr "transform" :expr "'translate(0,' + (vars.disp * 90).toFixed(2) + ')'")))
  (:scope :target "#osc-scope" :x-expr "t" :y-expr "vars.disp" :samples 120 :x-range (0 12) :y-range (-1 1) :plot (40 280 320 110))
  (:ledger :id "energy-ledger" :target "#energy-ledger" :x 40 :y 410 :width 320 :height 18 :unit "J" :max "40"
    :terms ((:label "Elastic PE" :expr "computed.epElastic" :color "#38bdf8")))
  (:interactive
    ((:checkpoint :t 0.5 :title "Target Elastic Energy" :pass-expr "Math.abs(computed.epElastic - 12.0) < 1.5" :hold-duration 0.8
      :prompt "Adjust k and displacement until Elastic PE holds near 12.0 J."
      :options ("Tune k and x" "Double mass" "Freeze clock" "Remove spring") :answer 0 :explanation "E = 0.5 * k * x^2."))))`,g={schemaVersion:`1.0.0`,sceneMetadata:{id:`hooke-spring-bench`,title:`Hooke's Law Oscillator`,stage:`KS4 PHYSICS`,type:`Sim`,durationSeconds:12},physicsConfiguration:{substeps:4,restitution:.85,friction:.04},variables:[{name:`k`,label:`Spring k (N/m)`,defaultValue:24,minimum:5,maximum:80,step:1},{name:`mass`,label:`Mass (kg)`,defaultValue:2,minimum:.5,maximum:10,step:.5},{name:`disp`,label:`Displacement (m)`,defaultValue:.45,minimum:-1,maximum:1,step:.05}],computedExpressions:[{name:`epElastic`,expression:`0.5 * vars.k * vars.disp * vars.disp`},{name:`omega`,expression:`Math.sqrt(vars.k / Math.max(0.1, vars.mass))`}],springs:[{targetSelector:`#mass-bob`,stiffnessExpression:`vars.k`,damping:.15,restLengthPx:120}],reactiveBindings:[{targetSelector:`#spring-coil`,attribute:`y2`,expression:`180 + vars.disp * 90`},{targetSelector:`#mass-bob`,attribute:`transform`,expression:`'translate(0,' + (vars.disp * 90).toFixed(2) + ')'`}],oscilloscopePlots:[{targetSelector:`#osc-scope`,xExpression:`t`,yExpression:`vars.disp`,sampleCapacity:120,xRange:[0,12],yRange:[-1,1],plotViewport:{x:40,y:280,width:320,height:110}}],conservationLedgers:[{id:`energy-ledger`,targetSelector:`#energy-ledger`,bounds:{x:40,y:410,width:320,height:18},unit:`J`,maxExpression:`40`,terms:[{label:`Elastic PE`,expression:`computed.epElastic`,color:`#38bdf8`}]}],interactiveCheckpoints:[{normalizedTime:.5,title:`Target Elastic Energy`,passExpression:`Math.abs(computed.epElastic - 12.0) < 1.5`,holdDurationSeconds:.8,prompt:`Adjust k and displacement until Elastic PE holds near 12.0 J.`,options:[`Tune k and x`,`Double mass`,`Freeze clock`,`Remove spring`],answerIndex:0,explanation:`E = 0.5 * k * x^2.`}]},_={type:`object`,properties:{sceneId:{type:`string`},title:{type:`string`},astSExpr:{type:`string`},socraticHint:{type:`string`}},required:[`sceneId`,`astSExpr`],additionalProperties:!1};function v(){return typeof performance<`u`&&typeof performance.now==`function`?performance.now():Date.now()}function y(e){return typeof TextEncoder<`u`?new TextEncoder().encode(e).byteLength:e.length}function b(e){if(!e)return 0;let t=e.match(/[\(\)\{\}\[\]":,]/g)||[],n=e.match(/[a-zA-Z0-9_.\-\*\/+]+/g)||[],r=Math.round(n.length*1.15+t.length*.45);return Math.max(1,r,Math.ceil(e.length/4.1))}function x(e){return Number(e.toFixed(2))}function S(){if(typeof performance<`u`&&performance.memory){let e=Number(performance.memory.usedJSHeapSize||0);if(e>0)return x(e/1048576)}return null}function C(e){return new Promise(t=>setTimeout(t,e))}var w=[60,75,90,120,144,165,240];function T(e){if(!Number.isFinite(e)||e<=0)return 60;let t=60,n=1/0;for(let r of w){let i=Math.abs(r-e);i<n&&(n=i,t=r)}return t}async function E(e=250){return typeof requestAnimationFrame==`function`?new Promise(t=>{let n=[],r=0,i=!1,a=()=>{if(i)return;if(i=!0,r&&typeof cancelAnimationFrame==`function`)try{cancelAnimationFrame(r)}catch{}if(n.length<4){t(60);return}let e=[];for(let t=1;t<n.length;t++){let r=n[t]-n[t-1];r>1.5&&r<100&&e.push(r)}e.length<3?t(60):(e.sort((e,t)=>e-t),t(T(1e3/e[Math.floor(e.length/2)])))},o=setTimeout(a,e+150),s=v(),c=t=>{n.push(typeof t==`number`&&Number.isFinite(t)?t:v()),v()-s>=e||n.length>=90?(clearTimeout(o),a()):r=requestAnimationFrame(c)};r=requestAnimationFrame(c)}):60}function D(){if(typeof document>`u`||typeof document.createElement!=`function`)return{gpuVendor:null,gpuDescription:null,gpuDevice:null,available:!1};try{let e=document.createElement(`canvas`).getContext(`webgl2`);if(!e)return{gpuVendor:null,gpuDescription:null,gpuDevice:null,available:!1};let t=e.getExtension(`WEBGL_debug_renderer_info`);if(t){let n=String(e.getParameter(t.UNMASKED_VENDOR_WEBGL)||``).trim()||null,r=String(e.getParameter(t.UNMASKED_RENDERER_WEBGL)||``).trim()||null;return{gpuVendor:n,gpuDescription:r,gpuDevice:r,available:!0}}let n=String(e.getParameter(e.RENDERER)||``).trim()||null;return{gpuVendor:String(e.getParameter(e.VENDOR)||``).trim()||null,gpuDescription:n,gpuDevice:n,available:!0}}catch{return{gpuVendor:null,gpuDescription:null,gpuDevice:null,available:!1}}}async function O(){let e=typeof navigator<`u`?navigator:{},t=typeof e.platform==`string`&&e.platform?e.platform:null,n=null,r=null,i=null;if(e.userAgentData&&(typeof e.userAgentData.platform==`string`&&e.userAgentData.platform&&(t=e.userAgentData.platform),typeof e.userAgentData.getHighEntropyValues==`function`))try{let a=await e.userAgentData.getHighEntropyValues([`platform`,`platformVersion`,`architecture`,`bitness`]);a?.platform&&(t=String(a.platform)),a?.platformVersion&&(n=String(a.platformVersion)),a?.architecture&&(r=String(a.architecture)),a?.bitness&&(i=String(a.bitness))}catch{}let a=null,o=null,s=null,c=null,l=`unavailable`,u=null,d=null,f=!!e.gpu;if(e.gpu&&typeof e.gpu.requestAdapter==`function`)try{let t=await e.gpu.requestAdapter({powerPreference:`high-performance`});if(t){let e=t.info||null;if(!e&&typeof t.requestAdapterInfo==`function`)try{e=await t.requestAdapterInfo()}catch{}a=e?.vendor?String(e.vendor):null,o=e?.architecture?String(e.architecture):null,s=e?.device?String(e.device):null,c=e?.description?String(e.description):null;let n=Number(t.limits?.maxBufferSize||0);u=Number.isFinite(n)&&n>0?x(n/1048576):null,d=typeof t.isFallbackAdapter==`boolean`?t.isFallbackAdapter:typeof e?.isFallbackAdapter==`boolean`?e.isFallbackAdapter:null,l=`webgpu`}}catch{}if(l===`unavailable`){let e=D();e.available&&(a=e.gpuVendor,c=e.gpuDescription,s=e.gpuDevice,l=`webgl2-fallback`)}let p=await E(250),m=x(1e3/p),h=typeof screen<`u`&&typeof screen.width==`number`&&typeof screen.height==`number`?`${screen.width}x${screen.height}`:null,g=typeof window<`u`&&typeof window.devicePixelRatio==`number`?x(window.devicePixelRatio):null,_=!!e.ml;return{userAgent:String(e.userAgent||`Unknown`),osPlatform:t,osPlatformVersion:n,cpuArchitecture:r,cpuBitness:i,deviceMemoryGb:typeof e.deviceMemory==`number`?e.deviceMemory:null,hardwareConcurrency:typeof e.hardwareConcurrency==`number`?e.hardwareConcurrency:null,webgpuSupported:f,gpuVendor:a,gpuArchitecture:o,gpuDevice:s,gpuDescription:c,gpuBackend:l,gpuMaxBufferSizeMb:u,isFallbackAdapter:d,estimatedRefreshHz:p,vsyncBudgetMs:m,screenResolution:h,devicePixelRatio:g,webnnAvailable:_}}async function k(e,t){if(!e)return null;let n=async n=>{let r=e[n];if(typeof r!=`function`)return null;try{let n=await r.call(e,t),i=Number(n);if(Number.isFinite(i)&&i>0)return Math.round(i)}catch{try{let n=await r.call(e,[{role:`user`,content:t}]),i=Number(n);if(Number.isFinite(i)&&i>0)return Math.round(i)}catch{}}return null};return await n(`measureContextUsage`)??await n(`measureInputUsage`)}async function A(e){let t=h,n=JSON.stringify(g,null,2),i=y(t),a=y(n),o=0,l=!1;try{let e=s(t);o=e.byteLength;let n=c(e);l=!!(n&&n.id===`hooke-spring-bench`)}catch{l=!1}let u=!1;try{let e=r(t);u=!!(Array.isArray(e)&&e.length>0&&(e[0]===`:scene`||e[0]===`scene`)||e&&typeof e==`object`&&!Array.isArray(e)&&(e.tag===`:scene`||e.tag===`scene`))}catch{u=!1}let d=!1;try{let e=JSON.parse(n);d=!!(e&&e.sceneMetadata?.id===`hooke-spring-bench`)}catch{d=!1}let f=b(t),p=b(n),m=null,_=null;if(e)try{m=await k(e,t),_=await k(e,n)}catch{_=m=null}let v=m??f,S=_??p,C=a>0?x((a-i)/a*100):0,w=S>0?x((S-v)/S*100):0,T=a>0&&o>0?x((a-o)/a*100):0;return{astLines:t.split(`
`).length,astBytes:i,jsonBytes:a,astbBytes:o,astEstimatedTokens:f,jsonEstimatedTokens:p,astMeasuredTokens:m,jsonMeasuredTokens:_,astVsJsonByteSavingsPct:C,astVsJsonTokenSavingsPct:w,astbVsJsonByteSavingsPct:T,astValid:u,jsonValid:d,astbValid:l}}async function j(e){if(!e)return`unsupported`;try{if(typeof e.availability==`function`)try{let t=await e.availability({expectedInputs:[{type:`text`,languages:[`en`]}],expectedOutputs:[{type:`text`,languages:[`en`]}]});return String(t||`unavailable`)}catch{let t=await e.availability();return String(t||`unavailable`)}if(typeof e.capabilities==`function`){let t=await e.capabilities();return String(t?.available||`unavailable`)}}catch{}return`unavailable`}function M(...e){for(let t of e)if(typeof t==`number`&&Number.isFinite(t))return Math.round(t);return null}function N(e){return e?{inputUsage:M(e.contextUsage,e.inputUsage,e.tokensSoFar),inputQuota:M(e.contextWindow,e.inputQuota,e.maxTokens)}:{inputUsage:null,inputQuota:null}}function P(e){let{hardwareProfile:t,promptApiStatus:n,contentionPhases:r,contextQuotaTrace:i,compressionComparison:a,webmcpBenchmark:o}=e,{phaseABaseline:s,phaseBConcurrent:c,phaseCRecovery:l,deltas:u}=r,d=t.estimatedRefreshHz??60,f=r.vsyncBudgetMs??t.vsyncBudgetMs??x(1e3/d),p=r.severeDropThresholdMs??x(f*1.15),m=[t.gpuVendor,t.gpuDevice,t.gpuArchitecture,t.gpuDescription].filter(Boolean),h=m.length>0?m.join(` / `):`Unavailable`,g=e=>`${e.rawVsyncOverruns??e.framesOver16_67ms??0} (${e.rawVsyncOverrunPct??e.overBudgetPct??0}%)`,_=e=>`${e.severeFrameDrops??0} (${e.severeFrameDropPct??0}%)`,v=o.clampingTrace?` (${o.clampingTrace.bounds.min===null?`unbounded`:`[${o.clampingTrace.bounds.min}, ${o.clampingTrace.bounds.max}]`}; unclamped \`${o.clampingTrace.unclampedInput}\` -> clamped \`${o.clampingTrace.clampedOutput}\`)`:``;return[`# Chrome Built-in AI & WebMCP Field Telemetry Dossier`,``,`- **Generated**: \`${e.generatedAtIso}\``,`- **Active Cartridge**: \`${e.sceneId}\``,`- **Active AI Tier**: \`${n.activeTier}\` (Prompt API availability: \`${n.availability}\`)`,``,`## 1. Hardware & Memory Profile`,`| Metric | Measured Value |`,`|---|---|`,`| User Agent | \`${t.userAgent.replace(/\|/g,`/`)}\` |`,`| OS Platform | ${t.osPlatform?`\`${t.osPlatform}${t.osPlatformVersion?` ${t.osPlatformVersion}`:``}\``:`Not exposed`} |`,`| CPU Architecture | ${t.cpuArchitecture?`\`${t.cpuArchitecture}${t.cpuBitness?` (${t.cpuBitness}-bit)`:``}\``:`Not exposed`} |`,`| \`navigator.deviceMemory\` | ${t.deviceMemoryGb===null?`Not exposed`:`${t.deviceMemoryGb} GB`} |`,`| \`navigator.hardwareConcurrency\` | ${t.hardwareConcurrency===null?`Not exposed`:`${t.hardwareConcurrency} threads`} |`,`| GPU Adapter (\`${t.gpuBackend||(t.webgpuSupported?`webgpu`:`unavailable`)}\`) | \`${h.replace(/\|/g,`/`)}\`${t.gpuMaxBufferSizeMb!==null&&t.gpuMaxBufferSizeMb!==void 0?` (maxBuffer: ${t.gpuMaxBufferSizeMb} MB, fallbackAdapter: ${t.isFallbackAdapter??`N/A`})`:``} |`,`| Display & Vsync Budget | ${t.screenResolution||`Unknown`} @ ${t.devicePixelRatio??1}x DPR · ~${d} Hz (${f} ms frame budget; severe > ${p} ms) |`,`| WebNN (\`navigator.ml\`) | ${t.webnnAvailable?`Present`:`Absent`} |`,`| WASM Fixed Linear Pool | ${(t.wasmPoolBytes/1024).toFixed(0)} KB (${t.wasmPages} pages, 0 dynamic allocs in loop) |`,`| JS Heap (Start -> End) | ${t.jsHeapStartMb===null?`Not exposed`:`${t.jsHeapStartMb} MB -> ${t.jsHeapEndMb} MB (Δ ${t.heapDeltaMb} MB)`} |`,`| BSL Vector Avatar Active | ${t.bslAvatarActiveDuringRun?`Yes (60 FPS procedural skeleton)`:`No`} |`,``,`## 2. Concurrent Vector Simulation + On-Device Inference Contention`,`- **Dynamic Vsync Budget**: \`${f} ms\` (~${d} Hz) · **Severe Frame Drop Threshold (>1.15× vsync)**: \`>${p} ms\``,`- **Phase A (Baseline)**: ${s.durationMs} ms of pure vector physics + BSL avatar (zero AI activity)`,`- **Phase B (Concurrent)**: ${c.durationMs} ms concurrent workload (\`${c.workloadLabel}\`)`,`- **Phase C (Recovery)**: ${l.durationMs} ms post-inference compositor & GC recovery`,``,`| Phase | Samples | Mean (ms) | p95 (ms) | p99 (ms) | Max (ms) | Raw Overruns (>${f}ms) | Severe Drops (>${p}ms) | Est. FPS | VM Compute Mean (ms) |`,`|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|`,`| Phase A (Baseline) | ${s.stats.sampleCount} | ${s.stats.meanMs} | ${s.stats.p95Ms} | ${s.stats.p99Ms} | ${s.stats.maxMs} | ${g(s.stats)} | ${_(s.stats)} | ${s.stats.estimatedFps} | ${s.stats.meanComputeMs} |`,`| Phase B (Concurrent) | ${c.stats.sampleCount} | ${c.stats.meanMs} | ${c.stats.p95Ms} | ${c.stats.p99Ms} | ${c.stats.maxMs} | ${g(c.stats)} | ${_(c.stats)} | ${c.stats.estimatedFps} | ${c.stats.meanComputeMs} |`,`| Phase C (Recovery) | ${l.stats.sampleCount} | ${l.stats.meanMs} | ${l.stats.p95Ms} | ${l.stats.p99Ms} | ${l.stats.maxMs} | ${g(l.stats)} | ${_(l.stats)} | ${l.stats.estimatedFps} | ${l.stats.meanComputeMs} |`,``,`- **Phase B Contention Deltas vs Baseline**: \`Δmean = ${u.phaseBMeanMsDelta>=0?`+`:``}${u.phaseBMeanMsDelta} ms\`, \`Δp95 = ${u.phaseBP95MsDelta>=0?`+`:``}${u.phaseBP95MsDelta} ms\`, \`Δp99 = ${u.phaseBP99MsDelta>=0?`+`:``}${u.phaseBP99MsDelta} ms\`, \`ΔrawOverruns = ${(u.phaseBRawOverrunDelta??u.phaseBOverBudgetFrameDelta)>=0?`+`:``}${u.phaseBRawOverrunDelta??u.phaseBOverBudgetFrameDelta}\`, \`ΔsevereDrops = ${(u.phaseBSevereDropDelta??0)>=0?`+`:``}${u.phaseBSevereDropDelta??0}\``,`- **Phase C Recovery Delta vs Baseline**: \`Δmean = ${u.phaseCMeanMsDelta>=0?`+`:``}${u.phaseCMeanMsDelta} ms\`, \`Δp95 = ${u.phaseCP95MsDelta>=0?`+`:``}${u.phaseCP95MsDelta} ms\``,`- **Session Clone Latency**: ${n.cloneLatencyMs===null?`N/A (Prompt API session inactive)`:`${n.cloneLatencyMs} ms (clone.destroy() cleanly executed: ${n.cloneDestroyedCleanly})`}`,``,`## 3. Context Window & Multi-Turn Socratic Checkpoint Telemetry`,`- \`session.contextWindow ?? inputQuota\`: ${i.inputQuota===null?`N/A`:i.inputQuota}`,`- Final \`session.contextUsage ?? inputUsage\`: ${i.finalInputUsage===null?`N/A`:i.finalInputUsage}`,`- \`contextoverflow\` / \`quotaoverflow\` Events Fired: ${i.totalQuotaOverflows}`,`- Mean Time-To-First-Token (TTFT): ${i.meanTtftMs===null?`N/A`:`${i.meanTtftMs} ms`}`,``,`| Turn | Role | Prompt Bytes | Output Bytes | TTFT (ms) | Duration (ms) | Context Usage | Overflows | Valid |`,`|---:|---|---:|---:|---:|---:|---:|---:|---|`,...i.turns.map(e=>`| ${e.turn} | \`${e.promptRole}\` | ${e.promptBytes} | ${e.outputBytes} | ${e.ttftMs} | ${e.durationMs} | ${e.inputUsage===null?`N/A`:`${e.inputUsage}/${e.inputQuota??`?`}`} | ${e.quotaoverflowCount} | ${e.validOutput?`PASS`:`WARN`} |`),``,"## 4. Token & Byte Compression: Homoiconic `.ast` vs Verbose JSON vs Binary `.astb`",`| Representation | UTF-8 Bytes | Tokens (Measured / Est.) | Valid Parse | Savings vs Verbose JSON |`,`|---|---:|---:|---|---|`,`| Homoiconic \`.ast\` (${a.astLines} lines) | ${a.astBytes} B | ${a.astMeasuredTokens??a.astEstimatedTokens} ${a.astMeasuredTokens===null?`(est.)`:`(Nano tokenizer)`} | ${a.astValid?`PASS`:`FAIL`} | ${a.astVsJsonByteSavingsPct}% bytes / ${a.astVsJsonTokenSavingsPct}% tokens |`,`| Verbose JSON Schema | ${a.jsonBytes} B | ${a.jsonMeasuredTokens??a.jsonEstimatedTokens} ${a.jsonMeasuredTokens===null?`(est.)`:`(Nano tokenizer)`} | ${a.jsonValid?`PASS`:`FAIL`} | Baseline (0%) |`,`| Pre-compiled \`.astb\` Bytecode | ${a.astbBytes} B | N/A (Zero-copy binary) | ${a.astbValid?`PASS`:`FAIL`} | ${a.astbVsJsonByteSavingsPct}% bytes |`,``,"## 5. WebMCP (`document.modelContext`) Live Tool & Actuation Benchmark",`- **WebMCP Surface**: \`${o.surface}\` (Mode: \`${o.registrationMode}\`)`,`- **Registered Tools (${o.toolsCount})**: \`${o.toolNames.join("`, `")}\``,`- **\`ast_read_state\` Round-Trip**: ${o.readLatencyMs} ms`,`- **\`ast_set_var\` Round-Trip**: ${o.setVarLatencyMs} ms (\`[min, max]\` clamping verified on \`${o.sampleVarTested}\`: ${o.clampingVerified?`PASS`:`FAIL`}${v})`,`- **\`ast_dispatch_action\` 4-Slot Tuple Round-Trip**: ${o.dispatchLatencyMs} ms`,`- **Compact MCP JSON vs Raw SVG DOM**: ${o.mcpPayloadBytes} B vs ${o.rawSvgBytes} B (**${o.domPayloadReductionPct}% smaller payload**)`,``,`---`,`*Captured locally in zero-egress air-gapped telemetry mode via EdgeLearningEngineDB.*`].join(`
`)}async function ee(e){await a(m,JSON.stringify(e))}async function F(){try{let e=(await i()).find(e=>e.key===m);return!e||!e.value?null:JSON.parse(e.value)}catch{return null}}function I(e,t,n){if(typeof document<`u`)try{let r=new Blob([t],{type:n}),i=URL.createObjectURL(r),a=document.createElement(`a`);a.href=i,a.download=e,document.body.appendChild(a),a.click(),document.body.removeChild(a),setTimeout(()=>URL.revokeObjectURL(i),1e3)}catch{}}async function L(e){let{transport:n,sceneId:i,onProgress:a,phaseADurationMs:m=3e3,phaseCDurationMs:g=2e3}=e,b=typeof self<`u`&&self.LanguageModel?self.LanguageModel:typeof window<`u`&&window.LanguageModel?window.LanguageModel:null,w=await j(b),T=d(),E=S();a?.({phase:`init`,pct:5,label:`Probing hardware, display refresh & Prompt API (${w})...`});let D=await O(),k=D.vsyncBudgetMs,M=x(k*1.15),P=e=>{let t=e.rawVsyncOverruns??e.framesOver16_67ms??0,n=e.rawVsyncOverrunPct??(e.sampleCount>0?x(t/e.sampleCount*100):e.overBudgetPct??0),r=e.severeFrameDrops??0,i=e.severeFrameDropPct??(e.sampleCount>0?x(r/e.sampleCount*100):0);return{...e,vsyncBudgetMs:e.vsyncBudgetMs??k,rawVsyncOverruns:t,rawVsyncOverrunPct:n,severeFrameDrops:r,severeFrameDropPct:i}},F=T;T||(l(!0),F=!0),u({subtitle:`Benchmarking 60 FPS vector kinematics and on-device telemetry.`,isSpeaking:!0});let I,L,R,z=`tier3-deterministic-ast`,B=null,V=!1,H=!1,U=[],W=0,G=null,K=null,q=null;try{a?.({phase:`phase-a`,pct:15,label:`Phase A (Baseline): Capturing ${Math.round(m/1e3)}s of pure ${D.estimatedRefreshHz}Hz physics + BSL...`});let e=v();await n.startProfCapture(),await C(m);let l=await n.stopProfCapture(k);I={durationMs:Math.round(v()-e),stats:P(l.stats),activeMetrics:l.activeMetrics,workloadLabel:`Pure ${D.estimatedRefreshHz}Hz (${k}ms) vector + BSL kinematics (Zero AI)`};let u=await n.mcpTransport.readState(!1),d=u?.ledgers?.length?u.ledgers.map(e=>`${e.id}=${e.total.toFixed(2)}${e.unit||``}`).join(`, `):`none`,T=u?.checkpointGoals?.length?u.checkpointGoals.map(e=>`${e.title}[passed=${e.passed},expr=${e.passExpr||`none`}]`).join(`; `):`none`,O=`(:state :scene "${i}" :t ${(u?.t??0).toFixed(2)} :vars ${JSON.stringify(u?.vars||{})} :ledger "${d}" :goals "${T}")`;a?.({phase:`phase-b`,pct:45,label:`Phase B (Concurrent Inference): Running ${w===`readily`||w===`available`?`Gemini Nano promptStreaming`:`Tier-2/3 fallback telemetry`}...`});let j=v();await n.startProfCapture();let J=`Tier-3 Deterministic Socratic + AST Compiler Stress`;if(b&&(w===`readily`||w===`available`||(w===`after-download`||w===`downloading`)&&o())){let e=null,t=()=>{W+=1};try{let n=`You synthesize compact AST vector cartridges (:scene ...) and concise Socratic nudges grounded in telemetry.`;try{e=await b.create({samplingMode:`most-predictable`,initialPrompts:[{role:`system`,content:n}],expectedInputs:[{type:`text`,languages:[`en`]}],expectedOutputs:[{type:`text`,languages:[`en`]}]})}catch{e=await b.create({initialPrompts:[{role:`system`,content:n}]})}e&&typeof e.addEventListener==`function`&&(e.addEventListener(`contextoverflow`,t),e.addEventListener(`quotaoverflow`,t)),z=`chrome-builtin-nano`,J=`Gemini Nano streaming + session.clone() + 3-turn Socratic drill`,q=e;let r=`Emit a minimal 20-line (:scene :id "bench-spring" ...) Hooke oscillator with :scope and :ledger in field astSExpr. Telemetry: ${O}`,i=v(),a=0,o=``;try{let t=e.promptStreaming?e.promptStreaming(r,{responseConstraint:_,outputLanguage:`en`}):null;if(H=!!t,t){let e=``;for await(let n of t){a===0&&(a=x(v()-i));let t=String(n||``),r=t.startsWith(e)?t.slice(e.length):t;e=t,o+=r}!o&&e&&(o=e)}else o=await e.prompt(r,{responseConstraint:_}),H=!0,a=x(v()-i)}catch{H=!1;let t=await e.prompt(r);o=String(t||``),a=x(v()-i)}let s=N(e);if(s.inputQuota!==null&&(G=s.inputQuota),s.inputUsage!==null&&(K=s.inputUsage),U.push({turn:1,promptRole:`ast-synthesis`,promptBytes:y(r),outputBytes:y(o),ttftMs:a||x(v()-i),durationMs:x(v()-i),inputUsage:s.inputUsage,inputQuota:s.inputQuota,quotaoverflowCount:W,validOutput:o.includes(`scene`)||o.includes(`:scene`)}),typeof e.clone==`function`){let t=v(),n=await e.clone();B=x(v()-t),n&&typeof n.destroy==`function`&&(n.destroy(),V=!0)}let c=[{role:`socratic-drill-1`,prompt:`Turn 1 telemetry ${O}. Give one Socratic hint (<20 words) guiding the learner toward the :pass-expr goal.`},{role:`socratic-drill-2`,prompt:`Turn 2 telemetry ${O}. Explain how energy/particle conservation stays invariant using one numeric variable.`},{role:`socratic-drill-3`,prompt:`Turn 3 telemetry ${O}. Emit one compact (:act :highlight "#stage" :say "...") tuple.`}];for(let t=0;t<c.length;t++){let n=c[t],r=v(),i=0,a=``;if(e.promptStreaming){let t=e.promptStreaming(n.prompt),o=``;for await(let e of t){i===0&&(i=x(v()-r));let t=String(e||``),n=t.startsWith(o)?t.slice(o.length):t;o=t,a+=n}!a&&o&&(a=o)}else a=String(await e.prompt(n.prompt)),i=x(v()-r);let o=N(e);o.inputQuota!==null&&(G=o.inputQuota),o.inputUsage!==null&&(K=o.inputUsage),U.push({turn:t+2,promptRole:n.role,promptBytes:y(n.prompt),outputBytes:y(a),ttftMs:i||x(v()-r),durationMs:x(v()-r),inputUsage:o.inputUsage,inputQuota:o.inputQuota,quotaoverflowCount:W,validOutput:a.trim().length>0})}}catch(e){console.warn(`[EPPBench] Native Prompt API invocation failed, dropping to Tier-2/3:`,e)}finally{if(e){try{e.removeEventListener?.(`contextoverflow`,t)}catch{}try{e.removeEventListener?.(`quotaoverflow`,t)}catch{}}}}let te=await A(q);if(q&&typeof q.destroy==`function`){try{q.destroy()}catch{}q=null}if(U.length===0){let e=t.checkMemoryEligibility();if(t.isReady()&&e.isEligible&&o()){z=`webgpu-webllm`,J=`Tier-2 WebLLM / WebGPU streaming fallback`;let e=[{role:`ast-synthesis`,prompt:`Synthesize compact 20-line AST for ${i}.`},{role:`socratic-drill-1`,prompt:`Telemetry ${O}. One Socratic hint?`},{role:`socratic-drill-2`,prompt:`Telemetry ${O}. Conservation law note?`},{role:`socratic-drill-3`,prompt:`Telemetry ${O}. Action tuple (:act :seek 0.5).`}];for(let n=0;n<e.length;n++){let r=e[n],i=v(),a=0,o=``;for await(let e of t.inferStream(r.prompt))a===0&&(a=x(v()-i)),o+=e;U.push({turn:n+1,promptRole:r.role,promptBytes:y(r.prompt),outputBytes:y(o),ttftMs:a||x(v()-i),durationMs:x(v()-i),inputUsage:null,inputQuota:null,quotaoverflowCount:0,validOutput:o.trim().length>0})}}else{z=`tier3-deterministic-ast`,J=`Tier-3 Deterministic AST/Bytecode Socratic Synthesis (Nano ${w})`;let e=[`ast-synthesis`,`socratic-drill-1`,`socratic-drill-2`,`socratic-drill-3`];for(let n=0;n<e.length;n++){let i=e[n],a=i===`ast-synthesis`?`Synthesize canonical 20-line AST from telemetry ${O}`:`Socratic drill ${n} on telemetry ${O}`,o=v(),l=``;if(i===`ast-synthesis`){r(h);let e=s(h);c(e),l=h}else l=(await t.infer(a)).output;let u=x(v()-o);U.push({turn:n+1,promptRole:i,promptBytes:y(a),outputBytes:y(l),ttftMs:u,durationMs:u,inputUsage:null,inputQuota:null,quotaoverflowCount:0,validOutput:l.length>0}),await C(300)}}}let Y=await n.stopProfCapture(k);L={durationMs:Math.round(v()-j),stats:P(Y.stats),activeMetrics:Y.activeMetrics,workloadLabel:J},a?.({phase:`phase-c`,pct:78,label:`Phase C (Recovery): Measuring ${Math.round(g/1e3)}s post-inference frame stability & GC recovery...`});let ne=v();await n.startProfCapture(),await C(g);let X=await n.stopProfCapture(k);R={durationMs:Math.round(v()-ne),stats:P(X.stats),activeMetrics:X.activeMetrics,workloadLabel:`Post-inference GPU/NPU & GC recovery`},a?.({phase:`webmcp`,pct:90,label:`Measuring WebMCP (${f().surface}) tool latency & DOM payload savings...`});let re=await p(n.mcpTransport,n.mcpTools),Z=S(),ie=E!==null&&Z!==null?x(Z-E):null,Q=U.map(e=>e.ttftMs).filter(e=>Number.isFinite(e)&&e>=0),ae=Q.length>0?x(Q.reduce((e,t)=>e+t,0)/Q.length):null,oe=I.stats.rawVsyncOverruns??I.stats.framesOver16_67ms,se=L.stats.rawVsyncOverruns??L.stats.framesOver16_67ms,ce=I.stats.severeFrameDrops??0,le=L.stats.severeFrameDrops??0,$={dossierVersion:`1.0.0`,generatedAtIso:new Date().toISOString(),sceneId:i,hardwareProfile:{...D,wasmPoolBytes:X.memory.wasmPoolBytes||458752,wasmPages:X.memory.wasmPages||7,jsHeapStartMb:E,jsHeapEndMb:Z,heapDeltaMb:ie,bslAvatarActiveDuringRun:F},promptApiStatus:{present:!!b,availability:w,activeTier:z,cloneLatencyMs:B,cloneDestroyedCleanly:V,constraintSchemaUsed:H},contentionPhases:{vsyncBudgetMs:k,severeDropThresholdMs:M,phaseABaseline:I,phaseBConcurrent:L,phaseCRecovery:R,deltas:{phaseBMeanMsDelta:x(L.stats.meanMs-I.stats.meanMs),phaseBP95MsDelta:x(L.stats.p95Ms-I.stats.p95Ms),phaseBP99MsDelta:x(L.stats.p99Ms-I.stats.p99Ms),phaseBMaxMsDelta:x(L.stats.maxMs-I.stats.maxMs),phaseBOverBudgetFrameDelta:L.stats.framesOver16_67ms-I.stats.framesOver16_67ms,phaseBRawOverrunDelta:se-oe,phaseBSevereDropDelta:le-ce,phaseCMeanMsDelta:x(R.stats.meanMs-I.stats.meanMs),phaseCP95MsDelta:x(R.stats.p95Ms-I.stats.p95Ms)}},contextQuotaTrace:{inputQuota:G,finalInputUsage:K,totalQuotaOverflows:W,meanTtftMs:ae,turns:U},compressionComparison:te,webmcpBenchmark:re};return a?.({phase:`export`,pct:96,label:`Persisting telemetry dossier to EdgeLearningEngineDB...`}),await ee($),a?.({phase:`complete`,pct:100,label:`Chrome EPP Contention & WebMCP Telemetry Suite Complete`}),$}finally{if(q&&typeof q.destroy==`function`){try{q.destroy()}catch{}q=null}!T&&d()&&l(!1)}}function R(e){return String(e).replace(/&/g,`&amp;`).replace(/</g,`&lt;`).replace(/>/g,`&gt;`).replace(/"/g,`&quot;`).replace(/'/g,`&#39;`)}async function z(){let e=(typeof self<`u`?self:window)?.LanguageModel||window?.LanguageModel;if(!e)return`unavailable (API absent)`;try{if(typeof e.availability==`function`)try{let t=await e.availability({expectedInputs:[{type:`text`,languages:[`en`]}],expectedOutputs:[{type:`text`,languages:[`en`]}]});return String(t||`unavailable`)}catch{return String(await e.availability()||`unavailable`)}if(typeof e.capabilities==`function`){let t=await e.capabilities();return String(t?.available||`unavailable`)}}catch{}return`unavailable`}function B(e,t=`ms`){return`${e>0?`+`:``}${e.toFixed(2)} ${t}`}function V(t){let{onClose:r,presetId:i,presetLabel:a,presetType:o,postToPlayer:s,benchTransport:c,webMcpHandle:l}=t,u=document.createElement(`div`);u.className=`ast-diagnostics-drawer`,u.style.cssText=`padding: 1rem 1.25rem; background: #07090e; color: #e2e8f0; font-size: 0.8rem; border-bottom: 1px solid #1e293b;`;let d=!1,m=null,h=null,g=null,_=null,v=null,y=`probing...`,b=``,x=``,S=!1;function C(){try{let e=window.__getSwfDebugReport;if(typeof e!=`function`)return null;let t=e();return!t||typeof t!=`object`||t.error?null:t}catch{return null}}function w(){let e=[`448 KB WASM SoA`];if(typeof performance<`u`&&performance.memory){let t=(performance.memory.usedJSHeapSize/1048576).toFixed(1);e.push(`JS Heap ${t} MB`)}let t=typeof navigator<`u`?navigator:{};return typeof t.deviceMemory==`number`&&e.push(`${t.deviceMemory} GB RAM`),typeof t.hardwareConcurrency==`number`&&e.push(`${t.hardwareConcurrency}T CPU`),e.join(` · `)}function T(){let e=h?.hardwareProfile||g;if(!e)return`Probing GPU adapter, display refresh (Hz), OS/CPU & WebNN...`;let t=e.gpuDescription||e.gpuDevice||e.gpuVendor||(e.gpuBackend===`unavailable`?`No WebGPU/WebGL2 adapter`:`Adapter unknown`),n=e.gpuBackend?e.gpuBackend:e.webgpuSupported?`webgpu`:`webgl2`,r=typeof e.gpuMaxBufferSizeMb==`number`?` · MaxBuf ${e.gpuMaxBufferSizeMb} MB`:``,i=e.estimatedRefreshHz?`${e.estimatedRefreshHz}Hz`:`60Hz`,a=e.vsyncBudgetMs?`${e.vsyncBudgetMs.toFixed(2)}ms`:`16.67ms`,o=e.screenResolution||`n/a`,s=typeof e.devicePixelRatio==`number`?` @${e.devicePixelRatio}x`:``,c=[e.osPlatform?`${e.osPlatform}${e.osPlatformVersion?` ${e.osPlatformVersion}`:``}`:null,e.cpuArchitecture?`${e.cpuArchitecture}${e.cpuBitness?`-${e.cpuBitness}`:``}`:null].filter(Boolean).join(` `),l=e.webnnAvailable?`WebNN: ON`:`WebNN: OFF`;return`${c?`${c} · `:``}GPU[${n}]: ${t}${r} · Display: ${o}${s} (${i} / ${a}) · ${l}`}function E(){let e=n(`app_perf_hud_enabled`)===`true`,t=n(`app_hud_verbosity`)||`minimal`,r=n(`app_frame_budget_alert`)===`true`,s=n(`app_target_fps`)||`adaptive`,c=f(),p=o===`Sim`,S=h?.compressionComparison||_,E=h?.webmcpBenchmark||v,D=h?.contentionPhases,O=h?.contextQuotaTrace,A=D?.vsyncBudgetMs??h?.hardwareProfile?.vsyncBudgetMs??g?.vsyncBudgetMs??16.67,j=D?.severeDropThresholdMs??Number((A*1.15).toFixed(2));u.innerHTML=`
      <!-- Header -->
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; padding-bottom:10px; margin-bottom:12px; border-bottom:1px solid #1e293b;">
        <div style="min-width:0;">
          <div style="font-size:0.68rem; font-weight:700; letter-spacing:0.06em; text-transform:uppercase; color:#64748b; font-family:ui-monospace, monospace;">
            Lumina Telemetry &amp; Chrome EPP Field Test Bed · ${p?`:Sim`:`:`+R(o)} · ${R(i)}
          </div>
          <div style="display:flex; align-items:baseline; gap:10px; flex-wrap:wrap; margin-top:2px;">
            <strong style="font-size:0.96rem; color:#f8fafc; letter-spacing:-0.01em;">
              Hardware Budget, On-Device AI Contention &amp; WebMCP Dossier
            </strong>
            <span style="font-size:0.74rem; color:#94a3b8; font-family:ui-monospace, monospace; font-variant-numeric:tabular-nums;">
              ${R(w())}
            </span>
          </div>
          <div style="font-size:0.71rem; color:#38bdf8; font-family:ui-monospace, monospace; font-variant-numeric:tabular-nums; margin-top:3px;">
            ${R(T())}
          </div>
        </div>

        <div style="display:flex; align-items:center; gap:8px; flex-shrink:0;">
          <button
            type="button"
            id="diag-btn-run-epp"
            ${d?`disabled`:``}
            style="padding:6px 12px; border-radius:6px; background:${d?`#1e293b`:`#0284c7`}; color:#ffffff; border:1px solid ${d?`#334155`:`#38bdf8`}; font-size:0.76rem; font-weight:700; cursor:${d?`wait`:`pointer`}; font-family:ui-sans-serif, system-ui, sans-serif;">
            ${d?`Running ${m?.pct??0}%...`:`Run Chrome EPP Contention Suite & Export Report`}
          </button>
          <button
            type="button"
            id="diag-btn-close"
            style="background:transparent; border:1px solid #1e293b; border-radius:6px; color:#94a3b8; font-size:0.85rem; cursor:pointer; padding:4px 9px;"
            title="Close Diagnostics">
            ✕
          </button>
        </div>
      </div>

      ${m&&d?`
        <div style="background:#0b1120; border:1px solid #0284c7; border-radius:6px; padding:10px 12px; margin-bottom:12px;">
          <div style="display:flex; justify-content:space-between; font-size:0.74rem; margin-bottom:6px; font-family:ui-monospace, monospace; font-variant-numeric:tabular-nums;">
            <span style="color:#38bdf8; font-weight:700;">${R(m.label)}</span>
            <span style="color:#f8fafc;">${m.pct}%</span>
          </div>
          <div style="width:100%; height:6px; background:#1e293b; border-radius:3px; overflow:hidden;">
            <div style="width:${m.pct}%; height:100%; background:#38bdf8; transition:width 0.2s ease;"></div>
          </div>
        </div>
      `:``}

      ${b?`
        <div style="background:#0b1120; border:1px solid #1e293b; border-left:3px solid #34d399; padding:7px 10px; margin-bottom:12px; font-size:0.74rem; color:#cbd5e1; font-family:ui-monospace, monospace;">
          ${R(b)}
        </div>
      `:``}

      <!-- Primary Capability Strip -->
      <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(220px, 1fr)); gap:10px; margin-bottom:12px;">
        <div style="background:#0b1120; border:1px solid #1e293b; border-radius:6px; padding:9px 11px;">
          <div style="font-size:0.68rem; color:#64748b; text-transform:uppercase; font-weight:700; letter-spacing:0.04em;">
            Chrome Prompt API (LanguageModel)
          </div>
          <div style="font-size:0.9rem; font-weight:700; color:${y===`readily`||y===`available`?`#34d399`:`#fbbf24`}; font-family:ui-monospace, monospace; margin-top:3px;">
            ${R(y)}
          </div>
          <div style="font-size:0.7rem; color:#94a3b8; margin-top:2px;">
            Tier: ${R(h?.promptApiStatus.activeTier||`auto (Nano -> WebLLM -> Tier 3)`)}
          </div>
        </div>

        <div style="background:#0b1120; border:1px solid #1e293b; border-radius:6px; padding:9px 11px;">
          <div style="display:flex; justify-content:space-between; align-items:center;">
            <span style="font-size:0.68rem; color:#64748b; text-transform:uppercase; font-weight:700; letter-spacing:0.04em;">
              WebMCP Tool Surface
            </span>
            <button type="button" id="diag-btn-test-mcp" style="background:#111827; border:1px solid #334155; color:#38bdf8; border-radius:4px; padding:2px 7px; font-size:0.68rem; font-weight:700; cursor:pointer;">
              Ping Tools
            </button>
          </div>
          <div style="font-size:0.9rem; font-weight:700; color:${c.surface===`unavailable`?`#94a3b8`:`#34d399`}; font-family:ui-monospace, monospace; margin-top:3px;">
            ${R(c.surface)}
          </div>
          <div style="font-size:0.7rem; color:#94a3b8; margin-top:2px; font-family:ui-monospace, monospace;">
            ${l?.tools?.length||3} tools (${l?.registered?R(l.mode):`local harness`})
          </div>
        </div>

        <div style="background:#0b1120; border:1px solid #1e293b; border-radius:6px; padding:9px 11px;">
          <div style="font-size:0.68rem; color:#64748b; text-transform:uppercase; font-weight:700; letter-spacing:0.04em;">
            AST vs JSON Compression
          </div>
          <div style="font-size:0.9rem; font-weight:700; color:#38bdf8; font-family:ui-monospace, monospace; font-variant-numeric:tabular-nums; margin-top:3px;">
            ${S?`${S.astVsJsonByteSavingsPct}% bytes · ${S.astVsJsonTokenSavingsPct}% tokens`:`Computing...`}
          </div>
          <div style="font-size:0.7rem; color:#94a3b8; margin-top:2px; font-family:ui-monospace, monospace; font-variant-numeric:tabular-nums;">
            ${S?`.ast ${S.astBytes}B · .astb ${S.astbBytes}B · JSON ${S.jsonBytes}B`:R(a)}
          </div>
        </div>
      </div>

      <!-- Canvas Vector HUD & Frame Budget Controls (Preserved Existing Controls) -->
      <div style="background:#0b1120; border:1px solid #1e293b; border-radius:6px; padding:9px 11px; display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:10px; margin-bottom:12px;">
        <div style="display:flex; align-items:center; gap:14px; flex-wrap:wrap;">
          <label style="display:inline-flex; align-items:center; gap:6px; cursor:pointer; font-size:0.76rem; font-weight:600; color:#cbd5e1;">
            <input type="checkbox" id="diag-toggle-hud" ${e?`checked`:``} style="cursor:pointer; width:15px; height:15px;" />
            <span>Vector Canvas HUD (<strong style="color:${e?`#38bdf8`:`#64748b`};">${e?`ON`:`OFF`}</strong>)</span>
          </label>

          <div style="display:inline-flex; align-items:center; gap:6px;">
            <label for="diag-select-verbosity" style="font-size:0.72rem; color:#94a3b8; font-weight:600;">Detail:</label>
            <select id="diag-select-verbosity" style="padding:3px 7px; border-radius:4px; background:#07090e; color:#f8fafc; border:1px solid #334155; font-size:0.74rem; cursor:pointer;">
              <option value="minimal" ${t===`minimal`?`selected`:``}>Minimal (FPS &amp; VM ms)</option>
              <option value="graph" ${t===`graph`?`selected`:``}>Vector Sparkline</option>
              <option value="full" ${t===`full`?`selected`:``}>Full Telemetry</option>
            </select>
          </div>

          <div style="display:inline-flex; align-items:center; gap:6px;">
            <label for="diag-select-fps" style="font-size:0.72rem; color:#94a3b8; font-weight:600;">FPS Cap:</label>
            <select id="diag-select-fps" style="padding:3px 7px; border-radius:4px; background:#07090e; color:#f8fafc; border:1px solid #334155; font-size:0.74rem; cursor:pointer;">
              <option value="adaptive" ${s===`adaptive`?`selected`:``}>Adaptive (60-240Hz)</option>
              <option value="120" ${s===`120`?`selected`:``}>120Hz ProMotion</option>
              <option value="60" ${s===`60`?`selected`:``}>Locked 60 FPS</option>
              <option value="30" ${s===`30`?`selected`:``}>Eco 30 FPS</option>
            </select>
          </div>

          <label style="display:inline-flex; align-items:center; gap:6px; cursor:pointer; font-size:0.76rem; font-weight:600; color:#cbd5e1;">
            <input type="checkbox" id="diag-toggle-budget" ${r?`checked`:``} style="cursor:pointer; width:15px; height:15px;" />
            <span>16.6ms Alarm (<strong style="color:${r?`#f87171`:`#64748b`};">${r?`ON`:`OFF`}</strong>)</span>
          </label>
        </div>

        <button type="button" id="diag-btn-ping" style="padding:4px 9px; border-radius:4px; background:#111827; color:#38bdf8; border:1px solid #334155; font-size:0.72rem; font-weight:700; cursor:pointer;">
          Ping Frame Budget
        </button>
      </div>

      ${D?`
        <!-- Empirical 3-Phase Contention Metrics -->
        <div style="background:#0b1120; border:1px solid #1e293b; border-radius:6px; padding:10px 12px; margin-bottom:10px;">
          <div style="display:flex; justify-content:space-between; align-items:baseline; margin-bottom:8px; flex-wrap:wrap; gap:6px;">
            <span style="font-size:0.72rem; font-weight:700; text-transform:uppercase; letter-spacing:0.04em; color:#94a3b8;">
              3-Phase 60 FPS GPU/NPU Contention Trace
            </span>
            <span style="font-size:0.72rem; font-family:ui-monospace, monospace; font-variant-numeric:tabular-nums; color:#38bdf8;">
              ΔMean(B-A): ${B(D.deltas.phaseBMeanMsDelta)} · Δp95(B-A): ${B(D.deltas.phaseBP95MsDelta)} · ΔMean(C-A): ${B(D.deltas.phaseCMeanMsDelta)}
            </span>
          </div>

          <div style="overflow-x:auto;">
            <table style="width:100%; border-collapse:collapse; font-size:0.73rem; font-family:ui-monospace, monospace; font-variant-numeric:tabular-nums;">
              <thead>
                <tr style="border-bottom:1px solid #1e293b; color:#64748b; text-align:right;">
                  <th style="text-align:left; padding:4px 6px;">Phase</th>
                  <th style="padding:4px 6px;">Samples</th>
                  <th style="padding:4px 6px;">Mean</th>
                  <th style="padding:4px 6px;">p95</th>
                  <th style="padding:4px 6px;">p99</th>
                  <th style="padding:4px 6px;">Max</th>
                  <th style="padding:4px 6px;">&gt;${A.toFixed(2)}ms</th>
                  <th style="padding:4px 6px;">Drops (&gt;${j.toFixed(2)}ms)</th>
                  <th style="padding:4px 6px;">FPS</th>
                  <th style="padding:4px 6px;">VM ms</th>
                </tr>
              </thead>
              <tbody>
                ${[{name:`A · Baseline`,p:D.phaseABaseline},{name:`B · Concurrent`,p:D.phaseBConcurrent},{name:`C · Recovery`,p:D.phaseCRecovery}].map(({name:e,p:t})=>{let n=t.stats.rawVsyncOverruns??t.stats.framesOver16_67ms,r=t.stats.rawVsyncOverrunPct??t.stats.overBudgetPct,i=t.stats.severeFrameDrops??0,a=t.stats.severeFrameDropPct??0;return`
                  <tr style="border-bottom:1px solid #111827; text-align:right; color:#e2e8f0;">
                    <td style="text-align:left; padding:5px 6px; font-weight:700; color:#f8fafc;">${e}</td>
                    <td style="padding:5px 6px;">${t.stats.sampleCount}</td>
                    <td style="padding:5px 6px;">${t.stats.meanMs.toFixed(2)}ms</td>
                    <td style="padding:5px 6px;">${t.stats.p95Ms.toFixed(2)}ms</td>
                    <td style="padding:5px 6px;">${t.stats.p99Ms.toFixed(2)}ms</td>
                    <td style="padding:5px 6px;">${t.stats.maxMs.toFixed(2)}ms</td>
                    <td style="padding:5px 6px; color:${n>0?`#fbbf24`:`#34d399`};">${n} (${r}%)</td>
                    <td style="padding:5px 6px; color:${i>0?`#f87171`:`#34d399`};">${i} (${a}%)</td>
                    <td style="padding:5px 6px; color:#38bdf8;">${t.stats.estimatedFps.toFixed(1)}</td>
                    <td style="padding:5px 6px;">${t.stats.meanComputeMs.toFixed(3)}ms</td>
                  </tr>
                `}).join(``)}
              </tbody>
            </table>
          </div>
        </div>
      `:``}

      <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(300px, 1fr)); gap:10px; margin-bottom:10px;">
        <!-- Quota & Socratic Telemetry Card -->
        <div style="background:#0b1120; border:1px solid #1e293b; border-radius:6px; padding:10px 12px;">
          <div style="font-size:0.72rem; font-weight:700; text-transform:uppercase; letter-spacing:0.04em; color:#94a3b8; margin-bottom:6px;">
            Context Window, TTFT &amp; session.clone()
          </div>
          ${O?`
            <div style="font-size:0.73rem; font-family:ui-monospace, monospace; font-variant-numeric:tabular-nums; color:#cbd5e1; margin-bottom:6px;">
              Context: ${O.finalInputUsage??`N/A`} / ${O.inputQuota??`N/A`} · Overflows: ${O.totalQuotaOverflows} · Mean TTFT: ${O.meanTtftMs??`N/A`} ms · Clone: ${h?.promptApiStatus.cloneLatencyMs!==null&&h?.promptApiStatus.cloneLatencyMs!==void 0?`${h.promptApiStatus.cloneLatencyMs} ms`:`N/A`}
            </div>
            <div style="font-size:0.71rem; font-family:ui-monospace, monospace; font-variant-numeric:tabular-nums; color:#94a3b8;">
              ${O.turns.map(e=>`T${e.turn}(${e.promptRole}): ${e.ttftMs}ms TTFT / ${e.durationMs}ms total · ${e.inputUsage??`N/A`}/${e.inputQuota??`N/A`} tok · ${e.outputBytes}B`).join(`<br/>`)}
            </div>
          `:`
            <div style="font-size:0.74rem; color:#64748b;">
              Run the contention suite to log live <code>contextWindow</code>/<code>contextUsage</code>, <code>contextoverflow</code>, <code>session.clone()</code>, and per-turn TTFT metrics.
            </div>
          `}
        </div>

        <!-- WebMCP Round-Trip Telemetry Card -->
        <div style="background:#0b1120; border:1px solid #1e293b; border-radius:6px; padding:10px 12px;">
          <div style="font-size:0.72rem; font-weight:700; text-transform:uppercase; letter-spacing:0.04em; color:#94a3b8; margin-bottom:6px;">
            WebMCP Actuation &amp; Payload Reduction
          </div>
          ${E?`
            <div style="font-size:0.73rem; font-family:ui-monospace, monospace; font-variant-numeric:tabular-nums; color:#cbd5e1; line-height:1.55;">
              <div>ast_read_state: <strong>${E.readLatencyMs}ms</strong> · ast_set_var: <strong>${E.setVarLatencyMs}ms</strong> · ast_dispatch_action: <strong>${E.dispatchLatencyMs}ms</strong></div>
              <div>Payload: <strong>${E.mcpPayloadBytes} B</strong> MCP JSON vs <strong>${E.rawSvgBytes} B</strong> SVG DOM (<strong style="color:#34d399;">${E.domPayloadReductionPct}% smaller</strong>)</div>
              <div>[min, max] Clamping Guard (<code>${R(E.sampleVarTested||`none`)}</code>): <strong style="color:${E.clampingVerified?`#34d399`:`#f87171`};">${E.clampingVerified?`PASS`:`FAIL`}</strong>${E.clampingTrace?` · ${R(String(E.clampingTrace.unclampedInput))} &rarr; ${R(String(E.clampingTrace.clampedOutput))}`:``}</div>
            </div>
          `:`
            <div style="font-size:0.74rem; color:#64748b;">
              Click <strong>Ping Tools</strong> or run the contention suite to measure WebMCP tool round-trip latency and SVG DOM payload savings.
            </div>
          `}
        </div>
      </div>

      <!-- Export Actions Footer -->
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; padding-top:8px; border-top:1px solid #1e293b;">
        <span style="font-size:0.71rem; color:#64748b; font-family:ui-monospace, monospace;">
          ${h?`Last dossier: ${R(h.generatedAtIso)} · Saved in EdgeLearningEngineDB`:`Zero network egress · Saved locally in EdgeLearningEngineDB`}
        </span>

        <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
          ${C()?`
            <button type="button" id="diag-btn-copy-swf" style="padding:4px 10px; border-radius:4px; background:#0b1120; color:#fbbf24; border:1px solid #b45309; font-size:0.72rem; font-weight:700; cursor:pointer;">
              Copy SWF Debug JSON
            </button>
          `:``}
          <button type="button" id="diag-btn-export-md" ${h?``:`disabled`} style="padding:4px 10px; border-radius:4px; background:#0b1120; color:${h?`#38bdf8`:`#475569`}; border:1px solid ${h?`#0284c7`:`#1e293b`}; font-size:0.72rem; font-weight:700; cursor:${h?`pointer`:`not-allowed`};">
            Export .md Dossier
          </button>
          <button type="button" id="diag-btn-export-json" ${h?``:`disabled`} style="padding:4px 10px; border-radius:4px; background:#0b1120; color:${h?`#34d399`:`#475569`}; border:1px solid ${h?`#059669`:`#1e293b`}; font-size:0.72rem; font-weight:700; cursor:${h?`pointer`:`not-allowed`};">
            Export .json Telemetry
          </button>
          <button type="button" id="diag-btn-copy-md" ${h?``:`disabled`} style="padding:4px 10px; border-radius:4px; background:#0b1120; color:${h?`#e2e8f0`:`#475569`}; border:1px solid #334155; font-size:0.72rem; font-weight:700; cursor:${h?`pointer`:`not-allowed`};">
            Copy Markdown
          </button>
        </div>
      </div>

      ${x?`
        <div style="margin-top:10px; background:#0b1120; border:1px solid #334155; border-radius:6px; padding:8px 10px;">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
            <span style="font-size:0.7rem; font-weight:700; text-transform:uppercase; letter-spacing:0.04em; color:#fbbf24; font-family:ui-monospace, monospace;">
              Live SWF VM Debug Snapshot
            </span>
            <button type="button" id="diag-btn-download-swf" style="padding:2px 8px; border-radius:4px; background:#111827; color:#fbbf24; border:1px solid #b45309; font-size:0.68rem; font-weight:700; cursor:pointer;">
              Download .json
            </button>
          </div>
          <textarea id="diag-swf-json-box" readonly rows="6" style="width:100%; box-sizing:border-box; background:#07090e; color:#cbd5e1; border:1px solid #1e293b; border-radius:4px; padding:6px 8px; font-family:ui-monospace, monospace; font-size:0.7rem; resize:vertical;">${R(x)}</textarea>
        </div>
      `:``}
    `,k()}async function D(){if(!d){d=!0,b=``,m={phase:`init`,pct:2,label:`Initializing 3-phase empirical contention harness...`},u.isConnected&&E();try{let e=await L({transport:c,sceneId:i,onProgress:e=>{m=e,u.isConnected&&E()}});h=e,_=e.compressionComparison,v=e.webmcpBenchmark,y=e.promptApiStatus.availability,b=`Dossier captured & saved in EdgeLearningEngineDB. Exporting Markdown + JSON telemetry...`;let t=e.generatedAtIso.replace(/[:.]/g,`-`).slice(0,19),n=P(e);I(`chrome-epp-telemetry-${i}-${t}.md`,n,`text/markdown;charset=utf-8`),setTimeout(()=>{I(`chrome-epp-telemetry-${i}-${t}.json`,JSON.stringify(e,null,2),`application/json;charset=utf-8`)},150)}catch(e){b=`Telemetry suite aborted: ${e?.message||`Unexpected error`}`}finally{if(d=!1,!u.isConnected)return;E()}}}function k(){u.querySelector(`#diag-btn-close`)?.addEventListener(`click`,r);let t=u.querySelector(`#diag-toggle-hud`),n=u.querySelector(`#diag-select-verbosity`),a=u.querySelector(`#diag-select-fps`),o=u.querySelector(`#diag-toggle-budget`),l=u.querySelector(`#diag-btn-ping`),d=()=>{let r=!!t?.checked,i=n?.value||`minimal`,c=!!o?.checked,l=a?.value||`adaptive`;e(`app_perf_hud_enabled`,String(r)),e(`app_hud_verbosity`,i),e(`app_frame_budget_alert`,String(c)),e(`app_target_fps`,l),s({type:`SET_PERF_HUD`,enabled:r,mode:i,strictAlarm:c}),s({type:`SET_TARGET_FPS`,fps:l===`adaptive`?0:parseInt(l,10)}),window.dispatchEvent(new CustomEvent(`app-setting-changed`,{detail:{key:`app_perf_hud_enabled`,value:r}}))};t?.addEventListener(`change`,()=>{d(),E()}),n?.addEventListener(`change`,d),a?.addEventListener(`change`,d),o?.addEventListener(`change`,()=>{d(),E()}),l?.addEventListener(`click`,()=>{d(),l&&(l.textContent=`Synchronized`,setTimeout(()=>{l.isConnected&&(l.textContent=`Ping Frame Budget`)},1400))}),u.querySelector(`#diag-btn-test-mcp`)?.addEventListener(`click`,async()=>{b=`Executing WebMCP tool ping across active stage...`,E();try{v=await p(c.mcpTransport,c.mcpTools),b=`WebMCP verified: read=${v.readLatencyMs}ms, set_var=${v.setVarLatencyMs}ms, dispatch=${v.dispatchLatencyMs}ms (${v.domPayloadReductionPct}% smaller than SVG DOM).`}catch(e){b=`WebMCP ping note: ${e?.message||`Stage unavailable`}`}u.isConnected&&E()}),u.querySelector(`#diag-btn-run-epp`)?.addEventListener(`click`,()=>{D()}),u.querySelector(`#diag-btn-export-md`)?.addEventListener(`click`,()=>{if(!h)return;let e=h.generatedAtIso.replace(/[:.]/g,`-`).slice(0,19);I(`chrome-epp-telemetry-${h.sceneId}-${e}.md`,P(h),`text/markdown;charset=utf-8`)}),u.querySelector(`#diag-btn-export-json`)?.addEventListener(`click`,()=>{if(!h)return;let e=h.generatedAtIso.replace(/[:.]/g,`-`).slice(0,19);I(`chrome-epp-telemetry-${h.sceneId}-${e}.json`,JSON.stringify(h,null,2),`application/json;charset=utf-8`)}),u.querySelector(`#diag-btn-copy-md`)?.addEventListener(`click`,async()=>{if(h)try{await navigator.clipboard?.writeText(P(h)),b=`Markdown dossier copied to clipboard.`,u.isConnected&&E()}catch{b=`Clipboard unavailable in this frame; use Export .md Dossier.`,u.isConnected&&E()}}),u.querySelector(`#diag-btn-copy-swf`)?.addEventListener(`click`,async()=>{let e=C();if(!e){b=`No active SWF VM detected in the current stage.`,u.isConnected&&E();return}x=JSON.stringify(e,null,2);try{await navigator.clipboard?.writeText(x),b=`SWF debug snapshot copied to clipboard (and shown below).`}catch{b=`Clipboard blocked in preview iframe — select & copy the SWF debug JSON below.`}u.isConnected&&E();let t=u.querySelector(`#diag-swf-json-box`);t&&(t.focus(),t.select())}),u.querySelector(`#diag-btn-download-swf`)?.addEventListener(`click`,()=>{if(!x)return;let e=new Date().toISOString().replace(/[:.]/g,`-`).slice(0,19);I(`swf-debug-${i}-${e}.json`,x,`application/json;charset=utf-8`)})}if(E(),Promise.all([z(),A(),F(),O()]).then(([e,t,n,r])=>{y=e,_=t,g=r,n&&!h&&(h=n),u.isConnected&&E()}).catch(()=>{}),t.autoRunBenchmark&&!S){S=!0;let e=()=>{u.isConnected&&(t.onAutoRunConsumed?.(),D())};typeof requestAnimationFrame==`function`?requestAnimationFrame(()=>setTimeout(e,50)):setTimeout(e,50)}return u}export{V as default,V as renderEppDiagnosticsDrawer};