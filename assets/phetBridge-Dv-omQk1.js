import{v as e}from"./cartridge-vault-D2YPK9Kj.js";var t=`AGFzbQEAAAABGgRgAn9/AX9gA39/fwF/YAN/f38AYAJ/fwF9AwYFAAECAAMFAwEAEAd9BgZtZW1vcnkCABFkZWNvZGVfc3dmX2hlYWRlcgAADXNjYW5fc3dmX3RhZ3MAAR1iYXRjaF9jb252ZXJ0X3R3aXBzX3RvX3BpeGVscwACEHNjYW5fcGhldF9zdHJlYW0AAxljb21wdXRlX2NvbXByZXNzaW9uX3JhdGlvAAQKiggFtAIDB38DfQd/IAFBFUgEQEEADwsgAC0AACEFIABBAWotAAAhBiAAQQJqLQAAIQdBACECIAZB1wBGIAdB0wBGcQRAIAVBxgBGBEBBASECBSAFQcMARgRAQQIhAgUgBUHaAEYEQEEDIQILCwsLIAJBAEYEQEEADwsgAEEDai0AACEDIABBBGooAgAhBEEAIAI2AgBBBCADNgIAQQggBDYCACAAQQhqLQAAIQ0gDUEDdiEIIAhBBGxBBWohDiAOQQdqQQhuIQ5DAABIRCEJQwAA8EMhCiAAQQhqIA5qIQ0gDUEBai0AALMhCyALQwAAgD9dBEBDAADAQSELCyANQQJqLwEAIQwgDEEBSARAQQEhDAtBDCAJOAIAQRAgCjgCAEEUIAs4AgBBGCAMNgIAQSwgDjYCAEEBC78CAQt/IAAgAWohAyAAIAJqIQRBACEIQQAhCUEAIQpBACELQQAhDEGWmiQhDQJAA0AgA0ECaiAESw0BIAMvAQAhBSAFQQZ2IQYgBUE/cSEHIANBAmohAyAHQT9GBEAgA0EEaiAESw0CIAMoAgAhByADQQRqIQMLIAxBAWohDCAGQQBGDQEgBkEBRgRAIAtBAWohCwsgBkECRiAGQRZGciAGQSBGciAGQdMARnIEQCAIQQFqIQgLIAZBLkYgBkHUAEZyBEAgCUEBaiEJCyAGQQxGIAZBO0ZyBEAgCkEBaiEKCyAGQQlGBEAgAyAESQRAIAMtAABBEHQgA0EBai0AAEEIdHIgA0ECai0AAHIhDQsLIAMgB2ohAwwACwtBHCAINgIAQSAgCTYCAEEkIAo2AgBBKCANNgIAQSwgDDYCACAMC0kCA38BfUEAIQMCQANAIAMgAk8NASAAIANBBGxqIQQgASADQQRsaiEFIAQoAgCyQ83MTD2UIQYgBSAGOAIAIANBAWohAwwACwsLmAIBBX8gACECIAAgAWohA0EAIQRBACEFAkADQCACIANPDQEgAi0AACEGIAZB7wBGIAZBzwBGcgRAIAJBAmogA0kEQCACQQFqLQAAQegARiACQQJqLQAAQe0ARnEEQCAEQQFyIQQLCwsgBkH3AEYgBkHXAEZyBEAgAkEDaiADSQRAIAJBAWotAABB4QBGIAJBAmotAABB9gBGIAJBA2otAABB5QBGcXEEQCAEQQJyIQQLCwsgBkHwAEYgBkHQAEZyBEAgAkEHaiADSQRAIAJBAWotAABB8gBGIAJBAmotAABB7wBGIAJBA2otAABB8ABGcXEEQCAFQQFqIQULCwsgAkEBaiECDAALC0EwIAQ2AgBBNCAFNgIAIAQLLQEBfSAAQQFIBEBDAAAAAA8LQwAAyEIgACABa7MgALOVlCECQTggAjgCACACCw==`,n=class n{static instance=null;isReady=!1;exports=null;memory=null;u8View=null;i32View=null;f32View=null;STREAM_BUFFER_PTR=65536;STREAM_WINDOW_BYTES=344064;constructor(){this.init().catch(e=>console.warn(`[Transpiler WASM Bridge] Init notice:`,e))}static getInstance(){return n.instance||(n.instance=new n,typeof window<`u`&&(window.ASTTranspilerWasmBridge=n.instance)),n.instance}async init(){if(this.isReady)return!0;try{let n=null;if(typeof atob==`function`){let e=atob(t),r=e.length;n=new Uint8Array(r);for(let t=0;t<r;t++)n[t]=e.charCodeAt(t)}else typeof Buffer<`u`&&(n=Buffer.from(t,`base64`));if((!n||n.length===0)&&typeof fetch==`function`&&typeof window<`u`&&window.location?.protocol!==`file:`){let t=Array.from(new Set([e(`/player/wasm/ast-transpiler-engine.wasm`),`./player/wasm/ast-transpiler-engine.wasm`,`./wasm/ast-transpiler-engine.wasm`]));for(let e of t)try{let t=await fetch(e);if(t.ok){let e=await t.arrayBuffer();n=new Uint8Array(e);break}}catch{}}let r=await WebAssembly.instantiate(n),i=r.instance||r;return this.exports=i.exports,this.memory=this.exports.memory,this.u8View=new Uint8Array(this.memory.buffer),this.i32View=new Int32Array(this.memory.buffer),this.f32View=new Float32Array(this.memory.buffer),this.isReady=!0,typeof window<`u`&&(window.ASTTranspilerWasmBridge=this),!0}catch(e){return console.warn(`WASM Transpiler initialization notice, falling back to JS:`,e),this.isReady=!1,!1}}getWindowCapacity(){return this.memory?Math.min(this.STREAM_WINDOW_BYTES,Math.max(0,this.memory.buffer.byteLength-this.STREAM_BUFFER_PTR)):0}decodeSwfHeader(e){if(!this.isReady||!this.exports||!this.memory||!this.u8View)return null;let t=e instanceof Uint8Array?e:new Uint8Array(e);if(t.length<21)return null;let n=this.getWindowCapacity();if(n<64)return null;let r=Math.min(t.length,n);if(this.u8View.set(t.subarray(0,r),this.STREAM_BUFFER_PTR),!this.exports.decode_swf_header(this.STREAM_BUFFER_PTR,r))return null;let i=this.i32View[0];return{signature:i===1?`FWS`:i===2?`CWS`:i===3?`ZWS`:`UNKNOWN`,version:this.i32View[1],fileLength:this.i32View[2],width:this.f32View[3],height:this.f32View[4],frameRate:this.f32View[5],frameCount:this.i32View[6],headerLength:8+this.i32View[11]+4}}scanSwfTags(e,t=21){if(!this.isReady||!this.exports||!this.memory||!this.u8View)return null;let n=e instanceof Uint8Array?e:new Uint8Array(e),r=this.getWindowCapacity();if(r<64)return null;let i=Math.min(n.length,r);return this.u8View.set(n.subarray(0,i),this.STREAM_BUFFER_PTR),{tagCount:this.exports.scan_swf_tags(this.STREAM_BUFFER_PTR,Math.min(t,i),i),shapeCount:this.i32View[7],morphCount:this.i32View[8],actionCount:this.i32View[9],bgColor:`#`+(this.i32View[10]&0xffffff).toString(16).padStart(6,`0`)}}scanPhetStream(e){if(!this.isReady||!this.exports||!this.memory||!this.u8View)return null;let t=typeof e==`string`?new TextEncoder().encode(e):e instanceof Uint8Array?e:new Uint8Array(e),n=this.getWindowCapacity();if(n<=0)return null;let r=0,i=0;for(let e=0;e<t.length;e+=Math.max(1,n-64)){let a=Math.min(t.length,e+n),o=a-e;if(this.u8View.set(t.subarray(e,a),this.STREAM_BUFFER_PTR),r|=this.exports.scan_phet_stream(this.STREAM_BUFFER_PTR,o),i+=this.i32View[13],a>=t.length)break}return{mask:r,isCircuit:!!(r&1),isWave:!!(r&2),propertyCount:i}}computeCompressionRatio(e,t){return this.isReady&&this.exports?this.exports.compute_compression_ratio(e,t):e<=0?0:(e-t)/e*100}}.getInstance(),r=/[\u202A-\u202E\u2066-\u2069]/g,i={amp:`&`,lt:`<`,gt:`>`,quot:`"`,apos:`'`,nbsp:` `,ndash:`–`,mdash:`—`,times:`×`,divide:`÷`,minus:`−`,plusmn:`±`,deg:`°`,bull:`•`,hellip:`…`,lsquo:`‘`,rsquo:`’`,ldquo:`“`,rdquo:`”`,copy:`©`,reg:`®`,trade:`™`,pi:`π`,Omega:`Ω`,Sigma:`Σ`,sigma:`σ`,Delta:`Δ`,Phi:`Φ`,Epsilon:`Ε`,radic:`√`,rarr:`→`,larr:`←`,laquo:`«`,raquo:`»`,micro:`µ`,mu:`μ`,lambda:`λ`,theta:`θ`,alpha:`α`,beta:`β`,gamma:`γ`,sup2:`²`,sup3:`³`,frac12:`½`,infin:`∞`,le:`≤`,ge:`≥`,ne:`≠`};function a(e){return!e||typeof e!=`string`?``:e.replace(/&(?:#(\d+)|#[xX]([0-9a-fA-F]+)|([a-zA-Z][a-zA-Z0-9]+));/g,(e,t,n,r)=>{if(t!==void 0){let n=parseInt(t,10);return n>0&&n<=1114111&&!(n>=55296&&n<=57343)?String.fromCodePoint(n):e}if(n!==void 0){let t=parseInt(n,16);return t>0&&t<=1114111&&!(t>=55296&&t<=57343)?String.fromCodePoint(t):e}return r&&Object.prototype.hasOwnProperty.call(i,r)?i[r]:e})}function o(e){return!e||typeof e!=`string`?``:e.replace(r,``)}function s(e){return!e||typeof e!=`string`?``:o(a(e)).replace(/\u00A0/g,` `).replace(/\s+/g,` `).trim()}function c(e){return o(String(e??``)).replace(/&/g,`&amp;`).replace(/</g,`&lt;`).replace(/>/g,`&gt;`).replace(/"/g,`&quot;`).replace(/'/g,`&#39;`)}function l(e){return o(String(e??``)).replace(/\\/g,`\\\\`).replace(/"/g,`\\"`).replace(/[\r\n]+/g,` `)}function u(e,t,n){if(t<0||t>=e.length||e[t]!==`{`)return null;let r=Math.min(e.length,t+n),i=0,a=!1,o=``,s=!1;for(let n=t;n<r;n++){let r=e[n];if(a)s?s=!1:r===`\\`?s=!0:r===o&&(a=!1);else if(r===`"`||r===`'`)a=!0,o=r;else if(r===`{`)i++;else if(r===`}`&&(i--,i===0))return e.slice(t,n+1)}return null}function d(e,t){let n=`phet.chipper.${t}`,r=0;for(;r<e.length;){let t=e.indexOf(n,r);if(t===-1)return-1;let i=t+n.length;for(;i<e.length&&/\s/.test(e[i]);)i++;if(e[i]===`=`){for(i++;i<e.length&&/\s/.test(e[i]);)i++;if(e[i]===`{`)return i}r=t+n.length}return-1}function f(e,t){let n=`phet.chipper.${t}`,r=0;for(;r<e.length;){let t=e.indexOf(n,r);if(t===-1)return null;let i=t+n.length;for(;i<e.length&&/\s/.test(e[i]);)i++;if(e[i]===`=`){for(i++;i<e.length&&/\s/.test(e[i]);)i++;let t=e[i];if(t===`"`||t===`'`){let n=``,r=!1;i++;let a=Math.min(e.length,i+256);for(;i<a;i++){let a=e[i];if(r)n+=a,r=!1;else if(a===`\\`)r=!0;else if(a===t)return n;else n+=a}}}r=t+n.length}return null}var p=/^[a-z]{2,3}(?:[_-][a-zA-Z0-9]{2,4})?$/,m=/^(?:JOIST|SCENERY_PHET|SUN|TAMBO|VEGAS|MOBIUS|GRIDDLE|TWIXT|BAMBOO)\//i;function h(e,t){let n=`phet.chipper.${t}`,r=0;for(;r<e.length;){let t=e.indexOf(n,r);if(t===-1)return-1;let i=t+n.length;for(;i<e.length&&/\s/.test(e[i]);)i++;if(e[i]===`=`){for(i++;i<e.length&&/\s/.test(e[i]);)i++;if(i<e.length)return i}r=t+n.length}return-1}function g(e,t,n){if(t<0||t>=e.length)return null;let r=e[t];if(r!==`'`&&r!==`"`)return null;let i=``,a=t+1,o=Math.min(e.length,t+n*2+64);for(;a<o&&i.length<n;){let t=e[a];if(t===r)return i;if(t===`\\`&&a+1<o){let t=e[a+1];if(t===`n`){i+=`
`,a+=2;continue}if(t===`r`){i+=`\r`,a+=2;continue}if(t===`t`){i+=`	`,a+=2;continue}if(t===`u`&&a+5<o){let t=e.slice(a+2,a+6);if(/^[0-9a-fA-F]{4}$/.test(t)){i+=String.fromCharCode(parseInt(t,16)),a+=6;continue}}i+=t,a+=2}else i+=t,a++}return i.length>0?i:null}function _(e,t,n,r){let i=[],a=[],o=[],c,l=Math.min(e.length,t+2500),u=e.indexOf(`})(`,t);if(u===-1||u>l)return{locales:i,sampleStrings:a,screenNames:o};let d=u+3;for(;d<l&&/\s/.test(e[d]);)d++;let f=g(e,d,262144);if(!f)return{locales:i,sampleStrings:a,screenNames:o};let h=[],_=``,v=``,y=``,b=0,x=f.length,S=n||`en`,C=r?`${r.toUpperCase()}/`:``,w=()=>{let e=``;for(;b<x;){let t=f.charCodeAt(b);if(t<33||t>42&&t<91||t>96)e+=f[b++];else if(t===96&&b+1<x)e+=f[b+1],b+=2;else break}return e},T=e=>{if(y=e,!(_===S||i.length>0&&_===i[0]&&!i.includes(S))||!v||m.test(v))return;let t=!C||v.toUpperCase().startsWith(C),n=v.indexOf(`/`),r=n===-1?v:v.slice(n+1);if(!c&&t&&/^[^.]+\.title$/i.test(r)&&!/a11y|dialog|accordion|preferences/i.test(r)){let t=s(e);t&&(c=t)}if(t&&/^screen\.[a-zA-Z0-9_-]+$/i.test(r)&&o.length<6){let t=s(e);t&&!o.includes(t)&&o.push(t)}if(a.length<12&&t&&!/a11y|keyboardHelp|preferences|accessible|credits/i.test(r)){let t=s(e);t.length>=2&&t.length<=48&&!t.includes(`{`)&&!t.includes(`<`)&&!t.includes(`->`)&&!a.includes(t)&&a.push(t)}};for(;b<x;){let e=f.charCodeAt(b++);if(e===33)h.push(w());else if(e===34)h.push(w()+`/`);else if(e===35)h.push(w()+`.`);else if(e===36)h.pop();else if(e===37)h.pop(),h.push(w());else if(e===38)h.pop(),h.push(w()+`/`);else if(e===39)h.pop(),h.push(w()+`.`);else if(e===40)_=w();else if(e===41)v=h.join(``);else if(e!==42){if(e===91||e===92||e===93)T(w());else if(e===94)T(y);else if(e===95){let e=w();p.test(e)&&!i.includes(e)&&i.length<128&&i.push(e)}}}return{locales:i,chipperTitle:c,sampleStrings:a,screenNames:o}}function v(e,t,n){let r=[],i=[],a=[],o,c=h(e,`strings`);if(c===-1)return{locales:r,sampleStrings:i,screenNames:a};if(e[c]===`(`)return _(e,c,t,n);if(e[c]!==`{`)return{locales:r,sampleStrings:i,screenNames:a};let l=c,u=Math.min(e.length,l+25e5),d=0,f=!1,g=``,v=!1,y=``,b=!1,x=!1,S=null,C=-1,w=t||`en`;for(let t=l;t<u;t++){let n=e[t];if(f)v?(b&&(y+=n),v=!1):n===`\\`?v=!0:n===g?(f=!1,b&&(b=!1,x=!0)):b&&y.length<24&&(y+=n);else if(d===1&&!x&&(n===`"`||n===`'`))f=!0,g=n,y=``,b=!0;else if(n===`"`||n===`'`)f=!0,g=n;else{if(d===1&&x){if(/\s/.test(n)||n===`:`)continue;if(n===`{`){p.test(y)&&(r.includes(y)||r.push(y),S===null&&(y===w||r.length===1)&&(C=t)),x=!1,d++;continue}x=!1}if(n===`{`)d++;else if(n===`}`&&(d===2&&C!==-1&&S===null&&(S=e.slice(C,Math.min(t+1,C+65536)),C=-1),d--,d===0))break}}let T=e=>e.replace(/\\u([0-9a-fA-F]{4})/g,(e,t)=>String.fromCharCode(parseInt(t,16))).replace(/\\"/g,`"`).replace(/\\'/g,`'`).replace(/\\\\/g,`\\`);if(S){let e=S.match(/["'][^"']*\.title["']\s*:\s*\{\s*["']value["']\s*:\s*["']((?:[^"'\\]|\\.)+)["']/i),t=e?null:S.match(/["'][^"']*\.title["']\s*:\s*["']((?:[^"'\\]|\\.)+)["']/i),r=e?.[1]||t?.[1];r&&(o=s(T(r)));let a=n?`${n.toUpperCase()}/`:``,c=e=>{if(i.length>=24)return;let t=s(T(e));t.length>=2&&t.length<=48&&!t.includes(`{`)&&!t.includes(`<`)&&!t.includes(`->`)&&!i.includes(t)&&i.push(t)},l=/["']([A-Za-z0-9_/-]+\/[A-Za-z0-9_.-]+)["']\s*:\s*\{\s*["']value["']\s*:\s*["']((?:[^"'\\]|\\.){2,64})["']/g,u;for(;(u=l.exec(S))!==null&&i.length<24;){let e=u[1];m.test(e)||a&&!e.toUpperCase().startsWith(a)||/a11y|keyboardHelp|preferences|accessible|credits|license|updates|terms|privacy/i.test(e)||c(u[2])}if(i.length<12){let e=/["']([A-Za-z0-9_-]+\/[A-Za-z0-9_.-]+)["']\s*:\s*["']((?:[^"'\\]|\\.){2,64})["']/g;for(;(u=e.exec(S))!==null&&i.length<24;){let e=u[1];m.test(e)||a&&!e.toUpperCase().startsWith(a)||/a11y|keyboardHelp|preferences|accessible|credits|license|updates|terms|privacy|\.title$/i.test(e)||c(u[2])}}if(i.length===0){let e=/["']value["']\s*:\s*["']((?:[^"'\\]|\\.){2,48})["']/g;for(;(u=e.exec(S))!==null&&i.length<12;)c(u[1])}}return{locales:r,chipperTitle:o,sampleStrings:i,screenNames:a}}function y(e){return!e||typeof e!=`string`?!1:e.includes(`phet.chipper`)||e.includes(`phetio`)||e.includes(`phetsims`)||e.includes(`phet-io`)||e.includes(`PhET Interactive Simulations`)}function b(e,t=`simulation.html`){let n=`HTML5 Interactive Simulation`,r=t.match(/_([a-z]{2,3}(?:[_-][A-Za-z0-9]{2,4})?)\.(?:html?|phet)$/i),i=r&&r[1].toLowerCase()!==`all`?r[1]:void 0,a=t.replace(/_(?:all|[a-z]{2,3}(?:[_-][A-Za-z0-9]{2,4})?)\.(?:html?|phet)$/i,``).replace(/\.(?:html?|json|phet)$/i,``).toLowerCase(),o=`1.0.0`,c=[],l=e.slice(0,32768).match(/<title[^>]*>([\s\S]*?)<\/title>/i);if(l&&l[1]){let e=s(l[1]).replace(/\s*[-–—|]\s*PhET\b.*$/i,``).replace(/\bPhET\s+Interactive\s+Simulations?\b/gi,``).trim();e&&(n=e)}let m=f(e,`project`),h=f(e,`version`),g=f(e,`locale`),_=f(e,`brand`)||void 0,y,b,x,S=d(e,`packageObject`);if(S!==-1){let t=u(e,S,32768);if(t){let e=t.match(/(?:^|[{,\s])["']?name["']?\s*:\s*["']([^"']+)["']/),n=t.match(/(?:^|[{,\s])["']?version["']?\s*:\s*["']([^"']+)["']/),r=t.match(/(?:^|[{,\s])["']?requirejsNamespace["']?\s*:\s*["']([^"']+)["']/);e&&e[1]&&(y=s(e[1])),n&&n[1]&&(b=s(n[1])),r&&r[1]&&(x=s(r[1]))}}if(!y||!b){let t=d(e,`buildInfo`);if(t!==-1){let n=u(e,t,8192);if(n){if(!y){let e=n.match(/(?:^|[{,\s])["']?name["']?\s*:\s*["']([^"']+)["']/);e&&e[1]&&(y=s(e[1]))}if(!b){let e=n.match(/(?:^|[{,\s])["']?version["']?\s*:\s*["']([^"']+)["']/);e&&e[1]&&(b=s(e[1]))}}}}let C=(g&&p.test(g)?g:void 0)||i;C&&!c.includes(C)&&c.push(C);let w=v(e,C,x);for(let e of w.locales)c.includes(e)||c.push(e);if(c.length===0){let t=d(e,`localeData`);if(t!==-1){let n=u(e,t,32768);if(n){let e=/["']([a-z]{2,3}(?:[_-][A-Za-z0-9]{2,4})?)["']\s*:\s*\{/g,t;for(;(t=e.exec(n))!==null;)p.test(t[1])&&!c.includes(t[1])&&c.push(t[1])}}}let T=!!(y||b||m||h||g||w.locales.length>0);if(y)a=y.toLowerCase();else if(m)a=s(m).toLowerCase();else if(!T){let t=e.slice(0,16384).match(/["'](?:simName|name)["']\s*:\s*["']([^"']+)["']/);t&&t[1]&&(a=s(t[1]).toLowerCase())}if(b)o=b;else if(h)o=s(h);else if(!T){let t=e.slice(0,16384).match(/["']version["']\s*:\s*["']([^"']+)["']/);t&&t[1]&&(o=s(t[1]))}return n===`HTML5 Interactive Simulation`&&w.chipperTitle&&(n=w.chipperTitle),c.length===0&&c.push(`en`),{title:n,simName:a,version:o,locales:c,locale:C||c[0],brand:_?s(_):void 0,requirejsNamespace:x,sampleStrings:w.sampleStrings,screenNames:w.screenNames,hasChipperMetadata:T,normalized:!0}}var x={"ohms-law":{title:`Ohm's Law (V = I × R)`,subject:`Physics`,stage:`KS3/KS4 PHYSICS`,invariants:[`Ohm's Law: I = V / R`,`Electron Drift Velocity`,`Thermal Joule Dissipation`],generateSvg:()=>`
      <svg id="stage-svg" viewBox="0 0 800 480" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg" style="background:#090d16;">
        <defs>
          <linearGradient id="phet-wire" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stop-color="#3b82f6"/>
            <stop offset="100%" stop-color="#60a5fa"/>
          </linearGradient>
          <filter id="phet-glow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="4" result="blur"/>
            <feMerge>
              <feMergeNode in="blur"/>
              <feMergeNode in="SourceGraphic"/>
            </feMerge>
          </filter>
        </defs>

        <rect width="800" height="480" fill="#090d16"/>
        <text x="400" y="42" fill="#f8fafc" font-size="22" font-weight="900" text-anchor="middle" font-family="system-ui, sans-serif">
          Interactive Lab: Ohm's Law (V = I × R)
        </text>
        <text x="400" y="68" fill="#94a3b8" font-size="13" text-anchor="middle" font-family="system-ui, sans-serif">
          Zero-bloat 3.5 KB AST Vector Invariant • Pure W3C SVG
        </text>

        <!-- Circuit Wire Loop -->
        <rect x="140" y="110" width="520" height="260" rx="24" fill="none" stroke="#334155" stroke-width="12"/>
        <rect id="active-wire" x="140" y="110" width="520" height="260" rx="24" fill="none" stroke="url(#phet-wire)" stroke-width="4" stroke-dasharray="16 12"/>

        <!-- Battery (Voltage Source) -->
        <g id="battery-unit" transform="translate(90, 200)">
          <rect width="100" height="80" rx="8" fill="#1e293b" stroke="#3b82f6" stroke-width="3"/>
          <rect x="35" y="-12" width="30" height="12" rx="3" fill="#60a5fa"/>
          <text x="50" y="44" fill="#38bdf8" font-size="18" font-weight="900" text-anchor="middle" font-family="monospace">12.0 V</text>
          <text x="50" y="64" fill="#94a3b8" font-size="11" font-weight="700" text-anchor="middle">VOLTAGE (V)</text>
        </g>

        <!-- Resistor Unit -->
        <g id="resistor-unit" transform="translate(360, 92)">
          <rect width="80" height="36" rx="6" fill="#1e293b" stroke="#f59e0b" stroke-width="3"/>
          <line x1="20" y1="6" x2="20" y2="30" stroke="#ef4444" stroke-width="4"/>
          <line x1="34" y1="6" x2="34" y2="30" stroke="#10b981" stroke-width="4"/>
          <line x1="48" y1="6" x2="48" y2="30" stroke="#f59e0b" stroke-width="4"/>
          <line x1="62" y1="6" x2="62" y2="30" stroke="#eab308" stroke-width="4"/>
          <text x="40" y="-10" fill="#facc15" font-size="14" font-weight="900" text-anchor="middle" font-family="monospace">4.0 Ω</text>
        </g>

        <!-- Lightbulb / Load -->
        <g id="lightbulb" transform="translate(620, 205)">
          <circle cx="40" cy="35" r="32" fill="rgba(250, 204, 21, 0.2)" stroke="#facc15" stroke-width="3" filter="url(#phet-glow)"/>
          <path d="M 28 35 Q 40 15 52 35" fill="none" stroke="#fef08a" stroke-width="3"/>
          <text x="40" y="85" fill="#fde047" font-size="12" font-weight="800" text-anchor="middle">LOAD</text>
        </g>

        <!-- Dynamic Current Display Readout -->
        <g transform="translate(250, 400)">
          <rect width="300" height="55" rx="10" fill="#0f172a" stroke="#22c55e" stroke-width="2"/>
          <text x="150" y="24" fill="#86efac" font-size="11" font-weight="800" text-anchor="middle" letter-spacing="1">CALCULATED CURRENT (I = V / R)</text>
          <text id="current-readout" x="150" y="46" fill="#22c55e" font-size="20" font-weight="900" text-anchor="middle" font-family="monospace">
            I = 3.00 Amperes
          </text>
        </g>
      </svg>
    `,generateAst:()=>`
      (:scene :id "phet-ohms-law" :title "Ohm's Law Circuit Lab" :stage "KS3/KS4 PHYSICS" :duration 12.0
        (:static (
          (:element :target "#battery-unit" :cache true)
          (:element :target "#resistor-unit" :cache true)
        ))
        (:actors (
          (:actor :target "#active-wire" :kinematic true :will-change true)
          (:actor :target "#current-readout" :kinematic true)
          (:actor :target "#lightbulb" :kinematic true :will-change true)
        ))
        (:subtitles (
          (:start 0.00 :end 3.50 :en "Ohm's Law governs electrical circuits: current is proportional to voltage and inversely proportional to resistance." :es "La ley de Ohm rige los circuitos: la corriente es proporcional al voltaje e inversamente a la resistencia.")
          (:start 3.50 :end 7.50 :en "As voltage increases, more electric potential pushes electrons rapidly through the conductor." :es "Al aumentar el voltaje, mayor potencial empuja los electrones a través del conductor.")
          (:start 7.50 :end 12.00 :en "Increasing resistance restricts electron drift velocity, dissipating thermal energy in the lattice." :es "Aumentar la resistencia restringe la velocidad de los electrones disipando energía térmica.")
        ))
        (:keyframes (
          (:t 0.00 :title "Equilibrium Current" :rule "V = 12V, R = 4Ω -> I = 3.0A")
          (:t 0.35 :title "Voltage Surge" :rule "V rises -> Current vector scales linearly")
          (:t 0.70 :title "Resistance Imbalance" :rule "R quadruples -> Current drops precipitously")
          (:t 1.00 :title "Conservation Verified" :rule "P = V × I power dissipation constant")
        ))
        (:bindings (
          (:target "#active-wire" :attr "stroke-dashoffset" :expr "t * -380")
          (:target "#current-readout" :attr "textContent" :expr "'I = ' + ((12 + Math.sin(t * Math.PI * 2) * 6) / 4).toFixed(2) + ' Amperes'")
          (:target "#lightbulb" :attr "opacity" :expr "0.4 + 0.6 * ((12 + Math.sin(t * Math.PI * 2) * 6) / 18)")
        ))
      )
    `},faraday:{title:`Faraday's Electromagnetic Induction`,subject:`Physics`,stage:`KS4 PHYSICS`,invariants:[`Faraday's Law: E = -N(ΔΦ/Δt)`,`Lenz's Law`,`Magnetic Dipole Flux`],generateSvg:()=>`
      <svg id="stage-svg" viewBox="0 0 800 480" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg" style="background:#090d16;">
        <rect width="800" height="480" fill="#090d16"/>
        <text x="400" y="42" fill="#f8fafc" font-size="22" font-weight="900" text-anchor="middle">
          Interactive Lab: Faraday's Law &amp; Electromagnetic Flux
        </text>
        <text x="400" y="68" fill="#94a3b8" font-size="13" text-anchor="middle">
          Magnetic Induction: Changing flux creates induced electromotive force (EMF)
        </text>

        <!-- Copper Solenoid Coil Loops -->
        <g id="solenoid-coil" transform="translate(380, 160)">
          <path d="M 0 0 C 40 -30, 40 110, 0 80 M 30 0 C 70 -30, 70 110, 30 80 M 60 0 C 100 -30, 100 110, 60 80 M 90 0 C 130 -30, 130 110, 90 80" 
                fill="none" stroke="#f97316" stroke-width="8" stroke-linecap="round"/>
          <text x="60" y="125" fill="#fdba74" font-size="13" font-weight="800" text-anchor="middle">4-Turn Solenoid</text>
        </g>

        <!-- Moving Bar Magnet -->
        <g id="bar-magnet" transform="translate(180, 175)">
          <!-- North Pole -->
          <rect x="0" y="0" width="80" height="50" rx="4" fill="#ef4444"/>
          <text x="40" y="32" fill="#ffffff" font-size="20" font-weight="900" text-anchor="middle">N</text>
          <!-- South Pole -->
          <rect x="80" y="0" width="80" height="50" rx="4" fill="#3b82f6"/>
          <text x="120" y="32" fill="#ffffff" font-size="20" font-weight="900" text-anchor="middle">S</text>
        </g>

        <!-- Galvanometer Meter -->
        <g id="galvanometer" transform="translate(580, 260)">
          <circle cx="60" cy="60" r="50" fill="#1e293b" stroke="#64748b" stroke-width="4"/>
          <line x1="60" y1="60" x2="60" y2="25" stroke="#ef4444" stroke-width="3" stroke-linecap="round" id="meter-needle"/>
          <circle cx="60" cy="60" r="6" fill="#f8fafc"/>
          <text x="60" y="90" fill="#94a3b8" font-size="10" font-weight="800" text-anchor="middle">GALVANOMETER</text>
          <text x="60" y="104" fill="#38bdf8" font-size="11" font-weight="900" text-anchor="middle" id="emf-val">0.0 mV</text>
        </g>

        <!-- Invariant Equation Bar -->
        <g transform="translate(200, 400)">
          <rect width="400" height="50" rx="8" fill="#0f172a" stroke="#f97316" stroke-width="1.5"/>
          <text x="200" y="32" fill="#fb923c" font-size="16" font-weight="900" text-anchor="middle">
            Ε = -N × (ΔΦ / Δt)
          </text>
        </g>
      </svg>
    `,generateAst:()=>`
      (:scene :id "phet-faraday" :title "Faraday's Electromagnetic Induction" :stage "KS4 PHYSICS" :duration 14.0
        (:static (
          (:element :target "#solenoid-coil" :cache true)
          (:element :target "#galvanometer" :cache true)
        ))
        (:actors (
          (:actor :target "#bar-magnet" :kinematic true :will-change true)
          (:actor :target "#meter-needle" :kinematic true :will-change true)
          (:actor :target "#emf-val" :kinematic true)
        ))
        (:subtitles (
          (:start 0.00 :end 4.00 :en "Michael Faraday discovered that moving a magnet through a wire coil induces electric current." :es "Faraday descubrió que mover un imán a través de una bobina induce corriente eléctrica.")
          (:start 4.00 :end 8.50 :en "The faster the magnetic flux changes (dΦ/dt), the greater the induced electromotive force." :es "Cuanto más rápido cambia el flujo magnético, mayor es la fuerza electromotriz inducida.")
          (:start 8.50 :end 14.00 :en "Lenz's Law ensures the induced magnetic field opposes the original motion, conserving energy." :es "La ley de Lenz asegura que el campo inducido se opone al movimiento, conservando energía.")
        ))
        (:keyframes (
          (:t 0.00 :title "Rest Position" :rule "No movement -> Zero magnetic flux change (EMF = 0)")
          (:t 0.35 :title "North Pole Entry" :rule "Flux increases -> Positive induced current")
          (:t 0.70 :title "Core Saturation" :rule "Inside coil center -> Flux derivative peaks")
          (:t 1.00 :title "Reversal" :rule "Withdrawing magnet -> Current reverses direction")
        ))
        (:bindings (
          (:target "#bar-magnet" :attr "transform" :expr "'translate(' + (180 + Math.sin(t * Math.PI * 2) * 160) + ', 175)'")
          (:target "#meter-needle" :attr "transform" :expr "'rotate(' + (Math.cos(t * Math.PI * 2) * 45) + ' 60 60)'")
          (:target "#emf-val" :attr "textContent" :expr "(Math.cos(t * Math.PI * 2) * 14.2).toFixed(1) + ' mV'")
        ))
      )
    `},"acid-base":{title:`Acid-Base Solutions & pH Scale`,subject:`Chemistry`,stage:`KS3/KS4 CHEMISTRY`,invariants:[`pH = -log10[H3O+]`,`Autoionization of Water: Kw = [H3O+][OH-] = 10^-14`,`Litmus Indicator Spectra`],generateSvg:()=>`
      <svg id="stage-svg" viewBox="0 0 800 480" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg" style="background:#090d16;">
        <rect width="800" height="480" fill="#090d16"/>
        <text x="400" y="42" fill="#f8fafc" font-size="22" font-weight="900" text-anchor="middle">
          Interactive Lab: Acid-Base Equilibrium &amp; pH Scale
        </text>
        <text x="400" y="68" fill="#94a3b8" font-size="13" text-anchor="middle">
          Hydronium [H₃O⁺] vs Hydroxide [OH⁻] Ion Balance
        </text>

        <!-- Beaker Container -->
        <g transform="translate(180, 130)">
          <path d="M 0 0 L 0 220 C 0 240, 20 250, 40 250 L 220 250 C 240 250, 260 240, 260 220 L 260 0" 
                fill="none" stroke="#94a3b8" stroke-width="5" stroke-linecap="round"/>
          <!-- Fluid level -->
          <rect id="beaker-fluid" x="5" y="60" width="250" height="185" rx="8" fill="#3b82f6" opacity="0.65"/>
          <text x="130" y="160" fill="#ffffff" font-size="18" font-weight="900" text-anchor="middle" id="fluid-label">Pure Water (pH 7.0)</text>
        </g>

        <!-- Digital pH Probe Meter -->
        <g id="ph-probe" transform="translate(480, 140)">
          <rect width="180" height="120" rx="12" fill="#1e293b" stroke="#38bdf8" stroke-width="2"/>
          <rect x="20" y="20" width="140" height="50" rx="6" fill="#090d16"/>
          <text x="90" y="55" fill="#38bdf8" font-size="28" font-weight="900" text-anchor="middle" font-family="monospace" id="ph-val">
            pH 7.0
          </text>
          <text x="90" y="98" fill="#94a3b8" font-size="11" font-weight="700" text-anchor="middle">DIGITAL pH SENSOR</text>
        </g>

        <!-- Spectrum Gradient Bar -->
        <g transform="translate(150, 400)">
          <defs>
            <linearGradient id="ph-spectrum" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stop-color="#ef4444"/> <!-- Acid red -->
              <stop offset="50%" stop-color="#22c55e"/> <!-- Neutral green -->
              <stop offset="100%" stop-color="#8b5cf6"/> <!-- Base purple -->
            </linearGradient>
          </defs>
          <rect width="500" height="20" rx="10" fill="url(#ph-spectrum)"/>
          <text x="10" y="42" fill="#ef4444" font-size="12" font-weight="800">Acidic (pH 0)</text>
          <text x="250" y="42" fill="#22c55e" font-size="12" font-weight="800" text-anchor="middle">Neutral (7)</text>
          <text x="490" y="42" fill="#a78bfa" font-size="12" font-weight="800" text-anchor="end">Alkaline (14)</text>
        </g>
      </svg>
    `,generateAst:()=>`
      (:scene :id "phet-acid-base" :title "Acid-Base Solutions & pH Scale" :stage "KS3/KS4 CHEMISTRY" :duration 12.0
        (:static (
          (:element :target "#ph-probe" :cache true)
        ))
        (:actors (
          (:actor :target "#ph-val" :kinematic true)
          (:actor :target "#beaker-fluid" :kinematic true :will-change true)
        ))
        (:subtitles (
          (:start 0.00 :end 3.80 :en "Pure water has a neutral pH of 7.0 where hydronium [H3O+] equals hydroxide [OH-]." :es "El agua pura tiene un pH neutro de 7.0 donde los iones hidronio equivalen a hidróxido.")
          (:start 3.80 :end 8.00 :en "Adding acid increases hydronium ion concentration, dropping the logarithmic pH scale towards 1." :es "Añadir ácido aumenta la concentración de hidronio, bajando la escala logarítmica de pH hacia 1.")
          (:start 8.00 :end 12.00 :en "Adding alkali introduces excess OH- ions, driving the solution towards deep purple pH 14." :es "Añadir álcali introduce exceso de iones OH-, llevando la solución hacia pH 14.")
        ))
        (:keyframes (
          (:t 0.00 :title "Neutral Baseline" :rule "pH = 7.00, [H3O+] = 1.0 × 10^-7 M")
          (:t 0.35 :title "Acidic Influx" :rule "Strong acid addition -> pH drops to 2.4")
          (:t 0.70 :title "Neutralization" :rule "Titration equivalence point restored")
          (:t 1.00 :title "Basic Threshold" :rule "Hydroxide excess -> pH rises to 12.1")
        ))
        (:bindings (
          (:target "#ph-val" :attr "textContent" :expr "'pH ' + (7.0 - Math.sin(t * Math.PI * 2) * 5.2).toFixed(1)")
          (:target "#beaker-fluid" :attr "fill" :expr "(7.0 - Math.sin(t * Math.PI * 2) * 5.2) < 6 ? '#ef4444' : ((7.0 - Math.sin(t * Math.PI * 2) * 5.2) > 8 ? '#8b5cf6' : '#22c55e')")
        ))
      )
    `},pendulum:{title:`Pendulum Harmonic Lab`,subject:`Physics`,stage:`KS3/KS4 PHYSICS`,invariants:[`Period Invariance: T = 2π√(L/g)`,`Mass Independence`,`Conservation of Mechanical Energy`],generateSvg:()=>`
      <svg id="stage-svg" viewBox="0 0 800 480" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg" style="background:#090d16;">
        <rect width="800" height="480" fill="#090d16"/>
        <text x="400" y="42" fill="#f8fafc" font-size="22" font-weight="900" text-anchor="middle">
          Interactive Lab: Pendulum Harmonic Oscillator
        </text>
        <text x="400" y="68" fill="#94a3b8" font-size="13" text-anchor="middle">
          Simple Harmonic Motion &amp; Period Invariance: T = 2π√(L / g)
        </text>

        <!-- Pivot Support -->
        <rect x="360" y="90" width="80" height="12" rx="4" fill="#475569"/>
        <circle cx="400" cy="96" r="6" fill="#f59e0b"/>

        <!-- Oscillating String & Bob -->
        <g id="pendulum-arm">
          <line x1="400" y1="96" x2="400" y2="310" stroke="#94a3b8" stroke-width="3" id="string-line"/>
          <circle cx="400" cy="310" r="24" fill="#3b82f6" stroke="#60a5fa" stroke-width="3" id="bob-circle"/>
          <text x="400" y="316" fill="#ffffff" font-size="12" font-weight="900" text-anchor="middle">1.5 kg</text>
        </g>

        <!-- Energy Telemetry Card -->
        <g transform="translate(560, 150)">
          <rect width="180" height="130" rx="10" fill="#0f172a" stroke="#334155" stroke-width="1.5"/>
          <text x="90" y="24" fill="#cbd5e1" font-size="11" font-weight="800" text-anchor="middle">ENERGY EXCHANGE</text>
          <text x="20" y="55" fill="#38bdf8" font-size="12" font-weight="700">Kinetic (KE):</text>
          <text x="20" y="80" fill="#facc15" font-size="12" font-weight="700">Potential (PE):</text>
          <text x="20" y="108" fill="#4ade80" font-size="12" font-weight="900">Total (E): 15.0 J</text>
        </g>

        <text x="400" y="430" fill="#38bdf8" font-size="15" font-weight="800" text-anchor="middle">
          Invariant: Mass does not affect pendulum frequency—only length and gravity matter.
        </text>
      </svg>
    `,generateAst:()=>`
      (:scene :id "phet-pendulum" :title "Pendulum Harmonic Lab" :stage "KS3/KS4 PHYSICS" :duration 10.0
        (:static (
          (:element :target "#stage-svg text" :cache true)
        ))
        (:actors (
          (:actor :target "#pendulum-arm" :kinematic true :will-change true)
        ))
        (:subtitles (
          (:start 0.00 :end 3.50 :en "A pendulum's period depends strictly on its length and gravitational acceleration." :es "El período de un péndulo depende estrictamente de su longitud y de la gravedad.")
          (:start 3.50 :end 7.00 :en "At the highest amplitude, kinetic energy is zero and potential energy reaches maximum." :es "En la amplitud máxima, la energía cinética es cero y la energía potencial es máxima.")
          (:start 7.00 :end 10.00 :en "At the center equilibrium point, all energy converts into maximum velocity." :es "En el punto de equilibrio central, toda la energía se convierte en velocidad máxima.")
        ))
        (:keyframes (
          (:t 0.00 :title "Peak Displacement" :rule "θ = +30° -> PE maximum, KE zero")
          (:t 0.25 :title "Equilibrium Velocity" :rule "θ = 0° -> PE zero, KE maximum")
          (:t 0.50 :title "Opposite Amplitude" :rule "θ = -30° -> Complete harmonic inversion")
          (:t 1.00 :title "Harmonic Cycle" :rule "T = 2π√(L/g) cycle completed")
        ))
        (:bindings (
          (:target "#pendulum-arm" :attr "transform" :expr "'rotate(' + (Math.sin(t * Math.PI * 4) * 32) + ' 400 96)'")
        ))
      )
    `},"balancing-chemical":{title:`Balancing Chemical Equations`,subject:`Chemistry`,stage:`KS3/KS4 CHEMISTRY`,invariants:[`Conservation of Mass: Lavoisier Law`,`Stoichiometric Atom Balances`,`Mole Conservation`],generateSvg:()=>`
      <svg id="stage-svg" viewBox="0 0 800 480" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg" style="background:#090d16;">
        <rect width="800" height="480" fill="#090d16"/>
        <text x="400" y="42" fill="#f8fafc" font-size="22" font-weight="900" text-anchor="middle">
          Interactive Lab: Balancing Chemical Equations
        </text>
        <text x="400" y="68" fill="#94a3b8" font-size="13" text-anchor="middle">
          Conservation of Mass: 2 H₂ + O₂ → 2 H₂O
        </text>

        <!-- Left Pan (Reactants) -->
        <g transform="translate(120, 160)">
          <rect width="240" height="160" rx="12" fill="#1e293b" stroke="#3b82f6" stroke-width="2"/>
          <text x="120" y="30" fill="#93c5fd" font-size="14" font-weight="800" text-anchor="middle">REACTANTS</text>
          <text x="120" y="75" fill="#f8fafc" font-size="22" font-weight="900" text-anchor="middle">2 H₂ + 1 O₂</text>
          <text x="120" y="115" fill="#60a5fa" font-size="13" font-weight="700" text-anchor="middle">4 Hydrogen • 2 Oxygen</text>
        </g>

        <!-- Equal / Yield Arrow -->
        <g transform="translate(380, 220)">
          <path d="M 0 10 L 30 10 L 30 0 L 50 15 L 30 30 L 30 20 L 0 20 Z" fill="#22c55e"/>
          <text x="25" y="55" fill="#4ade80" font-size="11" font-weight="800" text-anchor="middle">BALANCED</text>
        </g>

        <!-- Right Pan (Products) -->
        <g transform="translate(440, 160)">
          <rect width="240" height="160" rx="12" fill="#1e293b" stroke="#22c55e" stroke-width="2"/>
          <text x="120" y="30" fill="#86efac" font-size="14" font-weight="800" text-anchor="middle">PRODUCTS</text>
          <text x="120" y="75" fill="#f8fafc" font-size="22" font-weight="900" text-anchor="middle">2 H₂O</text>
          <text x="120" y="115" fill="#4ade80" font-size="13" font-weight="700" text-anchor="middle">4 Hydrogen • 2 Oxygen</text>
        </g>

        <rect x="200" y="380" width="400" height="45" rx="8" fill="#0f172a" stroke="#22c55e" stroke-width="1.5"/>
        <text x="400" y="408" fill="#4ade80" font-size="15" font-weight="800" text-anchor="middle">
          Law of Conservation: Total Reactant Atoms = Total Product Atoms
        </text>
      </svg>
    `,generateAst:()=>`
      (:scene :id "phet-balancing-chemical" :title "Balancing Chemical Equations" :stage "KS3/KS4 CHEMISTRY" :duration 12.0
        (:static (
          (:element :target "#stage-svg text" :cache true)
        ))
        (:actors (
          (:actor :target "#stage-svg" :kinematic true)
        ))
        (:subtitles (
          (:start 0.00 :end 4.00 :en "Matter can neither be created nor destroyed in a chemical reaction." :es "La materia no se crea ni se destruye en una reacción química.")
          (:start 4.00 :end 8.00 :en "We adjust stoichiometric coefficients so that the number of atoms on each side matches." :es "Ajustamos los coeficientes para que el número de átomos en cada lado coincida.")
          (:start 8.00 :end 12.00 :en "Two molecules of hydrogen gas combine with one oxygen molecule to yield two water molecules." :es "Dos moléculas de hidrógeno se combinan con una de oxígeno para dar dos moléculas de agua.")
        ))
        (:keyframes (
          (:t 0.00 :title "Unbalanced State" :rule "H2 + O2 -> H2O (Oxygen atom deficit on right)")
          (:t 0.50 :title "Coefficient Increment" :rule "2 H2 + O2 -> 2 H2O stoichiometric balancing")
          (:t 1.00 :title "Conservation Verified" :rule "Mass preserved exactly: 4H + 2O = 4H + 2O")
        ))
        (:bindings (
          (:target "#stage-svg" :attr "opacity" :expr "0.95 + 0.05 * Math.sin(t * Math.PI)")
        ))
      )
    `}},S=/^(?:currentSlotIndex|snapshotsCount|zoomLevel|scroll|selectedIndex|tabIndex|pageIndex|frameIndex|sliderIndex|cursorIndex|x|y)$/i;function C(e,t,n){if(!e||typeof e!=`string`)return``;let r=e.indexOf(`phet.chipper.runWebpack`);if(r===-1){let r=e.indexOf(`id="splash"`),i=r===-1?0:Math.max(0,e.indexOf(`>`,r)+1),a=(t||(n?n.replace(/[^a-z0-9]+/gi,`_`).toUpperCase():``)).trim();if(a.length>=3){let t=[`"${a}/${n||a.toLowerCase()}/`,`'${a}/${n||a.toLowerCase()}/`,`("${a}/`,`('${a}/`];for(let n of t){let t=e.indexOf(n,i);if(t!==-1){let n=Math.max(i,t-2048);return e.slice(n,Math.min(e.length,n+12e5))}}}if(r!==-1){let t=Math.max(i,e.length-75e4);return e.slice(t)}return e.slice(0,524288)}let i=e.indexOf(`<\/script>`,r),a=i===-1?e.length:i,o=[];if(t){let e=t.toUpperCase(),n=e.replace(/_(?:DC|AC|BASICS|INTRO|LAB|VIRTUAL_LAB|EXPLORE|SINGLE|DOUBLE)$/,``);n&&n!==e&&n.length>=4&&o.push(`("${n}_COMMON")`,`('${n}_COMMON')`,`("${n}")`,`('${n}')`),o.push(`("${t}")`,`('${t}')`)}if(n){let e=n.replace(/-([a-z])/gi,(e,t)=>t.toUpperCase()),t=n.replace(/-(?:dc|ac|basics|intro|lab|virtual-lab)$/i,``);if(t&&t!==n){let e=`${t}-common`.replace(/-([a-z])/gi,(e,t)=>t.toUpperCase());o.push(`("${e}")`,`('${e}')`)}o.push(`("${e}")`,`('${e}')`,`"${n}.titleStringProperty"`,`'${n}.titleStringProperty'`)}let s=-1;for(let t of o){let n=e.indexOf(t,r);n!==-1&&n<a&&(s===-1||n<s)&&(s=n)}if(s===-1){let t=Math.max(r,a-12e5);return e.slice(t,a)}let c=Math.max(r,s-2048),l=Math.min(a,c+22e5);return e.slice(c,l)}function w(e){try{if(typeof atob==`function`){let t=atob(e),n=new Uint8Array(t.length);for(let e=0;e<t.length;e++)n[e]=t.charCodeAt(e);return new TextDecoder(`utf-8`,{fatal:!1}).decode(n)}let t=globalThis.Buffer;if(t&&typeof t.from==`function`)return t.from(e,`base64`).toString(`utf8`)}catch{return null}return null}var T=new Map([[`g`,`g`],[`defs`,`defs`],[`title`,`title`],[`desc`,`desc`],[`path`,`path`],[`rect`,`rect`],[`circle`,`circle`],[`ellipse`,`ellipse`],[`polygon`,`polygon`],[`polyline`,`polyline`],[`line`,`line`],[`text`,`text`],[`tspan`,`tspan`],[`lineargradient`,`linearGradient`],[`radialgradient`,`radialGradient`],[`stop`,`stop`],[`clippath`,`clipPath`],[`mask`,`mask`],[`pattern`,`pattern`],[`use`,`use`],[`symbol`,`symbol`],[`filter`,`filter`],[`fegaussianblur`,`feGaussianBlur`],[`feoffset`,`feOffset`],[`femerge`,`feMerge`],[`femergenode`,`feMergeNode`],[`fecolormatrix`,`feColorMatrix`],[`fecomposite`,`feComposite`],[`feblend`,`feBlend`],[`fedropshadow`,`feDropShadow`],[`feflood`,`feFlood`],[`femorphology`,`feMorphology`],[`style`,`style`]]),E=new Set([`script`,`foreignobject`,`iframe`,`object`,`embed`,`noscript`,`template`,`audio`,`video`,`canvas`,`textarea`,`xmp`]),D=new Set(`fill.fill-opacity.fill-rule.stroke.stroke-width.stroke-opacity.stroke-linecap.stroke-linejoin.stroke-miterlimit.stroke-dasharray.stroke-dashoffset.opacity.stop-color.stop-opacity.display.visibility.font-family.font-size.font-weight.font-style.text-anchor.dominant-baseline.mix-blend-mode.isolation.clip-path.clip-rule.filter.mask.transform.transform-origin.color.vector-effect.paint-order.shape-rendering`.split(`.`)),O=new Set([`path`,`rect`,`circle`,`ellipse`,`polygon`,`polyline`,`line`]),k=new Set([`lineargradient`,`radialgradient`]);function A(e){return/^[a-zA-Z_][a-zA-Z0-9_.:-]{0,120}$/.test(e)}function j(e){return/^[a-zA-Z_][a-zA-Z0-9_-]{0,80}$/.test(e)}function M(e){let t=``;for(let n=0;n<e.length;n++){let r=e.charCodeAt(n);r>32&&r!==127&&(t+=e[n].toLowerCase())}return t}function N(e){let t=M(e);return t.includes(`javascript:`)||t.includes(`vbscript:`)||t.includes(`data:`)||t.includes(`expression(`)||t.includes(`@import`)||t.includes(`http:`)||t.includes(`https:`)||t.includes(`//`)}function P(e,t,n){let r=e.toLowerCase(),i=0,a=``;for(;i<e.length;){let o=r.indexOf(`url(`,i);if(o===-1){a+=e.slice(i);break}let s=e.indexOf(`)`,o+4);if(s===-1)return null;a+=e.slice(i,o);let c=e.slice(o+4,s).trim();if((c.startsWith(`"`)&&c.endsWith(`"`)||c.startsWith(`'`)&&c.endsWith(`'`))&&(c=c.slice(1,-1).trim()),!c.startsWith(`#`))return null;let l=c.slice(1);if(!A(l))return null;let u=n.has(l)?`${t}-${l}`:l;a+=`url(#${u})`,i=s+1}return a}function F(e,t,n){let r=e.trim();return!r||r.length>256||r.includes(`<`)||r.includes(`>`)||r.includes(`{`)||r.includes(`}`)||r.includes(`;`)||r.includes(`\\`)||r.includes(`/*`)||N(r)?null:r.toLowerCase().includes(`url(`)?P(r,t,n):r}function I(e,t,n){let r=[],i,a,o=e.split(`;`);for(let e=0;e<o.length;e++){let s=o[e].trim();if(!s)continue;let c=s.indexOf(`:`);if(c<=0)continue;let l=s.slice(0,c).trim().toLowerCase();if(!D.has(l))continue;let u=F(s.slice(c+1),t,n);if(u){if((l===`opacity`||l===`fill-opacity`)&&i===void 0){let e=parseFloat(u);Number.isFinite(e)&&(i=e)}l===`fill`&&a===void 0&&(a=u),r.push({prop:l,val:u})}}return{cssText:r.map(e=>`${e.prop}:${e.val}`).join(`;`),opacity:i,fill:a,decls:r}}function L(e){let t=``,n=0;for(;n<e.length;){let r=e.indexOf(`/*`,n);if(r===-1){t+=e.slice(n);break}t+=e.slice(n,r);let i=e.indexOf(`*/`,r+2);if(i===-1)break;n=i+2}return t}function R(e,t,n,r){let i=L(e),a=[],o=0;for(;o<i.length&&a.length<128;){let e=i.indexOf(`{`,o);if(e===-1)break;let s=i.indexOf(`}`,e+1);if(s===-1)break;let c=i.slice(o,e).trim(),l=i.slice(e+1,s);if(o=s+1,!c||c.startsWith(`@`))continue;let u=[],d=c.split(`,`);for(let e=0;e<d.length;e++){let n=d[e].trim();if(n.startsWith(`.`)){let e=n.slice(1);j(e)&&(r.add(e),u.push(`.${t}-${e}`))}}if(u.length===0)continue;let f=I(l,t,n);f.cssText&&a.push(`${u.join(`,`)}{${f.cssText}}`)}return a.join(``)}function z(e){let t=[],n=0,r=e.length;for(;n<r&&t.length<64;){for(;n<r&&(e.charCodeAt(n)<=32||e[n]===`/`);)n++;if(n>=r)break;let i=n;for(;n<r;){let t=e[n];if(t===`=`||t===`/`||t===`>`||e.charCodeAt(n)<=32)break;n++}let a=e.slice(i,n);if(!a){n++;continue}for(;n<r&&e.charCodeAt(n)<=32;)n++;let o=``;if(n<r&&e[n]===`=`){for(n++;n<r&&e.charCodeAt(n)<=32;)n++;if(n<r&&(e[n]===`"`||e[n]===`'`)){let t=e[n++],i=n;for(;n<r&&e[n]!==t;)n++;o=e.slice(i,n),n<r&&e[n]===t&&n++}else{let t=n;for(;n<r&&e.charCodeAt(n)>32&&e[n]!==`/`&&e[n]!==`>`;)n++;o=e.slice(t,n)}}t.push({name:a,value:o})}return t}function ee(e){let t=[],n=0,r=e.length;for(;n<r&&t.length<16384;){let i=e.indexOf(`<`,n);if(i===-1){let r=e.slice(n);r&&t.push({type:`text`,text:r});break}if(i>n&&t.push({type:`text`,text:e.slice(n,i)}),e.startsWith(`<!--`,i)){let t=e.indexOf(`-->`,i+4);if(t===-1)break;n=t+3;continue}if(e.startsWith(`<?`,i)){let t=e.indexOf(`?>`,i+2);if(t===-1)break;n=t+2;continue}if(e.startsWith(`<![CDATA[`,i)){let t=e.indexOf(`]]>`,i+9);if(t===-1)break;n=t+3;continue}if(e.startsWith(`<!`,i)){let t=e.indexOf(`>`,i+2);if(t===-1)break;n=t+1;continue}if(e.startsWith(`</`,i)){let r=e.indexOf(`>`,i+2);if(r===-1)break;let a=e.slice(i+2,r).trim(),o=a.search(/\s/),s=(o===-1?a:a.slice(0,o)).toLowerCase();s&&t.push({type:`close`,name:s}),n=r+1;continue}let a=i+1,o=``;for(;a<r;){let t=e[a];if(o)t===o&&(o=``);else if(t===`"`||t===`'`)o=t;else if(t===`<`)break;else if(t===`>`)break;a++}if(a>=r)break;if(e[a]===`<`){n=a;continue}let s=e.slice(i+1,a);n=a+1;let c=s.trim();if(!c)continue;let l=c.endsWith(`/`),u=l?c.slice(0,-1).trim():c,d=0;for(;d<u.length&&u.charCodeAt(d)>32;)d++;let f=u.slice(0,d).toLowerCase();if(!/^[a-z][a-z0-9:-]*$/.test(f))continue;let p=u.slice(d);t.push({type:`open`,name:f,attrs:p?z(p):[],selfClosing:l})}return t}function B(e,t,n){let r=e.toLowerCase();if(!r.startsWith(`<svg`))return null;let i=4,o=``;for(;i<e.length;){let t=e[i];if(o)t===o&&(o=``);else if(t===`"`||t===`'`)o=t;else if(t===`>`)break;i++}let s=r.lastIndexOf(`</svg>`);if(i>=e.length||s<=i)return null;let l=z(e.slice(4,i)),u=e.slice(i+1,s),d=548,f=373,p=`0 0 548 373`,m=new Map;for(let e of l)m.set(e.name.toLowerCase(),e.value);let h=m.get(`viewbox`);if(h){let e=h.trim().split(/[\s,]+/).map(Number);e.length===4&&e.every(Number.isFinite)&&e[2]>0&&e[3]>0&&(p=e.join(` `),d=e[2],f=e[3])}else{let e=m.get(`width`),t=m.get(`height`);if(e&&t){let n=parseFloat(e),r=parseFloat(t);Number.isFinite(n)&&Number.isFinite(r)&&n>0&&r>0&&(d=n,f=r,p=`0 0 ${n} ${r}`)}}if(d<40||f<40)return null;let g=ee(u),_=new Set,v=new Set;{let e=[],n=!1,r=``;for(let i=0;i<g.length;i++){let a=g[i];if(a.type===`open`){if(e.length>0){!a.selfClosing&&E.has(a.name)&&e.push(a.name);continue}if(E.has(a.name)){a.selfClosing||e.push(a.name);continue}if(a.name===`style`){a.selfClosing||(n=!0,r=``);continue}if(!T.has(a.name))continue;for(let e of a.attrs)if(e.name.toLowerCase()===`id`){let t=e.value.trim();A(t)&&_.add(t)}}else if(a.type===`close`){if(e.length>0){e[e.length-1]===a.name&&e.pop();continue}n&&a.name===`style`&&(n=!1,R(r,t,_,v),r=``)}else n&&e.length===0&&(r+=a.text)}}let y=[],b=[],x=[],S=[],C,w=0,D=0,M=!1,F=``;for(let e=0;e<g.length;e++){let n=g[e];if(n.type===`open`){if(x.length>0){!n.selfClosing&&E.has(n.name)&&x.push(n.name);continue}if(E.has(n.name)){n.selfClosing||x.push(n.name);continue}if(M)continue;let e=T.get(n.name);if(!e)continue;if(n.name===`style`){n.selfClosing||(M=!0,F=``);continue}O.has(n.name)&&w++,k.has(n.name)&&D++;let r=[],i,o=null,s=!1,l=0,u;for(let e=0;e<n.attrs.length;e++){let c=n.attrs[e];if(!/^[a-zA-Z_][a-zA-Z0-9_:-]{0,64}$/.test(c.name))continue;let d=c.name.toLowerCase();if(d.startsWith(`on`)||d.startsWith(`xmlns`)||d===`srcdoc`||d===`formaction`)continue;let f=a(c.value).trim();if(d===`href`||d===`xlink:href`){if(!f.startsWith(`#`))continue;let e=f.slice(1);if(!A(e))continue;let n=_.has(e)?`#${t}-${e}`:`#${e}`;r.push({name:`href`,value:n});continue}if(d===`id`){if(!A(f))continue;r.push({name:`id`,value:`${t}-${f}`});continue}if(d===`class`){let e=f.split(/\s+/).filter(j).map(e=>v.has(e)?`${t}-${e}`:e);e.length>0&&r.push({name:`class`,value:e.join(` `)});continue}if(d===`style`){o=I(f,t,_),o.cssText&&r.push({name:`style`,value:o.cssText});continue}if(N(f))continue;let p=f;if(f.toLowerCase().includes(`url(`)){let e=P(f,t,_);if(!e)continue;p=e}if(d===`fill`&&(s=!0),(d===`opacity`||d===`fill-opacity`)&&i===void 0){let e=parseFloat(p);Number.isFinite(e)&&(i=e)}if(d===`r`||d===`rx`){let e=parseFloat(p);Number.isFinite(e)&&(l=e)}if(d===`ry`){let e=parseFloat(p);Number.isFinite(e)&&(u=e)}r.push({name:c.name,value:p})}if(!C&&n.selfClosing&&(n.name===`path`||n.name===`polygon`)){let n=o?.opacity===void 0?i===void 0?1:i:o.opacity;if(n>0&&n<.85){C=`${t}-field-0`;let i=!s&&o?.fill?o.fill:``,a=[{name:`id`,value:C}];i&&a.push({name:`fill`,value:i}),a.push({name:`opacity`,value:String(n)});for(let e of r){let t=e.name.toLowerCase();if(t!==`id`&&t!==`opacity`){if(t===`style`&&o){let e=o.decls.filter(e=>e.prop!==`fill`&&e.prop!==`opacity`&&e.prop!==`fill-opacity`).map(e=>`${e.prop}:${e.val}`).join(`;`);e&&a.push({name:`style`,value:e})}else a.push(e)}}let l=a.map(e=>` ${e.name}="${c(e.value)}"`).join(``);y.push(`<${e}${l}/>`);continue}}let d=r.map(e=>` ${e.name}="${c(e.value)}"`).join(``),f=n.selfClosing?`<${e}${d}/>`:`<${e}${d}>`;if(n.selfClosing&&(n.name===`circle`||n.name===`ellipse`)&&S.length<4){let e=u===void 0?l:u,n=Math.max(l,e)/Math.max(.1,Math.min(l,e));if(l>=3&&l<=35&&n<=2.2){let e=`${t}-actor-${S.length}`;S.push(e),y.push(`<g id="${e}">${f}</g>`);continue}}y.push(f),n.selfClosing||b.push(e)}else if(n.type===`close`){if(x.length>0){x[x.length-1]===n.name&&x.pop();continue}if(M&&n.name===`style`){M=!1;let e=R(F,t,_,v);F=``,e&&y.push(`<style>${e}</style>`);continue}let e=T.get(n.name);if(!e)continue;let r=b.lastIndexOf(e);if(r!==-1)for(;b.length>r;){let e=b.pop();y.push(`</${e}>`)}}else if(n.type===`text`){if(x.length>0)continue;M?F+=n.text:n.text.trim()&&y.push(c(a(n.text)))}}for(;b.length>0;)y.push(`</${b.pop()}>`);if(w<3)return null;let L=w+D*2;return{viewBox:p,width:d,height:f,innerSvg:y.join(``).trim(),actorIds:S,fieldId:C,richness:L,label:n}}var V=/id\s*=\s*["']splash["']|phet(?:io)?logo|phet_logo|splash|brand\/logo|loading\.\.\./i;function H(e){if(!e||/PHET_SPLASH|phet[-_]?logo|colorado\.edu|BRAND\/logo|Loading\.\.\./i.test(e))return!0;let t=/viewBox\s*=\s*["']0\s+0\s+504\s+360["']/i.test(e)||/width\s*=\s*["']504(?:px)?["']/i.test(e)&&/height\s*=\s*["']360(?:px)?["']/i.test(e);return!!(/#6ACEF5/i.test(e)&&(/#FAD61D|#FFDD00|#F2E916|#FFCF06/i.test(e)||t))}function te(e,t){if(!e||typeof e!=`string`)return[];let n=C(e,t?.requirejsNamespace,t?.simName),r=[],i=n.toLowerCase(),a=0;for(;a<i.length&&r.length<16;){let e=i.indexOf(`<svg`,a);if(e===-1)break;let t=i[e+4]||``;if(t&&!/[\s>]/.test(t)){a=e+4;continue}let o=i.indexOf(`</svg>`,e+4);if(o===-1)break;let s=o+6-e,c=n.slice(Math.max(0,e-180),e);if(s>=120&&s<=65536&&!V.test(c)){let t=n.slice(e,o+6);H(t)||r.push(t)}a=o+6}let o=/data:image\/svg\+xml;base64,([A-Za-z0-9+/=]{160,90000})/g,s;for(;(s=o.exec(n))!==null&&r.length<20;){let e=n.slice(Math.max(0,s.index-220),s.index);if(V.test(e))continue;let t=w(s[1]);if(t&&t.toLowerCase().includes(`<svg`)&&!H(t)){let e=t.toLowerCase().indexOf(`<svg`),n=t.toLowerCase().lastIndexOf(`</svg>`);if(e!==-1&&n!==-1&&n>e){let i=t.slice(e,n+6);H(i)||r.push(i)}}}if(r.length===0)return[];let c=new Set,l=[];for(let e of r){let t=`${e.length}:${e.slice(0,120)}:${e.slice(-80)}`;if(c.has(t))continue;c.add(t);let n=(e.match(/<(?:path|rect|circle|ellipse|polygon|polyline|line)\b/gi)||[]).length,r=(e.match(/<(?:linearGradient|radialGradient)\b/gi)||[]).length;n>=3&&l.push({raw:e,richness:n+r*2})}if(l.length===0)return[];l.sort((e,t)=>t.richness-e.richness);let u=l[0].richness,d=l.filter((e,t)=>t===0||e.richness>=Math.max(6,u*.35)).slice(0,3),f=[];return d.forEach((e,t)=>{let n=t===0?`Apparatus 1`:`Apparatus ${t+1}`,r=B(e.raw,`phet-v${t}`,n);r&&f.push(r)}),f}var ne=/phet(?:io)?logo|phet_logo|splash|brand|joist|keyboard|accessibility|homeScreen|navigationBar|checkbox|radioButton/i;function re(e,t){return e===`image/png`?t.startsWith(`iVBORw0KGgo`):e===`image/webp`?t.startsWith(`UklGR`):e===`image/jpeg`&&t.startsWith(`/9j/`)}function U(e,t){let n=e.match(/([a-zA-Z][a-zA-Z0-9]{2,28})_(?:png|webp|jpg|jpeg)\b/i)||e.match(/\b([a-z][a-zA-Z0-9]{2,24})(?:Image|Mipmap|Icon|Sprite)\b/);if(n&&n[1]){let e=n[1].replace(/([a-z])([A-Z])/g,`$1 $2`).replace(/^./,e=>e.toUpperCase()).trim();if(e.length>=2&&e.length<=24)return e}return`Component ${t+1}`}function ie(e,t){if(!e||typeof e!=`string`)return[];let n=C(e,t?.requirejsNamespace,t?.simName),r=[],i=new Set,a=/width\s*:\s*(\d{2,4})\s*,\s*height\s*:\s*(\d{2,4})\s*,\s*url\s*:\s*(['"])data:(image\/(?:png|webp|jpeg));base64,([A-Za-z0-9+/=]{80,22000})\3/g,o=[],s,c=0;for(;(s=a.exec(n))!==null&&c<180;){c++;let e=parseInt(s[1],10),t=parseInt(s[2],10),r=s[4],i=s[5];if(e<20||t<20||e>640||t>640||!re(r,i))continue;let a=n.slice(Math.max(0,s.index-160),s.index);if(ne.test(a))continue;let l={idx:s.index,endIdx:s.index+s[0].length,width:e,height:t,mime:r,b64:i,label:U(a,o.length)},u=o[o.length-1];u&&l.idx-u[u.length-1].endIdx<320?u.push(l):o.push([l])}for(let e of o){if(r.length>=6)break;e.sort((e,t)=>Math.abs(Math.max(e.width,e.height)-96)-Math.abs(Math.max(t.width,t.height)-96));let t=e[0],n=`${t.b64.slice(0,64)}:${t.b64.length}`;i.has(n)||(i.add(n),r.push({dataUrl:`data:${t.mime};base64,${t.b64}`,mime:t.mime,width:t.width,height:t.height,label:e[0].label===`Component 1`?U(``,r.length):e[0].label}))}if(r.length<3){let e=/(['"])data:(image\/(?:png|webp|jpeg));base64,([A-Za-z0-9+/=]{120,22000})\1/g,t=0;for(;(s=e.exec(n))!==null&&r.length<6&&t<80;){t++;let e=s[2],a=s[3];if(!re(e,a))continue;let o=n.slice(Math.max(0,s.index-160),s.index);if(ne.test(o))continue;let c=`${a.slice(0,64)}:${a.length}`;i.has(c)||(i.add(c),r.push({dataUrl:`data:${e};base64,${a}`,mime:e,width:96,height:96,label:U(o,r.length)}))}}return r}function ae(e,t){if(!e||typeof e!=`string`)return[];let n=C(e,t?.requirejsNamespace,t?.simName),r=[],i=new Set,a=/(['"])([Mm]\s*-?\d+(?:\.\d+)?[\s,]+-?\d+(?:\.\d+)?[MmLlHhVvCcSsQqTtAaZz0-9eE.,+\-\s]{44,2200})\1/g,o,s=0;for(;(o=a.exec(n))!==null&&r.length<6&&s<200;){s++;let e=o[2].trim();if(!/^[MmLlHhVvCcSsQqTtAaZz0-9eE.,+\-\s]{48,2400}$/.test(e)||(e.match(/[MmLlHhVvCcSsQqTtAaZz]/g)||[]).length<4)continue;let t=`${e.length}:${e.slice(0,60)}`;if(i.has(t))continue;i.add(t);let n=(e.match(/-?\d+(?:\.\d+)?/g)||[]).map(Number).filter(Number.isFinite);if(n.length<10)continue;let a=1/0,c=1/0,l=-1/0,u=-1/0;for(let e=0;e+1<n.length;e+=2){let t=n[e],r=n[e+1];Math.abs(t)>5e3||Math.abs(r)>5e3||(t<a&&(a=t),t>l&&(l=t),r<c&&(c=r),r>u&&(u=r))}let d=l-a,f=u-c;if(!Number.isFinite(d)||!Number.isFinite(f)||d<5||f<5)continue;let p=Math.max(d,f)*.12,m=`${(a-p).toFixed(1)} ${(c-p).toFixed(1)} ${(d+p*2).toFixed(1)} ${(f+p*2).toFixed(1)}`;r.push({d:e,viewBox:m,label:`Vector Shape ${r.length+1}`})}return r}function W(e,t){let n=Math.abs(t-e);return n<=0?1:n<=2?.05:n<=10?.1:n<=25?.25:n<=100?1:n<=1e3?5:Number((n/50).toPrecision(2))||1}function oe(e,t){let n=[],r=new Set,i=/([a-zA-Z_][a-zA-Z0-9_]+Property)\s*[:=]\s*new\s+(?:NumberProperty|Property)\(\s*([\d.\-]+)\s*(?:,\s*\{[^}]*range:\s*new\s+Range\(\s*([\d.\-]+)\s*,\s*([\d.\-]+)\s*\))?/g,a;for(;(a=i.exec(e))!==null&&n.length<5;){let e=a[1].replace(/Property$/,``);if(e&&!r.has(e)&&/^[a-zA-Z_$][a-zA-Z0-9_$]*$/.test(e)){r.add(e);let t=parseFloat(a[2]),i=a[3]===void 0?0:parseFloat(a[3]),o=a[4]===void 0?100:parseFloat(a[4]);n.push({name:e,label:e.replace(/([A-Z])/g,` $1`).replace(/^./,e=>e.toUpperCase()),defaultValue:isNaN(t)?(i+o)/2:t,min:isNaN(i)?0:i,max:isNaN(o)?100:o,step:Number(((o-i)/20).toFixed(2))||1,unit:``})}}if(n.length<5&&e.includes(`phet.chipper`)){let i=C(e,t?.requirejsNamespace,t?.simName),o=new Map,c=/(?:(?:const|let|var)\s+|[,;({\s])((?:[A-Za-z0-9_$]+\.)?[A-Z][A-Z0-9_]{2,})\s*=\s*(-?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)(?=[,;)\s}])/g;for(;(a=c.exec(i))!==null;){let e=Number(a[2]);if(Number.isFinite(e)){o.set(a[1],e);let t=a[1].lastIndexOf(`.`);t!==-1&&o.set(a[1].slice(t+1),e)}}let l=e=>{let t=e.trim();if(/^-?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(t)){let e=Number(t);return Number.isFinite(e)?e:null}if(o.has(t))return o.get(t);let n=t.lastIndexOf(`.`);if(n!==-1){let e=t.slice(n+1);if(o.has(e))return o.get(e)}return null},u=new Map,d=/([A-Za-z0-9_$]+(?:\.[A-Za-z0-9_$]+)?)\s*[:=]\s*new\s+[A-Za-z0-9_$.]+\(\s*([A-Za-z0-9_$.+-]+)\s*,\s*([A-Za-z0-9_$.+-]+)\s*\)/g;for(;(a=d.exec(i))!==null;){let e=l(a[2]),t=l(a[3]);if(e!==null&&t!==null&&t>e&&Math.abs(t-e)<=1e7){u.set(a[1],{min:e,max:t});let n=a[1].lastIndexOf(`.`);n!==-1&&u.set(a[1].slice(n+1),{min:e,max:t})}}let f=new Map,p=/([A-Za-z0-9_$]+)\s*=\s*new\s+[A-Za-z0-9_$.]+\(\s*(['"])([^'"]{1,16})\2\s*,\s*\{[^}]{0,260}visualSymbolStringProperty/g;for(;(a=p.exec(i))!==null;)f.set(a[1],s(a[3]));let m=[],h=/this\.([a-zA-Z_][a-zA-Z0-9_]+Property)\s*=\s*new\s+[A-Za-z0-9_$.]+\(\s*([^,{;]{1,80}?)\s*,\s*\{([^}]{1,520})\}/g;for(;(a=h.exec(i))!==null;){let e=a[1].replace(/Property$/,``),t=a[2].trim(),n=a[3];if(!e||r.has(e)||S.test(e)||!/^[a-zA-Z_$][a-zA-Z0-9_$]*$/.test(e)||/phetioReadOnly\s*:\s*(?:!0|true)\b/.test(n))continue;let i=null,o=null,c=n.match(/\brange\s*:\s*new\s+[A-Za-z0-9_$.]+\(\s*([A-Za-z0-9_$.+-]+)\s*,\s*([A-Za-z0-9_$.+-]+)\s*\)/);if(c)i=l(c[1]),o=l(c[2]);else{let e=n.match(/\brange\s*:\s*([A-Za-z0-9_$.]+)/);if(e){let t=e[1],n=u.get(t)||(t.includes(`.`)?u.get(t.slice(t.lastIndexOf(`.`)+1)):void 0);n&&(i=n.min,o=n.max)}}if(i===null||o===null||!(o>i))continue;let d=l(t);(d===null||d<i||d>o)&&(d=Number((i+(o-i)*.35).toFixed(2)));let p=``,h=n.match(/\bunits\s*:\s*([A-Za-z0-9_$]+)/);if(h&&f.has(h[1]))p=f.get(h[1]);else{let e=n.match(/\bunits\s*:\s*(['"])([^'"]{1,14})\1/);e&&(p=s(e[2]))}let g=/phetioFeatured\s*:\s*(?:!0|true)\b/.test(n),_=n.match(/\bphetioDocumentation\s*:\s*(['"])([^'"]{4,140})\1/),v=e.replace(/([A-Z])/g,` $1`).replace(/^./,e=>e.toUpperCase()).trim();r.add(e),m.push({name:e,label:p?`${v} (${p})`:v,defaultValue:d,min:i,max:o,step:W(i,o),unit:p,featured:g,documentation:_?s(_[2]):void 0})}m.sort((e,t)=>Number(!!t.featured)-Number(!!e.featured));for(let e of m){if(n.length>=5)break;n.push(e)}if(n.length<5){let e=/(?:\.call\s*\(\s*(?:this|[a-zA-Z_$][a-zA-Z0-9_$]*)(?:\s*,\s*[a-zA-Z_$][a-zA-Z0-9_$]*)?\s*,|new\s+[A-Za-z0-9_$.]*PropertySet\s*\()\s*\{([^{}]{18,900})\}/g,t=/(?:Visible|Shown|Simulated|Potential|Concentration|Temperature|Pressure|Voltage|Current|Resistance|Velocity|Frequency|Amplitude|Speed|Zoom|Scale|Mass|Density|Energy|Gravity|Friction|Membrane|Channel|Ion|Stimul|Enzyme|Rate|Conductance|Permeability)$/i,a=/(?:Lockout|PlaybackState|AtLeastOne|Changed|Initiated|PlaybackParticles|Profiler|Bounds|Cursor|Screen|Dialog|Reset|Selected|Hovered|Focused|Audio|Sound)/i,o=/(?:Visible|Shown|Simulated|Enabled|Open|Active|Paused|Muted)$/i,s;for(;(s=e.exec(i))!==null&&n.length<5;){let e=s[1],i=/\b([a-z][a-zA-Z0-9]{3,36})\s*:\s*([^,}]{1,28})/g,c=[],u;for(;(u=i.exec(e))!==null&&c.length<16;)c.push({key:u[1],rawVal:u[2].trim()});if(!(c.length<2)&&c.some(e=>t.test(e.key)&&!a.test(e.key)))for(let e of c){if(n.length>=5)break;let i=e.key;if(r.has(i)||S.test(i)||a.test(i)||!t.test(i))continue;let s=i.replace(/Visible$|Shown$|Simulated$|ReadoutVisible$/i,``).replace(/([A-Z])/g,` $1`).replace(/^./,e=>e.toUpperCase()).trim()||i;if(o.test(i)||e.rawVal===`!0`||e.rawVal===`!1`||e.rawVal===`true`||e.rawVal===`false`){let t=e.rawVal===`!1`||e.rawVal===`false`?0:1;r.add(i),n.push({name:i,label:s,defaultValue:t,min:0,max:1,step:1,unit:``,featured:!0});continue}if(/membranePotential/i.test(i)){r.add(i),n.push({name:i,label:`Membrane Potential (mV)`,defaultValue:-65,min:-90,max:50,step:1,unit:`mV`,featured:!0});continue}let c=l(e.rawVal);if(c!==null){let e=c<0?Math.floor(c*1.5):0,t=c===0?100:Math.ceil(Math.max(Math.abs(c)*2,10));r.add(i),n.push({name:i,label:s,defaultValue:c,min:e,max:t,step:W(e,t),unit:``})}}}}}if(n.length===0){let t=/([a-zA-Z_][a-zA-Z0-9_]{2,})\s*[:=]\s*(?:new\s+Range\(\s*([\d.\-]+)\s*,\s*([\d.\-]+)\s*\)|\{\s*min:\s*([\d.\-]+)\s*,\s*max:\s*([\d.\-]+)\s*\})/g;for(;(a=t.exec(e))!==null&&n.length<4;){let e=a[1];if(!r.has(e)&&![`screenview`,`bounds`,`viewbounds`,`dimension`,`stagebounds`].includes(e.toLowerCase())){r.add(e);let t=parseFloat(a[2]||a[4]),i=parseFloat(a[3]||a[5]);!isNaN(t)&&!isNaN(i)&&i>t&&n.push({name:e,label:e.replace(/([A-Z])/g,` $1`).replace(/^./,e=>e.toUpperCase()),defaultValue:Number(((t+i)/2).toFixed(2)),min:t,max:i,step:W(t,i),unit:``})}}}return n}function se(e,t){let n=C(e,t?.requirejsNamespace,t?.simName),r=(e,t)=>{let r=new RegExp(e.source,`g`),i;for(;(i=r.exec(n))!==null;){let e=Number(i[1]);if(Number.isFinite(e)&&e!==0)return e}return t},i=/\bresting_v\s*=/.test(n)&&/\bgna\s*=/.test(n),a=Math.max(40,Math.min(100,r(/\bresting_v\s*=\s*([\d.]+)/,65))),o=-a,s=r(/\bvna\s*=\s*(-?[\d.]+)/,-115),c=r(/\bvk\s*=\s*(-?[\d.]+)/,12),l=Math.max(10,Math.min(300,r(/\bgna\s*=\s*([\d.]+)/,120))),u=Math.max(5,Math.min(150,r(/\bgk\s*=\s*([\d.]+)/,36))),d=Math.max(.05,Math.min(5,r(/\bgl\s*=\s*([\d.]+)/,.3))),f=Math.max(.2,Math.min(5,r(/\bcm\s*=\s*([\d.]+)/,1))),p=Math.max(5,Math.min(40,r(/setV\(\s*this\.getV\(\)\s*\+\s*([\d.]+)\s*\)/,15))),m=n.match(/\.m3h\s*=\s*([\d.]+)\s*\*\s*Math\.exp\(\s*-([\d.]+)\s*\*\s*Math\.pow\(\s*[^-]+-\s*([\d.]+)\s*,\s*2\s*\)\s*\)/),h=n.match(/\.n4\s*=\s*([\d.]+)\s*\*\s*Math\.exp\(\s*-1\s*\/\s*([\d.]+)\s*\*\s*Math\.pow\(\s*[^-]+-\s*([\d.]+)\s*,\s*2\s*\)\s*\)/),g=m&&Number.isFinite(Number(m[1]))?Number(m[1]):.3,_=m&&Number.isFinite(Number(m[2]))?Number(m[2]):5,v=m&&Number.isFinite(Number(m[3]))?Number(m[3]):1,y=h&&Number.isFinite(Number(h[1]))?Number(h[1]):.55,b=h&&Number.isFinite(Number(h[2]))&&Number(h[2])>.05?Number(h[2]):.55,x=h&&Number.isFinite(Number(h[3]))?Number(h[3]):1.75,S=145,w=10,T=4,E=140,D=n.indexOf(`sodiumInteriorConcentration=`);if(D!==-1){let e=n.slice(D,D+4500),t=e=>e===`,`||e===`;`||e===` `||e===`	`||e===`
`||e===`\r`,r=e=>e>=`A`&&e<=`Z`||e>=`a`&&e<=`z`||e===`_`||e===`$`,i=e=>r(e)||e>=`0`&&e<=`9`,a=(n,a)=>{let o=n+`=`,s=e.indexOf(o),c=``;for(;s!==-1;){let t=s+o.length;if(t<e.length&&r(e[t])){let n=t+1;for(;n<e.length&&i(e[n]);)n++;c=e.slice(t,n);break}s=e.indexOf(o,s+1)}if(!c)return a;let l=c+`=`,u=e.indexOf(l);for(;u!==-1;){if(u>0&&t(e[u-1])){let n=u+l.length,r=n;for(;r<e.length&&(e[r]>=`0`&&e[r]<=`9`||e[r]===`.`);)r++;if(r>n&&r<e.length&&t(e[r])){let t=Number(e.slice(n,r));if(Number.isFinite(t))return t}}u=e.indexOf(l,u+1)}return a};w=a(`sodiumInteriorConcentration`,10),S=a(`sodiumExteriorConcentration`,145),E=a(`potassiumInteriorConcentration`,140),T=a(`potassiumExteriorConcentration`,4)}let O=.005,k=0,A=1/0,j=S,M=w,N=T,P=E,F=[],I=[],L=[],R=[],z=[],ee=[],B=[],V=o,H=o;for(let e=0;e<51;e++){let t=Math.round(e*.2/O),n=e===0?0:Math.round((e-1)*.2/O);for(let e=n;e<t;e++){let t=e*O;Math.abs(t-1)<O*.5&&!Number.isFinite(A)&&(k=-1*(o+p)-a,A=0);let n=Number.isFinite(A)?g*Math.exp(-_*(A-v)**2):0,r=Number.isFinite(A)?y*Math.exp(-1/b*(A-x)**2):0;n<1e-5&&(n=0),r<1e-5&&(r=0);let i=l*n*(k-s),m=u*r*(k-c),h=d*+k;k+=-.005*(i+m+h)/f,n>0?(j=Math.max(S-2,j-n*O*.7),M=Math.min(w+1.5,M+n*O*.4)):(j+=(S-j)*.005,M+=(w-M)*.005),r>0?(N=Math.min(T+.5,N+r*O*.05),P=Math.max(E-2,P-r*O*.5)):(N+=(T-N)*.005,P+=(E-P)*.005),Number.isFinite(A)&&(A+=O)}let r=-1*(k+a);r>V&&(V=r),r<H&&(H=r);let i=Number.isFinite(A)?g*Math.exp(-_*(A-v)**2):0,m=Number.isFinite(A)?y*Math.exp(-1/b*(A-x)**2):0;F.push(Number(r.toFixed(1))),I.push(Number(Math.min(1,i/Math.max(1e-4,g)).toFixed(2))),L.push(Number(Math.min(1,m/Math.max(1e-4,y)).toFixed(2))),R.push(Number(j.toFixed(2))),z.push(Number(M.toFixed(2))),ee.push(Number(N.toFixed(2))),B.push(Number(P.toFixed(2)))}return{restingV:o,restingVAbs:a,vna:s,vk:c,vl:0,gna:l,gk:u,gl:d,cm:f,Ena:-(s+a),Ek:-(c+a),stimJump:p,tauLeak:Number((f/d).toFixed(2)),naOut:S,naIn:w,kOut:T,kIn:E,peakVm:Number(V.toFixed(1)),troughVm:Number(H.toFixed(1)),extractedFromOde:i,vmKnots:F,naGateKnots:I,kGateKnots:L,naOutKnots:R,naInKnots:z,kOutKnots:ee,kInKnots:B}}function ce(e,t,n){let r=n.simName.replace(/[^a-z0-9_-]/gi,`-`).toLowerCase()||`html5-simulation`,i=(n.normalized?o(n.title).trim():s(n.title)).replace(/\s*[-–—|]\s*PhET\b.*$/i,``).replace(/\bPhET\s+Interactive\s+Simulations?\b/gi,``).trim(),a=i&&i!==`HTML5 Interactive Simulation`&&i!==`PhET Simulation`?i:r.split(`-`).map(e=>e.charAt(0).toUpperCase()+e.slice(1)).join(` `),u=oe(e,n),d=te(e,n),f=d.length===0?ie(e,n):[],p=d.length===0?ae(e,n):[],m=[a,n.simName,t,...n.sampleStrings||[],...u.map(e=>e.name)].join(` `).toLowerCase(),h=m.includes(`neuron`)||m.includes(`axon`)||m.includes(`membrane`)||m.includes(`hodgkin`)||m.includes(`action potential`)||m.includes(`sodium ion`)||m.includes(`potassium ion`)||m.includes(`gated channel`)||m.includes(`synapse`)||m.includes(`mitosis`)||m.includes(`meiosis`)||m.includes(`enzyme`)||m.includes(`ribosome`)||m.includes(`natural selection`)||m.includes(`photosynthesis`)||m.includes(`organelle`)||m.includes(`biology`)||/\b(?:cell|dna|rna|gene|protein|allele|bacteria)\b/.test(m),g=m.includes(`wave`)||m.includes(`light`)||m.includes(`optics`)||m.includes(`sound`)||m.includes(`laser`)||m.includes(`refract`)||m.includes(`photoelectric`)||m.includes(`photon`)||m.includes(`wavelength`)||m.includes(`spectrum`),_=m.includes(`projectile`)||m.includes(`gravity`)||m.includes(`force`)||m.includes(`skate`)||m.includes(`friction`)||m.includes(`collision`)||m.includes(`velocity`),v=m.includes(`gas`)||m.includes(`pressure`)||m.includes(`temperature`)||m.includes(`thermal`)||m.includes(`heat`)||m.includes(`molecule`)||m.includes(`diffusion`),y=m.includes(`molarity`)||m.includes(`concentration`)||m.includes(`acid`)||m.includes(`reaction`)||m.includes(`solution`)||m.includes(`beer`),b=m.includes(`circuit`)||!h&&m.includes(`charge`)||/\belectric/.test(m)||m.includes(`capacitor`)||m.includes(`voltage`)||m.includes(`resistor`),x=`Physics`,S=[`Physical Conservation Law`,`Deterministic Mathematical Formulation`],C=`Control Parameter`,w=`intensity`,T=1,E=10,D=5;h?(x=`Biology • Cell Membrane & Action Potential`,S=[`Hodgkin-Huxley Action Potential (V_rest ≈ -65 mV)`,`Na⁺ Influx Depolarization → K⁺ Efflux Repolarization`,`All-or-Nothing Threshold (-55 mV)`],C=`Stimulus Strength`,w=`stimulusStrength`,T=0,E=2,D=1):m.includes(`photoelectric`)?(x=`Quantum & Photoelectric Physics`,S=[`Einstein Photoelectric Equation: K_max = hc/λ − φ`,`Threshold Frequency Cutoff (hf ≥ φ)`,`Photocurrent Stopping Potential`],C=`Wavelength (nm)`,w=`wavelength`,T=100,E=1e3,D=400):g?(x=`Wave & Optical Physics`,S=[`Wave Equation: v = f × λ`,`Superposition Principle`,`Harmonic Phase Continuity`],C=`Wave Frequency (f)`,w=`frequency`,T=.5,E=4,D=1.5):_?(x=`Newtonian Mechanics`,S=[`Newton's Second Law: ΣF = m × a`,`Conservation of Momentum`,`Gravitational Acceleration`],C=`Velocity / Acceleration`,w=`velocity`,T=5,E=50,D=20):v?(x=`Thermodynamics & Kinetic Theory`,S=[`Ideal Gas Law: PV = nRT`,`Maxwell-Boltzmann Distribution`,`Thermal Equilibrium`],C=`Chamber Temperature (K)`,w=`temperature`,T=100,E=800,D=300):y?(x=`Chemical Equilibria`,S=[`Beer-Lambert Law: A = ε × b × c`,`Le Chatelier Principle`,`Molar Stoichiometry`],C=`Solution Concentration (M)`,w=`concentration`,T=.1,E=2,D=.75):b&&(x=`Electromagnetism & Circuitry`,S=[`Kirchhoff's Circuit Laws`,`Ohm's Law: V = I × R`,`Capacitive Time Constant`],C=`Potential Difference (V)`,w=`potential`,T=1,E=24,D=12);let O=u.length>0?u.slice(0,5):[{name:w,label:C,defaultValue:D,min:T,max:E,step:Number(((E-T)/20).toFixed(2)),unit:``}],k=c(a),A=c(x.toUpperCase()),j=l(r),M=l(a),N=l(x.toUpperCase()),P=l(S[0]||`Initial physical equilibrium`),F=l(S[1]||`Invariant parameter transformation`),I=O.map(e=>`    (:var :name "${l(e.name)}" :val ${e.defaultValue} :min ${e.min} :max ${e.max} :step ${e.step} :label "${l(e.label)}")`),L=O.map(e=>`    (:slider :var "${l(e.name)}" :label "${l(e.label)}" :min ${e.min} :max ${e.max} :step ${e.step})`);if(d.length>0){let e=d.length>1;e&&I.push(`    (:var :name "activeView" :val 0 :min 0 :max ${d.length-1} :step 1 :label "Parsed Apparatus View")`);let t=c(`Parsed HTML5 Sim • v${n.version||`1.0.0`} • ${d.length} SVG View${d.length>1?`s`:``} • ${u.length} Model Control${u.length===1?``:`s`}`),r=e?d.map((e,t)=>{let n=32+t*142,r=c(e.label.slice(0,16));return`
      <g id="phet-view-tab-${t}" style="cursor:pointer;">
        <rect id="phet-view-tab-bg-${t}" x="${n}" y="82" width="134" height="22" rx="6" fill="${t===0?`#0284c7`:`#1e293b`}" stroke="#38bdf8" stroke-width="1"/>
        <text x="${n+67}" y="97" fill="#f8fafc" font-size="10.5" font-weight="800" text-anchor="middle" font-family="system-ui, sans-serif">${r}</text>
      </g>`}).join(``):``,i=e?110:88,o=e?336:358,s=d.map((e,t)=>`
      <g id="phet-parsed-view-${t}" display="${t===0?`inline`:`none`}">
        <svg x="32" y="${i}" width="504" height="${o}" viewBox="${c(e.viewBox)}" preserveAspectRatio="xMidYMid meet">
          ${e.innerSvg}
        </svg>
      </g>`).join(`
`),f=O.slice(0,4).map((e,t)=>`
      <g transform="translate(556, ${176+t*46})">
        <rect width="208" height="38" rx="7" fill="#0b1220" stroke="#1e293b" stroke-width="1"/>
        <text x="10" y="15" fill="#94a3b8" font-size="9.5" font-weight="700" font-family="system-ui, sans-serif">${c(e.label.slice(0,26))}</text>
        <text id="phet-readout-${t}" x="10" y="31" fill="#e2e8f0" font-size="13" font-weight="800" font-family="monospace">${c(`${e.defaultValue}${e.unit?` `+e.unit:``}`)}</text>
      </g>`).join(``),p=`
<svg id="stage-svg" viewBox="0 0 800 480" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg" style="background:#090d16;">
  <rect id="phet-stage-bg" width="800" height="480" fill="#090d16" />
  <g id="phet-apparatus-frame">
    <rect x="16" y="14" width="768" height="452" rx="14" fill="#0f172a" stroke="#1e293b" stroke-width="1.5" />
    <text x="32" y="44" fill="#f8fafc" font-size="19" font-weight="900" font-family="system-ui, sans-serif">${k}</text>
    <rect x="32" y="53" width="236" height="20" rx="4" fill="rgba(16, 185, 129, 0.16)" stroke="#10b981" stroke-width="1" />
    <text x="150" y="67" fill="#34d399" font-size="10" font-weight="800" text-anchor="middle">${A}</text>
    <text x="768" y="42" fill="#38bdf8" font-size="10.5" font-weight="700" text-anchor="end" font-family="monospace">${t}</text>
    <text x="768" y="64" fill="#94a3b8" font-size="10" text-anchor="end" font-family="system-ui, sans-serif">${c((n.screenNames&&n.screenNames.length>0?`Screens: ${n.screenNames.join(` • `)}`:`Locale: ${(n.locale||n.locales[0]||`en`).toUpperCase()}`).slice(0,34))}</text>

    <!-- Viewport Bezel framing the parsed HTML5 vector apparatus -->
    <rect x="28" y="${i-4}" width="512" height="${o+8}" rx="10" fill="#ffffff" stroke="#334155" stroke-width="2" />
  </g>

  ${r}

  <!-- Authentic Vector Artwork Extracted Directly From Uploaded HTML5 Bundle -->
  <g id="phet-parsed-artwork-root">
    ${s}
  </g>

  <!-- Live Parsed Parameter Telemetry & Sensor Readout -->
  <g id="telemetry-bezel">
    <rect x="556" y="88" width="208" height="74" rx="10" fill="#0b0f19" stroke="#38bdf8" stroke-width="1.5"/>
    <text x="660" y="110" fill="#94a3b8" font-size="10" font-weight="800" text-anchor="middle" letter-spacing="1">SIMULATION SENSOR</text>
    <text id="sensor-val" x="660" y="142" fill="#38bdf8" font-size="17" font-weight="900" text-anchor="middle" font-family="monospace">Σ = 1.000</text>
    ${f}
    <rect x="556" y="366" width="208" height="80" rx="8" fill="#0b1220" stroke="#1e293b" stroke-width="1"/>
    <text x="566" y="385" fill="#38bdf8" font-size="9.5" font-weight="800" font-family="system-ui, sans-serif">EXTRACTED INVARIANT</text>
    <text x="566" y="405" fill="#cbd5e1" font-size="10" font-family="system-ui, sans-serif">${c((S[0]||``).slice(0,34))}</text>
    <text x="566" y="423" fill="#94a3b8" font-size="9.5" font-family="system-ui, sans-serif">${c((S[1]||``).slice(0,36))}</text>
    <text x="566" y="439" fill="#64748b" font-size="9" font-family="monospace">0 KB cloud • Pure W3C SVG</text>
  </g>
</svg>
`.trim(),m=O[0],h=O.find(e=>/wavelength/i.test(e.name)),g=O.find(e=>/intensity|rate|amplitude/i.test(e.name)),_=O.find(e=>/voltage|potential|field/i.test(e.name)),v=O.find(e=>/workFunction/i.test(e.name)),y=[`    (:actor :target "#sensor-val" :kinematic true)`],b=[];O.slice(0,4).forEach((e,t)=>{let n=e.step<.1?2:+(e.step<1),r=e.unit?` + ' ${l(e.unit)}'`:``;b.push(`    (:target "#phet-readout-${t}" :attr "textContent" :expr "(Number(vars.${e.name} !== undefined ? vars.${e.name} : ${e.defaultValue})).toFixed(${n})${r}")`)}),h&&v?b.push(`    (:target "#sensor-val" :attr "textContent" :expr "'Σ = ' + Math.max(0, (1239.84 / Math.max(100, vars.${h.name} || ${h.defaultValue})) - (vars.${v.name} || ${v.defaultValue})).toFixed(2) + ' eV'")`):b.push(`    (:target "#sensor-val" :attr "textContent" :expr "'Σ = ' + (Math.abs(Math.sin(t * Math.PI * 2)) * (vars.${m.name} || ${m.defaultValue})).toFixed(3)")`);let x=[];e&&d.forEach((e,t)=>{b.push(`    (:target "#phet-parsed-view-${t}" :attr "display" :expr "Math.round(vars.activeView || 0) === ${t} ? 'inline' : 'none'")`),b.push(`    (:target "#phet-view-tab-bg-${t}" :attr "fill" :expr "Math.round(vars.activeView || 0) === ${t} ? '#0284c7' : '#1e293b'")`),x.push(`    (:clickable :target "#phet-view-tab-${t}" :set "activeView" :val ${t})`)});let C=g?`(0.4 + Math.max(0, Math.min(1, (vars.${g.name} !== undefined ? vars.${g.name} : ${g.defaultValue}) / ${Math.max(.01,g.max)})) * 1.4)`:`1.0`,w=_?`((vars.${_.name} !== undefined ? vars.${_.name} : ${_.defaultValue}) * 4.5)`:`0`;d.forEach(e=>{if(e.fieldId&&(y.push(`    (:actor :target "#${e.fieldId}" :kinematic true)`),g?b.push(`    (:target "#${e.fieldId}" :attr "opacity" :expr "(0.16 + 0.62 * Math.max(0, Math.min(1, (vars.${g.name} !== undefined ? vars.${g.name} : ${g.defaultValue}) / ${Math.max(.01,g.max)}))).toFixed(3)")`):b.push(`    (:target "#${e.fieldId}" :attr "opacity" :expr "(0.22 + 0.16 * Math.abs(Math.sin(t * Math.PI * 2))).toFixed(3)")`),h)){let t=`(vars.${h.name} || ${h.defaultValue})`;b.push(`    (:target "#${e.fieldId}" :attr "fill" :expr "(${t} < 380 ? '#7c3aed' : ${t} < 450 ? '#3b82f6' : ${t} < 495 ? '#06b6d4' : ${t} < 570 ? '#22c55e' : ${t} < 595 ? '#eab308' : ${t} < 630 ? '#f97316' : ${t} <= 750 ? '#ef4444' : '#991b1b')")`)}e.actorIds.forEach((e,t)=>{y.push(`    (:actor :target "#${e}" :kinematic true :will-change true)`);let n=(t*.25).toFixed(2),r=`(((((t * ${C} + ${n}) % 1) - 0.5) * 76) + ${w}).toFixed(1)`,i=`(Math.sin((t * 2 + ${n}) * Math.PI * 2) * 7).toFixed(1)`;b.push(`    (:target "#${e}" :attr "transform" :expr "'translate(' + ${r} + ', ' + ${i} + ')'")`)})});let T=x.length>0?`\n  (:gestures (\n${x.join(`
`)}\n  ))\n`:``;return{svgMarkup:p,astSource:`(:scene :id "${j}" :title "${M}" :stage "${N}" :duration 12.0
  (:static (
    (:element :target "#phet-apparatus-frame" :cache true)
  ))

  (:actors (
${y.join(`
`)}
  ))

  (:vars (
${I.join(`
`)}
  ))

  (:inputs (
${L.join(`
`)}
  ))
${T}
  (:subtitles (
    (:start 0.00 :end 4.00 :en "Parsed HTML5 apparatus for '${M}' (${d.length} vector views, ${u.length} model controls extracted offline)." :es "Aparato HTML5 analizado para '${M}' (${d.length} vistas vectoriales, ${u.length} controles extraídos sin conexión).")
    (:start 4.00 :end 8.00 :en "${P}." :es "Observa la relación invariante en tiempo real mientras ajustas los parámetros.")
    (:start 8.00 :end 12.00 :en "Use the extracted model controls and view tabs to inspect live physical responses at 60 FPS." :es "Usa los controles extraídos y las pestañas de vista para inspeccionar respuestas físicas en vivo a 60 FPS.")
  ))

  (:keyframes (
    (:t 0.00 :title "Parsed Apparatus Active" :rule "${P}")
    (:t 0.50 :title "Dynamic Response" :rule "${F}")
    (:t 1.00 :title "Continuous Conservation" :rule "60 FPS pure-SVG vector kinematics verified offline")
  ))

  (:interactive false)

  (:bindings (
${b.join(`
`)}
  ))
)`.trim(),invariants:S,extractedPropertyCount:u.length,extractedSvgCount:d.length,extractedSpriteCount:0,extractedPathCount:0,synthesisMode:`html5-parsed`,title:a}}let R=f.length+p.length,z=R>0,ee=z||u.length>=2&&(n.sampleStrings?.length||0)>=4?`html5-parsed`:`universal-fallback`,B=h?`biology`:b&&!g?`circuit`:g?`wave`:y?`chemistry`:v?`gas`:_?`mechanics`:`general`;z&&I.push(`    (:var :name "activeView" :val 0 :min 0 :max 1 :step 1 :label "Workbench View")`);let V=c(z?`Parsed HTML5 Sim • v${n.version||`1.0.0`} • ${R} Asset${R===1?``:`s`} • ${u.length} Control${u.length===1?``:`s`}`:`Interactive Lab • v${n.version||`1.0.0`} • ${(n.locale||n.locales[0]||`en`).toUpperCase()}`),H=c((n.screenNames&&n.screenNames.length>0?`Screens: ${n.screenNames.join(` • `)}`:`Locale: ${(n.locale||n.locales[0]||`en`).toUpperCase()}`).slice(0,34)),ne=O.slice(0,4).map((e,t)=>`
      <g transform="translate(556, ${176+t*46})">
        <rect width="208" height="38" rx="7" fill="#0b1220" stroke="#1e293b" stroke-width="1"/>
        <text x="10" y="15" fill="#94a3b8" font-size="9.5" font-weight="700" font-family="system-ui, sans-serif">${c(e.label.slice(0,26))}</text>
        <text id="phet-readout-${t}" x="10" y="31" fill="#e2e8f0" font-size="13" font-weight="800" font-family="monospace">${c(`${e.defaultValue}${e.unit?` `+e.unit:``}`)}</text>
      </g>`).join(``),re=z?`
      <g id="phet-view-tab-0" style="cursor:pointer;">
        <rect id="phet-view-tab-bg-0" x="32" y="82" width="152" height="22" rx="6" fill="#0284c7" stroke="#38bdf8" stroke-width="1"/>
        <text x="108" y="97" fill="#f8fafc" font-size="10.5" font-weight="800" text-anchor="middle" font-family="system-ui, sans-serif">Interactive Lab</text>
      </g>
      <g id="phet-view-tab-1" style="cursor:pointer;">
        <rect id="phet-view-tab-bg-1" x="192" y="82" width="172" height="22" rx="6" fill="#1e293b" stroke="#38bdf8" stroke-width="1"/>
        <text x="278" y="97" fill="#f8fafc" font-size="10.5" font-weight="800" text-anchor="middle" font-family="system-ui, sans-serif">Parsed Bundle Assets (${R})</text>
      </g>`:``,U=z?110:88,W=z?336:358,ce=z?(()=>{let e=[],t=U+W-64,n=[`Bulb (1×R)`,`Load (2×R)`,`Coil (4×R)`,`Wire (¼R)`];f.slice(0,4).forEach((r,i)=>{let a=44+i*118,o=B===`circuit`?n[i%4]:r.label.slice(0,14);e.push(`
          <g id="phet-toolbox-slot-${i}" class="phet-toolbox-item" data-load-mode="${i%4}" transform="translate(${a}, ${t})" style="cursor:pointer;">
            <rect id="phet-toolbox-bg-${i}" width="110" height="54" rx="7" fill="#0f172a" stroke="${i===0&&B===`circuit`?`#38bdf8`:`#334155`}" stroke-width="${i===0&&B===`circuit`?`2`:`1`}"/>
            <image href="${r.dataUrl}" x="6" y="7" width="38" height="40" preserveAspectRatio="xMidYMid meet"/>
            <text x="50" y="24" fill="#f8fafc" font-size="9" font-weight="800" font-family="system-ui, sans-serif">${c(r.label.slice(0,10))}</text>
            <text x="50" y="39" fill="#38bdf8" font-size="8" font-family="monospace">${c(o.slice(0,11))}</text>
          </g>`)});let r=4-e.length;return r>0&&p.slice(0,r).forEach((r,i)=>{let a=e.length,o=44+a*118,s=B===`circuit`?n[a%4]:r.label||`Vector ${i+1}`;e.push(`
            <g id="phet-toolbox-slot-${a}" class="phet-toolbox-item" data-load-mode="${a%4}" transform="translate(${o}, ${t})" style="cursor:pointer;">
              <rect id="phet-toolbox-bg-${a}" width="110" height="54" rx="7" fill="#0f172a" stroke="${a===0&&B===`circuit`?`#38bdf8`:`#334155`}" stroke-width="${a===0&&B===`circuit`?`2`:`1`}"/>
              <svg x="6" y="7" width="38" height="40" viewBox="${c(r.viewBox)}" preserveAspectRatio="xMidYMid meet">
                <path d="${c(r.d)}" fill="#38bdf8" fill-opacity="0.35" stroke="#38bdf8" stroke-width="2" vector-effect="non-scaling-stroke"/>
              </svg>
              <text x="50" y="24" fill="#f8fafc" font-size="9" font-weight="800" font-family="system-ui, sans-serif">${c((r.label||`Vector ${i+1}`).slice(0,10))}</text>
              <text x="50" y="39" fill="#34d399" font-size="8" font-family="monospace">${c(s.slice(0,11))}</text>
            </g>`)}),`<g id="phet-component-tray">${e.join(``)}</g>`})():``,le=z?(()=>{let e=[],t=[];return f.forEach(e=>{t.push({label:e.label,kind:`${e.width}×${e.height} ${e.mime.replace(`image/`,``).toUpperCase()}`,body:`<image href="${e.dataUrl}" x="14" y="14" width="128" height="76" preserveAspectRatio="xMidYMid meet"/>`})}),p.forEach(e=>{t.push({label:e.label,kind:`Kite Vector Path`,body:`<svg x="14" y="14" width="128" height="76" viewBox="${c(e.viewBox)}" preserveAspectRatio="xMidYMid meet"><path d="${c(e.d)}" fill="#38bdf8" fill-opacity="0.28" stroke="#38bdf8" stroke-width="2.2" vector-effect="non-scaling-stroke"/></svg>`})}),t.slice(0,6).forEach((t,n)=>{let r=n%3,i=Math.floor(n/3),a=42+r*164,o=U+24+i*148;e.push(`
          <g transform="translate(${a}, ${o})">
            <rect width="156" height="136" rx="10" fill="#111c33" stroke="#334155" stroke-width="1.5"/>
            <rect x="8" y="8" width="140" height="88" rx="6" fill="#0b1220"/>
            ${t.body}
            <text x="78" y="112" fill="#f8fafc" font-size="10.5" font-weight="800" text-anchor="middle" font-family="system-ui, sans-serif">${c(t.label.slice(0,18))}</text>
            <text x="78" y="126" fill="#38bdf8" font-size="8.5" font-family="monospace" text-anchor="middle">${c(t.kind)}</text>
          </g>`)}),`
      <g id="phet-parsed-view-1" display="none">
        <text x="284" y="${U+14}" fill="#94a3b8" font-size="10" font-weight="700" text-anchor="middle" font-family="system-ui, sans-serif">EXTRACTED DIRECTLY FROM UPLOADED HTML5 SIMULATION BUNDLE</text>
        ${e.join(``)}
      </g>`})():``,ue=O[0],G=O.find(e=>/volt|potential|emf/i.test(e.name)),K=O.find(e=>/resist/i.test(e.name)),de=O.find(e=>/current/i.test(e.name)),fe=O.find(e=>/temp|heat|energy/i.test(e.name)),pe=O.find(e=>/conc|molar|ph|solute|acid/i.test(e.name)),me=O.find(e=>/force|mass|vel|speed|grav|fric/i.test(e.name)),he=O.find(e=>/wave|freq|amp/i.test(e.name)),q=O.find(e=>/angle|tilt|incline|slope|theta|phase/i.test(e.name)),J=z?W-76:W-16,Y=Math.round(U+J*.5),X=``,Z=[`    (:actor :target "#sensor-val" :kinematic true)`],Q=[];O.slice(0,4).forEach((e,t)=>{let n=e.step<.1?2:+(e.step<1),r=e.unit?` + ' ${l(e.unit)}'`:``;B===`biology`&&/membranePotential/i.test(e.name)?Q.push(`    (:target "#phet-readout-${t}" :attr "textContent" :expr "(Number(vars.liveVm !== undefined ? vars.liveVm : ${e.defaultValue})).toFixed(1) + ' mV'")`):Q.push(`    (:target "#phet-readout-${t}" :attr "textContent" :expr "(Number(vars.${e.name} !== undefined ? vars.${e.name} : ${e.defaultValue})).toFixed(${n})${r}")`)});let ge=[],$=[],_e=[];if(B===`biology`){let t=se(e,n);t.extractedFromOde&&(S=[`Hodgkin-Huxley ODE: E_Na=${t.Ena>0?`+`:``}${t.Ena}mV, E_K=${t.Ek}mV`,`Peak ${t.peakVm>0?`+`:``}${t.peakVm}mV • Undershoot ${t.troughVm}mV (gNa=${t.gna}, gK=${t.gk})`,`Resting V_m=${t.restingV}mV • [Na⁺] ${t.naOut}/${t.naIn}mM • [K⁺] ${t.kOut}/${t.kIn}mM`]);let r=e=>O.some(t=>t.name===e);r(`stimulusStrength`)||(I.push(`    (:var :name "stimulusStrength" :val 1.0 :min 0.0 :max 2.0 :step 0.05 :label "Stimulus Strength")`),L.push(`    (:slider :var "stimulusStrength" :label "Stimulus Strength" :min 0.0 :max 2.0 :step 0.05)`)),r(`stimulusActive`)||I.push(`    (:var :name "stimulusActive" :val 1 :min 0 :max 1 :step 1 :label "Stimulate Neuron")`),r(`potentialChartVisible`)||I.push(`    (:var :name "potentialChartVisible" :val 1 :min 0 :max 1 :step 1 :label "Potential Chart")`),r(`chargesShown`)||I.push(`    (:var :name "chargesShown" :val 1 :min 0 :max 1 :step 1 :label "Membrane Charges")`),r(`concentrationReadoutVisible`)||I.push(`    (:var :name "concentrationReadoutVisible" :val 1 :min 0 :max 1 :step 1 :label "Concentrations")`),r(`allIonsSimulated`)||I.push(`    (:var :name "allIonsSimulated" :val 1 :min 0 :max 1 :step 1 :label "All Ions")`),I.push(`    (:var :name "speedMode" :val 1 :min 0 :max 2 :step 1 :label "Time Speed")`,`    (:var :name "probeX" :val 396 :min 52 :max 515 :step 1 :label "Probe X")`,`    (:var :name "probeY" :val 236 :min 116 :max 274 :step 1 :label "Probe Y")`,`    (:var :name "probeReading" :val ${t.restingV} :min -100 :max 80 :step 0.1 :label "Probe Reading")`);let i=`(* (mod (* t (if (= (round (if (= vars.speedMode nil) 1 vars.speedMode)) 0) 0.45 (if (= (round (if (= vars.speedMode nil) 1 vars.speedMode)) 2) 1.9 1.0))) 1) 10)`,a=(e,t,n)=>{let r=e.join(` `),a=n?`(if (and (>= act 0.5) (>= pm 1)) ${n} ${t})`:`${t}`;return`(let ((pm ${i}) (act (if (= vars.stimulusActive nil) 1 vars.stimulusActive)) (str (if (= vars.stimulusStrength nil) 1 vars.stimulusStrength))) (if (and (>= act 0.5) (>= str 0.45)) (let ((u (clamp (* pm 5) 0 49.999)) (i0 (floor u)) (f (- u i0))) (+ (* (- 1 f) (nth i0 ${r})) (* f (nth (+ i0 1) ${r})))) ${a}))`},o=`(+ ${t.restingV} (* (/ str 0.45) 9.5 (exp (/ (- 1 pm) ${t.tauLeak}))))`,s=a(t.vmKnots,t.restingV,o),c=a(t.naGateKnots,0),l=a(t.kGateKnots,0),u=a(t.naOutKnots,t.naOut),d=a(t.naInKnots,t.naIn),f=a(t.kOutKnots,t.kOut),p=a(t.kInKnots,t.kIn);ge.push(`    (:name "phaseMs" :expr "${i}")`,`    (:name "liveVm" :expr "${s}")`,`    (:name "naGate" :expr "${c}")`,`    (:name "kGate" :expr "${l}")`,`    (:name "naOutConc" :expr "${u}")`,`    (:name "naInConc" :expr "${d}")`,`    (:name "kOutConc" :expr "${f}")`,`    (:name "kInConc" :expr "${p}")`);let m=`(vars.liveVm !== undefined ? vars.liveVm : ${t.restingV})`,h=`(vars.naGate !== undefined ? vars.naGate : 0)`,g=`(vars.kGate !== undefined ? vars.kGate : 0)`,_=`(vars.phaseMs !== undefined ? vars.phaseMs : ((t % 1) * 10))`,v=U+92,y=U+194,b=U+W-36,x=[];for(let[e,t]of[[44,152],[224,326],[398,524]])for(let n=e;n<=t;n+=14)x.push(`<circle cx="${n}" cy="${v-12}" r="5" fill="#fbbf24" stroke="#b45309" stroke-width="1"/><line x1="${n-1.5}" y1="${v-7}" x2="${n-1.5}" y2="${v+7}" stroke="#d97706" stroke-width="1.2" opacity="0.7"/><line x1="${n+1.5}" y1="${v-7}" x2="${n+1.5}" y2="${v+7}" stroke="#d97706" stroke-width="1.2" opacity="0.7"/><circle cx="${n}" cy="${v+12}" r="5" fill="#fbbf24" stroke="#b45309" stroke-width="1"/>`);let C=[0,1,2,3].map(e=>`<g id="phet-na-ion-${e}" transform="translate(${174+e*9}, ${v-42})"><circle r="6.5" fill="#38bdf8" stroke="#e0f2fe" stroke-width="1.3"/><text y="2.8" fill="#082f49" font-size="7.5" font-weight="900" text-anchor="middle">Na⁺</text></g>`).join(``),w=[0,1,2,3].map(e=>`<g id="phet-k-ion-${e}" transform="translate(${348+e*9}, ${v+42})"><circle r="6.5" fill="#a855f7" stroke="#f3e8ff" stroke-width="1.3"/><text y="2.8" fill="#ffffff" font-size="7.5" font-weight="900" text-anchor="middle">K⁺</text></g>`).join(``),T=[0,1,2,3,4,5].map(e=>{let t=64+e*82,n=e%2==0;return`<circle cx="${t}" cy="${n?v-46:v+48}" r="4.2" fill="${n?`#38bdf8`:`#a855f7`}" opacity="0.55"/>`}).join(``);X=`
      <g id="phet-biology-bench">
        <!-- Extracellular vs Axoplasm Fluid Regions -->
        <rect x="34" y="${U+4}" width="500" height="${v-U-12}" rx="6" fill="#0c1b2e"/>
        <rect x="34" y="${v+12}" width="500" height="84" rx="6" fill="#18122b"/>
        <text x="44" y="${U+20}" fill="#7dd3fc" font-size="9" font-weight="800" font-family="system-ui, sans-serif">EXTRACELLULAR FLUID (OUTSIDE AXON)</text>
        <text x="44" y="${v+86}" fill="#d8b4fe" font-size="9" font-weight="800" font-family="system-ui, sans-serif">AXOPLASM (INSIDE NEURON)</text>

        <!-- Phospholipid Bilayer -->
        <g id="phet-bilayer">${x.join(``)}</g>

        <!-- Voltage-Gated Sodium (Na+) Channel -->
        <g id="phet-na-channel" transform="translate(188, ${v})">
          <rect x="-30" y="-22" width="16" height="44" rx="6" fill="#0284c7" stroke="#7dd3fc" stroke-width="1.6"/>
          <rect x="14" y="-22" width="16" height="44" rx="6" fill="#0284c7" stroke="#7dd3fc" stroke-width="1.6"/>
          <rect id="phet-na-gate" x="-14" y="-5" width="28" height="10" rx="3" fill="#38bdf8" stroke="#e0f2fe" stroke-width="1.2"/>
          <text x="0" y="-27" fill="#38bdf8" font-size="8.5" font-weight="800" text-anchor="middle">Na⁺ Gated Channel</text>
        </g>

        <!-- Voltage-Gated Potassium (K+) Channel -->
        <g id="phet-k-channel" transform="translate(362, ${v})">
          <rect x="-30" y="-22" width="16" height="44" rx="6" fill="#7c3aed" stroke="#d8b4fe" stroke-width="1.6"/>
          <rect x="14" y="-22" width="16" height="44" rx="6" fill="#7c3aed" stroke="#d8b4fe" stroke-width="1.6"/>
          <rect id="phet-k-gate" x="-14" y="-5" width="28" height="10" rx="3" fill="#c084fc" stroke="#f3e8ff" stroke-width="1.2"/>
          <text x="0" y="-27" fill="#c084fc" font-size="8.5" font-weight="800" text-anchor="middle">K⁺ Gated Channel</text>
        </g>

        <!-- Bulk Background Ions (Toggled by All Ions) -->
        <g id="phet-bio-all-ions">${T}</g>

        <!-- Animated Channel Ions -->
        ${C}
        ${w}

        <!-- Membrane Polarity Charge Signs (Flip during Depolarization) -->
        <g id="phet-bio-charges">
          <text id="phet-charge-out" x="275" y="${v-22}" fill="#38bdf8" font-size="11" font-weight="900" text-anchor="middle" font-family="monospace">+  +  +  +  +</text>
          <text id="phet-charge-in" x="275" y="${v+32}" fill="#f472b6" font-size="11" font-weight="900" text-anchor="middle" font-family="monospace">−  −  −  −  −</text>
        </g>

        <!-- Live Dynamic Concentration Readouts Overlay -->
        <g id="phet-bio-conc-overlay">
          <rect x="366" y="${U+8}" width="162" height="32" rx="6" fill="rgba(15,23,42,0.88)" stroke="#334155" stroke-width="1"/>
          <text id="phet-conc-out" x="447" y="${U+21}" fill="#7dd3fc" font-size="8.2" font-weight="800" text-anchor="middle" font-family="monospace">Out: [Na⁺] ${t.naOut.toFixed(1)} • [K⁺] ${t.kOut.toFixed(2)} mM</text>
          <text id="phet-conc-in" x="447" y="${U+34}" fill="#d8b4fe" font-size="8.2" font-weight="800" text-anchor="middle" font-family="monospace">In: [Na⁺] ${t.naIn.toFixed(1)} • [K⁺] ${t.kIn.toFixed(1)} mM</text>
        </g>

        <!-- Draggable Micro-Electrode Probe (Live ODE Readout) -->
        <g id="phet-bio-probe" transform="translate(396, 236)" style="cursor:grab;">
          <circle cx="0" cy="0" r="6.5" fill="rgba(52,211,153,0.22)" stroke="#34d399" stroke-width="1.8"/>
          <circle cx="0" cy="0" r="2.2" fill="#facc15"/>
          <rect x="9" y="-14" width="96" height="28" rx="6" fill="#0f172a" stroke="#34d399" stroke-width="1.2"/>
          <text id="phet-probe-zone" x="57" y="-2" fill="#94a3b8" font-size="7.2" font-weight="700" text-anchor="middle">AXOPLASM</text>
          <text id="phet-probe-val" x="57" y="9.5" fill="#34d399" font-size="9.5" font-weight="900" text-anchor="middle" font-family="monospace">${t.restingV.toFixed(1)} mV</text>
        </g>

        <!-- Live Zero-GC :scope Oscilloscope (Membrane Potential vs. Time) -->
        <g id="phet-bio-chart-panel">
          <rect x="40" y="${y}" width="488" height="92" rx="8" fill="#060c18" stroke="#1e293b" stroke-width="1.4"/>
          <text x="52" y="${y+13}" fill="#94a3b8" font-size="8.5" font-weight="800" font-family="system-ui, sans-serif">MEMBRANE POTENTIAL vs. TIME (ODE mV)</text>
          <text id="phet-bio-phase-badge" x="518" y="${y+13}" fill="#34d399" font-size="8.5" font-weight="800" text-anchor="end" font-family="monospace">RESTING (${t.restingV} mV)</text>
          <!-- Reference Lines: 0mV, -55mV Threshold, Resting, E_K -->
          <line x1="66" y1="${y+44}" x2="516" y2="${y+44}" stroke="#334155" stroke-width="1" stroke-dasharray="3 3"/>
          <line x1="66" y1="${y+69}" x2="516" y2="${y+69}" stroke="#f59e0b" stroke-width="1" stroke-dasharray="4 3" opacity="0.65"/>
          <line x1="66" y1="${y+73}" x2="516" y2="${y+73}" stroke="#38bdf8" stroke-width="1" opacity="0.45"/>
          <text x="61" y="${y+24}" fill="#64748b" font-size="7.5" text-anchor="end" font-family="monospace">+50</text>
          <text x="61" y="${y+47}" fill="#64748b" font-size="7.5" text-anchor="end" font-family="monospace">0</text>
          <text x="61" y="${y+76}" fill="#64748b" font-size="7.5" text-anchor="end" font-family="monospace">${t.restingV}</text>
          <polyline id="phet-bio-scope-trace" points="" fill="none" stroke="#38bdf8" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/>
          <circle id="phet-bio-scope-dot" cx="66" cy="${y+73}" r="4.2" fill="#facc15" stroke="#ffffff" stroke-width="1.2"/>
        </g>

        <!-- Interactive Control Strip (Stimulate, Layer Toggles, Speed Selector) -->
        <g id="phet-bio-controls" transform="translate(0, ${b})">
          <g id="phet-bio-stim-btn" transform="translate(40, 0)" style="cursor:pointer;">
            <rect id="phet-bio-stim-bg" width="112" height="26" rx="6" fill="#0284c7" stroke="#38bdf8" stroke-width="1.4"/>
            <text id="phet-bio-stim-txt" x="56" y="16.5" fill="#f8fafc" font-size="9" font-weight="900" text-anchor="middle">⚡ Stimulate: ON</text>
          </g>
          <g id="phet-bio-tog-chart" transform="translate(158, 0)" style="cursor:pointer;">
            <rect id="phet-bio-tog-chart-bg" width="54" height="26" rx="6" fill="#0f766e" stroke="#2dd4bf" stroke-width="1"/>
            <text x="27" y="16.5" fill="#f8fafc" font-size="8.5" font-weight="800" text-anchor="middle">Chart</text>
          </g>
          <g id="phet-bio-tog-charges" transform="translate(218, 0)" style="cursor:pointer;">
            <rect id="phet-bio-tog-charges-bg" width="58" height="26" rx="6" fill="#0f766e" stroke="#2dd4bf" stroke-width="1"/>
            <text x="29" y="16.5" fill="#f8fafc" font-size="8.5" font-weight="800" text-anchor="middle">Charges</text>
          </g>
          <g id="phet-bio-tog-conc" transform="translate(282, 0)" style="cursor:pointer;">
            <rect id="phet-bio-tog-conc-bg" width="50" height="26" rx="6" fill="#0f766e" stroke="#2dd4bf" stroke-width="1"/>
            <text x="25" y="16.5" fill="#f8fafc" font-size="8.5" font-weight="800" text-anchor="middle">Conc.</text>
          </g>
          <g id="phet-bio-tog-ions" transform="translate(338, 0)" style="cursor:pointer;">
            <rect id="phet-bio-tog-ions-bg" width="54" height="26" rx="6" fill="#0f766e" stroke="#2dd4bf" stroke-width="1"/>
            <text x="27" y="16.5" fill="#f8fafc" font-size="8.5" font-weight="800" text-anchor="middle">All Ions</text>
          </g>
          <g id="phet-bio-spd-0" class="phet-bio-speed-slot" data-speed-mode="0" transform="translate(402, 0)" style="cursor:pointer;">
            <rect id="phet-bio-spd-bg-0" width="40" height="26" rx="5" fill="#1e293b" stroke="#475569" stroke-width="1"/>
            <text x="20" y="16.5" fill="#e2e8f0" font-size="8" font-weight="800" text-anchor="middle">Slow</text>
          </g>
          <g id="phet-bio-spd-1" class="phet-bio-speed-slot" data-speed-mode="1" transform="translate(446, 0)" style="cursor:pointer;">
            <rect id="phet-bio-spd-bg-1" width="40" height="26" rx="5" fill="#0284c7" stroke="#38bdf8" stroke-width="1.2"/>
            <text x="20" y="16.5" fill="#f8fafc" font-size="8" font-weight="800" text-anchor="middle">Norm</text>
          </g>
          <g id="phet-bio-spd-2" class="phet-bio-speed-slot" data-speed-mode="2" transform="translate(490, 0)" style="cursor:pointer;">
            <rect id="phet-bio-spd-bg-2" width="38" height="26" rx="5" fill="#1e293b" stroke="#475569" stroke-width="1"/>
            <text x="19" y="16.5" fill="#e2e8f0" font-size="8" font-weight="800" text-anchor="middle">Fast</text>
          </g>
        </g>
      </g>`,Z.push(`    (:actor :target "#phet-na-gate" :kinematic true)`,`    (:actor :target "#phet-k-gate" :kinematic true)`,`    (:actor :target "#phet-bio-scope-dot" :kinematic true)`,`    (:actor :target "#phet-bio-probe" :kinematic true)`,`    (:actor :target "#phet-bio-phase-badge" :kinematic true)`),_e.push(`  (:scope :target "#phet-bio-scope-trace" :x-expr "${_}" :y-expr "${m}" :samples 120 :x-range (0 10) :y-range (-90 60) :plot (66 ${y+18} 450 66))`),Q.push(`    (:target "#sensor-val" :attr "textContent" :expr "'Vₘ = ' + (${m}).toFixed(1) + ' mV'")`,`    (:target "#phet-bio-phase-badge" :attr "textContent" :expr "(${m}) > -10 ? 'DEPOLARIZING (Na⁺ IN)' : (${g}) > 0.35 ? 'REPOLARIZING (K⁺ OUT)' : (${m}) < ${t.restingV-2} ? 'HYPERPOLARIZED (E_K)' : 'RESTING (${t.restingV} mV)'")`,`    (:target "#phet-bio-phase-badge" :attr "fill" :expr "(${m}) > -10 ? '#38bdf8' : (${g}) > 0.35 ? '#c084fc' : '#34d399'")`,`    (:target "#phet-na-gate" :attr "transform" :expr "'translate(0, ' + (-${h} * 15).toFixed(1) + ') scale(' + (1 - ${h} * 0.72).toFixed(2) + ', 1)'")`,`    (:target "#phet-k-gate" :attr "transform" :expr "'translate(0, ' + (${g} * 15).toFixed(1) + ') scale(' + (1 - ${g} * 0.72).toFixed(2) + ', 1)'")`,`    (:target "#phet-bio-scope-dot" :attr "cx" :expr "(66 + (${_} / 10) * 450).toFixed(1)")`,`    (:target "#phet-bio-scope-dot" :attr "cy" :expr "(${y+18} + 66 - Math.max(0, Math.min(1, ((${m}) + 90) / 150)) * 66).toFixed(1)")`,`    (:target "#phet-charge-out" :attr "textContent" :expr "(${m}) > 0 ? '−  −  −  −  −' : '+  +  +  +  +'")`,`    (:target "#phet-charge-in" :attr "textContent" :expr "(${m}) > 0 ? '+  +  +  +  +' : '−  −  −  −  −'")`,`    (:target "#phet-conc-out" :attr "textContent" :expr "'Out: [Na⁺] ' + Number(vars.naOutConc !== undefined ? vars.naOutConc : ${t.naOut}).toFixed(2) + ' • [K⁺] ' + Number(vars.kOutConc !== undefined ? vars.kOutConc : ${t.kOut}).toFixed(2) + ' mM'")`,`    (:target "#phet-conc-in" :attr "textContent" :expr "'In: [Na⁺] ' + Number(vars.naInConc !== undefined ? vars.naInConc : ${t.naIn}).toFixed(2) + ' • [K⁺] ' + Number(vars.kInConc !== undefined ? vars.kInConc : ${t.kIn}).toFixed(2) + ' mM'")`,`    (:target "#phet-probe-val" :attr "textContent" :expr "Number(vars.probeY !== undefined ? vars.probeY : 236) < 168 ? '0.0 mV (Ref)' : Number(vars.probeY !== undefined ? vars.probeY : 236) <= 214 ? (Number(vars.probeX !== undefined ? vars.probeX : 396) < 284 ? 'Na⁺ Gate (' + Number(vars.naOutConc !== undefined ? vars.naOutConc : ${t.naOut}).toFixed(0) + 'mM)' : 'K⁺ Gate (' + Number(vars.kInConc !== undefined ? vars.kInConc : ${t.kIn}).toFixed(0) + 'mM)') : (${m}).toFixed(1) + ' mV'")`,`    (:target "#phet-bio-chart-panel" :attr "display" :expr "vars.potentialChartVisible === undefined || vars.potentialChartVisible >= 0.5 ? 'inline' : 'none'")`,`    (:target "#phet-bio-charges" :attr "display" :expr "vars.chargesShown === undefined || vars.chargesShown >= 0.5 ? 'inline' : 'none'")`,`    (:target "#phet-bio-conc-overlay" :attr "display" :expr "vars.concentrationReadoutVisible === undefined || vars.concentrationReadoutVisible >= 0.5 ? 'inline' : 'none'")`,`    (:target "#phet-bio-all-ions" :attr "display" :expr "vars.allIonsSimulated === undefined || vars.allIonsSimulated >= 0.5 ? 'inline' : 'none'")`,`    (:target "#phet-bio-stim-bg" :attr "fill" :expr "vars.stimulusActive === undefined || vars.stimulusActive >= 0.5 ? '#0284c7' : '#334155'")`,`    (:target "#phet-bio-stim-txt" :attr "textContent" :expr "vars.stimulusActive === undefined || vars.stimulusActive >= 0.5 ? '⚡ Stimulate: ON' : '⚡ Resting (${t.restingV}mV)'")`,`    (:target "#phet-bio-tog-chart-bg" :attr "fill" :expr "vars.potentialChartVisible === undefined || vars.potentialChartVisible >= 0.5 ? '#0f766e' : '#1e293b'")`,`    (:target "#phet-bio-tog-charges-bg" :attr "fill" :expr "vars.chargesShown === undefined || vars.chargesShown >= 0.5 ? '#0f766e' : '#1e293b'")`,`    (:target "#phet-bio-tog-conc-bg" :attr "fill" :expr "vars.concentrationReadoutVisible === undefined || vars.concentrationReadoutVisible >= 0.5 ? '#0f766e' : '#1e293b'")`,`    (:target "#phet-bio-tog-ions-bg" :attr "fill" :expr "vars.allIonsSimulated === undefined || vars.allIonsSimulated >= 0.5 ? '#0f766e' : '#1e293b'")`,`    (:target "#phet-bio-spd-bg-0" :attr "fill" :expr "Math.round(vars.speedMode !== undefined ? vars.speedMode : 1) === 0 ? '#0284c7' : '#1e293b'")`,`    (:target "#phet-bio-spd-bg-1" :attr "fill" :expr "Math.round(vars.speedMode !== undefined ? vars.speedMode : 1) === 1 ? '#0284c7' : '#1e293b'")`,`    (:target "#phet-bio-spd-bg-2" :attr "fill" :expr "Math.round(vars.speedMode !== undefined ? vars.speedMode : 1) === 2 ? '#0284c7' : '#1e293b'")`,`    (:target "#phet-bio-probe" :attr "transform" :expr "'translate(' + Number(vars.probeX !== undefined ? vars.probeX : 396).toFixed(1) + ', ' + Number(vars.probeY !== undefined ? vars.probeY : 236).toFixed(1) + ')'")`);for(let e=0;e<4;e++){Z.push(`    (:actor :target "#phet-na-ion-${e}" :kinematic true)`,`    (:actor :target "#phet-k-ion-${e}" :kinematic true)`);let t=(e-1.5)*8,n=(e*.22).toFixed(2);Q.push(`    (:target "#phet-na-ion-${e}" :attr "transform" :expr "'translate(' + (188 + ${t.toFixed(1)} + Math.sin((t * 3 + ${n}) * 6.28) * 5).toFixed(1) + ', ' + (${v-40} + ${h} * (68 + ${e*7})).toFixed(1) + ')'")`,`    (:target "#phet-k-ion-${e}" :attr "transform" :expr "'translate(' + (362 + ${t.toFixed(1)} + Math.cos((t * 3 + ${n}) * 6.28) * 5).toFixed(1) + ', ' + (${v+42} - ${g} * (68 + ${e*7})).toFixed(1) + ')'")`)}$.push(`    (:phet-switch :target "#phet-bio-stim-btn" :var "stimulusActive" :tone "660")`,`    (:phet-switch :target "#phet-bio-tog-chart" :var "potentialChartVisible" :tone "520")`,`    (:phet-switch :target "#phet-bio-tog-charges" :var "chargesShown" :tone "540")`,`    (:phet-switch :target "#phet-bio-tog-conc" :var "concentrationReadoutVisible" :tone "560")`,`    (:phet-switch :target "#phet-bio-tog-ions" :var "allIonsSimulated" :tone "580")`,`    (:phet-toolbox-slot :target ".phet-bio-speed-slot" :var "speedMode" :attr "data-speed-mode")`,`    (:phet-probe :target "#phet-bio-probe" :domain "biology" :var "liveVm" :var-x "probeX" :var-y "probeY" :readout-var "probeReading" :min-x 52 :max-x 515 :min-y 116 :max-y 274)`)}else if(B===`circuit`){let e=G?G.name:`voltage`,t=K?K.name:`resistance`,n=G?`Math.max(0.5, Number(vars.${G.name} !== undefined ? vars.${G.name} : ${G.defaultValue}))`:`12.0`,r=`((${K?`Math.max(0.1, Number(vars.${K.name} !== undefined ? vars.${K.name} : ${K.defaultValue}))`:`4.0`}) * (Math.round(vars.loadMode || 0) === 1 ? 2 : Math.round(vars.loadMode || 0) === 2 ? 4 : Math.round(vars.loadMode || 0) === 3 ? 0.25 : 1) * (vars.parallelMode >= 0.5 ? 0.5 : 1))`,i=`(vars.switchClosed !== undefined && vars.switchClosed < 0.5 ? 0 : ${de&&!G?`Math.max(0.05, Number(vars.${de.name} !== undefined ? vars.${de.name} : ${de.defaultValue}) / Math.max(0.2, ${r}))`:`(${n} / ${r})`})`,a=U+38,o=U+J-28,s=Math.round((a+o)*.5),c=o-a,u=[0,1,2,3,4,5].map(e=>`<circle id="phet-e-${e}" cx="100" cy="${a}" r="5.5" fill="#38bdf8" stroke="#e0f2fe" stroke-width="1.5"/>`).join(``);I.push(`    (:var :name "switchClosed" :val 1 :min 0 :max 1 :step 1 :label "Knife Switch")`,`    (:var :name "parallelMode" :val 0 :min 0 :max 1 :step 1 :label "Parallel Branch")`,`    (:var :name "loadMode" :val 0 :min 0 :max 3 :step 1 :label "Load Component")`,`    (:var :name "socketSlot" :val 0 :min -1 :max 2 :step 1 :label "Active Socket")`,`    (:var :name "snapX" :val 344 :min 90 :max 475 :step 1 :label "Snap Puck X")`,`    (:var :name "snapY" :val ${a} :min ${a-16} :max ${o+16} :step 1 :label "Snap Puck Y")`,`    (:var :name "probeX" :val 284 :min 55 :max 515 :step 1 :label "Probe X")`,`    (:var :name "probeY" :val ${a+42} :min 115 :max 380 :step 1 :label "Probe Y")`,`    (:var :name "probeReading" :val 0 :min 0 :max 500 :step 0.01 :label "Probe Reading")`),X=`
      <g id="phet-circuit-board">
        <!-- Copper Closed Circuit Wire Loop -->
        <rect x="96" y="${a}" width="376" height="${c}" rx="20" fill="none" stroke="#475569" stroke-width="12"/>
        <rect x="96" y="${a}" width="376" height="${c}" rx="20" fill="none" stroke="#f59e0b" stroke-width="4.5" stroke-opacity="0.85"/>
        <!-- Magnetic Snap Socket Targets (Top Series / Center Parallel / Bottom Return) -->
        <circle cx="344" cy="${a}" r="11" fill="none" stroke="#38bdf8" stroke-width="1.4" stroke-dasharray="3 3" opacity="0.7"/>
        <circle cx="344" cy="${s}" r="11" fill="none" stroke="#a855f7" stroke-width="1.4" stroke-dasharray="3 3" opacity="0.8"/>
        <circle cx="344" cy="${o}" r="11" fill="none" stroke="#38bdf8" stroke-width="1.4" stroke-dasharray="3 3" opacity="0.7"/>
        <!-- Optional Parallel Branch (Toggled via #phet-parallel-btn or Snap Puck) -->
        <g id="phet-parallel-branch" display="none">
          <line x1="150" y1="${a}" x2="150" y2="${s}" stroke="#f59e0b" stroke-width="4.5"/>
          <line x1="150" y1="${s}" x2="418" y2="${s}" stroke="#f59e0b" stroke-width="4.5"/>
          <line x1="418" y1="${a}" x2="418" y2="${s}" stroke="#f59e0b" stroke-width="4.5"/>
          <g transform="translate(284, ${s})">
            <circle id="phet-bulb2-glow" cx="0" cy="-2" r="24" fill="#facc15" opacity="0.35" filter="url(#phet-glow)"/>
            <circle cx="0" cy="-2" r="14" fill="#fef08a" fill-opacity="0.65" stroke="#eab308" stroke-width="2"/>
            <text x="0" y="25" fill="#94a3b8" font-size="8" font-weight="800" text-anchor="middle">PARALLEL R₂</text>
          </g>
        </g>
        <!-- Interactive Knife Switch (Click to Open / Close Circuit) -->
        <g id="phet-knife-switch" transform="translate(178, ${a})" style="cursor:pointer;">
          <rect x="-26" y="-18" width="52" height="36" rx="6" fill="rgba(15,23,42,0.75)" stroke="#38bdf8" stroke-width="1.2"/>
          <circle cx="-16" cy="0" r="4" fill="#fbbf24"/>
          <circle cx="16" cy="0" r="4" fill="#fbbf24"/>
          <line id="phet-switch-blade" x1="-16" y1="0" x2="16" y2="0" stroke="#38bdf8" stroke-width="3.5" stroke-linecap="round"/>
          <text id="phet-switch-label" x="0" y="14" fill="#34d399" font-size="7.5" font-weight="800" text-anchor="middle">CLOSED</text>
        </g>
        <!-- Series / Parallel Interactive Mode Button -->
        <g id="phet-parallel-btn" transform="translate(358, ${a-26})" style="cursor:pointer;">
          <rect id="phet-parallel-bg" width="112" height="20" rx="5" fill="#1e293b" stroke="#38bdf8" stroke-width="1"/>
          <text id="phet-parallel-txt" x="56" y="13.5" fill="#e2e8f0" font-size="9" font-weight="800" text-anchor="middle">Mode: Series</text>
        </g>
        <!-- Battery Cell (Left Rail) -->
        <g transform="translate(66, ${s-38})">
          <rect width="60" height="76" rx="8" fill="#1e293b" stroke="#f59e0b" stroke-width="2.5"/>
          <rect x="18" y="-8" width="24" height="8" rx="2" fill="#fbbf24"/>
          <rect x="4" y="4" width="52" height="22" rx="4" fill="#d97706"/>
          <text x="30" y="20" fill="#fffbeb" font-size="11" font-weight="900" text-anchor="middle">+</text>
          <text id="phet-battery-val" x="30" y="54" fill="#38bdf8" font-size="11" font-weight="900" text-anchor="middle" font-family="monospace">12.0V</text>
        </g>
        <!-- Glowing Incandescent Light Bulb (Top Rail) -->
        <g transform="translate(284, ${a})">
          <circle id="phet-bulb-glow" cx="0" cy="-2" r="34" fill="#facc15" opacity="0.35" filter="url(#phet-glow)"/>
          <circle id="phet-bulb-core" cx="0" cy="-2" r="20" fill="#fef08a" fill-opacity="0.65" stroke="#eab308" stroke-width="2.5"/>
          <path d="M-9 6 L-5 -6 L0 2 L5 -6 L9 6" fill="none" stroke="#f97316" stroke-width="2.5" stroke-linecap="round"/>
          <rect x="-10" y="16" width="20" height="10" rx="2" fill="#94a3b8"/>
        </g>
        <!-- Color-Coded Resistor (Bottom Rail) -->
        <g transform="translate(234, ${o-15})">
          <rect width="100" height="30" rx="8" fill="#fde68a" stroke="#b45309" stroke-width="2"/>
          <rect x="18" y="2" width="8" height="26" fill="#dc2626"/>
          <rect x="34" y="2" width="8" height="26" fill="#7c3aed"/>
          <rect x="50" y="2" width="8" height="26" fill="#d97706"/>
          <text id="phet-resistor-val" x="78" y="19" fill="#0f172a" font-size="10" font-weight="900" text-anchor="middle" font-family="monospace">4Ω</text>
        </g>
        <!-- Live Analog Ammeter (Right Rail) -->
        <g transform="translate(472, ${s})">
          <circle r="30" fill="#0b1220" stroke="#38bdf8" stroke-width="2.5"/>
          <path d="M-20 8 A22 22 0 0 1 20 8" fill="none" stroke="#334155" stroke-width="3"/>
          <line id="phet-meter-needle" x1="0" y1="8" x2="0" y2="-16" stroke="#facc15" stroke-width="2.5" stroke-linecap="round"/>
          <circle cx="0" cy="8" r="3.5" fill="#38bdf8"/>
          <text x="0" y="22" fill="#94a3b8" font-size="8.5" font-weight="800" text-anchor="middle">AMMETER</text>
        </g>
        <!-- Draggable Snap-to-Socket Circuit Coupler Puck -->
        <g id="phet-snap-node" transform="translate(344, ${a})" style="cursor:grab;">
          <circle r="10" fill="#1e293b" stroke="#a855f7" stroke-width="2.2"/>
          <circle r="3.5" fill="#c084fc"/>
        </g>
        <!-- Animated Drifting Electrons -->
        ${u}
        <!-- Draggable Voltmeter / Nodal Sensor Probe -->
        <g id="phet-voltmeter-probe" transform="translate(284, ${a+42})" style="cursor:grab;">
          <circle cx="0" cy="0" r="8" fill="rgba(56,189,248,0.22)" stroke="#38bdf8" stroke-width="2"/>
          <circle cx="0" cy="0" r="2.5" fill="#facc15"/>
          <rect x="10" y="-15" width="96" height="30" rx="6" fill="#0f172a" stroke="#38bdf8" stroke-width="1.4"/>
          <text id="phet-probe-zone" x="58" y="-3" fill="#94a3b8" font-size="7.5" font-weight="700" text-anchor="middle">DRAG PROBE</text>
          <text id="phet-probe-val" x="58" y="10" fill="#34d399" font-size="10" font-weight="900" text-anchor="middle" font-family="monospace">12.00 V</text>
        </g>
      </g>`,Z.push(`    (:actor :target "#phet-bulb-glow" :kinematic true)`,`    (:actor :target "#phet-bulb-core" :kinematic true)`,`    (:actor :target "#phet-bulb2-glow" :kinematic true)`,`    (:actor :target "#phet-battery-val" :kinematic true)`,`    (:actor :target "#phet-resistor-val" :kinematic true)`,`    (:actor :target "#phet-meter-needle" :kinematic true)`,`    (:actor :target "#phet-switch-blade" :kinematic true)`,`    (:actor :target "#phet-snap-node" :kinematic true)`,`    (:actor :target "#phet-voltmeter-probe" :kinematic true)`),Q.push(`    (:target "#sensor-val" :attr "textContent" :expr "'Σ = ' + (${i}).toFixed(2) + ' A'")`,`    (:target "#phet-battery-val" :attr "textContent" :expr "(${n}).toFixed(1) + 'V'")`,`    (:target "#phet-resistor-val" :attr "textContent" :expr "(${r}).toFixed(1) + 'Ω'")`,`    (:target "#phet-bulb-glow" :attr "opacity" :expr "vars.switchClosed !== undefined && vars.switchClosed < 0.5 ? '0.04' : Math.min(0.9, 0.14 + Math.min(1, (${i}) / 12) * 0.72).toFixed(2)")`,`    (:target "#phet-bulb-glow" :attr "r" :expr "(22 + Math.min(28, (${i}) * 2.4)).toFixed(1)")`,`    (:target "#phet-bulb-core" :attr "fill-opacity" :expr "vars.switchClosed !== undefined && vars.switchClosed < 0.5 ? '0.15' : Math.min(1, 0.25 + Math.min(1, (${i}) / 10) * 0.75).toFixed(2)")`,`    (:target "#phet-bulb2-glow" :attr "opacity" :expr "vars.switchClosed !== undefined && vars.switchClosed < 0.5 ? '0.04' : Math.min(0.85, 0.14 + Math.min(1, (${i}) / 14) * 0.68).toFixed(2)")`,`    (:target "#phet-meter-needle" :attr "transform" :expr "'rotate(' + Math.max(-55, Math.min(55, -55 + Math.min(1, (${i}) / 12) * 110)).toFixed(1) + ' 0 8)'")`,`    (:target "#phet-switch-blade" :attr "y2" :expr "vars.switchClosed !== undefined && vars.switchClosed < 0.5 ? '-13' : '0'")`,`    (:target "#phet-switch-label" :attr "textContent" :expr "vars.switchClosed !== undefined && vars.switchClosed < 0.5 ? 'OPEN' : 'CLOSED'")`,`    (:target "#phet-switch-label" :attr "fill" :expr "vars.switchClosed !== undefined && vars.switchClosed < 0.5 ? '#f87171' : '#34d399'")`,`    (:target "#phet-parallel-branch" :attr "display" :expr "vars.parallelMode >= 0.5 ? 'inline' : 'none'")`,`    (:target "#phet-parallel-bg" :attr "fill" :expr "vars.parallelMode >= 0.5 ? '#0284c7' : '#1e293b'")`,`    (:target "#phet-parallel-txt" :attr "textContent" :expr "vars.parallelMode >= 0.5 ? 'Mode: Parallel' : 'Mode: Series'")`,`    (:target "#phet-snap-node" :attr "transform" :expr "'translate(' + Number(vars.snapX !== undefined ? vars.snapX : 344).toFixed(1) + ', ' + Number(vars.snapY !== undefined ? vars.snapY : ${a}).toFixed(1) + ')'")`,`    (:target "#phet-voltmeter-probe" :attr "transform" :expr "'translate(' + Number(vars.probeX !== undefined ? vars.probeX : 284).toFixed(1) + ', ' + Number(vars.probeY !== undefined ? vars.probeY : ${a+42}).toFixed(1) + ')'")`);for(let e=0;e<6;e++){Z.push(`    (:actor :target "#phet-e-${e}" :kinematic true :will-change true)`);let t=`(((t * (vars.switchClosed !== undefined && vars.switchClosed < 0.5 ? 0 : Math.max(0.35, Math.min(3.5, (${i}) * 0.35))) + ${(e/6).toFixed(3)}) % 1))`;Q.push(`    (:target "#phet-e-${e}" :attr "cx" :expr "${t} < 0.35 ? (96 + (${t} / 0.35) * 376) : ${t} < 0.50 ? 472 : ${t} < 0.85 ? (472 - ((${t} - 0.50) / 0.35) * 376) : 96")`,`    (:target "#phet-e-${e}" :attr "cy" :expr "${t} < 0.35 ? ${a} : ${t} < 0.50 ? (${a} + ((${t} - 0.35) / 0.15) * ${c}) : ${t} < 0.85 ? ${o} : (${o} - ((${t} - 0.85) / 0.15) * ${c})")`)}if(z){for(let e=0;e<Math.min(4,R);e++)Q.push(`    (:target "#phet-toolbox-bg-${e}" :attr "stroke" :expr "Math.round(vars.loadMode || 0) === ${e} ? '#38bdf8' : '#334155'")`);$.push(`    (:phet-toolbox-slot :target ".phet-toolbox-item" :var "loadMode" :attr "data-load-mode")`)}$.push(`    (:phet-switch :target "#phet-knife-switch" :var "switchClosed" :tone "520")`,`    (:clickable :target "#phet-parallel-btn" :action "phet-toggle-var" :var "parallelMode")`,`    (:phet-snap-socket :target "#phet-snap-node" :sockets "344,${a};344,${s};344,${o}" :snap-radius 48 :var-x "snapX" :var-y "snapY" :slot-var "socketSlot" :var "parallelMode" :slot-vals "0,1,0")`,`    (:phet-probe :target "#phet-voltmeter-probe" :domain "circuit" :var-x "probeX" :var-y "probeY" :readout-var "probeReading" :volt-var "${l(e)}" :res-var "${l(t)}" :switch-var "switchClosed" :load-var "loadMode" :branch-var "parallelMode" :min-x 55 :max-x 515 :min-y 115 :max-y 380)`)}else if(B===`chemistry`){let e=pe||ue,t=Math.max(.1,e.max-e.min),n=Number((t*.28).toFixed(3)),r=Number(Math.max(e.step||.05,t*.06).toFixed(3)),i=`Math.max(0.05, Math.min(1, ((vars.${e.name} !== undefined ? vars.${e.name} : ${e.defaultValue}) - ${e.min}) / ${Math.max(.01,e.max-e.min)}))`,a=[0,1,2,3,4,5].map(e=>`<circle id="phet-mol-${e}" cx="${190+e*34}" cy="${Y+20}" r="6" fill="#34d399" stroke="#ecfdf5" stroke-width="1.2"/>`).join(``);I.push(`    (:var :name "emitterActive" :val 0 :min 0 :max 1 :step 1 :label "Faucet Pouring")`,`    (:var :name "probeX" :val 284 :min 70 :max 490 :step 1 :label "Probe X")`,`    (:var :name "probeY" :val ${Y+10} :min 120 :max 385 :step 1 :label "Probe Y")`,`    (:var :name "probeReading" :val 0 :min 0 :max 20 :step 0.01 :label "Probe Reading")`),X=`
      <g id="phet-chemistry-beaker">
        <!-- Hold-to-Pour Solute Faucet Dispenser -->
        <g id="phet-faucet-btn" transform="translate(64, ${U+26})" style="cursor:pointer;">
          <rect width="78" height="36" rx="7" fill="#1e293b" stroke="#38bdf8" stroke-width="1.5"/>
          <path d="M78 18 L112 18 L112 34" fill="none" stroke="#94a3b8" stroke-width="6" stroke-linecap="round"/>
          <text x="39" y="16" fill="#38bdf8" font-size="8.5" font-weight="800" text-anchor="middle">HOLD POUR</text>
          <text x="39" y="29" fill="#cbd5e1" font-size="8" font-weight="700" text-anchor="middle">+ Solute</text>
        </g>
        <rect id="phet-faucet-stream" x="172" y="${U+58}" width="8" height="${Math.max(40,Y-U-58)}" rx="4" fill="#38bdf8" opacity="0.0"/>
        <rect x="160" y="${U+26}" width="248" height="${J-46}" rx="14" fill="#0b1220" stroke="#94a3b8" stroke-width="3"/>
        <rect id="phet-liquid-rect" x="164" y="${Y-18}" width="240" height="${Math.max(40,Math.round(J*.45))}" rx="8" fill="#0284c7" fill-opacity="0.45" style="cursor:ns-resize;"/>
        <line x1="168" y1="${Y-20}" x2="188" y2="${Y-20}" stroke="#64748b" stroke-width="1.5"/>
        <line x1="168" y1="${Y+10}" x2="184" y2="${Y+10}" stroke="#64748b" stroke-width="1.5"/>
        <line x1="168" y1="${Y+40}" x2="188" y2="${Y+40}" stroke="#64748b" stroke-width="1.5"/>
        ${a}
        <g id="phet-sensor-probe" transform="translate(284, ${Y+10})" style="cursor:grab;">
          <circle cx="0" cy="0" r="7" fill="rgba(52,211,153,0.25)" stroke="#34d399" stroke-width="2"/>
          <rect x="10" y="-14" width="90" height="28" rx="6" fill="#0f172a" stroke="#34d399" stroke-width="1.2"/>
          <text id="phet-probe-zone" x="55" y="-2" fill="#94a3b8" font-size="7.5" font-weight="700" text-anchor="middle">SOLUTION</text>
          <text id="phet-probe-val" x="55" y="10" fill="#34d399" font-size="9.5" font-weight="900" text-anchor="middle" font-family="monospace">${c(String(e.defaultValue))} M</text>
        </g>
      </g>`,Z.push(`    (:actor :target "#phet-liquid-rect" :kinematic true)`,`    (:actor :target "#phet-faucet-stream" :kinematic true)`,`    (:actor :target "#phet-sensor-probe" :kinematic true)`),Q.push(`    (:target "#sensor-val" :attr "textContent" :expr "'Σ = ' + Number(vars.${e.name} !== undefined ? vars.${e.name} : ${e.defaultValue}).toFixed(2) + '${e.unit?` `+l(e.unit):` M`}'")`,`    (:target "#phet-liquid-rect" :attr "fill-opacity" :expr "(0.22 + ${i} * 0.65).toFixed(2)")`,`    (:target "#phet-faucet-stream" :attr "opacity" :expr "vars.emitterActive >= 0.5 ? '0.85' : '0.0'")`,`    (:target "#phet-sensor-probe" :attr "transform" :expr "'translate(' + Number(vars.probeX !== undefined ? vars.probeX : 284).toFixed(1) + ', ' + Number(vars.probeY !== undefined ? vars.probeY : ${Y+10}).toFixed(1) + ')'")`),$.push(`    (:phet-emitter :target "#phet-faucet-btn" :var "${l(e.name)}" :active-var "emitterActive" :rate ${n} :impulse ${r} :min ${e.min} :max ${e.max} :step ${e.step})`,`    (:phet-drag-control :target "#phet-liquid-rect" :axis "y" :var "${l(e.name)}" :min-px ${U+40} :max-px ${U+J-30} :invert true)`,`    (:phet-probe :target "#phet-sensor-probe" :domain "chemistry" :var "${l(e.name)}" :var-x "probeX" :var-y "probeY" :readout-var "probeReading" :min-x 70 :max-x 490 :min-y 120 :max-y 385)`);for(let e=0;e<6;e++){Z.push(`    (:actor :target "#phet-mol-${e}" :kinematic true)`);let t=(e*.17).toFixed(2);Q.push(`    (:target "#phet-mol-${e}" :attr "cy" :expr "(${Y+18} + Math.sin((t * 2 + ${t}) * Math.PI * 2) * 28).toFixed(1)")`)}}else if(B===`gas`){let e=fe||ue,t=Math.max(1,e.max-e.min),n=Number((t*.25).toFixed(2)),r=Number(Math.max(e.step||1,t*.05).toFixed(2)),i=`Math.max(0.1, Math.min(1, ((vars.${e.name} !== undefined ? vars.${e.name} : ${e.defaultValue}) - ${e.min}) / ${Math.max(.01,e.max-e.min)}))`,a=[0,1,2,3,4,5].map(e=>`<circle id="phet-mol-${e}" cx="${150+e*46}" cy="${Y}" r="7" fill="#f97316" stroke="#ffedd5" stroke-width="1.5"/>`).join(``);I.push(`    (:var :name "emitterActive" :val 0 :min 0 :max 1 :step 1 :label "Heater Active")`),X=`
      <g id="phet-gas-chamber">
        <rect x="92" y="${U+28}" width="320" height="${J-64}" rx="10" fill="#0b1220" stroke="#64748b" stroke-width="3"/>
        <rect id="phet-piston" x="96" y="${U+32}" width="312" height="16" rx="4" fill="#475569" stroke="#38bdf8" stroke-width="1.5" style="cursor:ns-resize;"/>
        <rect x="438" y="${U+32}" width="26" height="${J-64}" rx="13" fill="#0b1220" stroke="#94a3b8" stroke-width="2"/>
        <rect id="phet-thermo-bar" x="444" y="${Y}" width="14" height="60" rx="7" fill="#ef4444"/>
        <!-- Press-and-Hold Thermal Burner / Gas Pump -->
        <g id="phet-pump-btn" transform="translate(202, ${U+J-32})" style="cursor:pointer;">
          <rect width="104" height="24" rx="6" fill="#7c2d12" stroke="#f97316" stroke-width="1.5"/>
          <ellipse id="phet-pump-flame" cx="52" cy="-6" rx="18" ry="6" fill="#fb923c" opacity="0.15"/>
          <text x="52" y="15.5" fill="#ffedd5" font-size="9" font-weight="800" text-anchor="middle">HOLD HEAT / PUMP</text>
        </g>
        ${a}
      </g>`,Z.push(`    (:actor :target "#phet-thermo-bar" :kinematic true)`,`    (:actor :target "#phet-pump-flame" :kinematic true)`),Q.push(`    (:target "#sensor-val" :attr "textContent" :expr "'Σ = ' + Number(vars.${e.name} !== undefined ? vars.${e.name} : ${e.defaultValue}).toFixed(1) + '${e.unit?` `+l(e.unit):` K`}'")`,`    (:target "#phet-thermo-bar" :attr "height" :expr "(24 + ${i} * ${Math.max(40,J-110)}).toFixed(1)")`,`    (:target "#phet-pump-flame" :attr "opacity" :expr "vars.emitterActive >= 0.5 ? '0.95' : '0.15'")`),$.push(`    (:phet-emitter :target "#phet-pump-btn" :var "${l(e.name)}" :active-var "emitterActive" :rate ${n} :impulse ${r} :min ${e.min} :max ${e.max} :step ${e.step})`,`    (:phet-drag-control :target "#phet-piston" :axis "y" :var "${l(e.name)}" :min-px ${U+32} :max-px ${U+J-50} :invert true)`);for(let e=0;e<6;e++){Z.push(`    (:actor :target "#phet-mol-${e}" :kinematic true)`);let t=(e*.19).toFixed(2);Q.push(`    (:target "#phet-mol-${e}" :attr "cx" :expr "(252 + Math.sin((t * (1 + ${i} * 3) + ${t}) * Math.PI * 2) * 126).toFixed(1)")`,`    (:target "#phet-mol-${e}" :attr "cy" :expr "(${Y} + Math.cos((t * (1.3 + ${i} * 2.6) + ${t}) * Math.PI * 2) * ${Math.round(J*.24)}).toFixed(1)")`)}}else if(B===`mechanics`){let e=me||ue,t=`Math.max(0.05, Math.min(1, ((vars.${e.name} !== undefined ? vars.${e.name} : ${e.defaultValue}) - ${e.min}) / ${Math.max(.01,e.max-e.min)}))`,n=q?q.name:`dialAngle`,r=q?q.min:-45,i=q?q.max:45,a=U+56;q||I.push(`    (:var :name "dialAngle" :val 0 :min -45 :max 45 :step 1 :label "Launch / Ramp Angle (°)")`);let o=Y+36;X=`
      <g id="phet-mechanics-track">
        <line x1="68" y1="${o}" x2="500" y2="${o}" stroke="#64748b" stroke-width="5" stroke-linecap="round"/>
        <g id="phet-cart" transform="translate(240, ${o-48})" style="cursor:ew-resize;">
          <rect width="74" height="38" rx="6" fill="#0284c7" stroke="#38bdf8" stroke-width="2"/>
          <circle cx="16" cy="42" r="7" fill="#cbd5e1" stroke="#334155" stroke-width="2"/>
          <circle cx="58" cy="42" r="7" fill="#cbd5e1" stroke="#334155" stroke-width="2"/>
          <line id="phet-force-vec" x1="74" y1="19" x2="124" y2="19" stroke="#f59e0b" stroke-width="4" stroke-linecap="round"/>
        </g>
        <!-- Rotary Angle / Ramp Tilt Dial -->
        <g id="phet-angle-dial" transform="translate(452, ${a})" style="cursor:grab;">
          <circle r="30" fill="#0b1220" stroke="#38bdf8" stroke-width="2"/>
          <line id="phet-angle-arm" x1="0" y1="0" x2="22" y2="0" stroke="#f59e0b" stroke-width="3" stroke-linecap="round"/>
          <circle r="4" fill="#38bdf8"/>
          <text id="phet-angle-val" x="0" y="21" fill="#e2e8f0" font-size="8.5" font-weight="800" text-anchor="middle" font-family="monospace">0°</text>
        </g>
        <rect x="68" y="${U+26}" width="180" height="14" rx="7" fill="#1e293b"/>
        <rect id="phet-energy-bar" x="68" y="${U+26}" width="90" height="14" rx="7" fill="#10b981"/>
        <text x="68" y="${U+20}" fill="#94a3b8" font-size="9.5" font-weight="700">KINETIC ENERGY</text>
      </g>`,Z.push(`    (:actor :target "#phet-cart" :kinematic true :will-change true)`,`    (:actor :target "#phet-force-vec" :kinematic true)`,`    (:actor :target "#phet-angle-arm" :kinematic true)`,`    (:actor :target "#phet-energy-bar" :kinematic true)`),Q.push(`    (:target "#sensor-val" :attr "textContent" :expr "'Σ = ' + Number(vars.${e.name} !== undefined ? vars.${e.name} : ${e.defaultValue}).toFixed(2) + '${e.unit?` `+l(e.unit):``}'")`,`    (:target "#phet-cart" :attr "transform" :expr "'translate(' + (110 + ((t * (0.6 + ${t} * 1.4)) % 1) * 260).toFixed(1) + ', ${o-48})'")`,`    (:target "#phet-force-vec" :attr "x2" :expr "(84 + ${t} * 68).toFixed(1)")`,`    (:target "#phet-angle-arm" :attr "transform" :expr "'rotate(' + Number(vars.${n} || 0).toFixed(1) + ')'")`,`    (:target "#phet-angle-val" :attr "textContent" :expr "Math.round(vars.${n} || 0) + '°'")`,`    (:target "#phet-energy-bar" :attr "width" :expr "(24 + ${t} * 156).toFixed(1)")`),$.push(`    (:phet-drag-control :target "#phet-cart" :axis "x" :var "${l(e.name)}" :min-px 90 :max-px 460)`,`    (:phet-rotary-dial :target "#phet-angle-dial" :var "${l(n)}" :cx 452 :cy ${a} :min ${r} :max ${i} :step 1)`)}else{let e=he||ue,t=Math.max(.1,e.max-e.min),n=Number((t*.25).toFixed(3)),r=Number(Math.max(e.step||.1,t*.05).toFixed(3)),i=`Math.max(0.1, Math.min(1, ((vars.${e.name} !== undefined ? vars.${e.name} : ${e.defaultValue}) - ${e.min}) / ${Math.max(.01,e.max-e.min)}))`,a=q?q.name:`dialAngle`,o=q?q.min:-90,s=q?q.max:90,c=U+54;q||I.push(`    (:var :name "dialAngle" :val 0 :min -90 :max 90 :step 1 :label "Phase / Beam Angle (°)")`),I.push(`    (:var :name "emitterActive" :val 0 :min 0 :max 1 :step 1 :label "Pulse Active")`),X=`
      <g id="phet-wave-bench">
        <line x1="60" y1="${Y}" x2="508" y2="${Y}" stroke="#334155" stroke-width="1.5" stroke-dasharray="4 4"/>
        <path id="primary-path" d="M 64,${Y} Q 175,${Y-60} 284,${Y} T 504,${Y}" fill="none" stroke="url(#phet-grad)" stroke-width="5" stroke-linecap="round" filter="url(#phet-glow)"/>
        <circle id="probe-pin" cx="284" cy="${Y}" r="12" fill="#10b981" stroke="#34d399" stroke-width="2.5" filter="url(#phet-glow)" style="cursor:ns-resize;"/>
        <!-- Rotary Phase / Optics Angle Dial -->
        <g id="phet-angle-dial" transform="translate(468, ${c})" style="cursor:grab;">
          <circle r="26" fill="#0b1220" stroke="#38bdf8" stroke-width="1.8"/>
          <line id="phet-angle-arm" x1="0" y1="0" x2="18" y2="0" stroke="#34d399" stroke-width="2.8" stroke-linecap="round"/>
          <circle r="3.5" fill="#38bdf8"/>
          <text id="phet-angle-val" x="0" y="18" fill="#e2e8f0" font-size="8" font-weight="800" text-anchor="middle" font-family="monospace">0°</text>
        </g>
        <!-- Hold-to-Pulse Wave / Photon Source -->
        <g id="phet-emitter-btn" transform="translate(46, ${U+34})" style="cursor:pointer;">
          <rect id="phet-emitter-bg" width="88" height="24" rx="6" fill="#1e293b" stroke="#38bdf8" stroke-width="1.2"/>
          <text x="44" y="15.5" fill="#e2e8f0" font-size="8.5" font-weight="800" text-anchor="middle">HOLD PULSE +</text>
        </g>
      </g>`,Z.push(`    (:actor :target "#primary-path" :kinematic true :will-change true)`,`    (:actor :target "#probe-pin" :kinematic true :will-change true)`,`    (:actor :target "#phet-angle-arm" :kinematic true)`),Q.push(`    (:target "#primary-path" :attr "d" :expr "'M 64,${Y} Q 175,' + (${Y} - Math.sin((t + (vars.${a} || 0) / 360) * Math.PI * 2) * (24 + ${i} * 64)).toFixed(1) + ' 284,${Y} T 504,${Y}'")`,`    (:target "#probe-pin" :attr "cy" :expr "(${Y} - Math.sin((t + (vars.${a} || 0) / 360) * Math.PI * 2) * (16 + ${i} * 38)).toFixed(1)")`,`    (:target "#phet-angle-arm" :attr "transform" :expr "'rotate(' + Number(vars.${a} || 0).toFixed(1) + ')'")`,`    (:target "#phet-angle-val" :attr "textContent" :expr "Math.round(vars.${a} || 0) + '°'")`,`    (:target "#phet-emitter-bg" :attr "fill" :expr "vars.emitterActive >= 0.5 ? '#0284c7' : '#1e293b'")`,`    (:target "#sensor-val" :attr "textContent" :expr "'Σ = ' + (Math.abs(Math.sin(t * Math.PI * 2)) * (vars.${e.name} !== undefined ? vars.${e.name} : ${e.defaultValue})).toFixed(3)")`),$.push(`    (:phet-drag-control :target "#probe-pin" :axis "y" :var "${l(e.name)}" :min-px ${U+30} :max-px ${U+J-30} :invert true)`,`    (:phet-rotary-dial :target "#phet-angle-dial" :var "${l(a)}" :cx 468 :cy ${c} :min ${o} :max ${s} :step 1)`,`    (:phet-emitter :target "#phet-emitter-btn" :var "${l(e.name)}" :active-var "emitterActive" :rate ${n} :impulse ${r} :min ${e.min} :max ${e.max} :step ${e.step})`)}z&&(Q.push(`    (:target "#phet-parsed-view-0" :attr "display" :expr "Math.round(vars.activeView || 0) === 0 ? 'inline' : 'none'")`,`    (:target "#phet-parsed-view-1" :attr "display" :expr "Math.round(vars.activeView || 0) === 1 ? 'inline' : 'none'")`,`    (:target "#phet-view-tab-bg-0" :attr "fill" :expr "Math.round(vars.activeView || 0) === 0 ? '#0284c7' : '#1e293b'")`,`    (:target "#phet-view-tab-bg-1" :attr "fill" :expr "Math.round(vars.activeView || 0) === 1 ? '#0284c7' : '#1e293b'")`),$.push(`    (:clickable :target "#phet-view-tab-0" :set "activeView" :val 0)`,`    (:clickable :target "#phet-view-tab-1" :set "activeView" :val 1)`));let ve=`
<svg id="stage-svg" viewBox="0 0 800 480" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg" style="background:#090d16;">
  <defs>
    <linearGradient id="phet-grad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#38bdf8"/>
      <stop offset="100%" stop-color="#3b82f6"/>
    </linearGradient>
    <filter id="phet-glow" x="-20%" y="-20%" width="140%" height="140%">
      <feGaussianBlur stdDeviation="3.5" result="blur"/>
      <feMerge>
        <feMergeNode in="blur"/>
        <feMergeNode in="SourceGraphic"/>
      </feMerge>
    </filter>
  </defs>

  <rect id="phet-stage-bg" width="800" height="480" fill="#090d16" />
  <g id="phet-apparatus-frame">
    <rect x="16" y="14" width="768" height="452" rx="14" fill="#0f172a" stroke="#1e293b" stroke-width="1.5" />
    <text x="32" y="44" fill="#f8fafc" font-size="19" font-weight="900" font-family="system-ui, sans-serif">${k}</text>
    <rect x="32" y="53" width="236" height="20" rx="4" fill="rgba(56, 189, 248, 0.15)" stroke="#38bdf8" stroke-width="1" />
    <text x="150" y="67" fill="#38bdf8" font-size="10" font-weight="800" text-anchor="middle">${A}</text>
    <text x="768" y="42" fill="${z?`#34d399`:`#94a3b8`}" font-size="10.5" font-weight="700" text-anchor="end" font-family="monospace">${V}</text>
    <text x="768" y="64" fill="#94a3b8" font-size="10" text-anchor="end" font-family="system-ui, sans-serif">${H}</text>
    <rect x="28" y="${U-4}" width="512" height="${W+8}" rx="10" fill="#0b1220" stroke="#334155" stroke-width="1.5" />
  </g>

  ${re}

  <g id="phet-parsed-artwork-root">
    <g id="phet-parsed-view-0" display="inline">
      ${X}
      ${ce}
    </g>
    ${le}
  </g>

  <g id="telemetry-bezel">
    <rect x="556" y="88" width="208" height="74" rx="10" fill="#0b0f19" stroke="#38bdf8" stroke-width="1.5"/>
    <text x="660" y="110" fill="#94a3b8" font-size="10" font-weight="800" text-anchor="middle" letter-spacing="1">SIMULATION SENSOR</text>
    <text id="sensor-val" x="660" y="142" fill="#38bdf8" font-size="17" font-weight="900" text-anchor="middle" font-family="monospace">Σ = 1.000</text>
    ${ne}
    <rect x="556" y="366" width="208" height="80" rx="8" fill="#0b1220" stroke="#1e293b" stroke-width="1"/>
    <text x="566" y="385" fill="#38bdf8" font-size="9.5" font-weight="800" font-family="system-ui, sans-serif">EXTRACTED INVARIANT</text>
    <text x="566" y="405" fill="#cbd5e1" font-size="10" font-family="system-ui, sans-serif">${c((S[0]||``).slice(0,34))}</text>
    <text x="566" y="423" fill="#94a3b8" font-size="9.5" font-family="system-ui, sans-serif">${c((S[1]||``).slice(0,36))}</text>
    <text x="566" y="439" fill="#64748b" font-size="9" font-family="monospace">0 KB cloud • Pure W3C SVG</text>
  </g>
</svg>
`.trim(),ye=ge.length>0?`\n  (:computed (\n${ge.join(`
`)}\n  ))\n`:``,be=$.length>0?`\n  (:gestures (\n${$.join(`
`)}\n  ))\n`:``,xe=_e.length>0?`\n${_e.join(`
`)}\n`:``;return{svgMarkup:ve,astSource:`(:scene :id "${j}" :title "${M}" :stage "${N}" :duration 12.0
  (:static (
    (:element :target "#phet-apparatus-frame" :cache true)
    (:element :target "#telemetry-bezel" :cache true)
  ))

  (:actors (
${Z.join(`
`)}
  ))

  (:vars (
${I.join(`
`)}
  ))

  (:inputs (
${L.join(`
`)}
  ))
${ye}${be}${xe}
  (:subtitles (
    (:start 0.00 :end 4.00 :en "${z?`Parsed HTML5 workbench for '${M}' (${R} bundle assets and ${u.length} model controls extracted offline).`:`Domain interactive workbench for '${M}' (${u.length} extracted model controls).`}" :es "Banco interactivo HTML5 para '${M}' (${u.length} controles extraídos sin conexión).")
    (:start 4.00 :end 8.00 :en "${P}." :es "Observa la relación invariante en tiempo real mientras ajustas los parámetros.")
    (:start 8.00 :end 12.00 :en "Adjusting live input sliders patches the pure-SVG apparatus directly at 60 FPS." :es "Ajustar los controles actualiza directamente la capa SVG a 60 FPS.")
  ))

  (:keyframes (
    (:t 0.00 :title "Baseline State" :rule "${P}")
    (:t 0.50 :title "Dynamic Response" :rule "${F}")
    (:t 1.00 :title "Steady-State Conservation" :rule "60 FPS pure-SVG vector kinematics verified offline")
  ))

  (:interactive false)

  (:bindings (
${Q.join(`
`)}
  ))
)`.trim(),invariants:S,extractedPropertyCount:u.length,extractedSvgCount:0,extractedSpriteCount:f.length,extractedPathCount:p.length,synthesisMode:ee,title:a}}async function le(e,t=`phet-simulation.html`){let r=new Blob([e]).size,i=b(e,t),a=i.simName.toLowerCase(),o=(i.simName+` `+i.title+` `+t).toLowerCase(),s=e.includes(`phet.chipper.runWebpack`),c=null;s?a===`ohms-law`?c=`ohms-law`:a===`faradays-law`||a===`faraday`?c=`faraday`:a===`acid-base-solutions`||a===`acid-base`?c=`acid-base`:a===`pendulum-lab`||a===`pendulum`?c=`pendulum`:(a===`balancing-chemical-equations`||a===`balancing-chemical`)&&(c=`balancing-chemical`):o.includes(`faraday`)||o.includes(`magnet`)||o.includes(`induct`)?c=`faraday`:o.includes(`acid`)||/\bph\b/i.test(o)||o.includes(`base-solution`)||o.includes(`titrat`)?c=`acid-base`:o.includes(`pendulum`)||o.includes(`harmonic`)?c=`pendulum`:o.includes(`chemical`)||o.includes(`balanc`)||o.includes(`equation`)||o.includes(`stoich`)?c=`balancing-chemical`:(o.includes(`ohm`)||o.includes(`circuit`)||o.includes(`resistor`))&&(c=`ohms-law`);let l=``,u=``,d=[],f=i.title,p=`universal-fallback`,m,h,g,_;if(c&&x[c]){let e=x[c];l=e.generateSvg().trim(),u=e.generateAst().trim(),d=e.invariants,f=e.title,p=`builtin-model`}else{let n=ce(e,t,i);l=n.svgMarkup,u=n.astSource,d=n.invariants,m=n.extractedPropertyCount,h=n.extractedSvgCount,g=n.extractedSpriteCount,_=n.extractedPathCount,f=n.title,p=n.synthesisMode}let v=new Blob([l+u]).size,S=n.computeCompressionRatio(r,v),C=(S>0?S:(r-v)/Math.max(1,r)*100).toFixed(1),w=y(e)||i.brand?.toLowerCase()===`phet`,T=p===`builtin-model`?`high`:p===`html5-parsed`&&(h||0)>0?`partial`:`approximate`,E=[];p===`universal-fallback`?E.push(`Safe static scan did not execute the uploaded JavaScript — visuals use a generic domain parameter workbench rather than the original HTML5 apparatus. Use opt-in Isolated Live Capture to inspect the real rendered SVG scene.`):p===`html5-parsed`&&!(h&&h>0)&&E.push(`Static scan found model properties and bundled assets, but interactive runtime layout is generated by JavaScript. Use opt-in Isolated Live Capture for a closer visual capture.`);let D=p===`builtin-model`?`Original St Joseph’s Curriculum Portal reference science model (zero third-party code or artwork).`:w?`Locally inspected from user-supplied PhET Interactive Simulations bundle (University of Colorado Boulder, CC-BY 4.0). Preserve attribution and verify license terms before redistributing.`:`Locally inspected from user-supplied HTML5 simulation bundle. Verify upstream license terms before redistributing.`;return{success:!0,metadata:{simName:i.simName,title:f,version:i.version,originalSizeBytes:r,distilledSizeBytes:v,compressionRatio:`${C}% reduction`,detectedInvariants:d,localesFound:i.locales,locale:i.locale,brand:i.brand,sampleStrings:i.sampleStrings?.length?i.sampleStrings:void 0,screenNames:i.screenNames?.length?i.screenNames:void 0,synthesisMode:p,extractedPropertyCount:m,extractedSvgCount:h,extractedSpriteCount:g,extractedPathCount:_,fidelityTier:T,fidelityWarnings:E.length?E:void 0,licenseAttribution:D,attributionRequired:p!==`builtin-model`&&w},svgMarkup:l,astSource:u}}export{x as PHET_BUILTIN_MODELS,a as decodeHtmlEntitiesOnce,l as escapeAstString,c as escapeSvgText,b as extractPhetMetadata,y as isPhetBundle,s as normalizePhetText,o as stripBidiControlMarks,le as transpilePhetFile};