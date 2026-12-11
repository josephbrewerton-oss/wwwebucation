import{n as e}from"./rolldown-runtime-BLXQ4ufn.js";var t=[`#38bdf8`,`#10b981`,`#a78bfa`,`#f59e0b`,`#f472b6`,`#22d3ee`,`#34d399`,`#fb7185`,`#60a5fa`,`#c084fc`],n=[`#2563eb`,`#0d9488`,`#7c3aed`,`#d97706`,`#059669`,`#db2777`,`#0284c7`,`#4f46e5`,`#ca8a04`,`#0891b2`];function r(e){return String(e??``).replace(/&/g,`&amp;`).replace(/</g,`&lt;`).replace(/>/g,`&gt;`).replace(/"/g,`&quot;`).replace(/'/g,`&apos;`)}function i(e){return String(e??``).replace(/\\/g,`\\\\`).replace(/"/g,`\\"`).replace(/\r?\n/g,` `).trim()}function a(e,t=`map`){let n=String(e||``).toLowerCase().replace(/[^a-z0-9]+/g,`-`).replace(/^-+|-+$/g,``).slice(0,38);return n?/^(?:map|atlas|geo)-/.test(n)?n:`${t}-${n}`:`${t}-${Date.now().toString(36)}`}function o(e){return String(e||``).toLowerCase().replace(/^(?:region|country|area|zone|part|shape)[-_:\s]+/i,``).replace(/[^a-z0-9]+/g,``)}function s(e,t,n){let r=String(e||``).replace(/[^a-zA-Z0-9\s]+/g,` `).trim().split(/\s+/).filter(Boolean),i=``;r.length>=2?i=(r[0][0]+r[1][0]).toUpperCase():r.length===1&&(i=r[0].slice(0,2).toUpperCase()),(!i||i.length<2)&&(i=`R${t+1}`);let a=i,o=2;for(;n.has(a);)a=`${i.slice(0,2)}${o++}`;return n.add(a),a}function c(e,t){let n=String(e||``).replace(/^(?:region|country|area|zone|part|path|poly|shape)[-_]+/i,``).replace(/[-_]+/g,` `).trim();return!n||/^\d+$/.test(n)?`Region ${t+1}`:n.replace(/\b[a-z]/g,e=>e.toUpperCase())}function l(e,t,n){let r=String(e||``).trim().split(/\s+/).filter(Boolean);if(r.length===0)return[];let i=[],a=``;for(let e of r)if(!a)a=e;else if(a.length+1+e.length<=t)a+=` `+e;else if(i.push(a),a=e,i.length>=n-1)break;return a&&i.length<n&&i.push(a),i}function u(e){let t=[],n=``,r=!1;for(let i=0;i<e.length;i++){let a=e[i];r?a===`"`&&e[i+1]===`"`?(n+=`"`,i++):a===`"`?r=!1:n+=a:a===`"`?r=!0:a===`,`?(t.push(n.trim()),n=``):n+=a}return t.push(n.trim()),t}function d(e){let t=String(e||``).replace(/\r\n/g,`
`).split(`
`).map(e=>e.trim()).filter(e=>e.length>0&&!e.startsWith(`#`)&&!e.startsWith(`//`));if(t.length===0)return[];let n=t.some(e=>e.includes(`|`)),r=t.map(e=>n?e.split(`|`).map(e=>e.trim()):u(e)),i={code:`code`,id:`svgId`,svgid:`svgId`,name:`name`,title:`name`,label:`name`,country:`name`,region:`name`,capital:`capital`,role:`capital`,key:`capital`,subtitle:`capital`,group:`group`,category:`group`,subregion:`group`,system:`group`,pop:`pop`,population:`pop`,metric1:`pop`,area:`area`,size:`area`,metric2:`area`,lang:`lang`,language:`lang`,languages:`lang`,currency:`currency`,bloc:`bloc`,status:`bloc`,tag:`bloc`,fact:`fact`,facts:`fact`,detail:`fact`,description:`fact`,notes:`fact`,color:`color0`,color0:`color0`,color1:`color1`,color2:`color2`,color3:`color3`},a=null,o=0,c=r[0].map(e=>e.toLowerCase().replace(/[^a-z0-9]/g,``));c.filter(e=>e in i).length>=2&&(a=c.map(e=>i[e]||null),o=1);let l=new Set,d=[];for(let e=o;e<r.length;e++){let t=r[e];if(!t.every(e=>!e)){if(a){let e={};for(let n=0;n<t.length&&n<a.length;n++){let r=a[n];r&&t[n]&&(e[r]=t[n])}let n=e.name||e.code||`Region ${d.length+1}`,r=(e.code||s(n,d.length,l)).toUpperCase().replace(/[^A-Z0-9_-]/g,``).slice(0,8)||`R${d.length+1}`;l.add(r);let i=e.color0||e.color1||e.color2||e.color3?[e.color0,e.color1,e.color2,e.color3]:void 0;d.push({code:r,svgId:e.svgId,name:n,capital:e.capital,group:e.group,pop:e.pop,area:e.area,lang:e.lang,currency:e.currency,bloc:e.bloc,fact:e.fact,colors:i})}else{let e=``,n=``,r=``,i=``,a=``,o=``,c=``;t.length>=3&&/^[A-Za-z0-9_-]{1,4}$/.test(t[0])&&t[1].length>=2?(e=t[0].toUpperCase(),n=t[1],r=t[2]||``,i=t[3]||``,a=t[4]||``,o=t[5]||``,c=t[6]||``):(n=t[0]||`Region ${d.length+1}`,e=s(n,d.length,l),r=t[1]||``,i=t[2]||``,a=t[3]||``,o=t[4]||``,c=t[5]||``),l.add(e),d.push({code:e,name:n,capital:r||void 0,group:i||void 0,fact:a||void 0,pop:o||void 0,area:c||void 0})}}}return d}function f(e){let t=new Map,n=/([a-zA-Z_:][\w:.-]*)\s*=\s*(?:"([^"]*)"|'([^']*)')/g,r;for(;(r=n.exec(e))!==null;)t.set(r[1],r[2]===void 0?r[3]||``:r[2]);return t}function p(e){let t=[];return e.forEach((e,n)=>{t.push(`${n}="${r(e)}"`)}),t.join(` `)}function m(e){if(!e)return null;let t=e.match(/[a-zA-Z]|[-+]?(?:\d*\.\d+|\d+\.?)(?:[eE][-+]?\d+)?/g);if(!t||t.length===0)return null;let n=1/0,r=1/0,i=-1/0,a=-1/0,o=0,s=0,c=0,l=0,u=``,d=0,f=(e,t)=>{Number.isFinite(e)&&Number.isFinite(t)&&(e<n&&(n=e),e>i&&(i=e),t<r&&(r=t),t>a&&(a=t))},p=()=>{if(d>=t.length)return NaN;let e=parseFloat(t[d++]);return Number.isFinite(e)?e:NaN},m=e=>/^[a-zA-Z]$/.test(e);for(;d<t.length;){if(m(t[d]))u=t[d++];else if(!u){d++;continue}let e=u.toLowerCase(),n=u===e;if(e===`z`)o=c,s=l,u=``;else if(e===`m`||e===`l`||e===`t`){let t=p(),r=p();if(Number.isNaN(t)||Number.isNaN(r))break;o=n?o+t:t,s=n?s+r:r,e===`m`&&(c=o,l=s,u=n?`l`:`L`),f(o,s)}else if(e===`h`){let e=p();if(Number.isNaN(e))break;o=n?o+e:e,f(o,s)}else if(e===`v`){let e=p();if(Number.isNaN(e))break;s=n?s+e:e,f(o,s)}else if(e===`c`){let e=p(),t=p(),r=p(),i=p(),a=p(),c=p();if(Number.isNaN(a)||Number.isNaN(c))break;f(n?o+e:e,n?s+t:t),f(n?o+r:r,n?s+i:i),o=n?o+a:a,s=n?s+c:c,f(o,s)}else if(e===`s`||e===`q`){let e=p(),t=p(),r=p(),i=p();if(Number.isNaN(r)||Number.isNaN(i))break;f(n?o+e:e,n?s+t:t),o=n?o+r:r,s=n?s+i:i,f(o,s)}else if(e===`a`){p(),p(),p(),p(),p();let e=p(),t=p();if(Number.isNaN(e)||Number.isNaN(t))break;o=n?o+e:e,s=n?s+t:t,f(o,s)}else break}return!Number.isFinite(n)||!Number.isFinite(r)?null:{minX:n,minY:r,maxX:i,maxY:a,cx:(n+i)*.5,cy:(r+a)*.5}}function h(e,t){let n=e.toLowerCase();if(n===`path`)return m(t.get(`d`)||``);if(n===`polygon`||n===`polyline`){let e=(t.get(`points`)||``).match(/[-+]?(?:\d*\.\d+|\d+\.?)(?:[eE][-+]?\d+)?/g);if(!e||e.length<4)return null;let n=1/0,r=1/0,i=-1/0,a=-1/0;for(let t=0;t+1<e.length;t+=2){let o=parseFloat(e[t]),s=parseFloat(e[t+1]);Number.isFinite(o)&&Number.isFinite(s)&&(o<n&&(n=o),o>i&&(i=o),s<r&&(r=s),s>a&&(a=s))}return Number.isFinite(n)?{minX:n,minY:r,maxX:i,maxY:a,cx:(n+i)*.5,cy:(r+a)*.5}:null}if(n===`rect`){let e=parseFloat(t.get(`x`)||`0`)||0,n=parseFloat(t.get(`y`)||`0`)||0,r=parseFloat(t.get(`width`)||`0`)||0,i=parseFloat(t.get(`height`)||`0`)||0;return r<=0||i<=0?null:{minX:e,minY:n,maxX:e+r,maxY:n+i,cx:e+r*.5,cy:n+i*.5}}if(n===`circle`){let e=parseFloat(t.get(`cx`)||`0`)||0,n=parseFloat(t.get(`cy`)||`0`)||0,r=parseFloat(t.get(`r`)||`0`)||0;return r<=0?null:{minX:e-r,minY:n-r,maxX:e+r,maxY:n+r,cx:e,cy:n}}if(n===`ellipse`){let e=parseFloat(t.get(`cx`)||`0`)||0,n=parseFloat(t.get(`cy`)||`0`)||0,r=parseFloat(t.get(`rx`)||`0`)||0,i=parseFloat(t.get(`ry`)||`0`)||0;return r<=0||i<=0?null:{minX:e-r,minY:n-i,maxX:e+r,maxY:n+i,cx:e,cy:n}}return null}function g(e){let t=0,n=String(e||``).trim();n=n.replace(/<\?xml[\s\S]*?\?>/gi,``),n=n.replace(/<!DOCTYPE[\s\S]*?>/gi,``);let r;do r=n,n=n.replace(/<!--[\s\S]*?-->/g,``);while(n!==r);n=n.replace(/<\s*\/?\s*(script|foreignObject|iframe|object|embed|audio|video|image)\b/gi,e=>(t++,e.replace(`<`,`&lt;`)));let i=/<(script|foreignObject|iframe|object|embed|audio|video)\b[^>]*>[\s\S]*?<\/\1>/gi,a=/<(script|foreignObject|iframe|object|embed|image)\b[^>]*\/?>/gi,o;do o=n,n=n.replace(i,()=>(t++,``)),n=n.replace(a,()=>(t++,``));while(n!==o);n=n.replace(/<\s*\/?\s*(script|foreignObject|iframe|object|embed|audio|video|image)\b/gi,e=>(t++,e.replace(`<`,`&lt;`)));let s={x:0,y:0,width:800,height:500},c=/<svg\b([^>]*)>/i.exec(n);if(c){let e=f(c[1]),t=(e.get(`viewBox`)||e.get(`viewbox`)||``).match(/[-+]?(?:\d*\.\d+|\d+\.?)/g);if(t&&t.length>=4){let e=parseFloat(t[0]),n=parseFloat(t[1]),r=parseFloat(t[2]),i=parseFloat(t[3]);Number.isFinite(r)&&r>0&&Number.isFinite(i)&&i>0&&(s={x:e||0,y:n||0,width:r,height:i})}else{let t=parseFloat(e.get(`width`)||``),n=parseFloat(e.get(`height`)||``);Number.isFinite(t)&&t>0&&Number.isFinite(n)&&n>0&&(s={x:0,y:0,width:t,height:n})}let r=c.index+c[0].length,i=n.lastIndexOf(`</svg>`);n=i>r?n.slice(r,i):n.slice(r)}let l;do l=n,n=n.replace(/\s+on[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi,()=>(t++,``));while(n!==l);return n=n.replace(/\s+(?:xlink:)?href\s*=\s*(?:"\s*(?:javascript:|vbscript:|data:|https?:)[^"]*"|'\s*(?:javascript:|vbscript:|data:|https?:)[^']*')/gi,()=>(t++,``)),n=n.replace(/url\(\s*['"]?\s*(?:https?:|javascript:|data:)[^)]*\)/gi,()=>(t++,`none`)),{innerMarkup:n.trim(),viewBox:s,strippedUnsafeCount:t}}function _(e,t){let{innerMarkup:n,viewBox:r,strippedUnsafeCount:i}=g(e),a=t.pad??10,o=(t.clipId||`custom-svg-clip`).replace(/[^a-zA-Z0-9_-]/g,``),s=t.rx??10;if(!n)return{clipDefSvg:``,framedGroupSvg:``,viewBox:r,strippedUnsafeCount:i,hasContent:!1};let c=Math.max(1,t.width-a*2),l=Math.max(1,t.height-a*2),u=Math.min(c/Math.max(1,r.width),l/Math.max(1,r.height)),d=r.x+r.width*.5,f=r.y+r.height*.5,p=t.x+t.width*.5,m=t.y+t.height*.5,h=p-d*u,_=m-f*u;return{clipDefSvg:`<clipPath id="${o}"><rect x="${t.x}" y="${t.y}" width="${t.width}" height="${t.height}" rx="${s}"/></clipPath>`,framedGroupSvg:`  <g id="${o}-backdrop" clip-path="url(#${o})" pointer-events="none">\n    <g transform="translate(${h.toFixed(2)}, ${_.toFixed(2)}) scale(${u.toFixed(4)})">\n${n}\n    </g>\n  </g>`,viewBox:r,strippedUnsafeCount:i,hasContent:!0}}function v(e,t,n,r){if((t.get(`pointer-events`)||``).toLowerCase()===`none`)return!0;let i=(t.get(`class`)||``).toLowerCase();if(/\b(?:bg|background|ocean|sea|water|grid|frame|border|decor)\b/.test(i))return!0;let a=(t.get(`id`)||``).toLowerCase();if(/^(?:bg|background|ocean|sea|water|grid|frame|border|canvas)/.test(a))return!0;if(e.toLowerCase()===`rect`){let e=n.maxX-n.minX,i=n.maxY-n.minY;if(e>=r.width*.9&&i>=r.height*.9&&!t.get(`data-name`)&&!t.get(`data-code`))return!0}return!1}function y(e){let{innerMarkup:t,viewBox:n,strippedUnsafeCount:r}=g(e),i=[],a=new Set,o=t.replace(/<defs\b[^>]*>[\s\S]*?<\/defs>/gi,``),l=/<(path|polygon|rect|circle|ellipse)\b([^>]*?)(?:\/>|>([\s\S]*?)<\/\1>)/gi,u;for(;(u=l.exec(o))!==null;){let e=u[1].toLowerCase(),t=f(u[2]),r=u[3]||``,o=h(e,t);if(!o||v(e,t,o,n))continue;let l=/<title[^>]*>([\s\S]*?)<\/title>/i.exec(r),d=t.get(`id`)||``,p=t.get(`data-name`)||t.get(`aria-label`)||(l?l[1].trim():``)||c(d,i.length),m=t.get(`data-code`)||(d.length>=2&&d.length<=4&&/^[A-Za-z0-9]+$/.test(d)?d.toUpperCase():``),g=m?m.toUpperCase():s(p,i.length,a);a.add(g),i.push({index:i.length,tag:e,id:d||`region-${g.toLowerCase()}`,code:g,name:p,cx:Math.round(o.cx*10)/10,cy:Math.round(o.cy*10)/10,bbox:{minX:o.minX,minY:o.minY,maxX:o.maxX,maxY:o.maxY}})}return{viewBox:n,regions:i,strippedUnsafeCount:r}}function b(e){let r=new Map,i=new Map,a=new Map;return e.map((e,o)=>{let s=(e.group||`General`).trim();r.has(s)||r.set(s,r.size);let c=r.get(s),l=(e.bloc||s).trim();i.has(l)||i.set(l,i.size);let u=i.get(l),d=(e.currency||e.lang||s).trim();a.has(d)||a.set(d,a.size);let f=a.get(d);return[e.colors?.[0]||n[o%n.length],e.colors?.[1]||t[c%t.length],e.colors?.[2]||t[(u+2)%t.length],e.colors?.[3]||t[(f+4)%t.length]]})}function x(e,t){let{innerMarkup:n,viewBox:r}=g(e),i=new Map,a=new Map,l=new Map;for(let e of t)e.svgId&&i.set(e.svgId.toLowerCase(),e),e.code&&a.set(e.code.toLowerCase(),e),e.name&&l.set(o(e.name),e);let u=[],d=n.replace(/<defs\b[^>]*>[\s\S]*?<\/defs>/gi,e=>{let t=u.length;return u.push(e),`__AST_DEFS_BLOCK_${t}__`}),m=/<(path|polygon|rect|circle|ellipse)\b([^>]*?)(\/>|>([\s\S]*?)<\/\1>)/gi,_=[],y=new Set,x=new Set,S=0,C;for(;(C=m.exec(d))!==null;){let e=C[1].toLowerCase(),n=f(C[2]),u=C[4]||``,d=h(e,n);if(!d||v(e,n,d,r))continue;let p=/<title[^>]*>([\s\S]*?)<\/title>/i.exec(u),m=n.get(`id`)||``,g=(n.get(`data-code`)||``).trim(),b=(n.get(`data-name`)||n.get(`aria-label`)||(p?p[1].trim():``)).trim(),w=m&&i.get(m.toLowerCase())||g&&a.get(g.toLowerCase())||m&&a.get(m.toLowerCase())||b&&l.get(o(b))||m&&l.get(o(m))||void 0;!w&&t[S]&&!x.has(t[S])&&(w=t[S]),w&&x.add(w);let T=(w?.name||b||c(m,S)).trim(),E=(w?.code||g||(m.length>=2&&m.length<=4&&/^[A-Za-z0-9]+$/.test(m)?m:``)).toUpperCase(),D=E&&!y.has(E)?E:s(T,S,y);y.add(D);let O={code:D,svgId:m||`region-${D.toLowerCase()}`,name:T,capital:w?.capital||n.get(`data-capital`)||T,group:w?.group||n.get(`data-group`)||`General`,pop:w?.pop||n.get(`data-pop`)||`—`,area:w?.area||n.get(`data-area`)||`—`,lang:w?.lang||n.get(`data-lang`)||`—`,currency:w?.currency||n.get(`data-currency`)||`—`,bloc:w?.bloc||n.get(`data-bloc`)||w?.group||`Interactive Region`,fact:w?.fact||n.get(`data-fact`)||`Explore ${T} (${w?.group||`Interactive Region`}).`,cx:w?.cx??Math.round(d.cx*10)/10,cy:w?.cy??Math.round(d.cy*10)/10,colors:w?.colors};_.push({meta:O,cx:O.cx,cy:O.cy}),S++}let w=_.map(e=>e.meta),T=b(w),E=0,D=d.replace(m,(e,t,n,i)=>{let a=t.toLowerCase(),o=f(n),s=h(a,o);if(!s||v(a,o,s,r))return e;let c=_[E],l=T[E];if(E++,!c||!l)return e;let u=c.meta,d=(o.get(`class`)||``).trim().split(/\s+/).filter(Boolean);if(d.includes(`map-region`)||d.push(`map-region`),o.set(`id`,u.svgId||`region-${u.code.toLowerCase()}`),o.set(`class`,d.join(` `)),o.set(`data-code`,u.code),o.set(`data-name`,u.name),o.set(`data-capital`,u.capital||u.name),o.set(`data-group`,u.group||`General`),o.set(`data-pop`,u.pop||`—`),o.set(`data-area`,u.area||`—`),o.set(`data-lang`,u.lang||`—`),o.set(`data-currency`,u.currency||`—`),o.set(`data-bloc`,u.bloc||u.group||`Interactive Region`),o.set(`data-fact`,u.fact||`Explore ${u.name}.`),o.set(`data-cx`,String(c.cx)),o.set(`data-cy`,String(c.cy)),o.set(`data-color-0`,l[0]),o.set(`data-color-1`,l[1]),o.set(`data-color-2`,l[2]),o.set(`data-color-3`,l[3]),o.set(`fill`,l[0]),o.has(`stroke`)||o.set(`stroke`,`#0f172a`),!o.has(`stroke-width`)){let e=Math.max(.6,Math.min(3,Math.max(r.width,r.height)/550));o.set(`stroke-width`,e.toFixed(2))}o.set(`stroke-linejoin`,`round`);let m=(o.get(`style`)||``).replace(/;?\s*cursor\s*:[^;]+/gi,``).trim();return o.set(`style`,m?`${m};cursor:pointer`:`cursor:pointer`),o.set(`role`,`button`),o.set(`tabindex`,`0`),o.set(`aria-label`,u.name),`<${t} ${p(o)}${i}`});return D=D.replace(/__AST_DEFS_BLOCK_(\d+)__/g,(e,t)=>u[Number(t)]||``),{viewportInnerSvg:D,viewBox:r,resolvedRegions:w}}function S(e){let t=new Set,n=e.map((e,n)=>{let r=String(e.name||`Region ${n+1}`).trim(),i=String(e.code||``).toUpperCase().replace(/[^A-Z0-9_-]/g,``),a=i&&!t.has(i)?i:s(r,n,t);return t.add(a),{...e,code:a,svgId:e.svgId||`region-${a.toLowerCase()}`,name:r,capital:e.capital||r,group:e.group||`General`,pop:e.pop||`—`,area:e.area||`—`,lang:e.lang||`—`,currency:e.currency||`—`,bloc:e.bloc||e.group||`Atlas Region`,fact:e.fact||`Explore ${r} in this interactive atlas.`}}),i=b(n);if(n.length>0&&n.every(e=>!!(e.path&&e.path.trim()))){let e=1/0,t=1/0,a=-1/0,o=-1/0,s=[];n.forEach((n,c)=>{let l=m(n.path)||{minX:0,minY:0,maxX:100,maxY:100,cx:50,cy:50},u=n.cx===void 0?Math.round(l.cx*10)/10:n.cx,d=n.cy===void 0?Math.round(l.cy*10)/10:n.cy;n.cx=u,n.cy=d,l.minX<e&&(e=l.minX),l.minY<t&&(t=l.minY),l.maxX>a&&(a=l.maxX),l.maxY>o&&(o=l.maxY);let f=i[c];s.push(`    <path id="${r(n.svgId)}" class="map-region" d="${r(n.path)}" data-code="${r(n.code)}" data-name="${r(n.name)}" data-capital="${r(n.capital)}" data-group="${r(n.group)}" data-pop="${r(n.pop)}" data-area="${r(n.area)}" data-lang="${r(n.lang)}" data-currency="${r(n.currency)}" data-bloc="${r(n.bloc)}" data-fact="${r(n.fact)}" data-cx="${u}" data-cy="${d}" data-color-0="${f[0]}" data-color-1="${f[1]}" data-color-2="${f[2]}" data-color-3="${f[3]}" fill="${f[0]}" stroke="#0f172a" stroke-width="1.4" stroke-linejoin="round" role="button" tabindex="0" aria-label="${r(n.name)}" style="cursor:pointer"/>`),s.push(`    <text x="${u}" y="${d+3}" text-anchor="middle" font-family="system-ui,sans-serif" font-size="10.5" font-weight="800" fill="#ffffff" stroke="#0f172a" stroke-width="2.5" paint-order="stroke" pointer-events="none">${r(n.code)}</text>`)});let c=Math.max(20,(a-e)*.06),l=Math.max(20,(o-t)*.08),u={x:Math.round((e-c)*10)/10,y:Math.round((t-l)*10)/10,width:Math.max(100,Math.round((a-e+c*2)*10)/10),height:Math.max(80,Math.round((o-t+l*2)*10)/10)};return{viewportInnerSvg:s.join(`
`),viewBox:u,resolvedRegions:n}}let a=n.length,o=a<=4?2:a<=9?3:a<=16?4:5,c=Math.ceil(a/o),l=o*136+(o-1)*14+48,u=c*88+(c-1)*14+48,d=[];return n.forEach((e,t)=>{let n=t%o,a=Math.floor(t/o),s=24+n*150,c=24+a*102,l=Math.round((s+68)*10)/10,u=Math.round((c+44)*10)/10;e.cx=l,e.cy=u;let f=i[t];d.push(`    <rect id="${r(e.svgId)}" class="map-region" x="${s}" y="${c}" width="136" height="88" rx="12" data-code="${r(e.code)}" data-name="${r(e.name)}" data-capital="${r(e.capital)}" data-group="${r(e.group)}" data-pop="${r(e.pop)}" data-area="${r(e.area)}" data-lang="${r(e.lang)}" data-currency="${r(e.currency)}" data-bloc="${r(e.bloc)}" data-fact="${r(e.fact)}" data-cx="${l}" data-cy="${u}" data-color-0="${f[0]}" data-color-1="${f[1]}" data-color-2="${f[2]}" data-color-3="${f[3]}" fill="${f[0]}" stroke="#0f172a" stroke-width="1.6" role="button" tabindex="0" aria-label="${r(e.name)}" style="cursor:pointer"/>`);let p=e.name.length>16?`${e.name.slice(0,15)}…`:e.name,m=(e.capital&&e.capital!==e.name?e.capital:e.group||``).slice(0,18);d.push(`    <text x="${l}" y="${u-12}" text-anchor="middle" font-family="ui-monospace,monospace" font-size="11" font-weight="900" fill="rgba(255,255,255,0.85)" pointer-events="none">${r(e.code)}</text>`),d.push(`    <text x="${l}" y="${u+6}" text-anchor="middle" font-family="system-ui,sans-serif" font-size="12.5" font-weight="800" fill="#ffffff" pointer-events="none">${r(p)}</text>`),m&&d.push(`    <text x="${l}" y="${u+23}" text-anchor="middle" font-family="system-ui,sans-serif" font-size="9.5" font-weight="600" fill="#e2e8f0" pointer-events="none">${r(m)}</text>`)}),{viewportInnerSvg:d.join(`
`),viewBox:{x:0,y:0,width:l,height:u},resolvedRegions:n}}function C(e){let t=(e.title||`Interactive Atlas`).trim().slice(0,72),n=(e.stage||`GEOGRAPHY & ATLAS`).trim().toUpperCase().slice(0,32),o=e.id?a(e.id,`map`):a(t,`map`),s=e.csvData?d(e.csvData):[],c=e.regions&&e.regions.length>0?e.regions:s,u=!!(e.customSvg&&e.customSvg.trim().includes(`<`)),f=u?x(e.customSvg,s.length>0?s:c):S(c.length>0?c:[{code:`R1`,name:`North Region`,capital:`North Hub`,group:`North`,fact:`Add your own regions or drop an SVG to customise this atlas.`},{code:`R2`,name:`South Region`,capital:`South Hub`,group:`South`,fact:`Every region supports hover tooltips, focus zoom, and Quiz Mode.`}]),p=f.resolvedRegions,m=Math.max(1,p.length),h=Math.max(1,Math.min(m,Math.round(e.quizCount||Math.min(10,m)))),g=f.viewBox,_=Math.min(460/Math.max(1,g.width),340/Math.max(1,g.height)),v=g.x+g.width*.5,y=g.y+g.height*.5,b=262-v*_,C=240-y*_,w=(e.defaultBadge||`MAP`).toUpperCase().slice(0,4),T=`${m} Interactive Regions`,E=e.subtitle||`Click or tap any of the ${m} regions to inspect details, switch thematic layers, or launch Quiz Mode.`,D=l(E,34,3),O=(e.capitalLabel||`Capital / Key`).slice(0,18),k=(e.popLabel||`Population`).slice(0,16),A=(e.areaLabel||`Area`).slice(0,16),j=(e.langLabel||`Languages`).slice(0,16),M=(e.currencyLabel||`Currency`).slice(0,16),N=e.layers&&e.layers.length>=2?e.layers.slice(0,4):[{label:`Political`,legend:`Overview · Tap any region to inspect & zoom`},{label:`Groups`,legend:`Grouped by Region / Category`},{label:`Status`,legend:`Grouped by Classification / Bloc`},{label:`Profile`,legend:`Grouped by Secondary Attribute`}];for(;N.length<4;)N.push({label:`Layer ${N.length+1}`,legend:`Thematic choropleth view`});let P=`(cond (= mapMode 1) 'Green: Correct · Blue: Hint Group · Gold: Target' (= (round mapLayer) 1) '${i(N[1].legend).replace(/'/g,``)}' (= (round mapLayer) 2) '${i(N[2].legend).replace(/'/g,``)}' (= (round mapLayer) 3) '${i(N[3].legend).replace(/'/g,``)}' true '${i(N[0].legend).replace(/'/g,``)}')`,F=`;; Cartridge: ${i(t)} (${o})
;; Stage: ${i(n)} | Mode: App | Skills: interactive-map${u?` | Source: Bring-Your-Own-SVG`:``}
(:scene :id "${o}"
  :type "App"
  :title "${i(t)}"
  :stage "${i(n)}"
  :duration 10.0

  (:use-skill "interactive-map"
    :quiz-count ${h}
    :default-title "${i(t)}"
    :default-group "${i(T)}"
    :default-fact "${i(E)}")

  (:vars (
    (:var :name "mapTotalCount"       :val ${m})
    (:var :name "mapSelectedCode"     :val "${i(w)}")
    (:var :name "mapSelectedCapital"  :val "Select a region")
    (:var :name "mapSelectedPop"      :val "—")
    (:var :name "mapSelectedArea"     :val "—")
    (:var :name "mapSelectedLang"     :val "—")
    (:var :name "mapSelectedCurrency" :val "—")
    (:var :name "mapSelectedBloc"     :val "Tap any region on the map")
    (:var :name "mapFactLine1"        :val "${i(D[0]||`Click or tap any region`)}")
    (:var :name "mapFactLine2"        :val "${i(D[1]||`to inspect its key facts`)}")
    (:var :name "mapFactLine3"        :val "${i(D[2]||`or try Quiz Mode.`)}")
    (:var :name "mapSpeakSummary"     :val "${i(`Welcome to ${t}. ${E}`)}")
  ))

  (:subtitles (
    (:start 0.00 :end 0.50 :en "${i(E)}")
    (:start 0.50 :end 1.00 :en "Switch thematic layers along the bottom bar, zoom with + and -, or enter Quiz Mode to test your knowledge!")
  ))

  (:bindings (
    (:target "#panel-explore"        :attr "display"     :expr "(if (= mapMode 0) 'inline' 'none')")
    (:target "#panel-quiz"           :attr "display"     :expr "(if (= mapMode 1) 'inline' 'none')")
    (:target "#btn-mode-explore-bg"  :attr "fill"        :expr "(if (= mapMode 0) '#0284c7' '#1e293b')")
    (:target "#btn-mode-explore-bg"  :attr "stroke"      :expr "(if (= mapMode 0) '#38bdf8' '#334155')")
    (:target "#btn-mode-quiz-bg"     :attr "fill"        :expr "(if (= mapMode 1) '#7c3aed' '#1e293b')")
    (:target "#btn-mode-quiz-bg"     :attr "stroke"      :expr "(if (= mapMode 1) '#a78bfa' '#334155')")

    (:target "#header-progress-text" :attr "textContent" :expr "(if (= mapMode 1) (str 'Quiz Score: ' (round mapQuizScore) ' / ' (round mapQuizTotal) ' · Streak: ' (round mapQuizStreak)) (str 'Explored: ' (round mapVisitedCount) ' / ' (round mapTotalCount)))")

    (:target "#layer-bg-0" :attr "fill"   :expr "(if (and (= mapMode 0) (= (round mapLayer) 0)) '#0284c7' '#111d33')")
    (:target "#layer-bg-1" :attr "fill"   :expr "(if (and (= mapMode 0) (= (round mapLayer) 1)) '#0284c7' '#111d33')")
    (:target "#layer-bg-2" :attr "fill"   :expr "(if (and (= mapMode 0) (= (round mapLayer) 2)) '#0284c7' '#111d33')")
    (:target "#layer-bg-3" :attr "fill"   :expr "(if (and (= mapMode 0) (= (round mapLayer) 3)) '#0284c7' '#111d33')")
    (:target "#layer-bg-0" :attr "stroke" :expr "(if (and (= mapMode 0) (= (round mapLayer) 0)) '#38bdf8' '#334155')")
    (:target "#layer-bg-1" :attr "stroke" :expr "(if (and (= mapMode 0) (= (round mapLayer) 1)) '#38bdf8' '#334155')")
    (:target "#layer-bg-2" :attr "stroke" :expr "(if (and (= mapMode 0) (= (round mapLayer) 2)) '#38bdf8' '#334155')")
    (:target "#layer-bg-3" :attr "stroke" :expr "(if (and (= mapMode 0) (= (round mapLayer) 3)) '#38bdf8' '#334155')")

    (:target "#map-zoom-label"    :attr "textContent" :expr "(str (fixed mapZoom 1) '×')")
    (:target "#map-hover-readout" :attr "textContent" :expr "(if (= mapMode 1) 'Quiz Mode · Tap a region to answer' (if (!= mapHoverName '') (str 'Hovering: ' mapHoverName) 'Hover or tap any region'))")
    (:target "#map-legend-text"   :attr "textContent" :expr "${P}")

    (:target "#dossier-code"     :attr "textContent" :expr "(if (!= mapSelectedCode '') mapSelectedCode '${i(w)}')")
    (:target "#dossier-name"     :attr "textContent" :expr "(str mapSelectedName)")
    (:target "#dossier-group"    :attr "textContent" :expr "(str mapSelectedGroup)")
    (:target "#dossier-capital"  :attr "textContent" :expr "(str mapSelectedCapital)")
    (:target "#dossier-pop"      :attr "textContent" :expr "(str mapSelectedPop)")
    (:target "#dossier-area"     :attr "textContent" :expr "(str mapSelectedArea)")
    (:target "#dossier-lang"     :attr "textContent" :expr "(str mapSelectedLang)")
    (:target "#dossier-currency" :attr "textContent" :expr "(str mapSelectedCurrency)")
    (:target "#dossier-bloc"     :attr "textContent" :expr "(str mapSelectedBloc)")
    (:target "#dossier-fact-1"   :attr "textContent" :expr "(str mapFactLine1)")
    (:target "#dossier-fact-2"   :attr "textContent" :expr "(str mapFactLine2)")
    (:target "#dossier-fact-3"   :attr "textContent" :expr "(str mapFactLine3)")

    (:target "#quiz-progress-sub" :attr "textContent" :expr "(if (= mapQuizDone 1) 'Round Finished!' (str 'Question ' (round mapQuizIndex) ' of ' (round mapQuizTotal)))")
    (:target "#quiz-style-label"  :attr "textContent" :expr "(if (= mapQuizStyle 1) 'Style: Find by ${i(O).replace(/'/g,``)} (Tap to Switch)' 'Style: Find Region (Tap to Switch)')")
    (:target "#quiz-prompt"       :attr "textContent" :expr "(str mapQuizPrompt)")
    (:target "#quiz-subprompt"    :attr "textContent" :expr "(str mapQuizSubPrompt)")
    (:target "#quiz-score-val"    :attr "textContent" :expr "(str (round mapQuizScore) ' / ' (round mapQuizTotal))")
    (:target "#quiz-streak-val"   :attr "textContent" :expr "(str (round mapQuizStreak))")
    (:target "#quiz-feedback-1"   :attr "textContent" :expr "(str mapFeedbackLine1)")
    (:target "#quiz-feedback-2"   :attr "textContent" :expr "(str mapFeedbackLine2)")
  ))
)
`,I=N.map((e,t)=>{let n=16+t*82,i=e.label.slice(0,11);return`  <g id="btn-layer-${t}" class="map-layer-btn" data-layer="${t}" role="button" tabindex="0" style="cursor:pointer">
    <rect id="layer-bg-${t}" x="${n}" y="438" width="76" height="28" rx="6" fill="${t===0?`#0284c7`:`#111d33`}" stroke="${t===0?`#38bdf8`:`#334155`}" stroke-width="1.2"/>
    <text x="${n+38}" y="456" text-anchor="middle" font-family="system-ui,sans-serif" font-size="10.5" font-weight="800" fill="#f8fafc" pointer-events="none">${r(i)}</text>
  </g>`}).join(`
`);return{id:o,title:t,stage:n,kind:`interactive-map`,astText:F,svgText:`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 480" width="800" height="480">
  <defs>
    <linearGradient id="atlas-bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#081224"/>
      <stop offset="100%" stop-color="#0f1d38"/>
    </linearGradient>
    <linearGradient id="ocean-grad" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#0b2240"/>
      <stop offset="100%" stop-color="#07162b"/>
    </linearGradient>
    <clipPath id="map-clip">
      <rect x="16" y="54" width="492" height="372" rx="10"/>
    </clipPath>
  </defs>

  <rect width="800" height="480" fill="url(#atlas-bg)"/>

  <!-- Top Header -->
  <rect x="0" y="0" width="800" height="46" fill="#0b1526" stroke="#1e293b" stroke-width="1"/>
  <text x="18" y="21" font-family="system-ui,sans-serif" font-size="14" font-weight="800" fill="#f8fafc">${r(t.slice(0,46))}</text>
  <text id="header-progress-text" x="18" y="37" font-family="ui-monospace,monospace" font-size="10" font-weight="700" fill="#38bdf8">Explored: 0 / ${m}</text>

  <g id="btn-mode-explore" role="button" tabindex="0" style="cursor:pointer">
    <rect id="btn-mode-explore-bg" x="592" y="9" width="96" height="28" rx="7" fill="#0284c7" stroke="#38bdf8" stroke-width="1.2"/>
    <text x="640" y="27" text-anchor="middle" font-family="system-ui,sans-serif" font-size="11" font-weight="800" fill="#ffffff" pointer-events="none">Explore</text>
  </g>
  <g id="btn-mode-quiz" role="button" tabindex="0" style="cursor:pointer">
    <rect id="btn-mode-quiz-bg" x="694" y="9" width="92" height="28" rx="7" fill="#1e293b" stroke="#334155" stroke-width="1.2"/>
    <text x="740" y="27" text-anchor="middle" font-family="system-ui,sans-serif" font-size="11" font-weight="800" fill="#f8fafc" pointer-events="none">Quiz Mode</text>
  </g>

  <!-- Interactive Map Viewport Box -->
  <rect x="16" y="54" width="492" height="372" rx="10" fill="url(#ocean-grad)" stroke="#1e3a5f" stroke-width="1.5"/>
  <g opacity="0.16" stroke="#38bdf8" stroke-width="0.6" stroke-dasharray="4 4" pointer-events="none">
    <line x1="16" y1="147" x2="508" y2="147"/>
    <line x1="16" y1="240" x2="508" y2="240"/>
    <line x1="16" y1="333" x2="508" y2="333"/>
    <line x1="180" y1="54" x2="180" y2="426"/>
    <line x1="344" y1="54" x2="344" y2="426"/>
  </g>

  <g clip-path="url(#map-clip)">
    <g id="map-viewport"
      data-base-tx="${b.toFixed(2)}"
      data-base-ty="${C.toFixed(2)}"
      data-base-scale="${_.toFixed(4)}"
      data-box-cx="${262 .toFixed(1)}"
      data-box-cy="${240 .toFixed(1)}"
      data-map-cx="${v.toFixed(2)}"
      data-map-cy="${y.toFixed(2)}"
      transform="translate(${b.toFixed(2)}, ${C.toFixed(2)}) scale(${_.toFixed(4)})">
${f.viewportInnerSvg}
    </g>
  </g>

  <!-- Hover Pill & Zoom Controls -->
  <rect x="24" y="62" width="218" height="24" rx="6" fill="rgba(8,18,36,0.85)" stroke="#1e3a5f" stroke-width="1"/>
  <text id="map-hover-readout" x="34" y="78" font-family="system-ui,sans-serif" font-size="10.5" font-weight="700" fill="#e0f2fe">Hover or tap any region</text>

  <g id="btn-map-zoom-in" role="button" tabindex="0" style="cursor:pointer">
    <rect x="404" y="62" width="26" height="24" rx="5" fill="#0f1d38" stroke="#334155" stroke-width="1.1"/>
    <text x="417" y="78" text-anchor="middle" font-family="system-ui,sans-serif" font-size="13" font-weight="800" fill="#f8fafc" pointer-events="none">+</text>
  </g>
  <rect x="433" y="62" width="38" height="24" rx="5" fill="#0b1526" stroke="#1e293b" stroke-width="1"/>
  <text id="map-zoom-label" x="452" y="78" text-anchor="middle" font-family="ui-monospace,monospace" font-size="10" font-weight="800" fill="#38bdf8">1.0×</text>
  <g id="btn-map-zoom-out" role="button" tabindex="0" style="cursor:pointer">
    <rect x="474" y="62" width="26" height="24" rx="5" fill="#0f1d38" stroke="#334155" stroke-width="1.1"/>
    <text x="487" y="78" text-anchor="middle" font-family="system-ui,sans-serif" font-size="14" font-weight="800" fill="#f8fafc" pointer-events="none">−</text>
  </g>
  <g id="btn-map-zoom-rst" role="button" tabindex="0" style="cursor:pointer">
    <rect x="444" y="394" width="56" height="24" rx="5" fill="rgba(15,29,56,0.9)" stroke="#334155" stroke-width="1.1"/>
    <text x="472" y="410" text-anchor="middle" font-family="system-ui,sans-serif" font-size="10" font-weight="700" fill="#cbd5e1" pointer-events="none">Reset</text>
  </g>

  <!-- Right Inspector Card -->
  <rect x="520" y="54" width="264" height="372" rx="12" fill="#0b1526" stroke="#1e293b" stroke-width="1.5"/>

  <!-- Explore Dossier Panel -->
  <g id="panel-explore" display="inline">
    <rect x="534" y="68" width="46" height="28" rx="6" fill="#0284c7"/>
    <text id="dossier-code" x="557" y="86" text-anchor="middle" font-family="ui-monospace,monospace" font-size="11.5" font-weight="900" fill="#ffffff">${r(w)}</text>
    <text id="dossier-name" x="588" y="81" font-family="system-ui,sans-serif" font-size="13.5" font-weight="800" fill="#f8fafc">${r(t.slice(0,22))}</text>
    <text id="dossier-group" x="588" y="96" font-family="system-ui,sans-serif" font-size="10" font-weight="700" fill="#38bdf8">${r(T)}</text>

    <rect x="534" y="108" width="236" height="44" rx="8" fill="#111d33" stroke="#1e293b" stroke-width="1"/>
    <text x="544" y="123" font-family="system-ui,sans-serif" font-size="9" font-weight="700" fill="#94a3b8">${r(O.toUpperCase())}</text>
    <text id="dossier-capital" x="544" y="142" font-family="system-ui,sans-serif" font-size="13" font-weight="800" fill="#fde047">Select a region</text>

    <rect x="534" y="158" width="115" height="42" rx="7" fill="#111d33" stroke="#1e293b" stroke-width="1"/>
    <text x="542" y="172" font-family="system-ui,sans-serif" font-size="8.5" font-weight="700" fill="#94a3b8">${r(k.toUpperCase())}</text>
    <text id="dossier-pop" x="542" y="190" font-family="ui-monospace,monospace" font-size="11" font-weight="800" fill="#f8fafc">—</text>

    <rect x="655" y="158" width="115" height="42" rx="7" fill="#111d33" stroke="#1e293b" stroke-width="1"/>
    <text x="663" y="172" font-family="system-ui,sans-serif" font-size="8.5" font-weight="700" fill="#94a3b8">${r(A.toUpperCase())}</text>
    <text id="dossier-area" x="663" y="190" font-family="ui-monospace,monospace" font-size="11" font-weight="800" fill="#f8fafc">—</text>

    <rect x="534" y="206" width="115" height="42" rx="7" fill="#111d33" stroke="#1e293b" stroke-width="1"/>
    <text x="542" y="220" font-family="system-ui,sans-serif" font-size="8.5" font-weight="700" fill="#94a3b8">${r(j.toUpperCase())}</text>
    <text id="dossier-lang" x="542" y="238" font-family="system-ui,sans-serif" font-size="10.5" font-weight="700" fill="#e2e8f0">—</text>

    <rect x="655" y="206" width="115" height="42" rx="7" fill="#111d33" stroke="#1e293b" stroke-width="1"/>
    <text x="663" y="220" font-family="system-ui,sans-serif" font-size="8.5" font-weight="700" fill="#94a3b8">${r(M.toUpperCase())}</text>
    <text id="dossier-currency" x="663" y="238" font-family="system-ui,sans-serif" font-size="10.5" font-weight="700" fill="#e2e8f0">—</text>

    <rect x="534" y="254" width="236" height="24" rx="6" fill="#0f2942" stroke="#1e3a5f" stroke-width="1"/>
    <text id="dossier-bloc" x="652" y="270" text-anchor="middle" font-family="system-ui,sans-serif" font-size="10" font-weight="700" fill="#7dd3fc">Tap any region on the map</text>

    <rect x="534" y="284" width="236" height="82" rx="8" fill="#0f172a" stroke="#1e293b" stroke-width="1"/>
    <text x="544" y="300" font-family="system-ui,sans-serif" font-size="8.5" font-weight="800" fill="#38bdf8">KEY FACTS</text>
    <text id="dossier-fact-1" x="544" y="317" font-family="system-ui,sans-serif" font-size="10.5" fill="#e2e8f0">${r(D[0]||``)}</text>
    <text id="dossier-fact-2" x="544" y="334" font-family="system-ui,sans-serif" font-size="10.5" fill="#e2e8f0">${r(D[1]||``)}</text>
    <text id="dossier-fact-3" x="544" y="351" font-family="system-ui,sans-serif" font-size="10.5" fill="#e2e8f0">${r(D[2]||``)}</text>

    <g id="btn-map-prev" role="button" tabindex="0" style="cursor:pointer">
      <rect x="534" y="376" width="56" height="34" rx="7" fill="#1e293b" stroke="#475569" stroke-width="1.1"/>
      <text x="562" y="397" text-anchor="middle" font-family="system-ui,sans-serif" font-size="11" font-weight="800" fill="#f8fafc" pointer-events="none">◀ Prev</text>
    </g>
    <g id="btn-map-speak" role="button" tabindex="0" style="cursor:pointer">
      <rect x="596" y="376" width="112" height="34" rx="7" fill="#059669" stroke="#34d399" stroke-width="1.1"/>
      <text x="652" y="397" text-anchor="middle" font-family="system-ui,sans-serif" font-size="11" font-weight="800" fill="#ffffff" pointer-events="none">🔊 Read &amp; Sign</text>
    </g>
    <g id="btn-map-next" role="button" tabindex="0" style="cursor:pointer">
      <rect x="714" y="376" width="56" height="34" rx="7" fill="#1e293b" stroke="#475569" stroke-width="1.1"/>
      <text x="742" y="397" text-anchor="middle" font-family="system-ui,sans-serif" font-size="11" font-weight="800" fill="#f8fafc" pointer-events="none">Next ▶</text>
    </g>
  </g>

  <!-- Quiz Mode Panel -->
  <g id="panel-quiz" display="none">
    <text x="536" y="82" font-family="system-ui,sans-serif" font-size="14" font-weight="800" fill="#c4b5fd">Atlas Quiz Challenge</text>
    <text id="quiz-progress-sub" x="536" y="99" font-family="ui-monospace,monospace" font-size="10.5" font-weight="700" fill="#94a3b8">Question 1 of ${h}</text>

    <g id="btn-quiz-style" role="button" tabindex="0" style="cursor:pointer">
      <rect x="534" y="110" width="236" height="28" rx="7" fill="#1e1b4b" stroke="#7c3aed" stroke-width="1.2"/>
      <text id="quiz-style-label" x="652" y="128" text-anchor="middle" font-family="system-ui,sans-serif" font-size="10.5" font-weight="700" fill="#ddd6fe" pointer-events="none">Style: Find Region (Tap to Switch)</text>
    </g>

    <rect x="534" y="146" width="236" height="72" rx="9" fill="#111d33" stroke="#38bdf8" stroke-width="1.4"/>
    <text id="quiz-prompt" x="652" y="176" text-anchor="middle" font-family="system-ui,sans-serif" font-size="15" font-weight="800" fill="#ffffff">Find a region</text>
    <text id="quiz-subprompt" x="652" y="198" text-anchor="middle" font-family="system-ui,sans-serif" font-size="10.5" fill="#94a3b8">Tap the matching shape on the map</text>

    <rect x="534" y="226" width="115" height="44" rx="8" fill="#0f172a" stroke="#1e293b" stroke-width="1"/>
    <text x="591" y="241" text-anchor="middle" font-family="system-ui,sans-serif" font-size="9" font-weight="700" fill="#94a3b8">SCORE</text>
    <text id="quiz-score-val" x="591" y="261" text-anchor="middle" font-family="ui-monospace,monospace" font-size="14" font-weight="900" fill="#34d399">0 / ${h}</text>

    <rect x="655" y="226" width="115" height="44" rx="8" fill="#0f172a" stroke="#1e293b" stroke-width="1"/>
    <text x="712" y="241" text-anchor="middle" font-family="system-ui,sans-serif" font-size="9" font-weight="700" fill="#94a3b8">STREAK</text>
    <text id="quiz-streak-val" x="712" y="261" text-anchor="middle" font-family="ui-monospace,monospace" font-size="14" font-weight="900" fill="#fbbf24">0</text>

    <rect x="534" y="278" width="236" height="86" rx="8" fill="#0f172a" stroke="#334155" stroke-width="1"/>
    <text id="quiz-feedback-1" x="544" y="308" font-family="system-ui,sans-serif" font-size="11" font-weight="700" fill="#e2e8f0">Click a region on the map to answer.</text>
    <text id="quiz-feedback-2" x="544" y="328" font-family="system-ui,sans-serif" font-size="10.5" fill="#94a3b8">Use Hint if you need a clue.</text>

    <g id="btn-quiz-hint" role="button" tabindex="0" style="cursor:pointer">
      <rect x="534" y="376" width="74" height="34" rx="7" fill="#b45309" stroke="#f59e0b" stroke-width="1.1"/>
      <text x="571" y="397" text-anchor="middle" font-family="system-ui,sans-serif" font-size="11" font-weight="800" fill="#ffffff" pointer-events="none">💡 Hint</text>
    </g>
    <g id="btn-quiz-next" role="button" tabindex="0" style="cursor:pointer">
      <rect x="614" y="376" width="76" height="34" rx="7" fill="#0284c7" stroke="#38bdf8" stroke-width="1.1"/>
      <text x="652" y="397" text-anchor="middle" font-family="system-ui,sans-serif" font-size="11" font-weight="800" fill="#ffffff" pointer-events="none">Skip ▶</text>
    </g>
    <g id="btn-quiz-restart" role="button" tabindex="0" style="cursor:pointer">
      <rect x="696" y="376" width="74" height="34" rx="7" fill="#334155" stroke="#64748b" stroke-width="1.1"/>
      <text x="733" y="397" text-anchor="middle" font-family="system-ui,sans-serif" font-size="11" font-weight="800" fill="#f8fafc" pointer-events="none">↺ Reset</text>
    </g>
  </g>

  <!-- Bottom Thematic Layer Bar & Dynamic Legend -->
  <rect x="0" y="432" width="800" height="48" fill="#0b1526" stroke="#1e293b" stroke-width="1"/>
${I}
  <text id="map-legend-text" x="352" y="456" font-family="system-ui,sans-serif" font-size="10.5" font-weight="600" fill="#94a3b8">${r(N[0].legend)}</text>
</svg>
`,stats:`${m} interactive regions • 4 thematic layers • ${h}-Q quiz${u?` • BYO-SVG`:``}`}}var w=[`#38bdf8`,`#10b981`,`#a78bfa`,`#fb923c`,`#f472b6`,`#facc15`,`#22d3ee`,`#4ade80`];function T(e,t){let n=String(e||``).toLowerCase().replace(/[^a-z0-9]+/g,`-`).replace(/^-+|-+$/g,``).slice(0,38);return n?/^(?:cw|xword|sort|order|book|reader|it|deck|hot|drill)-/.test(n)?n:`${t}-${n}`:`${t}-${Date.now().toString(36)}`}function E(e){return String(e||``).replace(/&/g,`&amp;`).replace(/</g,`&lt;`).replace(/>/g,`&gt;`).replace(/"/g,`&quot;`).replace(/'/g,`&#39;`)}function D(e){return String(e||``).replace(/\\/g,`\\\\`).replace(/"/g,`\\"`).replace(/\r?\n/g,` `).trim()}function O(e){return String(e||``).replace(/\\/g,`\\\\`).replace(/'/g,``).replace(/\r?\n/g,` `).trim()}function k(e){let t=new Set,n=[];for(let r of e||[]){let e=String(r?.word||``).toUpperCase().replace(/[^A-Z]/g,``),i=String(r?.clue||``).trim();e.length<2||e.length>12||!i||t.has(e)||(t.add(e),n.push({word:e,clue:i}))}n.length===0&&n.push({word:`ATOM`,clue:`Basic building block of matter`},{word:`MASS`,clue:`Amount of matter in an object`},{word:`STAR`,clue:`Luminous ball of glowing gas in space`},{word:`WAVE`,clue:`Transfers energy without transferring matter`});let r=n.slice(0,12).sort((e,t)=>t.word.length-e.word.length),i=Array.from({length:25},()=>Array(25).fill(``)),a=[],o=(e,t)=>e>=0&&e<25&&t>=0&&t<25,s=(e,t,n,r)=>{let a=+(r===`down`),s=+(r===`across`),c=t+a*(e.length-1),l=n+s*(e.length-1);if(!o(t,n)||!o(c,l))return-1;let u=t-a,d=n-s;if(o(u,d)&&i[u][d])return-1;let f=c+a,p=l+s;if(o(f,p)&&i[f][p])return-1;let m=0;for(let r=0;r<e.length;r++){let c=t+a*r,l=n+s*r,u=e[r],d=i[c][l];if(d){if(d!==u)return-1;m++}else{let e=c+s,t=l+a,n=c-s,r=l-a;if(o(e,t)&&i[e][t]||o(n,r)&&i[n][r])return-1}}return m},c=(e,t,n,r,o)=>{let s=+(o===`down`),c=+(o===`across`);for(let t=0;t<e.length;t++)i[n+s*t][r+c*t]=e[t];a.push({word:e,clue:t,row:n,col:r,dir:o})},l=r[0],u=Math.max(1,Math.floor((25-l.word.length)/2));c(l.word,l.clue,12,u,`across`);let d=()=>{let e=25,t=0,n=25,r=0;for(let a=0;a<25;a++)for(let o=0;o<25;o++)i[a][o]&&(a<e&&(e=a),a>t&&(t=a),o<n&&(n=o),o>r&&(r=o));return{minR:e,maxR:t,minC:n,maxC:r}};for(let e=1;e<r.length;e++){let{word:t,clue:n}=r[e],a=d(),o=null;for(let e=0;e<25;e++)for(let n=0;n<25;n++){let r=i[e][n];if(r){for(let i=0;i<t.length;i++)if(t[i]===r)for(let r of[`across`,`down`]){let c=r===`down`?e-i:e,l=r===`across`?n-i:n,u=s(t,c,l,r);if(u<=0)continue;let d=r===`down`?c+t.length-1:c,f=r===`across`?l+t.length-1:l,p=Math.min(a.minR,c),m=Math.max(a.maxR,d),h=Math.min(a.minC,l),g=Math.max(a.maxC,f),_=m-p+1,v=g-h+1;if(_>13||v>13)continue;let y=u*120-_*v-Math.abs(_-v)*4;(!o||y>o.score)&&(o={row:c,col:l,dir:r,score:y})}}}if(o)c(t,n,o.row,o.col,o.dir);else{let e=Math.min(23,a.maxR+2),r=Math.max(1,a.minC);s(t,e,r,`across`)>=0&&c(t,n,e,r,`across`)}}let f=d(),p=Math.max(1,f.maxR-f.minR+1),m=Math.max(1,f.maxC-f.minC+1),h=a.map(e=>({...e,row:e.row-f.minR,col:e.col-f.minC})),g=new Map,_=1;for(let e=0;e<p;e++)for(let t=0;t<m;t++)h.some(n=>n.row===e&&n.col===t)&&g.set(`${e},${t}`,_++);return{cols:m,rows:p,clues:h.map(e=>({num:g.get(`${e.row},${e.col}`)||1,dir:e.dir,row:e.row,col:e.col,answer:e.word,hint:e.clue})).sort((e,t)=>e.dir===t.dir?e.num-t.num:e.dir===`across`?-1:1)}}function A(){let e=[{keys:`QWERTYUIOP`.split(``),x0:16,y:358},{keys:`ASDFGHJKL`.split(``),x0:32,y:387},{keys:`ZXCVBNM`.split(``),x0:48,y:416}],t=[];for(let n of e)n.keys.forEach((e,r)=>{let i=n.x0+r*34;t.push(`    <g class="cw-key" data-key="${e}" role="button" tabindex="0" style="cursor:pointer"><rect x="${i}" y="${n.y}" width="31" height="25" rx="5" fill="#1e293b" stroke="#475569" stroke-width="1.2"/><text x="${i+15.5}" y="${n.y+17}" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="12" font-weight="800" fill="#f8fafc" pointer-events="none">${e}</text></g>`)});return t.push(`    <g id="cw-btn-back" role="button" tabindex="0" style="cursor:pointer"><rect x="286" y="416" width="67" height="25" rx="5" fill="#7f1d1d" stroke="#f87171" stroke-width="1.2"/><text x="319.5" y="433" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="11" font-weight="800" fill="#fecaca" pointer-events="none">⌫ DEL</text></g>`),t.join(`
`)}function j(e){let t=e.id?T(e.id,`cw`):T(e.title,`cw`),n=`${t}-grid`,r=(e.title||`Interactive Crossword`).trim().slice(0,72),i=(e.stage||`KS3 CURRICULUM`).trim().toUpperCase().slice(0,32),a=k(e.words),o=Math.floor((332-(a.cols-1)*2)/Math.max(1,a.cols)),s=Math.floor((278-(a.rows-1)*2)/Math.max(1,a.rows)),c=Math.max(18,Math.min(34,o,s)),l=a.cols*c+(a.cols-1)*2,u=a.rows*c+(a.rows-1)*2,d=Math.round(16+(340-l)*.5),f=Math.round(62+(284-u)*.5),p=a.clues.map(e=>`    (:clue :num ${e.num} :dir "${e.dir}" :row ${e.row} :col ${e.col} :answer "${e.answer}" :hint "${D(e.hint)}")`).join(`
`);return{id:t,title:r,stage:i,kind:`crossword`,astText:`;; ${D(r)} — Generated Zero-JS Declarative Crossword Cartridge
(:scene :id "${D(t)}"
  :title "${D(r)}"
  :stage "${D(i)}"
  :type "App"
  :duration 12

  (:use-skill "crossword-puzzle" :cw "${D(n)}" :prefix "cw")

  (:crossword :id "${D(n)}"
    :target "#cw-grid-root"
    :clues-target "#cw-clues-root"
    :prefix "cw"
    :cols ${a.cols}
    :rows ${a.rows}
    :cell-size ${c}
    :x ${d}
    :y ${f}
    :gap 2
    :rx 4
${p})

  (:bindings
    (:target "#cw-progress-text" :text "(concat cwSolvedWords ' / ' cwTotalWords ' Words (' cwPercent '%)')")
    (:target "#cw-progress-bar"  :attr "width" :expr "(* (/ (max 0 cwSolvedCells) (max 1 cwTotalCells)) 220)")
    (:target "#cw-active-badge"  :text "(concat cwActiveNum ' ' cwActiveDir ' • ' cwActiveLen ' letters')")
    (:target "#cw-active-hint"   :text "(str cwActiveHint)")
    (:target "#cw-status-text"   :text "(str cwStatus)"))
)
`,svgText:`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 480" width="800" height="480" role="img" aria-label="${E(r)}">
  <defs>
    <linearGradient id="bg-cw-gen" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#07111f"/>
      <stop offset="100%" stop-color="#0f172a"/>
    </linearGradient>
  </defs>
  <rect x="0" y="0" width="800" height="480" fill="url(#bg-cw-gen)"/>
  <rect x="0" y="0" width="800" height="48" fill="#0b1526" stroke="#1e293b" stroke-width="1"/>
  <text x="16" y="21" font-family="system-ui,-apple-system,sans-serif" font-size="14" font-weight="900" fill="#f8fafc" letter-spacing="0.5">${E(r.toUpperCase())}</text>
  <text x="16" y="38" font-family="system-ui,-apple-system,sans-serif" font-size="10" font-weight="700" fill="#94a3b8">${E(i)} • Type A–Z, use Arrows/Space/Tab, or tap the touch keyboard</text>

  <text id="cw-progress-text" x="784" y="19" text-anchor="end" font-family="system-ui,-apple-system,sans-serif" font-size="11.5" font-weight="800" fill="#34d399">0 / ${a.clues.length} Words (0%)</text>
  <rect x="564" y="27" width="220" height="9" rx="4.5" fill="#1e293b" stroke="#334155" stroke-width="1"/>
  <rect id="cw-progress-bar" x="564" y="27" width="0" height="9" rx="4.5" fill="#10b981"/>

  <!-- Left Grid Panel -->
  <rect x="14" y="56" width="344" height="296" rx="10" fill="#0b1526" stroke="#1e293b" stroke-width="1.2"/>
  <g id="cw-grid-root"/>

  <!-- On-Screen QWERTY Keyboard -->
  <g id="cw-keyboard">
${A()}
  </g>

  <!-- Right Panel: Active Clue Card + Interactive Clue List -->
  <rect x="372" y="56" width="414" height="62" rx="9" fill="#0c2440" stroke="#38bdf8" stroke-width="1.4"/>
  <text id="cw-active-badge" x="384" y="75" font-family="system-ui,-apple-system,sans-serif" font-size="11" font-weight="900" fill="#38bdf8" letter-spacing="0.5">1 ACROSS</text>
  <text id="cw-active-hint" x="384" y="96" font-family="system-ui,-apple-system,sans-serif" font-size="11.5" font-weight="700" fill="#f8fafc">Select any clue or square to begin.</text>
  <g id="cw-btn-speak" role="button" tabindex="0" style="cursor:pointer">
    <rect x="650" y="62" width="60" height="22" rx="5" fill="#1d4ed8" stroke="#60a5fa" stroke-width="1"/>
    <text x="680" y="76.5" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="10" font-weight="800" fill="#ffffff" pointer-events="none">🔊 Read</text>
  </g>
  <g id="cw-btn-dir" role="button" tabindex="0" style="cursor:pointer">
    <rect x="716" y="62" width="60" height="22" rx="5" fill="#334155" stroke="#64748b" stroke-width="1"/>
    <text x="746" y="76.5" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="10" font-weight="800" fill="#f8fafc" pointer-events="none">⇄ Dir</text>
  </g>

  <!-- Auto-Rendered Interactive Clues List -->
  <rect x="372" y="126" width="414" height="312" rx="9" fill="#0b1526" stroke="#1e293b" stroke-width="1.2"/>
  <g id="cw-clues-root" transform="translate(381 134)"/>

  <!-- Footer Status & Action Toolbar -->
  <rect x="0" y="446" width="800" height="34" fill="#0b1526" stroke="#1e293b" stroke-width="1"/>
  <text id="cw-status-text" x="16" y="467" font-family="system-ui,-apple-system,sans-serif" font-size="11" font-weight="700" fill="#e2e8f0">Tap any white square or clue, then type letters!</text>

  <g id="cw-btn-check" role="button" tabindex="0" style="cursor:pointer">
    <rect x="478" y="451" width="70" height="24" rx="5" fill="#059669" stroke="#34d399" stroke-width="1.1"/>
    <text x="513" y="466.5" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="10.5" font-weight="800" fill="#ffffff" pointer-events="none">✓ Check</text>
  </g>
  <g id="cw-btn-hint" role="button" tabindex="0" style="cursor:pointer">
    <rect x="554" y="451" width="70" height="24" rx="5" fill="#6d28d9" stroke="#a78bfa" stroke-width="1.1"/>
    <text x="589" y="466.5" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="10.5" font-weight="800" fill="#ffffff" pointer-events="none">💡 Hint</text>
  </g>
  <g id="cw-btn-reveal" role="button" tabindex="0" style="cursor:pointer">
    <rect x="630" y="451" width="72" height="24" rx="5" fill="#b45309" stroke="#fbbf24" stroke-width="1.1"/>
    <text x="666" y="466.5" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="10.5" font-weight="800" fill="#ffffff" pointer-events="none">📖 Reveal</text>
  </g>
  <g id="cw-btn-reset" role="button" tabindex="0" style="cursor:pointer">
    <rect x="708" y="451" width="72" height="24" rx="5" fill="#334155" stroke="#64748b" stroke-width="1.1"/>
    <text x="744" y="466.5" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="10.5" font-weight="800" fill="#f8fafc" pointer-events="none">↺ Reset</text>
  </g>
</svg>
`,stats:`${a.clues.length} interlocking words • ${a.cols}×${a.rows} grid`}}function M(e){let t=e.kind===`drag-bucket`,n=e.id?T(e.id,t?`sort`:`order`):T(e.title,t?`sort`:`order`),r=`${n}-board`,i=(e.title||(t?`Category Sorting Lab`:`Sequencing Drag-and-Drop Lab`)).trim().slice(0,72),a=(e.stage||`KS3 CURRICULUM`).trim().toUpperCase().slice(0,32),o=(e.subtitle||(t?`Drag each card into the right category bucket — or tap a card, then tap a bucket`:`Drag each step into the right numbered slot — or tap a card, then tap a slot`)).trim(),s=e.customSvg&&/<svg[\s>]/i.test(e.customSvg)?_(e.customSvg,{x:18,y:58,width:764,height:240,pad:10,clipId:`mb-custom-svg-clip`,rx:10}):null,c=!!(s&&s.hasContent),l=(e.zones||[]).slice(0,c?6:t?3:6),u=(e.items||[]).slice(0,t?9:6),d=u.map((e,t)=>({it:e,idx:t}));if(d.length>2){let e=Math.ceil(d.length/2),t=[];for(let n=0;n<e;n++)n+e<d.length&&t.push(d[n+e]),t.push(d[n]);d.splice(0,d.length,...t)}let f=[],p=[],m=166,h=28;if(c&&s){let e=Math.max(1,Math.min(6,l.length)),n=[{x:146,y:118},{x:400,y:118},{x:654,y:118},{x:146,y:232},{x:400,y:232},{x:654,y:232}];m=148,h=26,p.push(`  <rect x="18" y="58" width="764" height="240" rx="10" fill="#0b1526" stroke="#1e293b" stroke-width="1.3"/>`,s.framedGroupSvg),l.slice(0,e).forEach((e,r)=>{let i=n[r%n.length],a=Math.max(110,Math.min(240,Math.round(e.w||(t?168:156)))),o=Math.max(36,Math.min(110,Math.round(e.h||(t?66:40)))),s=typeof e.x==`number`&&Number.isFinite(e.x)?e.x:i.x,c=typeof e.y==`number`&&Number.isFinite(e.y)?e.y:i.y,l=Math.round(Math.max(24,Math.min(776-a,s-a*.5))),u=Math.round(Math.max(64,Math.min(292-o,c-o*.5))),d=e.color||w[r%w.length];f.push(`    (:zone :id "${D(e.id)}" :label "${D(e.label)}" :accept "${D(e.accept)}" :x ${l} :y ${u} :w ${a} :h ${o} :capacity ${t?4:1} :color "${d}" :hint "${D(e.hint||`Target: ${e.label}`)}")`),p.push(`  <rect x="${l}" y="${u}" width="${a}" height="${o}" rx="7" fill="#07111f" fill-opacity="0.72" stroke="${d}" stroke-width="1.4" stroke-dasharray="4 3" pointer-events="none"/>`)})}else if(t){let e=Math.max(2,Math.min(3,l.length)),t=Math.floor((764-(e-1)*16)/e);m=Math.min(200,t-22),h=28,l.slice(0,e).forEach((e,n)=>{let r=18+n*(t+16),i=e.color||w[n%w.length];f.push(`    (:zone :id "${D(e.id)}" :label "${D(e.label)}" :accept "${D(e.accept)}" :x ${r} :y 60 :w ${t} :h 232 :capacity 6 :color "${i}" :hint "${D(e.hint||`Items belonging to ${e.label}`)}")`),p.push(`  <rect x="${r}" y="60" width="${t}" height="24" rx="6" fill="${i}" fill-opacity="0.16" pointer-events="none"/>`)})}else{let e=Math.max(2,Math.min(6,l.length)),t=e>4,n=Math.ceil(e/(t?2:1)),r=t?364:680,i=n<=3?52:44,a=n<=3?18:12,o=Math.round(64+(226-(n*i+(n-1)*a))*.5);m=t?228:340,h=30,l.slice(0,e).forEach((e,s)=>{let c=t?Math.floor(s/n):0,l=t?s%n:s,u=t?c===0?22:414:60,d=o+l*(i+a),g=e.color||w[s%w.length],_=u+(r-m-8),v=d+Math.round((i-(h+6))*.5);f.push(`    (:zone :id "${D(e.id)}" :label "${D(e.label||`Slot ${s+1}`)}" :accept "${D(e.accept)}" :x ${_} :y ${v} :w ${m+6} :h ${h+6} :capacity 1 :color "${g}" :hint "${D(e.hint||e.label)}")`),p.push(`  <g pointer-events="none"><rect x="${u}" y="${d}" width="${r}" height="${i}" rx="8" fill="#0b1526" stroke="#1e293b" stroke-width="1.2"/><circle cx="${u+20}" cy="${d+i*.5}" r="12" fill="${g}" fill-opacity="0.22" stroke="${g}" stroke-width="1.5"/><text x="${u+20}" y="${d+i*.5+4}" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="11.5" font-weight="900" fill="${g}">${s+1}</text><text x="${u+40}" y="${d+i*.5+4}" font-family="system-ui,-apple-system,sans-serif" font-size="10.8" font-weight="700" fill="#cbd5e1">${E((e.label||`Step ${s+1}`).slice(0,t?19:46))}</text></g>`)})}let g=d.length<=4?d.length:Math.min(4,Math.ceil(d.length/2)),v=Math.ceil(d.length/Math.max(1,g)),y=Math.min(m,Math.floor((740-(g-1)*12)/Math.max(1,g))),b=v<=2?28:22,x=v<=2?6:3,S=v<=2?364:356,C=[];d.forEach(({it:e,idx:t},n)=>{let r=Math.floor(n/g),i=n%g,a=Math.min(g,d.length-r*g),o=a*y+(a-1)*12,s=Math.round(18+(764-o)*.5)+i*(y+12),c=S+r*(b+x),l=e.id?T(e.id,`it`):`item-${t+1}`,u=e.color||w[t%w.length];C.push(`    (:item :id "${D(l)}" :label "${D(e.label)}" :group "${D(e.group)}" :x ${s} :y ${c} :w ${y} :h ${b} :color "${u}" :hint "${D(e.hint||e.label)}")`)});let O=`;; ${D(i)} — Generated Zero-JS Drag-and-Drop Cartridge${c?` (BYO-SVG)`:``}
(:scene :id "${D(n)}"
  :title "${D(i)}"
  :stage "${D(a)}"
  :type "App"
  :duration 12

  (:use-skill "drag-match" :board "${D(r)}" :prefix "mb")

  (:match-board :id "${D(r)}"
    :zones-target "#mb-zones-root"
    :tray-target "#mb-tray-root"
    :prefix "mb"
    :mode "${t?`bucket`:`order`}"
    :instant-check ${e.instantCheck?`true`:`false`}
    :snap-back true
    :item-w ${y}
    :item-h ${b}
    :rx 7
${f.join(`
`)}
${C.join(`
`)})

  (:bindings
    (:target "#mb-score-text"  :text "(concat mbCorrect ' / ' mbTotal ' Matched (' mbPercent '%)')")
    (:target "#mb-prog-bar"    :attr "width" :expr "(* (/ (max 0 mbCorrect) (max 1 mbTotal)) 222)")
    (:target "#mb-hint-text"   :text "(str mbSelectedHint)")
    (:target "#mb-status-text" :text "(str mbStatus)"))
)
`,k=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 480" width="800" height="480" role="img" aria-label="${E(i)}">
  <defs>
    <linearGradient id="bg-mb-gen" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#07111f"/>
      <stop offset="100%" stop-color="#0f172a"/>
    </linearGradient>${c&&s?`\n    ${s.clipDefSvg}`:``}
  </defs>
  <rect x="0" y="0" width="800" height="480" fill="url(#bg-mb-gen)"/>
  <rect x="0" y="0" width="800" height="48" fill="#0b1526" stroke="#1e293b" stroke-width="1"/>
  <text x="18" y="21" font-family="system-ui,-apple-system,sans-serif" font-size="14" font-weight="900" fill="#f8fafc" letter-spacing="0.5">${E(i.toUpperCase())}</text>
  <text x="18" y="38" font-family="system-ui,-apple-system,sans-serif" font-size="10" font-weight="600" fill="#94a3b8">${E(a)} • ${E(o.slice(0,86))}</text>

  <text id="mb-score-text" x="782" y="19" text-anchor="end" font-family="system-ui,-apple-system,sans-serif" font-size="11.5" font-weight="800" fill="#34d399">0 / ${u.length} Matched (0%)</text>
  <rect x="560" y="27" width="222" height="9" rx="4.5" fill="#1e293b" stroke="#334155" stroke-width="1"/>
  <rect id="mb-prog-bar" x="560" y="27" width="0" height="9" rx="4.5" fill="#10b981"/>

  <!-- Zone Backdrop Decorations -->
${p.join(`
`)}

  <!-- Active Hint / Read-Aloud Strip -->
  <rect x="18" y="304" width="764" height="30" rx="7" fill="#0f172a" stroke="#334155" stroke-width="1.2"/>
  <text id="mb-hint-text" x="30" y="323" font-family="system-ui,-apple-system,sans-serif" font-size="10.8" font-weight="600" fill="#cbd5e1">Drag any label onto its matching target, or tap a label then tap a target.</text>
  <g id="mb-btn-speak" role="button" tabindex="0" style="cursor:pointer">
    <rect x="698" y="308" width="78" height="22" rx="5" fill="#1d4ed8" stroke="#60a5fa" stroke-width="1.1"/>
    <text x="737" y="322.5" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="10.2" font-weight="800" fill="#f8fafc" pointer-events="none">🔊 Hint</text>
  </g>

  <!-- Bottom Draggable Card Tray -->
  <rect id="mb-tray-bg" x="18" y="342" width="764" height="90" rx="9" fill="#0b1526" stroke="#334155" stroke-width="1.3" style="cursor:pointer"/>
  <text x="30" y="354" font-family="system-ui,-apple-system,sans-serif" font-size="9" font-weight="800" fill="#64748b" letter-spacing="0.8" pointer-events="none">LABEL TRAY — DRAG CARDS UP TO TARGETS (OR TAP TO PICK &amp; PLACE)</text>

  <g id="mb-zones-root"/>
  <g id="mb-tray-root"/>

  <!-- Footer Toolbar -->
  <rect x="0" y="438" width="800" height="42" fill="#0b1526" stroke="#1e293b" stroke-width="1"/>
  <text id="mb-status-text" x="18" y="463" font-family="system-ui,-apple-system,sans-serif" font-size="11.2" font-weight="700" fill="#e2e8f0">Drag a card onto a target — or tap a card, then tap a target.</text>
  <g id="mb-btn-check" role="button" tabindex="0" style="cursor:pointer">
    <rect x="462" y="446" width="74" height="26" rx="6" fill="#059669" stroke="#34d399" stroke-width="1.2"/>
    <text x="499" y="463" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="11" font-weight="800" fill="#ffffff" pointer-events="none">✓ Check</text>
  </g>
  <g id="mb-btn-hint" role="button" tabindex="0" style="cursor:pointer">
    <rect x="544" y="446" width="72" height="26" rx="6" fill="#6d28d9" stroke="#a78bfa" stroke-width="1.2"/>
    <text x="580" y="463" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="11" font-weight="800" fill="#ffffff" pointer-events="none">💡 Hint</text>
  </g>
  <g id="mb-btn-reveal" role="button" tabindex="0" style="cursor:pointer">
    <rect x="624" y="446" width="74" height="26" rx="6" fill="#b45309" stroke="#fbbf24" stroke-width="1.2"/>
    <text x="661" y="463" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="11" font-weight="800" fill="#ffffff" pointer-events="none">📖 Reveal</text>
  </g>
  <g id="mb-btn-reset" role="button" tabindex="0" style="cursor:pointer">
    <rect x="706" y="446" width="74" height="26" rx="6" fill="#334155" stroke="#64748b" stroke-width="1.2"/>
    <text x="743" y="463" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="11" font-weight="800" fill="#f8fafc" pointer-events="none">↺ Reset</text>
  </g>
</svg>
`;return{id:n,title:i,stage:a,kind:e.kind,astText:O,svgText:k,stats:`${l.length} target ${c?`diagram zones`:t?`buckets`:`slots`} • ${u.length} draggable cards${c?` • BYO-SVG`:``}`}}function N(e){let t=e.replace(/[^a-zA-Z']/g,``),n=t.toLowerCase(),r=[`igh`,`ear`,`air`,`ure`,`sh`,`ch`,`th`,`ng`,`ai`,`ee`,`oa`,`oo`,`ar`,`or`,`ur`,`ow`,`oi`,`er`,`qu`,`ck`,`ff`,`ll`,`ss`,`zz`],i=[],a=0;for(;a<n.length;){let e=``;for(let t of r)if(n.startsWith(t,a)){e=t;break}e?(i.push(e),a+=e.length):(i.push(n[a]),a+=1)}return{clean:t||e,phonemes:i.length>0?i:[n]}}function P(e){let t=e.id?T(e.id,`book`):T(e.title,`book`),n=(e.title||`Decodable Phonics Storybook`).trim().slice(0,72),r=(e.stage||`EYFS/KS1 PHONICS`).trim().toUpperCase().slice(0,32),i=(e.focusSound||`Phonics Blending`).trim(),a=(e.pages||[]).slice(0,6);a.length===0&&a.push({heading:`Page 1`,text:`Sam can run in the bright sun.`,emoji:`☀️`},{heading:`Page 2`,text:`A big red ship is on the sea.`,emoji:`🚢`},{heading:`Page 3`,text:`Sam sits on a log by the pond.`,emoji:`🐸`});let o=a.length,s=`'${O(a[o-1].text)}'`;for(let e=o-2;e>=0;e--)s=`(if (= (round page) ${e}) '${O(a[e].text)}' ${s})`;let c=[],l=[],u=[],d=[],f=[],p=0;for(let e=0;e<o;e++){let t=a[e],n=(e/o).toFixed(2),r=((e+1)/o).toFixed(2),s=n,m=t.text.split(/\s+/).filter(Boolean).length;p+=Math.max(6,Math.ceil(m*.85+2.5)),l.push(`    (:start ${n} :end ${r} :en "${D(t.text)}")`),u.push(`    (:t ${s} :title "${D(t.heading||`Page ${e+1}`)}" :rule "${D(t.text)}")`),c.push(`    (:target "#book-page-${e}" :attr "display" :expr "(if (= (round page) ${e}) 'inline' 'none')")`,`    (:target "#sb-page-${e}"   :attr "opacity" :expr "(if showButtons '1' '0')")`,`    (:target "#page-dot-${e}"  :attr "fill"    :expr "(if (= (round page) ${e}) '#0284c7' '#cbd5e1')")`);let h=Math.round(400-(o-1)*26/2+e*26);f.push(`  <circle id="page-dot-${e}" class="page-dot" data-page="${e}" cx="${h}" cy="442" r="7" fill="${e===0?`#0284c7`:`#cbd5e1`}" stroke="#0f172a" stroke-width="1.2" role="button" tabindex="0" style="cursor:pointer"/>`);let g=t.text.split(/\s+/).filter(Boolean).slice(0,14),_=[],v=[],y=64,b=236;for(let e of g){let t=N(e),n=Math.max(54,e.length*16+22);y+n>736&&(y=64,b+=66);let r=t.phonemes.join(` - `),i=`${t.clean}  →  ${r}`;_.push(`      <g class="book-word" data-word="${E(t.clean)}" data-phonemes="${E(t.phonemes.join(` `))}" data-hint="${E(i)}" role="button" tabindex="0" style="cursor:pointer"><rect x="${y}" y="${b}" width="${n}" height="44" rx="10" fill="#ffffff" stroke="#cbd5e1" stroke-width="1.8"/><text x="${y+n*.5}" y="${b+29}" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="22" font-weight="800" fill="#0f172a" pointer-events="none">${E(e)}</text></g>`);let a=t.phonemes.length,o=(n-16)/Math.max(1,a);t.phonemes.forEach((e,t)=>{let n=y+8+t*o+o*.5;e.length>1?v.push(`      <line x1="${(n-Math.min(10,o*.36)).toFixed(1)}" y1="${b+53}" x2="${(n+Math.min(10,o*.36)).toFixed(1)}" y2="${b+53}" stroke="#0284c7" stroke-width="3.5" stroke-linecap="round"/>`):v.push(`      <circle cx="${n.toFixed(1)}" cy="${b+53}" r="3.4" fill="#0284c7"/>`)}),y+=n+12}let x=w[e%w.length];d.push(`  <g id="book-page-${e}" display="${e===0?`inline`:`none`}">
    <rect x="44" y="64" width="712" height="142" rx="14" fill="#f8fafc" stroke="${x}" stroke-width="2.2"/>
    <circle cx="122" cy="135" r="44" fill="${x}" fill-opacity="0.18"/>
    <text x="122" y="152" text-anchor="middle" font-size="48">${E(t.emoji||`📖`)}</text>
    <text x="190" y="112" font-family="system-ui,-apple-system,sans-serif" font-size="13" font-weight="800" fill="#0369a1" letter-spacing="0.6">${E((t.heading||`PAGE ${e+1}`).toUpperCase())}</text>
    <text x="190" y="144" font-family="system-ui,-apple-system,sans-serif" font-size="20" font-weight="800" fill="#0f172a">${E(t.text.slice(0,48))}</text>
    <text x="190" y="170" font-family="system-ui,-apple-system,sans-serif" font-size="12" font-weight="600" fill="#475569">Focus: ${E(i)} • Tap any word tile below to hear &amp; blend its sounds</text>
    <g>
${_.join(`
`)}
    </g>
    <g id="sb-page-${e}" opacity="1" pointer-events="none">
${v.join(`
`)}
    </g>
  </g>`)}return{id:t,title:n,stage:r,kind:`storybook`,astText:`;; ${D(n)} — Generated Zero-JS Decodable Phonics Storybook
(:scene :id "${D(t)}"
  :title "${D(n)}"
  :stage "${D(r)}"
  :type "Slide"
  :duration ${Math.max(o*6,p)}

  (:use-skill "storybook-reader" :pages ${o})

  (:vars
    (:var :name "page" :val 0 :min 0 :max ${o-1} :step 1 :label "Story Page")
    (:var :name "showButtons" :val true :label "Show Sound Buttons")
    (:var :name "activeWord" :val "Tap any word above to see & hear its sounds" :label "Selected Word Helper")
    (:var :name "activePhonemes" :val "" :label "Selected Word Phonemes"))

  (:computed
    (:name "pageText" :expr "${s}"))

  (:subtitles
${l.join(`
`)})

  (:keyframes
${u.join(`
`)})

  (:bindings
${c.join(`
`)}
    (:target "#book-page-num"     :text "(concat 'Page ' (+ (round page) 1) ' of ${o}')")
    (:target "#decoder-hint-txt"  :text "(str activeWord)")
    (:target "#btn-toggle-sb-txt" :text "(if showButtons '● Sound Buttons: ON' '○ Sound Buttons: OFF')"))
)
`,svgText:`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 480" width="800" height="480" role="img" aria-label="${E(n)}">
  <rect x="0" y="0" width="800" height="480" fill="#f1f5f9"/>
  <rect x="0" y="0" width="800" height="50" fill="#0f172a"/>
  <text x="20" y="24" font-family="system-ui,-apple-system,sans-serif" font-size="15" font-weight="900" fill="#ffffff">${E(n)}</text>
  <text x="20" y="40" font-family="system-ui,-apple-system,sans-serif" font-size="10.5" font-weight="700" fill="#94a3b8">${E(r)} • ${E(i)}</text>
  <text id="book-page-num" x="780" y="31" text-anchor="end" font-family="system-ui,-apple-system,sans-serif" font-size="13" font-weight="800" fill="#38bdf8">Page 1 of ${o}</text>

${d.join(`
`)}

  <!-- Decoder Helper Bar -->
  <rect x="44" y="376" width="712" height="36" rx="9" fill="#e0f2fe" stroke="#7dd3fc" stroke-width="1.4"/>
  <text id="decoder-hint-txt" x="60" y="399" font-family="system-ui,-apple-system,sans-serif" font-size="13" font-weight="800" fill="#075985">Tap any word above to see &amp; hear its sounds</text>
  <g id="btn-sound-out" role="button" tabindex="0" style="cursor:pointer">
    <rect x="634" y="381" width="114" height="26" rx="6" fill="#0284c7"/>
    <text x="691" y="398" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="11" font-weight="800" fill="#ffffff" pointer-events="none">🔊 Sound Out</text>
  </g>

  <!-- Navigation & Controls Footer -->
  <g id="btn-prev-page" role="button" tabindex="0" style="cursor:pointer">
    <rect x="44" y="426" width="106" height="34" rx="8" fill="#1e293b"/>
    <text x="97" y="448" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="12" font-weight="800" fill="#ffffff" pointer-events="none">◀ Prev</text>
  </g>
  <g id="btn-read-page" role="button" tabindex="0" style="cursor:pointer">
    <rect x="160" y="426" width="126" height="34" rx="8" fill="#059669"/>
    <text x="223" y="448" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="12" font-weight="800" fill="#ffffff" pointer-events="none">🔊 Read Page</text>
  </g>
${f.join(`
`)}
  <g id="btn-toggle-sb" role="button" tabindex="0" style="cursor:pointer">
    <rect x="502" y="426" width="144" height="34" rx="8" fill="#ffffff" stroke="#94a3b8" stroke-width="1.4"/>
    <text id="btn-toggle-sb-txt" x="574" y="447" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="10.5" font-weight="800" fill="#0f172a" pointer-events="none">● Sound Buttons: ON</text>
  </g>
  <g id="btn-next-page" role="button" tabindex="0" style="cursor:pointer">
    <rect x="656" y="426" width="100" height="34" rx="8" fill="#0284c7"/>
    <text x="706" y="448" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="12" font-weight="800" fill="#ffffff" pointer-events="none">Next ▶</text>
  </g>
</svg>
`,stats:`${o} interactive pages • clickable phonics sound buttons`}}function F(e,t,n){let r=String(e||``).trim().split(/\s+/).filter(Boolean);if(r.length===0)return[];let i=[],a=``;for(let e of r){let r=a?`${a} ${e}`:e;if(r.length>t&&a){if(i.push(a),a=e,i.length>=n-1)break}else a=r}if(a&&i.length<n&&i.push(a),i.length===n&&r.join(` `).length>i.join(` `).length+3){let e=i[n-1];i[n-1]=e.length>t-1?`${e.slice(0,t-1)}…`:`${e}…`}return i}function I(e){let t=e.id?T(e.id,`deck`):T(e.title,`deck`),n=(e.title||`Interactive Briefing Deck`).trim().slice(0,72),r=(e.stage||`PRESENTATION DECK`).trim().toUpperCase().slice(0,32),i=(e.slides||[]).slice(0,8);i.length===0&&i.push({heading:`Executive Overview`,subtitle:`Core objectives and operational standards`,bullets:[`Standardise procedures with a single offline-ready interactive deck`,`Use arrow keys, slide dots, or Read Aloud for consistent delivery`,`Press N or click Notes anytime to reveal presenter guidance`],callout:`Key Metric: < 10 KB offline cartridge with zero cloud dependencies`,notes:`Welcome participants and outline the core objectives for this briefing.`,badge:`OVERVIEW`},{heading:`Standard Operating Steps`,subtitle:`Follow each stage in sequence before signing off`,bullets:[`Verify equipment readiness and clear access routes before starting`,`Log anomalies immediately using the designated escalation channel`,`Confirm completion checks with the shift supervisor`],callout:`Tip: Toggle the whiteboard pen (W) to annotate directly on any slide`,notes:`Walk through the three operational checkpoints and invite questions.`,badge:`PROCEDURE`});let a=i.length,o=`'${O(`${i[a-1].heading}. ${(i[a-1].bullets||[]).join(`. `)}`)}'`,s=`'${O(i[a-1].notes||i[a-1].callout||`Use arrow keys or Next to step through this deck.`)}'`;for(let e=a-2;e>=0;e--){let t=i[e],n=`${t.heading}. ${t.subtitle?`${t.subtitle}. `:``}${(t.bullets||[]).join(`. `)}`,r=t.notes||t.callout||`Presenter guidance for slide ${e+1}: ${t.heading}.`;o=`(if (= (round slide) ${e}) '${O(n)}' ${o})`,s=`(if (= (round slide) ${e}) '${O(r)}' ${s})`}let c=[],l=[],u=[],d=[],f=[];for(let e=0;e<a;e++){let t=i[e],n=w[e%w.length],r=(e/a).toFixed(2),o=((e+1)/a).toFixed(2),s=a>1?(e/(a-1)).toFixed(2):`0.00`;l.push(`    (:start ${r} :end ${o} :en "${D(`${t.heading}: ${(t.bullets||[]).slice(0,2).join(`; `)}`)}")`),u.push(`    (:t ${s} :title "${D(t.heading)}" :rule "${D(t.subtitle||t.callout||t.heading)}")`),c.push(`    (:target "#slide-${e}"     :attr "display" :expr "(if (= (round slide) ${e}) 'inline' 'none')")`,`    (:target "#slide-dot-${e}" :attr "fill"    :expr "(if (= (round slide) ${e}) '#38bdf8' '#334155')")`,`    (:target "#slide-dot-${e}" :attr "r"       :expr "(if (= (round slide) ${e}) '7' '5')")`);let p=Math.round(400-(a-1)*24/2+e*24);f.push(`  <circle id="slide-dot-${e}" class="slide-dot" data-slide="${e}" cx="${p}" cy="456" r="${e===0?7:5}" fill="${e===0?`#38bdf8`:`#334155`}" stroke="#0f172a" stroke-width="1.2" role="button" tabindex="0" style="cursor:pointer"/>`);let m=(t.bullets||[]).slice(0,4).map((e,t)=>{let r=166+t*48,i=F(e,64,2),a=i.map((e,t)=>`<tspan x="74" dy="${t===0?0:17}">${E(e)}</tspan>`).join(``);return`    <g><rect x="44" y="${r-18}" width="712" height="40" rx="8" fill="#0b1526" stroke="#1e293b" stroke-width="1.1"/><circle cx="60" cy="${r+2}" r="4.5" fill="${n}"/><text x="74" y="${i.length>1?r-2:r+6}" font-family="system-ui,-apple-system,sans-serif" font-size="13.5" font-weight="600" fill="#e2e8f0">${a}</text></g>`}),h=t.callout?`    <rect x="44" y="362" width="712" height="40" rx="9" fill="#0c2440" stroke="${n}" stroke-width="1.4"/><text x="60" y="387" font-family="system-ui,-apple-system,sans-serif" font-size="12.5" font-weight="800" fill="#f8fafc">★ ${E(t.callout.slice(0,84))}</text>`:``,g=(t.badge||`SLIDE ${e+1}`).toUpperCase().slice(0,18);d.push(`  <g id="slide-${e}" display="${e===0?`inline`:`none`}">
    <rect x="24" y="64" width="752" height="354" rx="14" fill="#0f172a" stroke="#1e293b" stroke-width="1.5"/>
    <rect x="24" y="64" width="752" height="6" rx="3" fill="${n}"/>
    <rect x="44" y="84" width="${Math.max(76,g.length*8+22)}" height="22" rx="6" fill="${n}" fill-opacity="0.18" stroke="${n}" stroke-width="1"/>
    <text x="${44+Math.max(76,g.length*8+22)/2}" y="99" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="10" font-weight="900" fill="${n}" letter-spacing="0.6">${E(g)}</text>
    <text x="44" y="132" font-family="system-ui,-apple-system,sans-serif" font-size="22" font-weight="900" fill="#f8fafc">${E(t.heading.slice(0,56))}</text>
    ${t.subtitle?`<text x="44" y="150" font-family="system-ui,-apple-system,sans-serif" font-size="12" font-weight="600" fill="#94a3b8">${E(t.subtitle.slice(0,86))}</text>`:``}
${m.join(`
`)}
${h}
  </g>`)}return{id:t,title:n,stage:r,kind:`slide-deck`,astText:`;; ${D(n)} — Generated Zero-JS Slide Deck Cartridge
(:scene :id "${D(t)}"
  :title "${D(n)}"
  :stage "${D(r)}"
  :type "Slide"
  :duration ${a*4}

  (:use-skill "slide-deck" :slides ${a})

  (:computed
    (:name "slideText"  :expr "${o}")
    (:name "slideNotes" :expr "${s}"))

  (:subtitles
${l.join(`
`)})

  (:keyframes
${u.join(`
`)})

  (:bindings
${c.join(`
`)}
    (:target "#deck-slide-num"   :text "(concat 'Slide ' (+ (round slide) 1) ' of ${a}')")
    (:target "#deck-prog-bar"    :attr "width" :expr "(* (/ (+ (round slide) 1) ${a}) 200)")
    (:target "#deck-notes-panel" :attr "display" :expr "(if (> showNotes 0) 'inline' 'none')")
    (:target "#deck-notes-text"  :text "(str slideNotes)")
    (:target "#btn-notes-txt"    :text "(if (> showNotes 0) '📝 Notes: ON' '📝 Notes')"))
)
`,svgText:`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 480" width="800" height="480" role="img" aria-label="${E(n)}">
  <defs>
    <linearGradient id="bg-deck-gen" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#07111f"/>
      <stop offset="100%" stop-color="#0f172a"/>
    </linearGradient>
  </defs>
  <rect x="0" y="0" width="800" height="480" fill="url(#bg-deck-gen)"/>
  <rect x="0" y="0" width="800" height="48" fill="#0b1526" stroke="#1e293b" stroke-width="1"/>
  <text x="18" y="21" font-family="system-ui,-apple-system,sans-serif" font-size="14" font-weight="900" fill="#f8fafc" letter-spacing="0.5">${E(n.toUpperCase())}</text>
  <text x="18" y="38" font-family="system-ui,-apple-system,sans-serif" font-size="10" font-weight="700" fill="#94a3b8">${E(r)} • Arrow keys to step • N for Notes • R to Read Aloud</text>

  <text id="deck-slide-num" x="782" y="19" text-anchor="end" font-family="system-ui,-apple-system,sans-serif" font-size="11.5" font-weight="800" fill="#38bdf8">Slide 1 of ${a}</text>
  <rect x="582" y="27" width="200" height="8" rx="4" fill="#1e293b" stroke="#334155" stroke-width="1"/>
  <rect id="deck-prog-bar" x="582" y="27" width="${Math.round(200/a)}" height="8" rx="4" fill="#38bdf8"/>

${d.join(`
`)}

  <!-- Presenter Notes Overlay (Toggled by #btn-toggle-notes or N) -->
  <g id="deck-notes-panel" display="none">
    <rect x="36" y="356" width="728" height="58" rx="10" fill="#020617" fill-opacity="0.96" stroke="#38bdf8" stroke-width="1.6"/>
    <text x="52" y="375" font-family="system-ui,-apple-system,sans-serif" font-size="10" font-weight="900" fill="#38bdf8" letter-spacing="0.6">PRESENTER NOTES</text>
    <text id="deck-notes-text" x="52" y="396" font-family="system-ui,-apple-system,sans-serif" font-size="12" font-weight="600" fill="#e2e8f0">Presenter guidance appears here.</text>
  </g>

  <!-- Uniform Footer Navigation Bar -->
  <rect x="0" y="432" width="800" height="48" fill="#0b1526" stroke="#1e293b" stroke-width="1"/>
  <g id="btn-prev-slide" role="button" tabindex="0" style="cursor:pointer">
    <rect x="18" y="440" width="96" height="32" rx="7" fill="#1e293b" stroke="#475569" stroke-width="1.2"/>
    <text x="66" y="460" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="11.5" font-weight="800" fill="#f8fafc" pointer-events="none">◀ Prev</text>
  </g>
  <g id="btn-read-slide" role="button" tabindex="0" style="cursor:pointer">
    <rect x="122" y="440" width="108" height="32" rx="7" fill="#059669" stroke="#34d399" stroke-width="1.2"/>
    <text x="176" y="460" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="11.5" font-weight="800" fill="#ffffff" pointer-events="none">🔊 Read</text>
  </g>
${f.join(`
`)}
  <g id="btn-toggle-notes" role="button" tabindex="0" style="cursor:pointer">
    <rect x="556" y="440" width="118" height="32" rx="7" fill="#1e293b" stroke="#475569" stroke-width="1.2"/>
    <text id="btn-notes-txt" x="615" y="460" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="11" font-weight="800" fill="#e2e8f0" pointer-events="none">📝 Notes</text>
  </g>
  <g id="btn-next-slide" role="button" tabindex="0" style="cursor:pointer">
    <rect x="682" y="440" width="100" height="32" rx="7" fill="#0284c7" stroke="#38bdf8" stroke-width="1.2"/>
    <text x="732" y="460" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="11.5" font-weight="800" fill="#ffffff" pointer-events="none">Next ▶</text>
  </g>
</svg>
`,stats:`${a} interactive slides • speaker notes • TTS & keyboard nav`}}function L(e){return e===`safety`?`  <!-- Workplace / Safety Floorplan Schematic -->
  <rect x="26" y="72" width="430" height="340" rx="12" fill="#0b1526" stroke="#1e293b" stroke-width="1.4"/>
  <rect x="44" y="92" width="394" height="300" rx="6" fill="#091322" stroke="#334155" stroke-width="1.5" stroke-dasharray="6 4"/>
  <rect x="62" y="110" width="150" height="110" rx="6" fill="#1e293b" fill-opacity="0.45" stroke="#475569" stroke-width="1.2"/>
  <text x="137" y="170" text-anchor="middle" font-family="system-ui,sans-serif" font-size="11" font-weight="800" fill="#64748b">OPERATIONS BAY</text>
  <rect x="236" y="110" width="184" height="110" rx="6" fill="#1e293b" fill-opacity="0.45" stroke="#475569" stroke-width="1.2"/>
  <text x="328" y="170" text-anchor="middle" font-family="system-ui,sans-serif" font-size="11" font-weight="800" fill="#64748b">CONTROL &amp; STORAGE</text>
  <rect x="62" y="242" width="358" height="44" rx="6" fill="#065f46" fill-opacity="0.22" stroke="#10b981" stroke-width="1.2"/>
  <text x="241" y="268" text-anchor="middle" font-family="system-ui,sans-serif" font-size="10.5" font-weight="800" fill="#34d399" letter-spacing="1">CLEAR ESCAPE CORRIDOR → MUSTER POINT</text>
  <rect x="62" y="304" width="358" height="72" rx="6" fill="#1e293b" fill-opacity="0.35" stroke="#475569" stroke-width="1.2"/>
  <text x="241" y="344" text-anchor="middle" font-family="system-ui,sans-serif" font-size="10.5" font-weight="800" fill="#64748b">LOADING &amp; ACCESS PERIMETER</text>`:e===`architecture`?`  <!-- Layered System Architecture Schematic -->
  <rect x="26" y="72" width="430" height="340" rx="12" fill="#0b1526" stroke="#1e293b" stroke-width="1.4"/>
  <line x1="241" y1="115" x2="241" y2="365" stroke="#38bdf8" stroke-width="2" stroke-dasharray="5 5" opacity="0.5"/>
  <line x1="118" y1="240" x2="364" y2="240" stroke="#10b981" stroke-width="2" stroke-dasharray="5 5" opacity="0.5"/>
  <rect x="76" y="96" width="330" height="58" rx="9" fill="#0c2440" stroke="#38bdf8" stroke-width="1.3"/>
  <text x="241" y="130" text-anchor="middle" font-family="system-ui,sans-serif" font-size="11" font-weight="800" fill="#7dd3fc">CLIENT / EDGE INTERFACE LAYER</text>
  <rect x="52" y="198" width="166" height="84" rx="9" fill="#1e293b" stroke="#64748b" stroke-width="1.2"/>
  <text x="135" y="244" text-anchor="middle" font-family="system-ui,sans-serif" font-size="10.5" font-weight="800" fill="#cbd5e1">CORE RUNTIME</text>
  <rect x="264" y="198" width="166" height="84" rx="9" fill="#1e293b" stroke="#64748b" stroke-width="1.2"/>
  <text x="347" y="244" text-anchor="middle" font-family="system-ui,sans-serif" font-size="10.5" font-weight="800" fill="#cbd5e1">POLICY &amp; AUTH</text>
  <rect x="76" y="322" width="330" height="64" rx="9" fill="#064e3b" fill-opacity="0.35" stroke="#10b981" stroke-width="1.3"/>
  <text x="241" y="358" text-anchor="middle" font-family="system-ui,sans-serif" font-size="11" font-weight="800" fill="#6ee7b7">PERSISTENT DATA &amp; OFFLINE VAULT</text>`:`  <!-- Generic Equipment / Technical Schematic -->
  <rect x="26" y="72" width="430" height="340" rx="12" fill="#0b1526" stroke="#1e293b" stroke-width="1.4"/>
  <g stroke="#1e293b" stroke-width="1" opacity="0.6">
    <line x1="26" y1="140" x2="456" y2="140"/><line x1="26" y1="208" x2="456" y2="208"/>
    <line x1="26" y1="276" x2="456" y2="276"/><line x1="26" y1="344" x2="456" y2="344"/>
    <line x1="112" y1="72" x2="112" y2="412"/><line x1="198" y1="72" x2="198" y2="412"/>
    <line x1="284" y1="72" x2="284" y2="412"/><line x1="370" y1="72" x2="370" y2="412"/>
  </g>
  <rect x="86" y="114" width="310" height="256" rx="18" fill="#0f172a" stroke="#38bdf8" stroke-width="1.6" stroke-dasharray="6 4"/>
  <circle cx="241" cy="242" r="76" fill="#0c2440" stroke="#38bdf8" stroke-width="1.4" opacity="0.65"/>
  <text x="241" y="247" text-anchor="middle" font-family="system-ui,sans-serif" font-size="11" font-weight="800" fill="#7dd3fc" letter-spacing="0.8">INSPECTION STAGE</text>`}function R(e){let t=e.id?T(e.id,`hot`):T(e.title,`hot`),n=(e.title||`Interactive Hotspot Diagram`).trim().slice(0,72),r=(e.stage||`INTERACTIVE DIAGRAM`).trim().toUpperCase().slice(0,32),i=(e.subtitle||`Click any numbered hotspot pin or use Arrow keys to inspect each component`).trim(),a=(e.pins||[]).slice(0,6);a.length===0&&a.push({label:`Emergency Stop Switch`,detail:`Red mushroom button immediately isolates primary power to all actuators.`,tag:`SAFETY`},{label:`Isolation Breaker`,detail:`Lock-out/tag-out rotary isolator used before any maintenance begins.`,tag:`LOTO`},{label:`Pressure Gauge`,detail:`Verify needle remains inside the green 4–6 bar operating band.`,tag:`MONITOR`},{label:`Ventilation Intake`,detail:`Keep unobstructed by at least 500 mm to prevent thermal shutdown.`,tag:`COOLING`});let o=a.length,s=[{x:132,y:146},{x:342,y:146},{x:241,y:242},{x:132,y:336},{x:342,y:336},{x:241,y:112}],c=`'${O(a[o-1].label)}'`,l=`'${O(a[o-1].detail)}'`,u=`'${O((a[o-1].tag||`HOTSPOT ${o}`).toUpperCase())}'`,d=`'${O(`${a[o-1].label}. ${a[o-1].detail}`)}'`;for(let e=o-2;e>=0;e--){let t=a[e],n=e+1;c=`(if (= (round activePin) ${n}) '${O(t.label)}' ${c})`,l=`(if (= (round activePin) ${n}) '${O(t.detail)}' ${l})`,u=`(if (= (round activePin) ${n}) '${O((t.tag||`HOTSPOT ${n}`).toUpperCase())}' ${u})`,d=`(if (= (round activePin) ${n}) '${O(`${t.label}. ${t.detail}`)}' ${d})`}let f=[],p=[],m=[],h=[];a.forEach((e,t)=>{let n=t+1,r=s[t%s.length],i=typeof e.x==`number`&&e.x>=50&&e.x<=430?Math.round(e.x):r.x,a=typeof e.y==`number`&&e.y>=94&&e.y<=390?Math.round(e.y):r.y,c=w[t%w.length];h.push(`    (:t ${(o>1?t/(o-1):0).toFixed(2)} :title "${D(e.label)}" :rule "${D(e.detail)}")`),f.push(`    (:target "#pin-ring-${n}" :attr "opacity" :expr "(if (= (round activePin) ${n}) '1' '0.25')")`,`    (:target "#pin-dot-${n}"  :attr "r"       :expr "(if (= (round activePin) ${n}) '17' '14')")`,`    (:target "#pin-row-${n}"  :attr "fill"    :expr "(if (= (round activePin) ${n}) '#0c2440' '#0b1526')")`,`    (:target "#pin-row-${n}"  :attr "stroke"  :expr "(if (= (round activePin) ${n}) '#38bdf8' '#1e293b')")`,`    (:target "#pin-detail-card-${n}" :attr "display" :expr "(if (= (round activePin) ${n}) 'inline' 'none')")`),p.push(`  <g id="hotspot-pin-${n}" class="hotspot-pin" data-pin="${n}" data-title="${E(e.label)}" data-detail="${E(e.detail)}" role="button" tabindex="0" style="cursor:pointer"><circle id="pin-ring-${n}" cx="${i}" cy="${a}" r="24" fill="${c}" fill-opacity="0.2" stroke="${c}" stroke-width="1.6" opacity="${t===0?`1`:`0.25`}"/><circle id="pin-dot-${n}" cx="${i}" cy="${a}" r="${t===0?17:14}" fill="${c}" stroke="#020617" stroke-width="2.5"/><text x="${i}" y="${a+5}" text-anchor="middle" font-family="system-ui,sans-serif" font-size="13" font-weight="900" fill="#020617" pointer-events="none">${n}</text><rect x="${Math.max(32,Math.min(324,i-56))}" y="${a+20}" width="112" height="19" rx="5" fill="#020617" fill-opacity="0.88" stroke="#334155" stroke-width="1" pointer-events="none"/><text x="${Math.max(32,Math.min(324,i-56))+56}" y="${a+33}" text-anchor="middle" font-family="system-ui,sans-serif" font-size="9.5" font-weight="800" fill="#f8fafc" pointer-events="none">${E(e.label.slice(0,17))}</text></g>`);let l=232+t*29;m.push(`  <g id="hotspot-row-${n}" class="hotspot-pin" data-pin="${n}" data-title="${E(e.label)}" data-detail="${E(e.detail)}" role="button" tabindex="0" style="cursor:pointer"><rect id="pin-row-${n}" x="472" y="${l}" width="302" height="25" rx="6" fill="${t===0?`#0c2440`:`#0b1526`}" stroke="${t===0?`#38bdf8`:`#1e293b`}" stroke-width="1.2"/><circle cx="488" cy="${l+12.5}" r="8" fill="${c}"/><text x="488" y="${l+16}" text-anchor="middle" font-family="system-ui,sans-serif" font-size="10" font-weight="900" fill="#020617" pointer-events="none">${n}</text><text x="504" y="${l+16}" font-family="system-ui,sans-serif" font-size="11" font-weight="700" fill="#e2e8f0" pointer-events="none">${E(e.label.slice(0,34))}</text></g>`)});let g=a.map((e,t)=>{let n=t+1,r=w[t%w.length],i=F(e.detail,40,4).map((e,t)=>`<tspan x="484" dy="${t===0?0:17}">${E(e)}</tspan>`).join(``);return`  <g id="pin-detail-card-${n}" display="${t===0?`inline`:`none`}"><text x="484" y="102" font-family="system-ui,sans-serif" font-size="10" font-weight="900" fill="${r}" letter-spacing="0.7">PIN ${n} OF ${o} • ${E((e.tag||`INSPECTION POINT`).toUpperCase().slice(0,20))}</text><text x="484" y="126" font-family="system-ui,sans-serif" font-size="16" font-weight="900" fill="#f8fafc">${E(e.label.slice(0,28))}</text><text x="484" y="150" font-family="system-ui,sans-serif" font-size="12" font-weight="600" fill="#cbd5e1">${i}</text></g>`}),v=`;; ${D(n)} — Generated Zero-JS Hotspot Diagram Cartridge
(:scene :id "${D(t)}"
  :title "${D(n)}"
  :stage "${D(r)}"
  :type "App"
  :duration 10

  (:use-skill "hotspot-diagram" :pins ${o})

  (:computed
    (:name "pinTitle"     :expr "${c}")
    (:name "pinDetail"    :expr "${l}")
    (:name "pinTag"       :expr "${u}")
    (:name "pinSpeakText" :expr "${d}"))

  (:keyframes
${h.join(`
`)})

  (:bindings
${f.join(`
`)}
    (:target "#hot-counter-text" :text "(concat 'Hotspot ' (round activePin) ' / ${o}')")
    (:target "#hot-prog-bar"     :attr "width" :expr "(* (/ (round activePin) ${o}) 200)"))
)
`,y=e.customSvg&&/<svg[\s>]/i.test(e.customSvg)?_(e.customSvg,{x:26,y:72,width:430,height:340,pad:12,clipId:`hot-custom-svg-clip`,rx:12}):null,b=!!(y&&y.hasContent),x=b&&y?`  <!-- Bring-Your-Own-SVG Diagram Stage -->
  <rect x="26" y="72" width="430" height="340" rx="12" fill="#0b1526" stroke="#1e293b" stroke-width="1.4"/>
${y.framedGroupSvg}`:L(e.motif);return{id:t,title:n,stage:r,kind:`hotspot-diagram`,astText:v,svgText:`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 480" width="800" height="480" role="img" aria-label="${E(n)}">
  <defs>
    <linearGradient id="bg-hot-gen" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#07111f"/>
      <stop offset="100%" stop-color="#0f172a"/>
    </linearGradient>${b&&y?`\n    ${y.clipDefSvg}`:``}
  </defs>
  <rect x="0" y="0" width="800" height="480" fill="url(#bg-hot-gen)"/>
  <rect x="0" y="0" width="800" height="48" fill="#0b1526" stroke="#1e293b" stroke-width="1"/>
  <text x="18" y="21" font-family="system-ui,-apple-system,sans-serif" font-size="14" font-weight="900" fill="#f8fafc" letter-spacing="0.5">${E(n.toUpperCase())}</text>
  <text x="18" y="38" font-family="system-ui,-apple-system,sans-serif" font-size="10" font-weight="700" fill="#94a3b8">${E(r)} • ${E(i.slice(0,74))}</text>

  <text id="hot-counter-text" x="782" y="19" text-anchor="end" font-family="system-ui,-apple-system,sans-serif" font-size="11.5" font-weight="800" fill="#34d399">Hotspot 1 / ${o}</text>
  <rect x="582" y="27" width="200" height="8" rx="4" fill="#1e293b" stroke="#334155" stroke-width="1"/>
  <rect id="hot-prog-bar" x="582" y="27" width="${Math.round(200/o)}" height="8" rx="4" fill="#10b981"/>

${x}

  <!-- Interactive Numbered Hotspot Pins -->
${p.join(`
`)}

  <!-- Right Panel: Active Detail Inspector Card + Index List -->
  <rect x="472" y="72" width="302" height="148" rx="12" fill="#0c2440" stroke="#38bdf8" stroke-width="1.5"/>
${g.join(`
`)}
${m.join(`
`)}

  <!-- Uniform Footer Controls -->
  <rect x="0" y="432" width="800" height="48" fill="#0b1526" stroke="#1e293b" stroke-width="1"/>
  <g id="btn-prev-pin" role="button" tabindex="0" style="cursor:pointer">
    <rect x="18" y="440" width="108" height="32" rx="7" fill="#1e293b" stroke="#475569" stroke-width="1.2"/>
    <text x="72" y="460" text-anchor="middle" font-family="system-ui,sans-serif" font-size="11.5" font-weight="800" fill="#f8fafc" pointer-events="none">◀ Prev Pin</text>
  </g>
  <g id="btn-next-pin" role="button" tabindex="0" style="cursor:pointer">
    <rect x="134" y="440" width="108" height="32" rx="7" fill="#0284c7" stroke="#38bdf8" stroke-width="1.2"/>
    <text x="188" y="460" text-anchor="middle" font-family="system-ui,sans-serif" font-size="11.5" font-weight="800" fill="#ffffff" pointer-events="none">Next Pin ▶</text>
  </g>
  <g id="btn-read-pin" role="button" tabindex="0" style="cursor:pointer">
    <rect x="546" y="440" width="124" height="32" rx="7" fill="#059669" stroke="#34d399" stroke-width="1.2"/>
    <text x="608" y="460" text-anchor="middle" font-family="system-ui,sans-serif" font-size="11.5" font-weight="800" fill="#ffffff" pointer-events="none">🔊 Read Detail</text>
  </g>
  <g id="btn-reset-pins" role="button" tabindex="0" style="cursor:pointer">
    <rect x="678" y="440" width="104" height="32" rx="7" fill="#334155" stroke="#64748b" stroke-width="1.2"/>
    <text x="730" y="460" text-anchor="middle" font-family="system-ui,sans-serif" font-size="11.5" font-weight="800" fill="#f8fafc" pointer-events="none">↺ Reset</text>
  </g>
</svg>
`,stats:`${o} interactive hotspots • click or keyboard step • TTS${b?` • BYO-SVG`:``}`}}function z(e){let t=e.id?T(e.id,`drill`):T(e.title,`drill`),n=(e.title||`Decision & Compliance Drill`).trim().slice(0,72),r=(e.stage||`DECISION DRILL`).trim().toUpperCase().slice(0,32),i=(e.subtitle||`Evaluate each scenario and choose the safest, most compliant action`).trim(),a=(e.questions||[]).slice(0,6);a.length===0&&a.push({situation:`You spot a frayed power cable feeding a workshop drill with exposed copper wires. What should you do first?`,options:[{label:`Isolate power, tag the tool Out of Service, and report it`,correct:!0,feedback:`Correct! Isolating and tagging prevents anyone else from receiving a shock.`},{label:`Wrap electrical tape around it and finish the job quickly`,correct:!1,feedback:`Unsafe: temporary tape repairs on damaged mains cables violate electrical safety rules.`},{label:`Leave it plugged in and mention it at next week’s meeting`,correct:!1,feedback:`Unsafe: leaving a live hazard puts the next colleague at immediate risk.`}]},{situation:`A fire alarm sounds continuously while you are midway through saving a report. What is the required response?`,options:[{label:`Leave immediately via the nearest safe fire exit to the muster point`,correct:!0,feedback:`Correct! Evacuate immediately without collecting belongings and report to your fire warden.`},{label:`Wait two minutes to see if it is only a drill`,correct:!1,feedback:`Incorrect: always treat every continuous alarm as a real emergency.`},{label:`Take the lift down to the lobby to save time`,correct:!1,feedback:`Unsafe: never use lifts during a fire evacuation.`}]});let o=a.length,s=`'${O(a[o-1].situation)}'`;for(let e=o-2;e>=0;e--)s=`(if (= (round qIndex) ${e}) '${O(a[e].situation)}' ${s})`;let c=[],l=[],u=[],d=[`A`,`B`,`C`,`D`];return a.forEach((e,t)=>{u.push(`    (:t ${(o>1?t/(o-1):0).toFixed(2)} :title "Scenario ${t+1}" :rule "${D(e.situation.slice(0,90))}")`),c.push(`    (:target "#q-card-${t}" :attr "display" :expr "(if (= (round qIndex) ${t}) 'inline' 'none')")`);let n=F(e.situation,76,3).map((e,t)=>`<tspan x="44" dy="${t===0?0:20}">${E(e)}</tspan>`).join(``),r=(e.options||[]).slice(0,3).map((e,n)=>{let r=186+n*54,i=e.correct?`choice-btn choice-correct`:`choice-btn choice-wrong`,a=`q-${t}-opt-${n}`;c.push(`    (:target "#${a}-bg" :attr "stroke" :expr "(if (and (= answered 1) (= (round selectedOpt) ${n})) (if (= isCorrect 1) '#10b981' '#f43f5e') '#334155')")`,`    (:target "#${a}-bg" :attr "fill"   :expr "(if (and (= answered 1) (= (round selectedOpt) ${n})) (if (= isCorrect 1) '#064e3b' '#4c0519') '#0b1526')")`);let o=F(e.label,70,2),s=o.map((e,t)=>`<tspan x="86" dy="${t===0?0:15}">${E(e)}</tspan>`).join(``);return`    <g id="${a}" class="${i}" data-opt="${n}" data-correct="${+!!e.correct}" data-feedback="${E(e.feedback)}" role="button" tabindex="0" style="cursor:pointer"><rect id="${a}-bg" x="44" y="${r}" width="712" height="44" rx="9" fill="#0b1526" stroke="#334155" stroke-width="1.4"/><rect x="54" y="${r+9}" width="24" height="26" rx="6" fill="#1e293b" stroke="#475569" stroke-width="1"/><text x="66" y="${r+27}" text-anchor="middle" font-family="system-ui,sans-serif" font-size="12" font-weight="900" fill="#38bdf8" pointer-events="none">${d[n]}</text><text x="86" y="${o.length>1?r+18:r+27}" font-family="system-ui,sans-serif" font-size="12.5" font-weight="700" fill="#f8fafc" pointer-events="none">${s}</text></g>`});l.push(`  <g id="q-card-${t}" display="${t===0?`inline`:`none`}">
    <rect x="24" y="64" width="752" height="106" rx="12" fill="#0c2440" stroke="#38bdf8" stroke-width="1.4"/>
    <text x="44" y="88" font-family="system-ui,sans-serif" font-size="10.5" font-weight="900" fill="#38bdf8" letter-spacing="0.8">SCENARIO ${t+1} OF ${o}</text>
    <text x="44" y="114" font-family="system-ui,sans-serif" font-size="15.5" font-weight="800" fill="#f8fafc">${n}</text>
${r.join(`
`)}
  </g>`)}),{id:t,title:n,stage:r,kind:`scenario-quiz`,astText:`;; ${D(n)} — Generated Zero-JS Decision & Compliance Scenario Cartridge
(:scene :id "${D(t)}"
  :title "${D(n)}"
  :stage "${D(r)}"
  :type "App"
  :duration ${o*4}

  (:use-skill "scenario-quiz" :questions ${o})

  (:computed
    (:name "questionText" :expr "${s}"))

  (:keyframes
${u.join(`
`)})

  (:bindings
${c.join(`
`)}
    (:target "#quiz-score-text" :text "(concat 'Score: ' (round score) ' / ${o}  •  Scenario ' (+ (round qIndex) 1) ' of ${o}')")
    (:target "#quiz-prog-bar"   :attr "width" :expr "(* (/ (+ (round qIndex) 1) ${o}) 200)")
    (:target "#quiz-fb-box"     :attr "stroke" :expr "(if (= answered 0) '#334155' (if (= isCorrect 1) '#10b981' '#f43f5e'))")
    (:target "#quiz-fb-box"     :attr "fill"   :expr "(if (= answered 0) '#0b1526' (if (= isCorrect 1) '#052e16' '#450a0a'))")
    (:target "#quiz-fb-text"    :text "(str feedback)"))
)
`,svgText:`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 480" width="800" height="480" role="img" aria-label="${E(n)}">
  <defs>
    <linearGradient id="bg-quiz-gen" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#07111f"/>
      <stop offset="100%" stop-color="#0f172a"/>
    </linearGradient>
  </defs>
  <rect x="0" y="0" width="800" height="480" fill="url(#bg-quiz-gen)"/>
  <rect x="0" y="0" width="800" height="48" fill="#0b1526" stroke="#1e293b" stroke-width="1"/>
  <text x="18" y="21" font-family="system-ui,-apple-system,sans-serif" font-size="14" font-weight="900" fill="#f8fafc" letter-spacing="0.5">${E(n.toUpperCase())}</text>
  <text x="18" y="38" font-family="system-ui,-apple-system,sans-serif" font-size="10" font-weight="700" fill="#94a3b8">${E(r)} • ${E(i.slice(0,68))}</text>

  <text id="quiz-score-text" x="782" y="19" text-anchor="end" font-family="system-ui,sans-serif" font-size="11.5" font-weight="800" fill="#34d399">Score: 0 / ${o}  •  Scenario 1 of ${o}</text>
  <rect x="582" y="27" width="200" height="8" rx="4" fill="#1e293b" stroke="#334155" stroke-width="1"/>
  <rect id="quiz-prog-bar" x="582" y="27" width="${Math.round(200/o)}" height="8" rx="4" fill="#10b981"/>

${l.join(`
`)}

  <!-- Live Feedback Banner -->
  <rect id="quiz-fb-box" x="24" y="362" width="752" height="56" rx="10" fill="#0b1526" stroke="#334155" stroke-width="1.5"/>
  <text id="quiz-fb-text" x="42" y="395" font-family="system-ui,sans-serif" font-size="12.5" font-weight="700" fill="#e2e8f0">Select the best response below to check your decision.</text>

  <!-- Uniform Footer Controls -->
  <rect x="0" y="432" width="800" height="48" fill="#0b1526" stroke="#1e293b" stroke-width="1"/>
  <g id="btn-prev-q" role="button" tabindex="0" style="cursor:pointer">
    <rect x="18" y="440" width="96" height="32" rx="7" fill="#1e293b" stroke="#475569" stroke-width="1.2"/>
    <text x="66" y="460" text-anchor="middle" font-family="system-ui,sans-serif" font-size="11.5" font-weight="800" fill="#f8fafc" pointer-events="none">◀ Prev</text>
  </g>
  <g id="btn-read-q" role="button" tabindex="0" style="cursor:pointer">
    <rect x="122" y="440" width="124" height="32" rx="7" fill="#059669" stroke="#34d399" stroke-width="1.2"/>
    <text x="184" y="460" text-anchor="middle" font-family="system-ui,sans-serif" font-size="11.5" font-weight="800" fill="#ffffff" pointer-events="none">🔊 Read Prompt</text>
  </g>
  <g id="btn-reset-quiz" role="button" tabindex="0" style="cursor:pointer">
    <rect x="546" y="440" width="104" height="32" rx="7" fill="#334155" stroke="#64748b" stroke-width="1.2"/>
    <text x="598" y="460" text-anchor="middle" font-family="system-ui,sans-serif" font-size="11.5" font-weight="800" fill="#f8fafc" pointer-events="none">↺ Restart</text>
  </g>
  <g id="btn-next-q" role="button" tabindex="0" style="cursor:pointer">
    <rect x="658" y="440" width="124" height="32" rx="7" fill="#0284c7" stroke="#38bdf8" stroke-width="1.2"/>
    <text x="720" y="460" text-anchor="middle" font-family="system-ui,sans-serif" font-size="11.5" font-weight="800" fill="#ffffff" pointer-events="none">Next Scenario ▶</text>
  </g>
</svg>
`,stats:`${o} decision scenarios • locked scoring • instant feedback`}}function B(e){return e.kind===`slide-deck`?I(e):e.kind===`hotspot-diagram`?R(e):e.kind===`interactive-map`?C(e):e.kind===`scenario-quiz`?z(e):e.kind===`crossword`?j(e):e.kind===`storybook`?P(e):M(e)}var V=e({LOW_LEVEL_SKILLS:()=>U,SKILL_TEMPLATE_CATALOG:()=>H,compileStarterTemplate:()=>G,getSkillTemplateByKind:()=>W,getSkillTemplateManifestSummary:()=>K}),H=[{kind:`slide-deck`,skill:`slide-deck`,icon:`📽️`,label:`Interactive Slide Deck`,category:`Presentation`,tokenSavings:`~80% fewer tokens`,desc:`PowerPoint-style briefing deck with keyboard arrows, dot nav, presenter notes (N), and Read Aloud (R).`,bestFor:`Executive briefings, Health & Safety inductions, PLC SOPs, coding walkthroughs, and structured lessons.`,useSkillSnippet:`(:use-skill "slide-deck" :slides 5)`,requiredDomIds:[`#slide-0..N`,`#btn-prev-slide`,`#btn-next-slide`,`.slide-dot`,`#btn-toggle-notes`,`#btn-read-slide`],placeholderTopic:`e.g. Fire Safety Induction, Git & CI/CD Workflow, GDPR Essentials, Solar System...`,customPlaceholder:`One slide per line: Heading | Bullet 1 ; Bullet 2 ; Bullet 3 | Optional callout
Fire Prevention | Keep exits clear ; Store flammables safely ; Inspect cables | Zero blocked exits
Alarm Response | Stop work immediately ; Use nearest safe exit ; Report to muster point | Never use lifts`,examples:[{label:`🧯 Fire Safety Induction`,topic:`Workplace Fire Safety Induction`,stage:`HEALTH & SAFETY`},{label:`💻 Git & CI/CD Pipeline`,topic:`Git Branching and CI/CD Workflow`,stage:`ENGINEERING`},{label:`🔒 Data Protection & GDPR`,topic:`GDPR & Cyber Security Essentials`,stage:`COMPLIANCE`},{label:`☀️ Solar System Briefing`,topic:`Solar System & Planetary Orbits`,stage:`KS3 SCIENCE`}],starterSpec:{kind:`slide-deck`,id:`deck-fire-safety`,title:`Workplace Fire Safety Induction`,stage:`HEALTH & SAFETY`,slides:[{badge:`PREVENTION`,heading:`Preventing Workplace Fires`,subtitle:`Every colleague shares responsibility for eliminating ignition hazards`,bullets:[`Keep all fire exits, corridors, and extinguishers completely unobstructed at all times`,`Never overload electrical sockets or use damaged, frayed, or untested leads`,`Store flammable solvents and aerosols inside locked COSHH-rated metal cabinets`],callout:`Rule #1: Report blocked exits or faulty equipment before starting a shift`,notes:`Emphasise daily housekeeping and show where the local COSHH cabinet is located.`},{badge:`DISCOVERY`,heading:`If You Discover a Fire`,subtitle:`Follow the 3-step Raise, Alert, Evacuate protocol immediately`,bullets:[`Break the nearest red manual call point glass to raise the building-wide alarm`,`Alert nearby colleagues and close doors behind you to slow smoke spread`,`Only tackle a small waste-bin fire if trained and your exit route stays behind you`],callout:`Never put yourself between a fire and your escape door`,notes:`Point out the closest red call point outside the training room.`},{badge:`EVACUATION`,heading:`Safe Evacuation & Muster Point`,subtitle:`Move briskly and calmly to your designated assembly area`,bullets:[`Leave work immediately—do not pause to pack bags, laptops, or coats`,`Follow illuminated green running-man signs; never use lifts during an alarm`,`Register with your Floor Fire Warden and never re-enter until cleared`],callout:`Assembly Point A: North Courtyard Car Park (stay clear of fire engines)`,notes:`Confirm who the current Fire Wardens are for this shift.`}]}},{kind:`hotspot-diagram`,skill:`hotspot-diagram`,icon:`📍`,label:`Hotspot Inspector`,category:`Training`,tokenSavings:`~78% fewer tokens`,desc:`Interactive schematic with clickable numbered pins, live detail panel, keyboard step, and Read Aloud.`,bestFor:`Safety station tours, machine control panels, software architecture maps, and labelled diagrams.`,useSkillSnippet:`(:use-skill "hotspot-diagram" :pins 5)`,requiredDomIds:[`.hotspot-pin`,`#btn-prev-pin`,`#btn-next-pin`,`#btn-read-pin`,`#btn-reset-pins`],placeholderTopic:`e.g. Workshop Safety Station, Web App Architecture, CNC Control Panel, Plant Cell...`,customPlaceholder:`One hotspot per line: Label | Inspection detail | Optional tag
Emergency Stop | Immediately cuts 3-phase power to all motors | SAFETY
Lockout Isolator | Padlock in OFF position before servicing | LOTO
First Aid Kit | Restock green box after every logged incident | MEDICAL`,examples:[{label:`🦺 Workshop Safety Floor`,topic:`Workshop Safety & Emergency Station`,stage:`HEALTH & SAFETY`},{label:`🏗️ Offline Web Architecture`,topic:`Modern Offline-First Web Architecture`,stage:`ENGINEERING`},{label:`⚙️ Machinery LOTO Panel`,topic:`Machinery Lockout & Control Panel`,stage:`OPERATIONS`},{label:`🔬 Lab Apparatus Tour`,topic:`Chemistry Lab Safety & Apparatus`,stage:`KS3 SCIENCE`}],starterSpec:{kind:`hotspot-diagram`,id:`hot-workshop-safety`,title:`Workshop Safety & Emergency Station`,stage:`HEALTH & SAFETY`,motif:`safety`,subtitle:`Inspect every mandatory safety checkpoint around the floor`,pins:[{label:`Emergency Stop Button`,tag:`ISOLATION`,detail:`Red mushroom switch kills power to all bay machinery within 200 ms. Reset only after supervisor clearance.`},{label:`CO2 & Foam Extinguishers`,tag:`FIRE`,detail:`Black-band CO2 for electrical panels; cream-band foam for flammable liquids. Check green pressure gauge weekly.`},{label:`Clear Escape Corridor`,tag:`EGRESS`,detail:`Maintain 1.2 m unobstructed width at all times. Illuminated signs remain active for 3 hours on battery backup.`},{label:`Eye Wash & First Aid`,tag:`MEDICAL`,detail:`Flush chemical splashes for 15 minutes continuously. Record every dressing used in the HSE accident book.`},{label:`PPE Locker & Signage`,tag:`PPE`,detail:`Safety glasses, hearing defenders, and steel-toe boots are mandatory before crossing the yellow bay line.`}]}},{kind:`scenario-quiz`,skill:`scenario-quiz`,icon:`🎯`,label:`Decision Scenario Drill`,category:`Assessment`,tokenSavings:`~82% fewer tokens`,desc:`Multi-scenario decision trainer with locked single-attempt scoring, instant corrective feedback, and TTS.`,bestFor:`Hazard response checks, GDPR/phishing compliance, incident triage, code review drills, and quizzes.`,useSkillSnippet:`(:use-skill "scenario-quiz" :questions 4)`,requiredDomIds:[`#q-card-0..N`,`.choice-btn`,`.choice-correct`,`.choice-wrong`,`#btn-prev-q`,`#btn-next-q`,`#btn-reset-quiz`],placeholderTopic:`e.g. Health & Safety Hazard Response, Phishing & Cyber Security, Code Review Security...`,customPlaceholder:`One scenario per line: Situation | *Correct option | Wrong option 1 | Wrong option 2
Frayed mains cable on a drill | *Isolate power and tag Out of Service | Wrap with tape and continue | Leave it for the next shift
Suspicious urgent wire-transfer email | *Verify via known phone number and report | Reply asking if it is real | Click the link to check`,examples:[{label:`⚠️ Hazard Response Drill`,topic:`Workplace Health & Safety Hazard Response`,stage:`HEALTH & SAFETY`},{label:`🛡️ Cyber & Phishing Check`,topic:`Phishing & Data Security Compliance`,stage:`COMPLIANCE`},{label:`💻 Secure Coding Review`,topic:`Secure Programming & Code Review`,stage:`ENGINEERING`},{label:`🧪 Science Lab Safety`,topic:`School Science Lab Safety Scenarios`,stage:`KS3 SCIENCE`}],starterSpec:{kind:`scenario-quiz`,id:`drill-hazard-response`,title:`Workplace Hazard Response Drill`,stage:`HEALTH & SAFETY`,subtitle:`Choose the safest compliant action for each real-world scenario`,questions:[{situation:`You spot a frayed mains cable on a corded workshop drill with exposed copper. What should you do first?`,options:[{label:`Unplug safely, attach an Out-of-Service tag, and report it`,correct:!0,feedback:`Correct! Isolating and tagging stops anyone else from plugging in a live shock hazard.`},{label:`Wrap insulating tape over the nick and finish the task`,correct:!1,feedback:`Unsafe: temporary tape repairs on damaged mains leads fail PAT and HSE rules.`},{label:`Set it back on the bench and mention it next week`,correct:!1,feedback:`Unsafe: leaving defective electrical gear unmarked endangers the next operator.`}]},{situation:`A delivery pallet has been parked across the inward-opening fire exit corridor. What is the right action?`,options:[{label:`Move the pallet immediately to a marked storage bay and log a near-miss`,correct:!0,feedback:`Correct! Fire exits must stay 100% clear at all times—never defer clearance.`},{label:`Leave it there since the driver is returning in 20 minutes`,correct:!1,feedback:`Non-compliant: an emergency can happen at any second; 20 minutes is far too long.`},{label:`Put a traffic cone beside it so people walk carefully around it`,correct:!1,feedback:`Non-compliant: cones do not restore legal fire egress width.`}]},{situation:`You receive an unlabelled bottle of clear solvent on a workbench. How should you handle it?`,options:[{label:`Do not sniff or use it; quarantine it and notify the COSHH supervisor`,correct:!0,feedback:`Correct! Unlabelled chemicals must be quarantined until positively identified or safely disposed.`},{label:`Smell the open cap briefly to tell if it is alcohol or water`,correct:!1,feedback:`Hazardous: inhaling unknown vapour can cause severe respiratory injury.`},{label:`Pour it down the nearest sink with plenty of cold water`,correct:!1,feedback:`Hazardous: unknown solvents can react violently or contaminate drainage.`}]}]}},{kind:`crossword`,skill:`crossword-puzzle`,icon:`🧩`,label:`Crossword Puzzle`,category:`Assessment`,tokenSavings:`~85% fewer tokens`,desc:`Auto-interlocking grid, Across & Down clues, keyboard/touch input, Hints, Check & Reset.`,bestFor:`Glossary drills, safety acronyms, technical terminology, and revision.`,useSkillSnippet:`(:use-skill "crossword-puzzle" :cw "grid-id" :prefix "cw")`,requiredDomIds:[`#cw-grid-root`,`#cw-clues-root`,`#cw-btn-check`,`#cw-btn-hint`,`#cw-btn-reveal`,`#cw-btn-reset`],placeholderTopic:`e.g. Health & Safety Terms, Web Programming, The Tudors, Solar System...`,customPlaceholder:`One WORD: clue per line (optional)
HAZARD: Anything with the potential to cause harm
MUSTER: Designated safe assembly point during evacuation
AUDIT: Systematic inspection of compliance records`,examples:[{label:`🦺 Safety & Compliance Terms`,topic:`Workplace Health & Safety Glossary`,stage:`HEALTH & SAFETY`},{label:`💻 Programming Vocabulary`,topic:`Software Engineering & Coding Terms`,stage:`ENGINEERING`},{label:`👑 The Tudors (KS2)`,topic:`The Tudors`,stage:`KS2 HISTORY`},{label:`🪐 Solar System (KS2)`,topic:`Solar System & Planets`,stage:`KS2 SCIENCE`}],starterSpec:{kind:`crossword`,id:`cw-safety-terms`,title:`Health & Safety Glossary Crossword`,stage:`HEALTH & SAFETY`,words:[{word:`HAZARD`,clue:`Anything with the potential to cause injury or harm`},{word:`MUSTER`,clue:`Designated assembly point during an evacuation`},{word:`AUDIT`,clue:`Structured check of safety procedures and logs`},{word:`GUARD`,clue:`Physical barrier preventing contact with moving parts`},{word:`RISK`,clue:`Likelihood and severity of harm from a hazard`},{word:`EXIT`,clue:`Illuminated route leading directly to safety`}]}},{kind:`drag-bucket`,skill:`drag-match`,icon:`🗂️`,label:`Category Sorting`,category:`Training`,tokenSavings:`~82% fewer tokens`,desc:`Drag-and-drop tiles into 2–3 category buckets with tap-to-place & instant feedback.`,bestFor:`Hazard classification, compliance vs breach, frontend vs backend, and curriculum sorting.`,useSkillSnippet:`(:use-skill "drag-match" :board "board-id" :prefix "mb")`,requiredDomIds:[`#mb-zones-root`,`#mb-tray-root`,`#mb-btn-check`,`#mb-btn-hint`,`#mb-btn-reveal`,`#mb-btn-reset`],placeholderTopic:`e.g. Fire Extinguisher Classes, Safe vs Unsafe Data, States of Matter...`,customPlaceholder:`One Category: item 1, item 2, item 3 per line (optional)
Electrical Fire: CO2 Extinguisher, Isolate Mains, Dry Powder
Paper & Wood: Water Jet, Foam Spray, Fire Blanket`,examples:[{label:`⚠️ Hazard Categories`,topic:`Physical, Chemical & Ergonomic Hazards`,stage:`HEALTH & SAFETY`},{label:`🧊 States of Matter`,topic:`States of Matter (Solid, Liquid, Gas)`,stage:`KS2 SCIENCE`},{label:`⚡ Renewable vs Fossil`,topic:`Renewable vs Non-Renewable Energy`,stage:`KS3 PHYSICS`},{label:`💻 Frontend vs Backend`,topic:`Frontend vs Backend Web Engineering`,stage:`ENGINEERING`}],starterSpec:{kind:`drag-bucket`,id:`sort-hazards`,title:`Workplace Hazard Classification`,stage:`HEALTH & SAFETY`,subtitle:`Sort each hazard into Physical, Chemical, or Ergonomic`,zones:[{id:`z-phys`,label:`Physical`,accept:`phys`,color:`#38bdf8`},{id:`z-chem`,label:`Chemical`,accept:`chem`,color:`#10b981`},{id:`z-ergo`,label:`Ergonomic`,accept:`ergo`,color:`#a78bfa`}],items:[{label:`Wet Corridor Floor`,group:`phys`,color:`#38bdf8`},{label:`Exposed Cable`,group:`phys`,color:`#38bdf8`},{label:`Unguarded Saw`,group:`phys`,color:`#38bdf8`},{label:`Solvent Vapour`,group:`chem`,color:`#10b981`},{label:`Acid Splash`,group:`chem`,color:`#10b981`},{label:`Silica Dust`,group:`chem`,color:`#10b981`},{label:`Heavy Twisting Lift`,group:`ergo`,color:`#a78bfa`},{label:`Glare on Monitor`,group:`ergo`,color:`#a78bfa`},{label:`Repetitive Strain`,group:`ergo`,color:`#a78bfa`}]}},{kind:`drag-order`,skill:`drag-match`,icon:`🔢`,label:`Step Sequencing`,category:`Training`,tokenSavings:`~82% fewer tokens`,desc:`Scrambled steps users drag into exact procedural, chronological, or operational order.`,bestFor:`Lock-out/tag-out SOPs, software deployment pipelines, emergency steps, and timelines.`,useSkillSnippet:`(:use-skill "drag-match" :board "board-id" :prefix "mb")`,requiredDomIds:[`#mb-zones-root`,`#mb-tray-root`,`#mb-btn-check`,`#mb-btn-hint`,`#mb-btn-reveal`,`#mb-btn-reset`],placeholderTopic:`e.g. Lockout-Tagout SOP, Software Release Pipeline, Water Cycle, Tudor Timeline...`,customPlaceholder:`One step per line in the correct order (optional)
1. Notify Operators: Inform affected staff before shutdown
2. Shut Down: Stop machine using normal controls
3. Isolate & Lock: Apply personal padlock and danger tag
4. Verify Zero Energy: Test start button to confirm dead state`,examples:[{label:`🔒 Lockout-Tagout SOP`,topic:`Lockout Tagout Machine Isolation SOP`,stage:`HEALTH & SAFETY`},{label:`🚀 CI/CD Release Steps`,topic:`Software CI/CD Release Pipeline`,stage:`ENGINEERING`},{label:`🌧️ Order the Water Cycle`,topic:`The Water Cycle Stages`,stage:`KS2 GEOGRAPHY`},{label:`🔬 Scientific Method`,topic:`The Scientific Method`,stage:`KS3 SCIENCE`}],starterSpec:{kind:`drag-order`,id:`order-loto-sop`,title:`Lockout-Tagout (LOTO) Procedure`,stage:`HEALTH & SAFETY`,subtitle:`Place the five safe machine-isolation steps in strict order`,zones:[{id:`slot-1`,label:`Step 1`,accept:`s1`,color:`#38bdf8`},{id:`slot-2`,label:`Step 2`,accept:`s2`,color:`#22d3ee`},{id:`slot-3`,label:`Step 3`,accept:`s3`,color:`#10b981`},{id:`slot-4`,label:`Step 4`,accept:`s4`,color:`#a78bfa`},{id:`slot-5`,label:`Step 5`,accept:`s5`,color:`#fb923c`}],items:[{label:`Notify Team`,group:`s1`,hint:`Alert all operators before shutting equipment down`,color:`#38bdf8`},{label:`Normal Shutdown`,group:`s2`,hint:`Stop the machine cleanly using standard controls`,color:`#22d3ee`},{label:`Isolate Energy`,group:`s3`,hint:`Switch off mains breaker, air valve, or hydraulic supply`,color:`#10b981`},{label:`Apply Lock & Tag`,group:`s4`,hint:`Fit your personal padlock and signed danger tag`,color:`#a78bfa`},{label:`Verify Zero State`,group:`s5`,hint:`Press Start to confirm zero residual energy before work`,color:`#fb923c`}]}},{kind:`storybook`,skill:`storybook-reader`,icon:`📖`,label:`Guided Reader`,category:`Reading`,tokenSavings:`~75% fewer tokens`,desc:`Multi-page clickable word-by-word reader with sound buttons, page dots, and TTS read-aloud.`,bestFor:`Phonics decodable storybooks, accessible easy-read guides, and ESL / early literacy.`,useSkillSnippet:`(:use-skill "storybook-reader" :pages 5)`,requiredDomIds:[`#book-page-0..N`,`.book-word`,`.page-dot`,`#btn-prev-page`,`#btn-next-page`,`#btn-read-page`,`#btn-toggle-sb`],placeholderTopic:`e.g. Moon Rocket Adventure, Green Seed in the Rain, Easy-Read Safety Guide...`,customPlaceholder:`One short sentence per page (up to 5 lines, optional)
Sam got in the big red ship to zoom to the moon.
The ship went far up into the dark night sky.
Sam stepped out onto the soft grey moon dust.`,examples:[{label:`🚀 Moon Trip (oo / ar)`,topic:`Space Moon Rocket Adventure`,stage:`KS1 PHONICS`},{label:`🌱 Green Seed (ee / ai)`,topic:`Garden Seed in the Spring Rain`,stage:`KS1 PHONICS`},{label:`🤝 Kind Friend (sh / ch)`,topic:`Sharing and Kindness at School`,stage:`EYFS / KS1`},{label:`🐕 Pup at the Beach`,topic:`Chip the Pup at the Beach`,stage:`KS1 PHONICS`}],starterSpec:{kind:`storybook`,id:`book-moon-trip`,title:`Moon Trip in a Zoom Ship`,stage:`KS1 PHONICS`,focusSound:`oo / ar Digraphs`,pages:[{heading:`Ready to Zoom`,emoji:`🚀`,text:`Sam got in the big red ship to zoom up to the moon.`},{heading:`Up Past the Stars`,emoji:`✨`,text:`The ship went far up into the dark night sky.`},{heading:`Soft Moon Dust`,emoji:`🌕`,text:`Sam put on his moon boots and stepped on soft grey dust.`},{heading:`A Bright Star`,emoji:`🔭`,text:`He saw a sharp bright star spark in the deep dark sky.`}]}},{kind:`interactive-map`,skill:`interactive-map`,icon:`🗺️`,label:`Interactive Atlas & BYO-SVG`,category:`Atlas`,tokenSavings:`~88% fewer tokens`,desc:`Interactive choropleth map or diagram with 4 thematic layers, hover inspection, focus zoom, TTS/BSL facts, quiz mode, and Bring-Your-Own-SVG + CSV import.`,bestFor:`World & regional atlases, UK counties, historic empires, anatomy maps, floorplans, and any clickable vector diagram.`,useSkillSnippet:`(:use-skill "interactive-map" :quiz-count 7)`,requiredDomIds:[`#map-viewport`,`.map-region`,`#btn-mode-explore`,`#btn-mode-quiz`,`.map-layer-btn`,`#btn-map-zoom-in`,`#btn-map-zoom-out`,`#btn-map-zoom-rst`],placeholderTopic:`e.g. World Continents Atlas, UK Nations & Capitals, Africa Geography, Human Organs Map...`,customPlaceholder:`Paste CSV / pipe rows (CODE | Name | Key | Group | Fact) OR paste raw <svg>...</svg>:
NA | North America | 23 Countries | Americas | Spans Arctic tundra to tropical Central America.
EU | Europe | 45 Countries | Eurasia | Rich coastline, alpine ranges, and 24+ official languages.
AF | Africa | 54 Countries | Africa | Home to the Sahara Desert, Nile River, and Great Rift Valley.`,examples:[{label:`🌍 7 Continents World Atlas`,topic:`World Continents & Oceans Atlas`,stage:`KS2 GEOGRAPHY`},{label:`🇬🇧 UK Nations & Regions`,topic:`United Kingdom Nations and Capitals`,stage:`KS1/KS2 GEOGRAPHY`},{label:`🌍 Regions of Africa`,topic:`Regions and Capitals of Africa`,stage:`KS3 GEOGRAPHY`},{label:`🫀 Human Body Systems Map`,topic:`Human Body Major Organs Atlas`,stage:`KS3 BIOLOGY`}],starterSpec:{kind:`interactive-map`,id:`map-world-continents`,title:`World Continents Interactive Atlas`,stage:`KS2 GEOGRAPHY`,subtitle:`Tap any continent to explore its population, area, languages, and geography facts — or switch to Quiz Mode.`,defaultBadge:`WD`,capitalLabel:`Key Landmark / Hub`,popLabel:`Population`,areaLabel:`Land Area`,langLabel:`Major Languages`,currencyLabel:`Countries`,layers:[{label:`Political`,legend:`7 Continents · Tap any landmass to inspect & zoom`},{label:`Hemisphere`,legend:`Sky: Northern · Emerald: Equatorial · Amber: Southern`},{label:`Density`,legend:`Grouped by Population Band across Earth`},{label:`Climate`,legend:`Grouped by Dominant Climate Belt`}],regions:[{code:`NA`,name:`North America`,capital:`Rocky Mountains & Great Lakes`,group:`Northern Hemisphere`,pop:`604M`,area:`24.7M km²`,lang:`English, Spanish, French`,currency:`23 sovereign states`,bloc:`Americas · High Density Coastlines`,fact:`Stretches from Arctic Canada and Greenland down to tropical Panama, featuring the Grand Canyon and Mississippi River.`,path:`M 48 64 L 118 48 L 194 52 L 222 84 L 192 118 L 178 158 L 154 186 L 146 210 L 128 198 L 106 172 L 74 146 L 52 106 Z`,colors:[`#2563eb`,`#38bdf8`,`#f59e0b`,`#10b981`]},{code:`SA`,name:`South America`,capital:`Amazon Basin & Andes`,group:`Southern Hemisphere`,pop:`442M`,area:`17.8M km²`,lang:`Spanish, Portuguese`,currency:`12 sovereign states`,bloc:`Americas · Equatorial Rainforest`,fact:`Home to the Amazon Rainforest, the Andes mountain chain, and the Atacama Desert — the driest non-polar place on Earth.`,path:`M 152 214 L 198 220 L 236 254 L 224 304 L 194 352 L 176 382 L 160 368 L 156 314 L 142 260 Z`,colors:[`#059669`,`#f59e0b`,`#38bdf8`,`#22c55e`]},{code:`EU`,name:`Europe`,capital:`Alps & Danube Corridor`,group:`Northern Hemisphere`,pop:`745M`,area:`10.2M km²`,lang:`24+ official languages`,currency:`45 countries`,bloc:`Eurasia · Temperate Maritime`,fact:`Second-smallest continent by area yet densely populated, linked by navigable rivers, peninsulas, and historic capitals.`,path:`M 286 70 L 348 56 L 392 68 L 396 116 L 364 138 L 326 144 L 288 134 L 278 104 Z`,colors:[`#7c3aed`,`#38bdf8`,`#f59e0b`,`#60a5fa`]},{code:`AF`,name:`Africa`,capital:`Nile River & Sahara`,group:`Equatorial Belt`,pop:`1.49B`,area:`30.4M km²`,lang:`2,000+ languages`,currency:`54 sovereign states`,bloc:`Africa · Fastest-Growing Population`,fact:`Second-largest continent, crossing the Equator with the Sahara Desert, Serengeti savannas, and the Great Rift Valley.`,path:`M 282 152 L 352 148 L 392 184 L 414 218 L 386 286 L 354 340 L 328 336 L 310 278 L 274 226 L 268 184 Z`,colors:[`#d97706`,`#10b981`,`#ec4899`,`#f97316`]},{code:`AS`,name:`Asia`,capital:`Himalayas & Pacific Rim`,group:`Northern Hemisphere`,pop:`4.78B`,area:`44.6M km²`,lang:`Mandarin, Hindi, Arabic+`,currency:`48 sovereign states`,bloc:`Eurasia · Largest Continent`,fact:`Covers 30% of Earths land area and 60% of humanity, containing Mount Everest, the Gobi Desert, and monsoon river deltas.`,path:`M 396 58 L 516 54 L 606 82 L 614 136 L 574 188 L 522 216 L 468 214 L 430 184 L 398 142 Z`,colors:[`#0d9488`,`#38bdf8`,`#ec4899`,`#a78bfa`]},{code:`OC`,name:`Oceania`,capital:`Great Barrier Reef & Outback`,group:`Southern Hemisphere`,pop:`46M`,area:`8.5M km²`,lang:`English, Pacific languages`,currency:`14 sovereign states`,bloc:`Pacific · Island & Continental`,fact:`Encompasses Australia, New Zealand, Papua New Guinea, and thousands of Pacific islands including the Great Barrier Reef.`,path:`M 526 266 L 602 260 L 626 300 L 608 344 L 548 346 L 518 314 Z`,colors:[`#db2777`,`#f59e0b`,`#38bdf8`,`#f59e0b`]},{code:`AN`,name:`Antarctica`,capital:`South Pole Research Stations`,group:`Polar Southern`,pop:`1k–5k scientists`,area:`14.2M km²`,lang:`International Treaty`,currency:`Antarctic Treaty`,bloc:`Polar · Scientific Sanctuary`,fact:`Earth coldest, windiest, and driest continent, holding roughly 70% of the planets fresh water in its vast ice sheet.`,path:`M 140 404 L 274 390 L 424 392 L 566 406 L 544 432 L 166 432 Z`,colors:[`#0284c7`,`#94a3b8`,`#64748b`,`#38bdf8`]}],quizCount:7}}],U=[{id:`state-button`,snippet:`(:use-skill "state-button" :btn "door" :label "Open" :toggle-var "door_active")`,purpose:`Accessible Up/Over/Down/Active SVG button with ARIA & Enter/Space.`},{id:`hold-button`,snippet:`(:use-skill "hold-button" :btn "thrust" :code "Space" :hold-var "thrust_on")`,purpose:`Press-and-hold / auto-repeat tactile button + keyboard sync.`},{id:`hold-axis`,snippet:`(:use-skill "hold-axis" :axis-name "steer" :var "x" :min 0 :max 800 :speed 240)`,purpose:`Dual-direction continuous hold control with SOCD cleaning (60/120Hz).`},{id:`frame-timeline`,snippet:`(:use-skill "frame-timeline" :frames 6 :fps 12 :labels "idle=1,run=2,win=6")`,purpose:`Refresh-rate-independent frame clock with named frame labels.`},{id:`mode-screens`,snippet:`(:use-skill "mode-screens" :initial-mode 1 :max-mode 4)`,purpose:`Multi-screen modal state machine (#screen-1..4 display gating).`},{id:`actor-2d`,snippet:`(:use-skill "actor-2d" :actor "ship" :start-x 400 :start-y 240)`,purpose:`Zero-GC 2D transform, opacity, and visibility actor bindings.`},{id:`entity-pool`,snippet:`(:use-skill "entity-pool" :actor "ship" :pool "shot" :enemy "target")`,purpose:`Zero-GC 4-slot pre-allocated projectile/particle pool.`}];function W(e){return H.find(t=>t.kind===e)||H[0]}function G(e){return B(W(e).starterSpec)}function K(){return{version:`1.0`,authoringRule:`Prefer a pre-written template skill first (saves 75-85% tokens and guarantees consistent 800x480 UX). Only write custom raw SVG+AST for bespoke physics, circuit solvers, or custom simulations.`,templates:H.map(e=>({kind:e.kind,skill:e.skill,label:e.label,category:e.category,tokenSavings:e.tokenSavings,bestFor:e.bestFor,useSkillSnippet:e.useSkillSnippet,requiredDomIds:e.requiredDomIds})),composableSkills:U}}export{V as a,y as c,K as i,d as l,H as n,B as o,W as r,T as s,U as t,_ as u};