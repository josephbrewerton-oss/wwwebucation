import{n as C}from"./bbcAstBuilder-BVQcDgIH.js";var e=1.324717957244746,F=1/e,L=1/(e*e);function i(e,t,n=.5){let r=Math.max(0,Math.trunc(e)),i=Math.max(1,t.maxX-t.minX),a=Math.max(1,t.maxY-t.minY),o=Array(r);for(let e=0;e<r;e++){let r=e+1,s=(n+r*F)%1,c=(n+r*L)%1;o[e]={x:Math.round((t.minX+s*i)*10)/10,y:Math.round((t.minY+c*a)*10)/10}}return o}function a(e,t,n=4,r=48){let i=e.length;if(i===0)return[];n*.5;let a=new Float64Array(i),o=new Float64Array(i),s=new Float64Array(i),c=new Float64Array(i),l=new Float64Array(i),u=new Float64Array(i),d=(e,n)=>Math.max(t.minX,Math.min(t.maxX-n,e)),f=(e,n)=>Math.max(t.minY,Math.min(t.maxY-n,e)),p=(e,t,r,i,l)=>{for(let u=0;u<e;u++)if(t<a[u]+s[u]+n&&t+i+n>a[u]&&r<o[u]+c[u]+n&&r+l+n>o[u])return!0;return!1},m=[[0,0],[0,1],[0,-1],[1,0],[-1,0],[1,1],[-1,1],[1,-1],[-1,-1]];for(let t=0;t<i;t++){let r=e[t],i=Math.max(4,r.w),h=Math.max(4,r.h);s[t]=i,c[t]=h,l[t]=d(r.anchorX-i*.5,i),u[t]=f(r.anchorY-h*.5,h);let g=!1,_=i+n,v=h+n;for(let e=0;e<=3&&!g;e++){let n=e===0?m.slice(0,1):m.slice(1),r=l[t],s=u[t],c=1/0;for(let a=0;a<n.length;a++){let o=d(l[t]+n[a][0]*_*e*.6,i),m=f(u[t]+n[a][1]*v*e*.85,h);if(!p(t,o,m,i,h)){let e=o-l[t],n=m-u[t],i=e*e+n*n;i<c&&(c=i,r=o,s=m)}}c<1/0&&(a[t]=r,o[t]=s,g=!0)}g||(a[t]=l[t],o[t]=u[t])}for(let e=0;e<r;e++){let t=!1;for(let e=0;e<i;e++)for(let r=e+1;r<i;r++){let i=a[r]+s[r]*.5-(a[e]+s[e]*.5),l=o[r]+c[r]*.5-(o[e]+c[e]*.5),u=(s[e]+s[r])*.5+n,p=(c[e]+c[r])*.5+n,m=u-Math.abs(i),h=p-Math.abs(l);if(m>0&&h>0){if(t=!0,h<=m){let t=l===0?(e+r)%2==0?1:-1:l>0?1:-1,n=(h+.5)*.52;o[e]=f(o[e]-t*n,c[e]),o[r]=f(o[r]+t*n,c[r])}else{let t=i===0?(e+r)%2==0?1:-1:i>0?1:-1,n=(m+.5)*.52;a[e]=d(a[e]-t*n,s[e]),a[r]=d(a[r]+t*n,s[r])}}}if(!t)break;if(e<r-6)for(let e=0;e<i;e++)a[e]=d(a[e]+(l[e]-a[e])*.06,s[e]),o[e]=f(o[e]+(u[e]-o[e])*.06,c[e])}let h=Array(i);for(let t=0;t<i;t++){let n=Math.round(a[t]*10)/10,r=Math.round(o[t]*10)/10,i=Math.round((n+s[t]*.5)*10)/10,l=Math.round((r+c[t]*.5)*10)/10,u=Math.hypot(i-e[t].anchorX,l-e[t].anchorY);h[t]={x:n,y:r,cx:i,cy:l,w:s[t],h:c[t],distFromAnchor:Math.round(u*10)/10}}return h}var o=2048;function s(e,t){return e+o<<12|t+o}function c(e,t,n){return(e&1)<<25|s(t,n)}function l(e,t){let{ordering:n,firstDir:r,hitWeight:i,multiHitBonus:a,areaWeight:o,aspectWeight:l,aspectTarget:u,dynamicBestNext:d}=e,f=new Map,p=Array.from({length:26},()=>[]),m=[],h=0,g=0,_=0,v=0,y=!1,b=0,x=(e,t,n,r,i)=>{let a=+!!i,o=+!i,c=n+a*(t-1),l=r+o*(t-1);if(f.has(s(n-a,r-o))||f.has(s(c+a,l+o)))return-1;let u=0;for(let i=0;i<t;i++){let t=n+a*i,c=r+o*i,l=f.get(s(t,c));if(l!==void 0){if(l!==e[i])return-1;u++}else if(f.has(s(t+o,c+a))||f.has(s(t-o,c-a)))return-1}return u},S=(e,t,n,r,i)=>{let a=+!!i,o=+!i,c=t.length;for(let e=0;e<c;e++){let i=n+a*e,c=r+o*e,l=s(i,c);if(!f.has(l)){let n=t[e];f.set(l,n);let r=p[n-65];r&&r.push(i,c),y?(i<h&&(h=i),i>g&&(g=i),c<_&&(_=c),c>v&&(v=c)):(h=g=i,_=v=c,y=!0)}}b+=c,m.push({word:e.word,clue:e.clue,row:n,col:r,dir:i?`down`:`across`})},C=Array(n.length);for(let e=0;e<n.length;e++){let t=n[e].word,r=new Uint8Array(t.length);for(let e=0;e<t.length;e++)r[e]=t.charCodeAt(e);C[e]=r}S(n[0],C[0],0,0,r===`down`);let w=new Set,T=(e,t)=>{let n=e.length,r=0,s=0,d=!1,f=-1/0,m=!1;w.clear();let y=(g-h+1)*(v-_+1),b=(h+g)*.5,S=(_+v)*.5;for(let C=0;C<n;C++){let T=p[e[C]-65];if(T&&T.length!==0)for(let p=0;p<T.length;p+=2){let E=T[p],D=T[p+1];for(let p=0;p<2;p++){let T=p===1,O=T?E-C:E,k=T?D:D-C,A=c(p,O,k);if(w.has(A))continue;w.add(A);let j=x(e,n,O,k,T);if(j<=0)continue;let M=T?O+n-1:O,N=T?k:k+n-1,P=O<h?O:h,F=M>g?M:g,I=k<_?k:_,ee=N>v?N:v,L=F-P+1,R=ee-I+1;if(L>t||R>t)continue;let z=L*R-y,B=Math.abs(R-L*u)*l,te=(O+M)*.5,ne=(k+N)*.5,V=(Math.abs(te-b)+Math.abs(ne-S))*.35,H=z===0?180:0,re=j*i+(j>1?(j-1)*(j-1)*a:0)+H-z*o-B-V;re>f&&(f=re,r=O,s=k,d=T,m=!0)}}}return m?{row:r,col:s,isDown:d,score:f}:null},E=[];if(d&&n.length<=65){let e=[];for(let t=1;t<n.length;t++)e.push(t);for(;e.length>0;){let r=-1,i=null,a=Math.min(e.length,18);for(let n=0;n<a;n++){let a=T(C[e[n]],t);a&&(!i||a.score>i.score)&&(i=a,r=n)}if(i&&r>=0){let t=e.splice(r,1)[0];S(n[t],C[t],i.row,i.col,i.isDown)}else{let t=!1;for(let r=a;r<e.length;r++){let i=e[r],a=T(C[i],1/0);if(a){e.splice(r,1),S(n[i],C[i],a.row,a.col,a.isDown),t=!0;break}}if(!t){for(let t=0;t<e.length;t++)E.push(e[t]);break}}}}else{let e=[];for(let r=1;r<n.length;r++){let i=T(C[r],t);i?S(n[r],C[r],i.row,i.col,i.isDown):e.push(r)}for(let t=0;t<e.length;t++){let r=e[t],i=T(C[r],1/0);i?S(n[r],C[r],i.row,i.col,i.isDown):E.push(r)}}for(let e=0;e<E.length;e++){let t=E[e],r=g-h+1;v-_+1>=r?S(n[t],C[t],g+2,_,!1):S(n[t],C[t],h,v+2,!0)}let D=Math.max(1,g-h+1),O=Math.max(1,v-_+1),k=f.size,A=Math.max(0,b-k),j=D*O,M=j>0?k/j:0;for(let e=0;e<m.length;e++)m[e].row-=h,m[e].col-=_;return{cols:O,rows:D,placed:m,crossings:A,uniqueCells:k,disjointCount:E.length,density:M}}function u(e,t=1/0){let n=e.length;if(n<=1)return l({ordering:e.slice(),firstDir:`across`,hitWeight:220,multiHitBonus:180,areaWeight:2.2,aspectWeight:9,aspectTarget:1.12},t);let r=new Int32Array(26);for(let t=0;t<n;t++){let n=e[t].word;for(let e=0;e<n.length;e++){let t=n.charCodeAt(e)-65;t>=0&&t<26&&r[t]++}}let i=new Float64Array(n);for(let t=0;t<n;t++){let n=e[t].word,a=0;for(let e=0;e<n.length;e++){let t=n.charCodeAt(e)-65;t>=0&&t<26&&(a+=r[t]-1)}i[t]=a}let a=Array.from({length:n},(e,t)=>t),o=a.slice().sort((t,n)=>e[n].word.length===e[t].word.length?i[n]-i[t]:e[n].word.length-e[t].word.length),s=a.slice().sort((t,n)=>i[n]===i[t]?e[n].word.length-e[t].word.length:i[n]-i[t]),c=a.slice().sort((t,n)=>{let r=i[t]*.65+e[t].word.length*4.5;return i[n]*.65+e[n].word.length*4.5-r}),u=t=>t.map(t=>e[t]),d=(e,t)=>{let n=t%e.length;if(n===0)return u(e);let r=e.slice(),[i]=r.splice(n,1);return r.unshift(i),u(r)},f=n<=55?8:n<=120?5:3,p=[{ordering:u(c),firstDir:`across`,hitWeight:260,multiHitBonus:320,areaWeight:3.4,aspectWeight:10,aspectTarget:1.12,dynamicBestNext:!0},{ordering:u(s),firstDir:`across`,hitWeight:280,multiHitBonus:340,areaWeight:3.8,aspectWeight:11,aspectTarget:1.1,dynamicBestNext:!0},{ordering:u(o),firstDir:`down`,hitWeight:250,multiHitBonus:300,areaWeight:3.5,aspectWeight:10,aspectTarget:1.14,dynamicBestNext:!0},{ordering:d(c,1),firstDir:`across`,hitWeight:270,multiHitBonus:330,areaWeight:4,aspectWeight:10,aspectTarget:1.12,dynamicBestNext:!0},{ordering:u(c),firstDir:`across`,hitWeight:230,multiHitBonus:360,areaWeight:4.6,aspectWeight:12,aspectTarget:1.08},{ordering:d(s,Math.min(2,n-1)),firstDir:`down`,hitWeight:270,multiHitBonus:310,areaWeight:3.4,aspectWeight:10,aspectTarget:1.12},{ordering:u(o),firstDir:`across`,hitWeight:240,multiHitBonus:280,areaWeight:2.8,aspectWeight:10,aspectTarget:1.14},{ordering:(()=>{let t=Math.ceil(c.length/2),n=[];for(let r=0;r<t;r++)n.push(e[c[r]]),r+t<c.length&&n.push(e[c[r+t]]);return n})(),firstDir:`across`,hitWeight:270,multiHitBonus:300,areaWeight:3.3,aspectWeight:10,aspectTarget:1.12}],m=e=>{let t=e.cols*e.rows,n=Math.abs(e.cols-e.rows*1.12);return-e.disjointCount*5e4+e.crossings*380-t*2.4-n*12+e.density*720},h=l(p[0],t),g=m(h),_=Math.min(f,p.length);for(let e=1;e<_;e++){let n=l(p[e],t),r=m(n);r>g&&(g=r,h=n)}return h}var d=[`#38bdf8`,`#10b981`,`#a78bfa`,`#f59e0b`,`#f472b6`,`#22d3ee`,`#34d399`,`#fb7185`,`#60a5fa`,`#c084fc`],f=[`#2563eb`,`#0d9488`,`#7c3aed`,`#d97706`,`#059669`,`#db2777`,`#0284c7`,`#4f46e5`,`#ca8a04`,`#0891b2`];function p(e){return String(e??``).replace(/&/g,`&amp;`).replace(/</g,`&lt;`).replace(/>/g,`&gt;`).replace(/"/g,`&quot;`).replace(/'/g,`&apos;`)}function m(e){return String(e??``).replace(/\\/g,`\\\\`).replace(/"/g,`\\"`).replace(/\r?\n/g,` `).trim()}function h(e,t=`map`){let n=String(e||``).toLowerCase().replace(/[^a-z0-9]+/g,`-`).replace(/^-+|-+$/g,``).slice(0,38);return n?/^(?:map|atlas|geo)-/.test(n)?n:`${t}-${n}`:`${t}-${Date.now().toString(36)}`}function g(e){return String(e||``).toLowerCase().replace(/^(?:region|country|area|zone|part|shape)[-_:\s]+/i,``).replace(/[^a-z0-9]+/g,``)}function _(e,t,n){let r=String(e||``).replace(/[^a-zA-Z0-9\s]+/g,` `).trim().split(/\s+/).filter(Boolean),i=``;r.length>=2?i=(r[0][0]+r[1][0]).toUpperCase():r.length===1&&(i=r[0].slice(0,2).toUpperCase()),(!i||i.length<2)&&(i=`R${t+1}`);let a=i,o=2;for(;n.has(a);)a=`${i.slice(0,2)}${o++}`;return n.add(a),a}function v(e){let t=String(e||``).replace(/\r\n/g,`
`).split(`
`).map(e=>e.trim()).filter(e=>e.length>0&&!e.startsWith(`#`)&&!e.startsWith(`//`));if(t.length===0)return[];let n=t.some(e=>e.includes(`|`)),r=t.map(e=>n?e.split(`|`).map(e=>e.trim()):function(e){let t=[],n=``,r=!1;for(let i=0;i<e.length;i++){let a=e[i];r?a===`"`&&e[i+1]===`"`?(n+=`"`,i++):a===`"`?r=!1:n+=a:a===`"`?r=!0:a===`,`?(t.push(n.trim()),n=``):n+=a}return t.push(n.trim()),t}(e)),i={code:`code`,id:`svgId`,svgid:`svgId`,name:`name`,title:`name`,label:`name`,country:`name`,region:`name`,capital:`capital`,role:`capital`,key:`capital`,subtitle:`capital`,group:`group`,category:`group`,subregion:`group`,system:`group`,pop:`pop`,population:`pop`,metric1:`pop`,area:`area`,size:`area`,metric2:`area`,lang:`lang`,language:`lang`,languages:`lang`,currency:`currency`,bloc:`bloc`,status:`bloc`,tag:`bloc`,fact:`fact`,facts:`fact`,detail:`fact`,description:`fact`,notes:`fact`,color:`color0`,color0:`color0`,color1:`color1`,color2:`color2`,color3:`color3`},a=null,o=0,s=r[0].map(e=>e.toLowerCase().replace(/[^a-z0-9]/g,``));s.filter(e=>e in i).length>=2&&(a=s.map(e=>i[e]||null),o=1);let c=new Set,l=[];for(let e=o;e<r.length;e++){let t=r[e];if(!t.every(e=>!e)){if(a){let e={};for(let n=0;n<t.length&&n<a.length;n++){let r=a[n];r&&t[n]&&(e[r]=t[n])}let n=e.name||e.code||`Region ${l.length+1}`,r=(e.code||_(n,l.length,c)).toUpperCase().replace(/[^A-Z0-9_-]/g,``).slice(0,8)||`R${l.length+1}`;c.add(r);let i=e.color0||e.color1||e.color2||e.color3?[e.color0,e.color1,e.color2,e.color3]:void 0;l.push({code:r,svgId:e.svgId,name:n,capital:e.capital,group:e.group,pop:e.pop,area:e.area,lang:e.lang,currency:e.currency,bloc:e.bloc,fact:e.fact,colors:i})}else{let e=``,n=``,r=``,i=``,a=``,o=``,s=``;t.length>=3&&/^[A-Za-z0-9_-]{1,4}$/.test(t[0])&&t[1].length>=2?(e=t[0].toUpperCase(),n=t[1],r=t[2]||``,i=t[3]||``,a=t[4]||``,o=t[5]||``,s=t[6]||``):(n=t[0]||`Region ${l.length+1}`,e=_(n,l.length,c),r=t[1]||``,i=t[2]||``,a=t[3]||``,o=t[4]||``,s=t[5]||``),c.add(e),l.push({code:e,name:n,capital:r||void 0,group:i||void 0,fact:a||void 0,pop:o||void 0,area:s||void 0})}}}return l}function y(e){let t=new Map,n=/([a-zA-Z_:][\w:.-]*)\s*=\s*(?:"([^"]*)"|'([^']*)')/g,r;for(;(r=n.exec(e))!==null;)t.set(r[1],r[2]===void 0?r[3]||``:r[2]);return t}function b(e){let t=[];return e.forEach((e,n)=>{t.push(`${n}="${p(e)}"`)}),t.join(` `)}function x(e){if(!e)return null;let t=e.match(/[a-zA-Z]|[-+]?(?:\d*\.\d+|\d+\.?)(?:[eE][-+]?\d+)?/g);if(!t||t.length===0)return null;let n=1/0,r=1/0,i=-1/0,a=-1/0,o=0,s=0,c=0,l=0,u=``,d=0,f=(e,t)=>{Number.isFinite(e)&&Number.isFinite(t)&&(e<n&&(n=e),e>i&&(i=e),t<r&&(r=t),t>a&&(a=t))},p=()=>{if(d>=t.length)return NaN;let e=parseFloat(t[d++]);return Number.isFinite(e)?e:NaN},m=e=>/^[a-zA-Z]$/.test(e);for(;d<t.length;){if(m(t[d]))u=t[d++];else if(!u){d++;continue}let e=u.toLowerCase(),n=u===e;if(e===`z`)o=c,s=l,u=``;else if(e===`m`||e===`l`||e===`t`){let t=p(),r=p();if(Number.isNaN(t)||Number.isNaN(r))break;o=n?o+t:t,s=n?s+r:r,e===`m`&&(c=o,l=s,u=n?`l`:`L`),f(o,s)}else if(e===`h`){let e=p();if(Number.isNaN(e))break;o=n?o+e:e,f(o,s)}else if(e===`v`){let e=p();if(Number.isNaN(e))break;s=n?s+e:e,f(o,s)}else if(e===`c`){let e=p(),t=p(),r=p(),i=p(),a=p(),c=p();if(Number.isNaN(a)||Number.isNaN(c))break;f(n?o+e:e,n?s+t:t),f(n?o+r:r,n?s+i:i),o=n?o+a:a,s=n?s+c:c,f(o,s)}else if(e===`s`||e===`q`){let e=p(),t=p(),r=p(),i=p();if(Number.isNaN(r)||Number.isNaN(i))break;f(n?o+e:e,n?s+t:t),o=n?o+r:r,s=n?s+i:i,f(o,s)}else if(e===`a`){p(),p(),p(),p(),p();let e=p(),t=p();if(Number.isNaN(e)||Number.isNaN(t))break;o=n?o+e:e,s=n?s+t:t,f(o,s)}else break}return!Number.isFinite(n)||!Number.isFinite(r)?null:{minX:n,minY:r,maxX:i,maxY:a,cx:(n+i)*.5,cy:(r+a)*.5}}function S(e,t){let n=e.toLowerCase();if(n===`path`)return x(t.get(`d`)||``);if(n===`polygon`||n===`polyline`){let e=(t.get(`points`)||``).match(/[-+]?(?:\d*\.\d+|\d+\.?)(?:[eE][-+]?\d+)?/g);if(!e||e.length<4)return null;let n=1/0,r=1/0,i=-1/0,a=-1/0;for(let t=0;t+1<e.length;t+=2){let o=parseFloat(e[t]),s=parseFloat(e[t+1]);Number.isFinite(o)&&Number.isFinite(s)&&(o<n&&(n=o),o>i&&(i=o),s<r&&(r=s),s>a&&(a=s))}return Number.isFinite(n)?{minX:n,minY:r,maxX:i,maxY:a,cx:(n+i)*.5,cy:(r+a)*.5}:null}if(n===`rect`){let e=parseFloat(t.get(`x`)||`0`)||0,n=parseFloat(t.get(`y`)||`0`)||0,r=parseFloat(t.get(`width`)||`0`)||0,i=parseFloat(t.get(`height`)||`0`)||0;return r<=0||i<=0?null:{minX:e,minY:n,maxX:e+r,maxY:n+i,cx:e+r*.5,cy:n+i*.5}}if(n===`circle`){let e=parseFloat(t.get(`cx`)||`0`)||0,n=parseFloat(t.get(`cy`)||`0`)||0,r=parseFloat(t.get(`r`)||`0`)||0;return r<=0?null:{minX:e-r,minY:n-r,maxX:e+r,maxY:n+r,cx:e,cy:n}}if(n===`ellipse`){let e=parseFloat(t.get(`cx`)||`0`)||0,n=parseFloat(t.get(`cy`)||`0`)||0,r=parseFloat(t.get(`rx`)||`0`)||0,i=parseFloat(t.get(`ry`)||`0`)||0;return r<=0||i<=0?null:{minX:e-r,minY:n-i,maxX:e+r,maxY:n+i,cx:e,cy:n}}return null}var t=26e4,w=/^#[A-Za-z_][A-Za-z0-9_.:-]{0,63}$/;function T(e){let t=String(e||``);for(let e=0;e<3;e++){let e=t;t=t.replace(/&#x([0-9a-f]+);?/gi,(e,t)=>{let n=parseInt(t,16);return Number.isFinite(n)&&n>0&&n<=1114111?String.fromCodePoint(n):``}).replace(/&#([0-9]+);?/g,(e,t)=>{let n=parseInt(t,10);return Number.isFinite(n)&&n>0&&n<=1114111?String.fromCodePoint(n):``}).replace(/&colon;?/gi,`:`).replace(/&tab;?/gi,`	`).replace(/&newline;?/gi,`
`).replace(/&amp;?/gi,`&`),t=t.replace(/\\([0-9a-f]{1,6})\s?/gi,(e,t)=>{let n=parseInt(t,16);return Number.isFinite(n)&&n>0&&n<=1114111?String.fromCodePoint(n):``});try{t=decodeURIComponent(t)}catch{t=t.replace(/%([0-9a-f]{2})/gi,(e,t)=>String.fromCharCode(parseInt(t,16)))}if(t===e)break}return t.replace(/[\u0000-\u0020\u007f]+/g,``).trim()}function E(e){let t=String(e||``).trim();if(!t||!w.test(t))return!1;let n=T(t);return n===t&&w.test(n)}function D(e){let t=0,n=typeof e==`string`?e:``;if(n.length>26e4)return{innerMarkup:``,viewBox:{x:0,y:0,width:800,height:500},strippedUnsafeCount:1,rejectedReason:`oversized`};let r=n.trim(),i;if(!r)return{innerMarkup:``,viewBox:{x:0,y:0,width:800,height:500},strippedUnsafeCount:0,rejectedReason:`empty`};r=r.replace(/<\?[\s\S]*?\?>/gi,``),r=r.replace(/<!DOCTYPE[\s\S]*?>/gi,``),r=r.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/gi,(e,n)=>(t++,p(n)));do i=r,r=r.replace(/<!--[\s\S]*?-->/g,``);while(r!==i);let a=`script|foreignObject|iframe|object|embed|audio|video|image|style|meta|link|base|animate|set|animateTransform|animateMotion|handler|listener`,o=RegExp(`<\\s*(${a})\\b[^>]*>[\\s\\S]*?<\\s*\\/\\s*\\1\\s*>`,`gi`),s=RegExp(`<\\s*(?:${a})\\b[^>]*\\/\\s*>`,`gi`),c=RegExp(`<\\s*\\/?\\s*(?:${a})\\b`,`gi`),l;do l=r,r=r.replace(o,()=>(t++,``)),r=r.replace(s,()=>(t++,``));while(r!==l);do l=r,r=r.replace(c,e=>(t++,e.replace(/</g,`&lt;`)));while(r!==l);r=r.replace(c,e=>(t++,e.replace(/</g,`&lt;`)));let u={x:0,y:0,width:800,height:500},d=/<svg\b([^>]*)>/i.exec(r),f;if(d){let e=y(d[1]),t=(e.get(`viewBox`)||e.get(`viewbox`)||``).match(/[-+]?(?:\d*\.\d+|\d+\.?)/g);if(t&&t.length>=4){let e=parseFloat(t[0]),n=parseFloat(t[1]),r=parseFloat(t[2]),i=parseFloat(t[3]);Number.isFinite(r)&&r>0&&Number.isFinite(i)&&i>0&&(u={x:e||0,y:n||0,width:r,height:i})}else{let t=parseFloat(e.get(`width`)||``),n=parseFloat(e.get(`height`)||``);Number.isFinite(t)&&t>0&&Number.isFinite(n)&&n>0&&(u={x:0,y:0,width:t,height:n})}let n=d.index+d[0].length,i=r.lastIndexOf(`</svg>`);r=i>n?r.slice(n,i):r.slice(n)}do f=r,r=r.replace(/\s+on[a-z0-9_-]*\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi,()=>(t++,``));while(r!==f);let m=/\s+(?:[a-z0-9_-]+:)?href\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/gi;do f=r,r=r.replace(m,(e,n,r,i)=>E(n??r??i??``)?e:(t++,``));while(r!==f);return r=r.replace(/url\(\s*(?:"([^"]*)"|'([^']*)'|([^)]*(?:\([^)]*\)[^)]*)*))\s*\)/gi,(e,n,r,i)=>{let a=n??r??i??``,o=T(a);return w.test(o)&&E(a)?e:(t++,`none`)}),r=r.replace(/(?:expression\s*\(|@import\b|-moz-binding\s*:|behavior\s*:)/gi,()=>(t++,`blocked-css:`)),r=r.replace(/(?:javascript|vbscript)\s*:|data\s*:\s*text\/html/gi,()=>(t++,`blocked-uri:`)),{innerMarkup:r.trim(),viewBox:u,strippedUnsafeCount:t}}function O(e,t){let{innerMarkup:n,viewBox:r,strippedUnsafeCount:i,rejectedReason:a}=D(e),o=t.pad??10,s=(t.clipId||`custom-svg-clip`).replace(/[^a-zA-Z0-9_-]/g,``),c=t.rx??10;if(!n)return{clipDefSvg:``,framedGroupSvg:``,viewBox:r,strippedUnsafeCount:i,hasContent:!1,...a?{rejectedReason:a}:{}};let l=Math.max(1,t.width-o*2),u=Math.max(1,t.height-o*2),d=Math.min(l/Math.max(1,r.width),u/Math.max(1,r.height)),f=r.x+r.width*.5,p=r.y+r.height*.5,m=t.x+t.width*.5,h=t.y+t.height*.5,g=m-f*d,_=h-p*d;return{clipDefSvg:`<clipPath id="${s}"><rect x="${t.x}" y="${t.y}" width="${t.width}" height="${t.height}" rx="${c}"/></clipPath>`,framedGroupSvg:`  <g id="${s}-backdrop" clip-path="url(#${s})" pointer-events="none">
    <g transform="translate(${g.toFixed(2)}, ${_.toFixed(2)}) scale(${d.toFixed(4)})">
${n}
    </g>
  </g>`,viewBox:r,strippedUnsafeCount:i,hasContent:!0}}function k(e,t,n,r){if((t.get(`pointer-events`)||``).toLowerCase()===`none`)return!0;let i=(t.get(`class`)||``).toLowerCase();if(/\b(?:bg|background|ocean|sea|water|grid|frame|border|decor)\b/.test(i))return!0;let a=(t.get(`id`)||``).toLowerCase();if(/^(?:bg|background|ocean|sea|water|grid|frame|border|canvas)/.test(a))return!0;if(e.toLowerCase()===`rect`){let e=n.maxX-n.minX,i=n.maxY-n.minY;if(e>=r.width*.9&&i>=r.height*.9&&!t.get(`data-name`)&&!t.get(`data-code`))return!0}return!1}function A(e){let t=String(e||``).trim();return!t||/^(?:path|poly|polygon|rect|circle|ellipse|shape|region|g|layer|group|obj|object|element|svg|use|line)[-_:]?\d+$/i.test(t)||/^\d+$/.test(t)}function j(e){let t=(e.get(`fill`)||``).trim();if(!t){let n=e.get(`style`)||``,r=/(?:^|;)\s*fill\s*:\s*([^;]+)/i.exec(n);r&&(t=r[1].trim())}if(!t)return;let n=t.toLowerCase();if(!(n===`none`||n===`transparent`||n===`inherit`||n.startsWith(`url(`))&&(/^#[0-9a-f]{3,8}$/i.test(t)||/^(?:rgb|hsl)a?\([^)]+\)$/i.test(t)||/^[a-z]{3,20}$/i.test(t)))return t}function M(e,t){let n=[],r=[],i=/<(path|polygon|rect|circle|ellipse)\b([^>]*?)(?:\/>|>([\s\S]*?)<\/\1>)|<g\b([^>]*?)(\/?)>|<\/g\s*>|<title\b[^>]*>([\s\S]*?)<\/title>/gi,a;for(;(a=i.exec(e))!==null;)if(a[1]){let e=a[1].toLowerCase(),i=y(a[2]||``),o=a[3]||``,s=S(e,i);if(!s||k(e,i,s,t))continue;let c=``,l=``;for(let e=r.length-1;e>=0;e--){let t=r[e];if(!l&&t.label&&(l=t.label),!c&&t.id&&!A(t.id)&&(c=t.id),c&&l)break}n.push({tag:e,attrs:i,inner:o,bbox:s,parentGroupId:c,parentLabel:l})}else if(a[4]!==void 0){if(a[5]!==`/`){let e=y(a[4]),t=(e.get(`id`)||``).trim(),n=(e.get(`data-name`)||e.get(`inkscape:label`)||e.get(`aria-label`)||e.get(`title`)||``).trim();r.push({id:t,label:n})}}else if(a[6]!==void 0){let e=a[6].trim();e&&r.length>0&&!r[r.length-1].label&&(r[r.length-1].label=e)}else r.length>0&&r.pop();return n}function N(e,t,n){let r=/<title[^>]*>([\s\S]*?)<\/title>/i.exec(e.inner),i=(e.attrs.get(`id`)||``).trim(),a=(e.attrs.get(`data-code`)||``).trim(),o=(e.attrs.get(`data-name`)||e.attrs.get(`inkscape:label`)||e.attrs.get(`aria-label`)||e.attrs.get(`title`)||(r?r[1].trim():``)).trim(),s=A(i)&&e.parentGroupId||i,c=o||(A(i)?e.parentLabel:``),l=!!(c||s&&!A(s)),u=c||function(e,t){let n=String(e||``).replace(/^(?:region|country|area|zone|part|path|poly|shape)[-_]+/i,``).replace(/[-_]+/g,` `).trim();return!n||/^\d+$/.test(n)?`Region ${t+1}`:n.replace(/\b[a-z]/g,e=>e.toUpperCase())}(s,t),d=s.length>=2&&s.length<=4&&/^[A-Za-z0-9]+$/.test(s)?s.toUpperCase():``,f=(a||d).toUpperCase(),p=f&&!n.has(f)?f:_(u,t,n);return n.add(p),{rawId:i,resolvedId:i||`region-${p.toLowerCase()}`,elCode:a,elName:c,name:u,code:p,hasSemanticLabel:l}}function P(e){let{innerMarkup:t,viewBox:n,strippedUnsafeCount:r,rejectedReason:i}=D(e),a=[];if(!t)return{viewBox:n,regions:a,strippedUnsafeCount:r,...i?{rejectedReason:i}:{}};let o=new Set,s=M(t.replace(/<defs\b[^>]*>[\s\S]*?<\/defs>/gi,``),n),c=Math.max(1,n.width*n.height);for(let e=0;e<s.length;e++){let t=s[e],n=N(t,e,o),r=Math.max(0,t.bbox.maxX-t.bbox.minX),i=Math.max(0,t.bbox.maxY-t.bbox.minY),l=Math.round(r*i/c*1e4)/100;a.push({index:e,tag:t.tag,id:n.resolvedId,rawId:n.rawId,parentGroupId:t.parentGroupId||void 0,code:n.code,name:n.name,hasSemanticLabel:n.hasSemanticLabel,areaPct:l,fill:j(t.attrs),cx:Math.round(t.bbox.cx*10)/10,cy:Math.round(t.bbox.cy*10)/10,bbox:{minX:t.bbox.minX,minY:t.bbox.minY,maxX:t.bbox.maxX,maxY:t.bbox.maxY}})}return{viewBox:n,regions:a,strippedUnsafeCount:r}}function n(e,t=[],n={}){let r=P(e),i=!!(n.preserveMatching&&t.length>0),a=new Map,o=new Map,s=new Map;if(i)for(let e of t)typeof e.shapeIndex==`number`&&a.set(e.shapeIndex,e),e.svgId&&o.set(e.svgId.toLowerCase(),e),e.code&&s.set(e.code.toLowerCase(),e);return{inspection:r,regions:r.regions.map(e=>{let t=i?(e.rawId?o.get(e.rawId.toLowerCase()):void 0)||o.get(e.id.toLowerCase())||a.get(e.index)||s.get(e.code.toLowerCase()):void 0;return{code:t?.code||e.code,svgId:e.rawId||e.id,shapeIndex:e.index,name:t?.name||e.name,capital:t?.capital||``,group:t?.group||`General`,pop:t?.pop||``,area:t?.area||``,lang:t?.lang||``,currency:t?.currency||``,bloc:t?.bloc||``,fact:t?.fact||``,cx:t?.cx??e.cx,cy:t?.cy??e.cy,colors:t?.colors,excluded:t?.excluded}})}}function I(e,t){if(e.length===0)return{regions:t,matchedCount:0,unmatchedCount:t.length};let n=e.map(e=>({...e})),r=new Map,i=new Map,a=new Map;n.forEach((e,t)=>{e.svgId&&r.set(e.svgId.toLowerCase(),t),e.code&&i.set(e.code.toLowerCase(),t),e.name&&a.set(g(e.name),t)});let o=0,s=0;for(let e of t){let t=(e.svgId?r.get(e.svgId.toLowerCase()):void 0)??(e.code?r.get(e.code.toLowerCase()):void 0)??(e.code?i.get(e.code.toLowerCase()):void 0)??(e.name?a.get(g(e.name)):void 0);if(t===void 0){s++;continue}let c=n[t];n[t]={...c,code:e.code||c.code,name:e.name||c.name,capital:e.capital!==void 0&&e.capital!==``?e.capital:c.capital,group:e.group!==void 0&&e.group!==``?e.group:c.group,pop:e.pop!==void 0&&e.pop!==``?e.pop:c.pop,area:e.area!==void 0&&e.area!==``?e.area:c.area,lang:e.lang!==void 0&&e.lang!==``?e.lang:c.lang,currency:e.currency!==void 0&&e.currency!==``?e.currency:c.currency,bloc:e.bloc!==void 0&&e.bloc!==``?e.bloc:c.bloc,fact:e.fact!==void 0&&e.fact!==``?e.fact:c.fact,colors:e.colors||c.colors},o++}return{regions:n,matchedCount:o,unmatchedCount:s}}function ee(e){let t=new Map,n=new Map,r=new Map;return e.map((e,i)=>{let a=(e.group||`General`).trim();t.has(a)||t.set(a,t.size);let o=t.get(a),s=(e.bloc||a).trim();n.has(s)||n.set(s,n.size);let c=n.get(s),l=(e.currency||e.lang||a).trim();r.has(l)||r.set(l,r.size);let u=r.get(l);return[e.colors?.[0]||f[i%f.length],e.colors?.[1]||d[o%d.length],e.colors?.[2]||d[(c+2)%d.length],e.colors?.[3]||d[(u+4)%d.length]]})}var r=[`card`,`pill`,`panel`,`button`,`speech-bubble`,`shield`,`playing-card`,`coin`,`banknote`,`planet`,`atom`,`beaker`,`flask`,`dial`,`hexagon`,`polygon`,`star`,`arrow`,`grid-frame`],R=new Set(r),z=[{kind:`beaker`,label:`Lab Beaker`,icon:`🧪`,category:`science`,origin:`top-left`,description:`Graduated laboratory beaker with spout and tick marks`,defaults:{x:110,y:175,w:84,h:110,ticks:5,fill:`#0c2440`,fillOpacity:.45,stroke:`#38bdf8`},snippet:`(:use-shape "beaker" :id "beaker-1" :x 110 :y 175 :w 84 :h 110 :ticks 5 :stroke "#38bdf8")`},{kind:`flask`,label:`Conical Flask`,icon:`⚗️`,category:`science`,origin:`top-left`,description:`Erlenmeyer chemistry flask outline for reactions & titrations`,defaults:{x:250,y:170,w:96,h:116,fill:`#064e3b`,fillOpacity:.35,stroke:`#34d399`},snippet:`(:use-shape "flask" :id "flask-1" :x 250 :y 170 :w 96 :h 116 :stroke "#34d399")`},{kind:`atom`,label:`Atom / Orbitals`,icon:`⚛️`,category:`science`,origin:`center`,description:`Nucleus with orbital or Bohr electron shells`,defaults:{x:240,y:235,r:58,shells:3,mode:`orbital`,nucleusR:11,nucleusFill:`#ef4444`,stroke:`#22d3ee`,label:`Atom`},snippet:`(:use-shape "atom" :id "atom-1" :x 240 :y 235 :r 58 :shells 3 :nucleus-fill "#ef4444" :stroke "#22d3ee")`},{kind:`planet`,label:`Planet & Ring`,icon:`🪐`,category:`science`,origin:`center`,description:`Planet sphere shell with optional tilted planetary ring`,defaults:{x:240,y:235,r:46,ring:!0,ringTilt:-18,fill:`#1e3a5f`,stroke:`#fbbf24`,label:`Saturn`},snippet:`(:use-shape "planet" :id "planet-1" :x 240 :y 235 :r 46 :ring true :stroke "#fbbf24" :label "Saturn")`},{kind:`dial`,label:`Gauge Dial`,icon:`🧭`,category:`instrument`,origin:`center`,description:`Circular scientific instrument dial with radial tick marks`,defaults:{x:240,y:235,r:52,ticks:9,fill:`#0b1526`,stroke:`#38bdf8`},snippet:`(:use-shape "dial" :id "gauge-1" :x 240 :y 235 :r 52 :ticks 9 :stroke "#38bdf8")`},{kind:`panel`,label:`Instrument Panel`,icon:`🎛️`,category:`ui`,origin:`top-left`,description:`Bolted hardware chassis / equipment control panel`,defaults:{x:64,y:110,w:354,h:254,rx:10,bolts:!0,fill:`#0f172a`,stroke:`#64748b`},snippet:`(:use-shape "panel" :id "panel-1" :x 64 :y 110 :w 354 :h 254 :bolts true :stroke "#64748b")`},{kind:`grid-frame`,label:`Grid Frame`,icon:`▦`,category:`diagram`,origin:`top-left`,description:`Configurable M×N coordinate grid or board frame`,defaults:{x:96,y:116,w:288,h:240,cols:6,rows:5,rx:6,fill:`#091322`,stroke:`#334155`},snippet:`(:use-shape "grid-frame" :id "grid-1" :x 96 :y 116 :w 288 :h 240 :cols 6 :rows 5 :stroke "#334155")`},{kind:`arrow`,label:`Vector Arrow`,icon:`➡️`,category:`diagram`,origin:`top-left`,description:`Directional force, current, or workflow arrow`,defaults:{x:185,y:222,w:104,h:28,head:24,fill:`#0284c7`,fillOpacity:.35,stroke:`#38bdf8`},snippet:`(:use-shape "arrow" :id "arrow-1" :x 185 :y 222 :w 104 :h 28 :stroke "#38bdf8")`},{kind:`card`,label:`Header Card`,icon:`🃏`,category:`ui`,origin:`top-left`,description:`Rounded container card with optional tinted header strip`,defaults:{x:120,y:155,w:220,h:136,rx:12,header:28,fill:`#0f172a`,stroke:`#38bdf8`,label:`Data Card`},snippet:`(:use-shape "card" :id "card-1" :x 120 :y 155 :w 220 :h 136 :header 28 :label "Data Card")`},{kind:`pill`,label:`Badge Pill`,icon:`🏷️`,category:`ui`,origin:`top-left`,description:`Capsule status tag or live telemetry readout pill`,defaults:{x:170,y:120,w:140,h:32,fill:`#0c2440`,stroke:`#38bdf8`,label:`STATUS OK`,labelFill:`#e0f2fe`},snippet:`(:use-shape "pill" :id "pill-1" :x 170 :y 120 :w 140 :h 32 :label "STATUS OK")`},{kind:`button`,label:`Stage Button`,icon:`🔘`,category:`ui`,origin:`top-left`,description:`Interactive stage button shell with centred label`,defaults:{x:176,y:318,w:130,h:36,rx:8,fill:`#0284c7`,stroke:`#38bdf8`,label:`Action`,labelFill:`#ffffff`},snippet:`(:use-shape "button" :id "btn-1" :x 176 :y 318 :w 130 :h 36 :label "Action")`},{kind:`speech-bubble`,label:`Speech Bubble`,icon:`💬`,category:`ui`,origin:`top-left`,description:`Dialogue callout bubble with directional tail`,defaults:{x:126,y:128,w:224,h:74,rx:12,tail:`bl`,fill:`#0c2440`,stroke:`#38bdf8`,label:`Check here!`},snippet:`(:use-shape "speech-bubble" :id "bubble-1" :x 126 :y 128 :w 224 :h 74 :tail "bl" :label "Check here!")`},{kind:`playing-card`,label:`Playing Card`,icon:`🂡`,category:`game`,origin:`top-left`,description:`Standard playing card with corner indices, pip & reversible back`,defaults:{x:196,y:186,w:72,h:102,rx:7,fill:`#ffffff`,stroke:`#cbd5e1`,rank:`A`,suit:`♥`},snippet:`(:use-shape "playing-card" :id "card-a" :x 196 :y 186 :w 72 :h 102 :fill "#ffffff" :rank "A" :suit "♥")`},{kind:`coin`,label:`Currency Coin`,icon:`🪙`,category:`finance`,origin:`center`,description:`Circular or polygonal coin (e.g. 7-sided 50p) with milled rim`,defaults:{x:176,y:240,r:32,sides:7,rim:!0,fill:`#1e293b`,stroke:`#f59e0b`,value:`50p`,labelFill:`#fde68a`},snippet:`(:use-shape "coin" :id "coin-50p" :x 176 :y 240 :r 32 :sides 7 :value "50p" :stroke "#f59e0b")`},{kind:`banknote`,label:`Banknote`,icon:`💷`,category:`finance`,origin:`top-left`,description:`Currency banknote shell with foil band, seal & denomination`,defaults:{x:220,y:204,w:150,h:74,rx:6,fill:`#064e3b`,stroke:`#34d399`,currency:`£`,value:`10`,labelFill:`#ecfdf5`},snippet:`(:use-shape "banknote" :id "note-10" :x 220 :y 204 :w 150 :h 74 :currency "£" :value "10" :stroke "#34d399")`},{kind:`hexagon`,label:`Hexagon Tile`,icon:`⬡`,category:`geometry`,origin:`center`,description:`Regular 6-sided hexagon for molecular rings or hex maps`,defaults:{x:240,y:235,r:44,fill:`#1e293b`,fillOpacity:.4,stroke:`#a78bfa`},snippet:`(:use-shape "hexagon" :id "hex-1" :x 240 :y 235 :r 44 :stroke "#a78bfa")`},{kind:`polygon`,label:`N-Polygon`,icon:`⬠`,category:`geometry`,origin:`center`,description:`Regular N-sided geometric polygon (triangle to 32-gon)`,defaults:{x:240,y:235,sides:5,r:44,fill:`#1e293b`,fillOpacity:.4,stroke:`#38bdf8`},snippet:`(:use-shape "polygon" :id "poly-1" :x 240 :y 235 :sides 5 :r 44 :stroke "#38bdf8")`},{kind:`star`,label:`Star Emblem`,icon:`⭐`,category:`geometry`,origin:`center`,description:`N-point star shell for astronomy, badges, or rewards`,defaults:{x:240,y:235,points:5,r:42,innerR:18,fill:`#78350f`,fillOpacity:.45,stroke:`#fbbf24`},snippet:`(:use-shape "star" :id "star-1" :x 240 :y 235 :points 5 :r 42 :stroke "#fbbf24")`},{kind:`shield`,label:`Crest Shield`,icon:`🛡️`,category:`emblem`,origin:`top-left`,description:`Heraldic crest, safety badge, or security emblem outline`,defaults:{x:200,y:186,w:82,h:98,fill:`#1e293b`,fillOpacity:.45,stroke:`#fbbf24`},snippet:`(:use-shape "shield" :id "shield-1" :x 200 :y 186 :w 82 :h 98 :stroke "#fbbf24")`}],B=[{id:`chemistry-bench`,label:`Chemistry Bench`,desc:`Graduated beaker, conical flask, reaction arrow & gauge dial`,shapes:[{kind:`panel`,id:`kit-chem-bench`,x:46,y:96,w:388,h:292,rx:10,bolts:!0,fill:`#091322`,stroke:`#334155`},{kind:`beaker`,id:`kit-chem-beaker`,x:76,y:186,w:84,h:112,ticks:5,fill:`#0c2440`,fillOpacity:.55,stroke:`#38bdf8`},{kind:`arrow`,id:`kit-chem-arrow`,x:182,y:234,w:72,h:24,head:18,fill:`#0284c7`,fillOpacity:.4,stroke:`#38bdf8`},{kind:`flask`,id:`kit-chem-flask`,x:274,y:182,w:96,h:116,fill:`#064e3b`,fillOpacity:.45,stroke:`#34d399`},{kind:`dial`,id:`kit-chem-dial`,x:356,y:142,r:30,ticks:7,fill:`#0f172a`,stroke:`#f59e0b`}]},{id:`solar-atom`,label:`Physics & Space`,desc:`Ringed planet, orbital atom, star & force vector arrow`,shapes:[{kind:`planet`,id:`kit-space-saturn`,x:142,y:186,r:44,ring:!0,ringTilt:-18,fill:`#1e3a5f`,stroke:`#fbbf24`,label:`Saturn`},{kind:`atom`,id:`kit-space-atom`,x:334,y:282,r:54,shells:3,mode:`orbital`,nucleusR:10,nucleusFill:`#ef4444`,stroke:`#22d3ee`,label:`Atom`},{kind:`star`,id:`kit-space-star`,x:354,y:132,points:5,r:24,innerR:10,fill:`#78350f`,fillOpacity:.5,stroke:`#fde047`},{kind:`arrow`,id:`kit-space-vec`,x:112,y:310,w:112,h:24,head:20,fill:`#0ea5e9`,fillOpacity:.35,stroke:`#38bdf8`}]},{id:`instrument-rack`,label:`Control Rack`,desc:`Bolted instrument chassis, dual dials & status pill`,shapes:[{kind:`panel`,id:`kit-rack-chassis`,x:46,y:96,w:388,h:292,rx:10,bolts:!0,fill:`#091322`,stroke:`#475569`},{kind:`dial`,id:`kit-rack-dial-1`,x:152,y:212,r:52,ticks:9,fill:`#0f172a`,stroke:`#38bdf8`},{kind:`dial`,id:`kit-rack-dial-2`,x:322,y:212,r:52,ticks:9,fill:`#0f172a`,stroke:`#10b981`},{kind:`pill`,id:`kit-rack-status`,x:162,y:312,w:156,h:32,fill:`#064e3b`,stroke:`#34d399`,label:`SYSTEM NOMINAL`,labelFill:`#d1fae5`}]},{id:`finance-kit`,label:`UK Money Pack`,desc:`£10 banknote, 50p heptagon coin, £1 coin & budget card`,shapes:[{kind:`banknote`,id:`kit-fin-note`,x:76,y:126,w:164,h:82,rx:6,fill:`#78350f`,fillOpacity:.4,stroke:`#f59e0b`,currency:`£`,value:`10`,labelFill:`#fef3c7`},{kind:`coin`,id:`kit-fin-50p`,x:332,y:168,r:34,sides:7,rim:!0,fill:`#1e293b`,stroke:`#cbd5e1`,value:`50p`,labelFill:`#f8fafc`},{kind:`coin`,id:`kit-fin-1p`,x:148,y:292,r:32,sides:12,rim:!0,fill:`#713f12`,stroke:`#facc15`,currency:`£`,value:`1`,labelFill:`#fef08a`},{kind:`card`,id:`kit-fin-card`,x:224,y:248,w:184,h:108,rx:10,header:26,fill:`#0f172a`,stroke:`#38bdf8`,label:`Budget Summary`,labelFill:`#e0f2fe`}]},{id:`card-table`,label:`Probability Cards`,desc:`Three playing cards (Ace, King, hidden back) & odds pill`,shapes:[{kind:`playing-card`,id:`kit-card-1`,x:86,y:156,w:78,h:112,rx:7,fill:`#ffffff`,stroke:`#cbd5e1`,rank:`A`,suit:`♠`},{kind:`playing-card`,id:`kit-card-2`,x:196,y:156,w:78,h:112,rx:7,fill:`#ffffff`,stroke:`#cbd5e1`,rank:`K`,suit:`♥`},{kind:`playing-card`,id:`kit-card-3`,x:306,y:156,w:78,h:112,rx:7,fill:`#1e3a8a`,stroke:`#93c5fd`,backFill:`#1d4ed8`,backStroke:`#bfdbfe`,faceDown:!0},{kind:`pill`,id:`kit-card-odds`,x:150,y:312,w:174,h:32,fill:`#0c2440`,stroke:`#38bdf8`,label:`P(Draw) = 1 / 52`,labelFill:`#e0f2fe`}]}];function te(e){return typeof e==`string`&&R.has(e.trim().toLowerCase())}function ne(e){return z.find(t=>t.kind===e)||z[0]}function V(e){return String(e??``).replace(/&/g,`&amp;`).replace(/</g,`&lt;`).replace(/>/g,`&gt;`).replace(/"/g,`&quot;`).replace(/'/g,`&#39;`)}function H(e){return String(e??``).replace(/\\/g,`\\\\`).replace(/"/g,`\\"`).replace(/\r?\n/g,` `).trim()}function re(e,t){return String(e??``).replace(/[^a-zA-Z0-9_:-]/g,``).slice(0,48)||t}function U(e){if(typeof e!=`string`)return;let t=e.trim();if(t&&(t===`none`||/^#[0-9a-f]{3,8}$/i.test(t)||/^rgba?\(\s*(?:\d{1,3}\s*,\s*){2}\d{1,3}(?:\s*,\s*(?:0|1|0?\.\d+))?\s*\)$/i.test(t)||/^[a-z]{3,20}$/i.test(t)))return t}function W(e,t,n){if(e==null||e===``)return;let r=Number(e);if(Number.isFinite(r))return Math.round(Math.max(t,Math.min(n,r))*100)/100}function ie(e,t=12){if(!Array.isArray(e))return[];let n=[];for(let r=0;r<e.length&&n.length<t;r++){let t=e[r];if(!t||typeof t!=`object`)continue;let i=String(t.kind||t.shape||``).trim().toLowerCase();if(!te(i))continue;let a=ne(i),o={kind:i,id:re(t.id,`prim-${i}-${n.length+1}`)},s=W(t.x,0,790),c=W(t.y,0,470);o.x=s===void 0?a.defaults.x??180:s,o.y=c===void 0?a.defaults.y??180:c;let l=W(t.w,16,760),u=W(t.h,12,420),d=W(t.r,6,180),f=W(t.rx,0,60),p=W(t.rotate,-360,360),m=W(t.scale,.2,3),h=W(t.strokeWidth,.5,8),g=W(t.opacity,0,1),_=W(t.fillOpacity,0,1),v=W(t.strokeOpacity,0,1),y=W(t.fontSize,7,36),b=W(t.header,0,80),x=W(t.ringTilt,-80,80),S=W(t.shells,1,6),C=W(t.nucleusR,3,40),w=W(t.ticks,0,25),T=W(t.sides,0,32),E=W(t.points,3,24),D=W(t.innerR,2,160),O=W(t.head,8,80),k=W(t.cols,1,24),A=W(t.rows,1,24);l===void 0?a.defaults.w!==void 0&&(o.w=a.defaults.w):o.w=l,u===void 0?a.defaults.h!==void 0&&(o.h=a.defaults.h):o.h=u,d===void 0?a.defaults.r!==void 0&&(o.r=a.defaults.r):o.r=d,f!==void 0&&(o.rx=f),p!==void 0&&p!==0&&(o.rotate=p),m!==void 0&&m!==1&&(o.scale=m),h!==void 0&&(o.strokeWidth=h),g!==void 0&&(o.opacity=g),_!==void 0&&(o.fillOpacity=_),v!==void 0&&(o.strokeOpacity=v),y!==void 0&&(o.fontSize=y),b!==void 0&&(o.header=b),x!==void 0&&(o.ringTilt=x),S!==void 0&&(o.shells=Math.round(S)),C!==void 0&&(o.nucleusR=C),w!==void 0&&(o.ticks=Math.round(w)),T!==void 0&&(o.sides=Math.round(T)),E!==void 0&&(o.points=Math.round(E)),D!==void 0&&(o.innerR=D),O!==void 0&&(o.head=O),k!==void 0&&(o.cols=Math.round(k)),A!==void 0&&(o.rows=Math.round(A));let j=U(t.fill)??a.defaults.fill,M=U(t.stroke)??a.defaults.stroke,N=U(t.labelFill)??a.defaults.labelFill,P=U(t.headerFill),F=U(t.ringStroke),I=U(t.nucleusFill)??a.defaults.nucleusFill,ee=U(t.nucleusStroke),L=U(t.pipFill),R=U(t.backFill)??a.defaults.backFill,z=U(t.backStroke)??a.defaults.backStroke,B=U(t.rimFill),V=U(t.rimStroke),H=U(t.accent);if(j&&(o.fill=j),M&&(o.stroke=M),N&&(o.labelFill=N),P&&(o.headerFill=P),F&&(o.ringStroke=F),I&&(o.nucleusFill=I),ee&&(o.nucleusStroke=ee),L&&(o.pipFill=L),R&&(o.backFill=R),z&&(o.backStroke=z),B&&(o.rimFill=B),V&&(o.rimStroke=V),H&&(o.accent=H),typeof t.label==`string`&&t.label.trim()&&(o.label=t.label.trim().slice(0,32)),typeof t.rank==`string`&&t.rank.trim()&&(o.rank=t.rank.trim().toUpperCase().slice(0,3)),typeof t.suit==`string`&&t.suit.trim()){let e=t.suit.trim();o.suit={h:`♥`,heart:`♥`,hearts:`♥`,"♥":`♥`,d:`♦`,diamond:`♦`,diamonds:`♦`,"♦":`♦`,s:`♠`,spade:`♠`,spades:`♠`,"♠":`♠`,c:`♣`,club:`♣`,clubs:`♣`,"♣":`♣`}[e.toLowerCase()]??e.slice(0,2)}typeof t.value==`string`&&t.value.trim()&&(o.value=t.value.trim().slice(0,10)),typeof t.currency==`string`&&t.currency.trim()&&(o.currency=t.currency.trim().slice(0,3)),typeof t.mode==`string`&&(t.mode===`orbital`||t.mode===`bohr`)&&(o.mode=t.mode),typeof t.tail==`string`&&[`bl`,`br`,`bc`].includes(t.tail)&&(o.tail=t.tail),typeof t.ring==`boolean`&&(o.ring=t.ring),typeof t.rim==`boolean`&&(o.rim=t.rim),typeof t.bolts==`boolean`&&(o.bolts=t.bolts),typeof t.faceDown==`boolean`&&(o.faceDown=t.faceDown),typeof t.target==`string`&&/^#[a-zA-Z0-9_:-]+$/.test(t.target.trim())&&(o.target=t.target.trim()),n.push(o)}return n}function G(e,t,n){let r=[];e.id&&r.push(`id="${V(e.id)}"`),e.className&&r.push(`class="${V(e.className)}"`),r.push(`data-primitive="${V(e.kind)}"`);let i=[];(e.x!==void 0||e.y!==void 0)&&i.push(`translate(${e.x??0}, ${e.y??0})`),e.rotate!==void 0&&e.rotate!==0&&i.push(`rotate(${e.rotate})`),e.scale!==void 0&&e.scale!==1&&i.push(`scale(${e.scale})`),i.length>0&&r.push(`transform="${i.join(` `)}"`);let a=(e,t)=>{t!=null&&t!==``&&r.push(`${e}="${V(t)}"`)};if(a(`data-w`,e.w),a(`data-h`,e.h),a(`data-r`,e.r),a(`data-rx`,e.rx),a(`data-fill`,e.fill),a(`data-fill-opacity`,e.fillOpacity),a(`data-stroke`,e.stroke),a(`data-stroke-opacity`,e.strokeOpacity),a(`data-stroke-width`,e.strokeWidth),a(`data-dash`,e.dash),a(`opacity`,e.opacity),a(`data-label`,e.label),a(`data-label-fill`,e.labelFill),a(`data-font-size`,e.fontSize),a(`data-header`,e.header),a(`data-header-fill`,e.headerFill),a(`data-ring`,e.ring),a(`data-ring-tilt`,e.ringTilt),a(`data-ring-stroke`,e.ringStroke),a(`data-rim`,e.rim),a(`data-shells`,e.shells),a(`data-mode`,e.mode),a(`data-nucleus-r`,e.nucleusR),a(`data-nucleus-fill`,e.nucleusFill),a(`data-nucleus-stroke`,e.nucleusStroke),a(`data-ticks`,e.ticks),a(`data-sides`,e.sides),a(`data-points`,e.points),a(`data-inner-r`,e.innerR),a(`data-angle-offset`,e.angleOffset),a(`data-head`,e.head),a(`data-tail`,e.tail),a(`data-cols`,e.cols),a(`data-rows`,e.rows),a(`data-bolts`,e.bolts),a(`data-rank`,e.rank),a(`data-suit`,e.suit),a(`data-pip-fill`,e.pipFill),a(`data-back-fill`,e.backFill),a(`data-back-stroke`,e.backStroke),a(`data-face-down`,e.faceDown),a(`data-value`,e.value),a(`data-currency`,e.currency),a(`data-rim-fill`,e.rimFill),a(`data-rim-stroke`,e.rimStroke),a(`data-accent`,e.accent),a(`role`,e.role),a(`tabindex`,e.tabindex),e.cursor&&r.push(`style="cursor:${V(e.cursor.replace(/[;<>"]/g,``))}"`),t)for(let[e,n]of Object.entries(t))n!==void 0&&n!==``&&r.push(`${e}="${V(n)}"`);return n&&n.trim()?`<g ${r.join(` `)}>${n}</g>`:`<g ${r.join(` `)}/>`}function K(e){let t=ie(e,16);if(t.length===0)return{svgLayer:``,astBlock:``,count:0};let n=t.map(e=>`    ${G({...e,target:void 0},{"pointer-events":`none`})}`),r=t.map(e=>`    ${function(e){let t=[`(:use-shape "${H(e.kind)}"`],n=(e,n)=>{typeof n==`string`&&n!==``&&t.push(`:${e} "${H(n)}"`)},r=(e,n)=>{typeof n==`number`&&Number.isFinite(n)&&t.push(`:${e} ${n}`)},i=(e,n)=>{typeof n==`boolean`&&t.push(`:${e} ${n?`true`:`false`}`)};return n(`id`,e.id),n(`target`,e.target),r(`x`,e.x),r(`y`,e.y),r(`w`,e.w),r(`h`,e.h),r(`r`,e.r),r(`rx`,e.rx),r(`rotate`,e.rotate),r(`scale`,e.scale),n(`fill`,e.fill),r(`fill-opacity`,e.fillOpacity),n(`stroke`,e.stroke),r(`stroke-opacity`,e.strokeOpacity),r(`stroke-width`,e.strokeWidth),n(`dash`,e.dash),r(`opacity`,e.opacity),n(`label`,e.label),n(`label-fill`,e.labelFill),r(`font-size`,e.fontSize),r(`header`,e.header),n(`header-fill`,e.headerFill),i(`ring`,e.ring),r(`ring-tilt`,e.ringTilt),n(`ring-stroke`,e.ringStroke),i(`rim`,e.rim),r(`shells`,e.shells),n(`mode`,e.mode),r(`nucleus-r`,e.nucleusR),n(`nucleus-fill`,e.nucleusFill),n(`nucleus-stroke`,e.nucleusStroke),r(`ticks`,e.ticks),r(`sides`,e.sides),r(`points`,e.points),r(`inner-r`,e.innerR),r(`angle-offset`,e.angleOffset),r(`head`,e.head),n(`tail`,e.tail),r(`cols`,e.cols),r(`rows`,e.rows),i(`bolts`,e.bolts),n(`rank`,e.rank),n(`suit`,e.suit),n(`pip-fill`,e.pipFill),n(`back-fill`,e.backFill),n(`back-stroke`,e.backStroke),i(`face-down`,e.faceDown),n(`value`,e.value),n(`currency`,e.currency),n(`rim-fill`,e.rimFill),n(`rim-stroke`,e.rimStroke),n(`accent`,e.accent),`${t.join(` `)})`}({...e,target:e.target||`#stage-primitives-layer`})}`);return{svgLayer:`  <!-- Shared Empty Vector Primitives Layer (${t.length} stamped shape${t.length===1?``:`s`}) -->
  <g id="stage-primitives-layer">
${n.join(`
`)}
  </g>`,astBlock:`
  (:shapes (
${r.join(`
`)}
  ))
`,count:t.length}}var ae=`2.7.0`,oe=[{id:`classroom`,label:`Classroom Chime`,desc:`Clear warm triangle chime for schools & training`,clickPatch:`patch:wave=triangle;f0=523.25;f1=659.25;dur=0.22;a=0.01;d=0.06;s=0.45;r=0.12;h2=2;vol=0.18`,successPatch:`melody:wave=triangle;bpm=210;vol=0.20;notes=523.25:0.35,659.25:0.35,783.99:0.75`,previewFreqs:[523.25,659.25,783.99],previewWave:`triangle`},{id:`bell`,label:`Warm Bell`,desc:`Resonant harmonic bell ideal for RE, humanities & reflection`,clickPatch:`patch:wave=sine;f0=587.33;f1=587.33;dur=0.38;a=0.008;d=0.12;s=0.35;r=0.24;h2=2.76;vol=0.17`,successPatch:`melody:wave=sine;bpm=195;vol=0.19;h2=2.76;notes=587.33:0.45,739.99:0.45,880:0.85`,previewFreqs:[587.33,739.99,880],previewWave:`sine`},{id:`arcade`,label:`Arcade Synth`,desc:`Crisp upbeat pulse for quizzes, STEM labs & games`,clickPatch:`patch:wave=square;f0=440;f1=880;dur=0.14;a=0.005;d=0.04;s=0.35;r=0.08;vol=0.12`,successPatch:`melody:wave=square;bpm=260;vol=0.13;notes=523.25:0.25,659.25:0.25,783.99:0.25,1046.5:0.65`,previewFreqs:[523.25,659.25,783.99,1046.5],previewWave:`square`},{id:`calm`,label:`Soft Acoustic`,desc:`Gentle low-volume sine cue for SEN & quiet rooms`,clickPatch:`patch:wave=sine;f0=392;f1=493.88;dur=0.24;a=0.02;d=0.08;s=0.35;r=0.16;vol=0.11`,successPatch:`melody:wave=sine;bpm=165;vol=0.12;notes=392:0.4,493.88:0.4,587.33:0.8`,previewFreqs:[392,493.88,587.33],previewWave:`sine`},{id:`silent`,label:`Silent (Visual Only)`,desc:`No synthesized chimes on clicks`,clickPatch:``,successPatch:``,previewFreqs:[],previewWave:`sine`}];function q(e){return String(e??``).replace(/\\/g,`\\\\`).replace(/"/g,`\\"`).replace(/\r?\n/g,` `).trim()}function se(e){return e.replace(/[A-Z]/g,e=>`-`+e.toLowerCase())}function ce(e,t){return String(e||``).replace(/^#/,``).trim().replace(/[^a-zA-Z0-9_-]/g,`-`).replace(/-+/g,`-`).replace(/^-|-$/g,``)||t}function le(e){return oe.find(t=>t.id===e)||oe[0]}function ue(e){let t=le(e);if(!t.previewFreqs.length||typeof window>`u`)return;let n=window.AudioContext||window.webkitAudioContext;if(n)try{let e=new n,r=e.currentTime;t.previewFreqs.forEach((n,i)=>{let a=e.createOscillator(),o=e.createGain();a.type=t.previewWave,a.frequency.setValueAtTime(n,r+i*.12),o.gain.setValueAtTime(1e-4,r+i*.12),o.gain.exponentialRampToValueAtTime(.14,r+i*.12+.015),o.gain.exponentialRampToValueAtTime(1e-4,r+i*.12+.24),a.connect(o),o.connect(e.destination),a.start(r+i*.12),a.stop(r+i*.12+.26)}),window.setTimeout(()=>{e.close().catch(()=>{})},900)}catch{}}var de=new Set([`ease`]),et=new Set([`loop`,`yoyo`,`pingPong`,`faceDir`,`faceTangent`,`faceTarget`]),tt=new Set([`id`,`kind`,`motion`,`type`,`target`]);function nt(e,t){let n=String(e.target||``).trim();if(!n)return``;let r=n.startsWith(`#`)?n:`#${n}`,i=le(t),a=e.tone||i.clickPatch||`patch:wave=triangle;f0=523.25;f1=659.25;dur=0.2;vol=0.18`;if(e.action===`load-cartridge`){let t=ce(e.cartridgeId||``,``);return t?i.clickPatch?`(:clickable :target "${q(r)}" (:seq (:tone "${q(a)}") (:action "load-cartridge" :id "${q(t)}")))`:`(:clickable :target "${q(r)}" (:action "load-cartridge" :id "${q(t)}"))`:``}if(e.action===`tone`)return`(:clickable :target "${q(r)}" (:tone "${q(a)}"))`;let o=q(e.text||`Element selected.`);return e.action===`speak-tone`&&a?`(:clickable :target "${q(r)}" (:seq (:tone "${q(a)}") (:speak "${o}")))`:`(:clickable :target "${q(r)}" (:speak "${o}"))`}function rt(e,t){let n=0,r=!1,i=!1,a=!1,o=-1,s=-1,c=-1,l=`(:${t}`;for(let t=0;t<e.length;t++){let u=e[t];a?u===`
`&&(a=!1):r?i?i=!1:u===`\\`?i=!0:u===`"`&&(r=!1):u===`;`?a=!0:u===`"`?r=!0:u===`(`?++n===2&&o<0&&e.startsWith(l,t)&&(!e[t+l.length]||/[\s(]/.test(e[t+l.length]))&&(o=t):u===`)`&&(n===2&&o>=0&&s<0?s=t+1:n===1&&c<0&&(c=t),n=Math.max(0,n-1))}return{start:o,end:s,sceneClose:c}}function it(e,t){if(!t.trim())return e;let{sceneClose:n}=rt(e,`__none__`);return n<0?`${e.trimEnd()}
${t}
`:`${e.slice(0,n).replace(/\s*$/,``)}

${t}
${e.slice(n)}`}function at(e){let t=[];if(e.kind===`slide-deck`){let n=e.slides.slice(0,3);n.forEach((r,i)=>{let a=r.bullets[0]||r.callout||r.subtitle||r.heading,o=e.slides.filter((e,t)=>t!==i).map(e=>e.bullets[0]||e.heading);t.push({title:`Slide ${i+1} Check`,topic:r.heading.slice(0,28)||`Slide ${i+1}`,t:Number(((i+1)/(n.length+1)).toFixed(2)),rewindTo:Number((i/Math.max(1,e.slides.length)).toFixed(2)),prompt:`Which statement best matches "${r.heading}"?`,options:[a.slice(0,72),(o[0]||`Skip this step and move straight to the end`).slice(0,72),(o[1]||`None of the key points apply here`).slice(0,72)],answer:0,explanation:r.callout||r.notes||`${r.heading}: ${a}`})})}else if(e.kind===`hotspot-diagram`){let n=e.pins.slice(0,3);n.forEach((r,i)=>{let a=e.pins.filter((e,t)=>t!==i).map(e=>e.label);t.push({title:`Pin ${i+1} Recall`,topic:r.label.slice(0,28),t:Number(((i+1)/(n.length+1)).toFixed(2)),rewindTo:.05,prompt:`Which diagram part matches: "${r.detail.slice(0,78)}"?`,options:[r.label,a[0]||`Outer Frame`,a[1]||`Background Guide`],answer:0,explanation:`${r.label}: ${r.detail}`})})}else if(e.kind===`scenario-quiz`)e.questions.slice(0,3).forEach((n,r)=>{let i=n.options.slice(0,3);for(;i.length<3;)i.push({label:`Wait for instructions`,correct:!1,feedback:`Review the policy.`});let a=Math.max(0,i.findIndex(e=>e.correct));t.push({title:`Decision Check ${r+1}`,topic:`Scenario ${r+1}`,t:Number(((r+1)/(Math.min(3,e.questions.length)+1)).toFixed(2)),rewindTo:.05,prompt:n.situation.slice(0,96),options:[i[0].label,i[1].label,i[2].label],answer:a,explanation:i[a]?.feedback||`Review the recommended safe response.`})});else if(e.kind===`storybook`){let n=e.pages.slice(0,2);n.forEach((r,i)=>{t.push({title:`Reading Check ${i+1}`,topic:r.heading||`Page ${i+1}`,t:Number(((i+1)/(n.length+1)).toFixed(2)),rewindTo:Number((i/Math.max(1,e.pages.length)).toFixed(2)),prompt:`What happens in "${r.heading||`Page ${i+1}`}"?`,options:[r.text.slice(0,74),`The characters fall asleep before starting`,`Nothing happens on this page`],answer:0,explanation:`Re-read the page aloud: "${r.text}"`})})}else if(e.kind===`interactive-map`){let n=e.regions.filter(e=>!e.excluded).slice(0,3);n.forEach((r,i)=>{let a=n.filter((e,t)=>t!==i);t.push({title:`Atlas Check ${i+1}`,topic:r.name.slice(0,28),t:Number(((i+1)/(n.length+1)).toFixed(2)),rewindTo:.05,prompt:r.capital?`What is the ${e.capitalLabel||`Capital`} of ${r.name}?`:`Which region matches: "${(r.fact||r.group||r.name).slice(0,72)}"?`,options:r.capital?[r.capital,a[0]?.capital||`Unknown`,a[1]?.capital||`None listed`]:[r.name,a[0]?.name||`Other Region`,a[1]?.name||`Unmarked Area`],answer:0,explanation:r.fact||`${r.name}${r.capital?` — ${r.capital}`:``}.`})})}else if(e.kind===`crossword`){let n=e.words.slice(0,3);n.forEach((r,i)=>{let a=e.words.filter((e,t)=>t!==i).map(e=>e.word);t.push({title:`Vocab Check ${i+1}`,topic:r.word.toUpperCase(),t:Number(((i+1)/(n.length+1)).toFixed(2)),rewindTo:.05,prompt:`Which term fits the clue: "${r.clue}"?`,options:[r.word.toUpperCase(),(a[0]||`SYNONYM`).toUpperCase(),(a[1]||`EXAMPLE`).toUpperCase()],answer:0,explanation:`${r.word.toUpperCase()} — ${r.clue}`})})}else if(e.kind===`basic-lab`){let n=e.dialect===`classic-basic`?`Classic BASIC`:`BBC BASIC II`,r=(e.basicSource||``).split(/\r?\n/).map(e=>e.trim()).filter(Boolean).length;t.push({title:`Computing Check 1`,topic:n,t:.45,rewindTo:.05,prompt:`Which BASIC dialect is configured for "${e.title}"?`,options:[n,e.dialect===`classic-basic`?`BBC BASIC II`:`Classic BASIC`,`Assembly Machine Code Only`],answer:0,explanation:`This cartridge runs on Lumina's clean-room ${n} runtime (${r} program lines).`})}else{let n=e.items.slice(0,3);n.forEach((r,i)=>{let a=e.zones.find(e=>e.accept===r.group),o=e.zones.filter(e=>e.accept!==r.group).map(e=>e.label);t.push({title:`Match Check ${i+1}`,topic:r.label.slice(0,28),t:Number(((i+1)/(n.length+1)).toFixed(2)),rewindTo:.05,prompt:`Where does "${r.label}" belong?`,options:[a?.label||r.group,o[0]||`Unrelated Category`,o[1]||`Outside the Sequence`],answer:0,explanation:r.hint||`"${r.label}" belongs to ${a?.label||r.group}.`})})}return t}var J=[`#38bdf8`,`#10b981`,`#a78bfa`,`#fb923c`,`#f472b6`,`#facc15`,`#22d3ee`,`#4ade80`];function Y(e,t){let n=String(e||``).toLowerCase().replace(/[^a-z0-9]+/g,`-`).replace(/^-+|-+$/g,``).slice(0,38);return n?/^(?:cw|xword|sort|order|book|reader|it|deck|hot|drill)-/.test(n)?n:`${t}-${n}`:`${t}-${Date.now().toString(36)}`}function X(e){return String(e||``).replace(/&/g,`&amp;`).replace(/</g,`&lt;`).replace(/>/g,`&gt;`).replace(/"/g,`&quot;`).replace(/'/g,`&#39;`)}function Z(e){return String(e||``).replace(/\\/g,`\\\\`).replace(/"/g,`\\"`).replace(/\r?\n/g,` `).trim()}function Q(e){return String(e||``).replace(/\\/g,`\\\\`).replace(/'/g,``).replace(/\r?\n/g,` `).trim()}function $(e,t,n,r,i,a,o,s,c,l=`#ffffff`,u=11.5,d=1.2,f){return G({kind:`button`,id:e,x:t,y:n,w:r,h:i,rx:a,fill:o,stroke:s,strokeWidth:d,label:f?void 0:c,labelFill:f?void 0:l,fontSize:f?void 0:u,role:`button`,tabindex:0,cursor:`pointer`},void 0,f)}function ot(e,t){let n=typeof t?.maxWords==`number`&&t.maxWords>0?Math.max(2,Math.trunc(t.maxWords)):500,r=new Set,i=[];for(let t of e||[]){let e=String(t?.word||``).toUpperCase().replace(/[^A-Z]/g,``),n=String(t?.clue||``).trim();e.length<2||e.length>48||!n||r.has(e)||(r.add(e),i.push({word:e,clue:n}))}i.length===0&&i.push({word:`ATOM`,clue:`Basic building block of matter`},{word:`MASS`,clue:`Amount of matter in an object`},{word:`STAR`,clue:`Luminous ball of glowing gas in space`},{word:`WAVE`,clue:`Transfers energy without transferring matter`});let a=typeof t?.maxGridSpan==`number`&&t.maxGridSpan>0?Math.trunc(t.maxGridSpan):1/0,o=u(i.slice(0,n),a),s=o.rows,c=o.cols,l=o.placed,d=(e,t)=>`${e},${t}`,f=new Map;for(let e of l){let t=d(e.row,e.col);f.has(t)||f.set(t,{r:e.row,c:e.col})}let p=Array.from(f.entries()).sort((e,t)=>e[1].r===t[1].r?e[1].c-t[1].c:e[1].r-t[1].r),m=new Map;return p.forEach(([e],t)=>m.set(e,t+1)),{cols:c,rows:s,clues:l.map(e=>({num:m.get(d(e.row,e.col))||1,dir:e.dir,row:e.row,col:e.col,answer:e.word,hint:e.clue})).sort((e,t)=>e.dir===t.dir?e.num-t.num:e.dir===`across`?-1:1)}}function st(e){let t=[],n=new Set,r=String(e||``).split(/\r?\n/);for(let e of r){let r=e.replace(/^[-*•\d.)\s]+/,``).trim();if(!r)continue;let i=r.match(/^([A-Za-z][A-Za-z\s-]{1,52}?)\s*(?::|—|–|->|=>|-|,|\|)\s*(.+)$/);if(!i)continue;let a=i[1].toUpperCase().replace(/[^A-Z]/g,``),o=i[2].trim();a.length<2||a.length>48||!o||n.has(a)||(n.add(a),t.push({word:a,clue:o}))}return t}function ct(e){let t=[],n=String(e||``).split(/\r?\n/);for(let e of n){let n=e.trim();if(!n||n.startsWith(`#`))continue;let r=n.split(`|`).map(e=>e.trim()).filter(Boolean);if(r.length<3)continue;let i=r[0],a=r[1],o=r.slice(2,4),s=[{label:a,correct:!0,feedback:`Correct — ${a}.`},...o.map(e=>({label:e,correct:!1,feedback:`Not quite — review: ${a}.`}))],c=(t.length+i.length)%s.length,l=s.map((e,t)=>s[(t+c)%s.length]);t.push({situation:i,options:l})}return t.slice(0,12)}function lt(e){let t=new Map,n=String(e||``).split(/\r?\n/);for(let e of n){let n=e.trim();if(!n||n.startsWith(`#`))continue;let r=n.match(/^(.+?)\s*(?:->|=>|\|)\s*(.+)$/);if(r){let e=r[1].trim(),n=r[2].trim();e&&n&&(t.has(n)||t.set(n,[]),t.get(n).push(e));continue}let i=n.match(/^([^:]{2,36}):\s*(.+)$/);if(i){let e=i[1].trim(),n=i[2].split(/[,;]+/).map(e=>e.trim()).filter(Boolean);e&&n.length>0&&(t.has(e)||t.set(e,[]),t.get(e).push(...n))}}let r=[],i=[],a=0;for(let[e,n]of t.entries()){if(r.length>=4)break;let t=`grp-${a+1}`,o=J[a%J.length];r.push({id:t,label:e,accept:t,color:o});for(let e of n){if(i.length>=12)break;i.push({label:e,group:t,color:o})}a++}return{zones:r,items:i}}function ut(e){let t=e.id?Y(e.id,`cw`):Y(e.title,`cw`),n=`${t}-grid`,r=(e.title||`Interactive Crossword`).trim().slice(0,72),i=(e.stage||`KS3 CURRICULUM`).trim().toUpperCase().slice(0,32),a=ot(e.words),o=Math.floor((324-(a.cols-1)*2)/Math.max(1,a.cols)),s=Math.floor((274-(a.rows-1)*2)/Math.max(1,a.rows)),c=Math.min(34,o,s),l=c<22,u=l?26:Math.max(22,c),d=Math.max(3,Math.min(5,Math.floor(u*.16))),f=a.cols*u+(a.cols-1)*2,p=a.rows*u+(a.rows-1)*2,m=l?26:Math.round(16+(340-f)*.5),h=l?68:Math.round(58+(290-p)*.5),g=a.clues.map(e=>`    (:clue :num ${e.num} :dir "${e.dir}" :row ${e.row} :col ${e.col} :answer "${e.answer}" :hint "${Z(e.hint)}")`).join(`
`),_=K(e.shapes);return{id:t,title:r,stage:i,kind:`crossword`,astText:`;; ${Z(r)} — Generated Zero-JS Declarative Crossword Cartridge
(:scene :id "${Z(t)}"
  :title "${Z(r)}"
  :stage "${Z(i)}"
  :type "App"
  :duration 12

  (:use-skill "crossword-puzzle" :cw "${Z(n)}" :prefix "cw")
${_.astBlock}
  (:crossword :id "${Z(n)}"
    :target "#cw-grid-root"
    :clues-target "#cw-clues-root"
    :prefix "cw"
    :cols ${a.cols}
    :rows ${a.rows}
    :cell-size ${u}
    :x ${m}
    :y ${h}
    :view-x 16
    :view-y 58
    :view-w 340
    :view-h 290
    :gap 2
    :rx ${d}
${g})

  (:bindings
    (:target "#cw-progress-text" :text "(concat cwSolvedWords ' / ' cwTotalWords ' Words (' cwPercent '%)')")
    (:target "#cw-progress-bar"  :attr "width" :expr "(* (/ (max 0 cwSolvedCells) (max 1 cwTotalCells)) 220)")
    (:target "#cw-active-badge"  :text "(concat cwActiveNum ' ' cwActiveDir ' • ' cwActiveLen ' letters')")
    (:target "#cw-active-hint"   :text "(str cwActiveHint)")
    (:target "#cw-status-text"   :text "(str cwStatus)"))
)
`,svgText:`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 480" width="800" height="480" role="img" aria-label="${X(r)}">
  <defs>
    <linearGradient id="bg-cw-gen" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#07111f"/>
      <stop offset="100%" stop-color="#0f172a"/>
    </linearGradient>
  </defs>
  <rect x="0" y="0" width="800" height="480" fill="url(#bg-cw-gen)"/>
  <rect x="0" y="0" width="800" height="48" fill="#0b1526" stroke="#1e293b" stroke-width="1"/>
  <text x="16" y="21" font-family="system-ui,-apple-system,sans-serif" font-size="14" font-weight="900" fill="#f8fafc" letter-spacing="0.5">${X(r.toUpperCase())}</text>
  <text x="16" y="38" font-family="system-ui,-apple-system,sans-serif" font-size="10" font-weight="700" fill="#94a3b8">${X(i)} • Type A–Z, use Arrows/Space/Tab, or tap the touch keyboard</text>

  <text id="cw-progress-text" x="784" y="19" text-anchor="end" font-family="system-ui,-apple-system,sans-serif" font-size="11.5" font-weight="800" fill="#34d399">0 / ${a.clues.length} Words (0%)</text>
  <rect x="564" y="27" width="220" height="9" rx="4.5" fill="#1e293b" stroke="#334155" stroke-width="1"/>
  <rect id="cw-progress-bar" x="564" y="27" width="0" height="9" rx="4.5" fill="#10b981"/>

  <!-- Left Grid Panel -->
  <rect x="14" y="56" width="344" height="296" rx="10" fill="#0b1526" stroke="#1e293b" stroke-width="1.2"/>
${_.svgLayer}
  <g id="cw-grid-root"/>

  <!-- On-Screen QWERTY Keyboard -->
  <g id="cw-keyboard">
${function(){let e=[{keys:`QWERTYUIOP`.split(``),x0:16,y:358},{keys:`ASDFGHJKL`.split(``),x0:32,y:387},{keys:`ZXCVBNM`.split(``),x0:48,y:416}],t=[];for(let n of e)n.keys.forEach((e,r)=>{let i=n.x0+r*34;t.push(`    <g class="cw-key" data-key="${e}" role="button" tabindex="0" style="cursor:pointer"><rect x="${i}" y="${n.y}" width="31" height="25" rx="5" fill="#1e293b" stroke="#475569" stroke-width="1.2"/><text x="${i+15.5}" y="${n.y+17}" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="12" font-weight="800" fill="#f8fafc" pointer-events="none">${e}</text></g>`)});return t.push(`    <g id="cw-btn-back" role="button" tabindex="0" style="cursor:pointer"><rect x="286" y="416" width="67" height="25" rx="5" fill="#7f1d1d" stroke="#f87171" stroke-width="1.2"/><text x="319.5" y="433" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="11" font-weight="800" fill="#fecaca" pointer-events="none">⌫ DEL</text></g>`),t.join(`
`)}()}
  </g>

  <!-- Right Panel: Active Clue Card + Interactive Clue List -->
  <rect x="372" y="56" width="414" height="62" rx="9" fill="#0c2440" stroke="#38bdf8" stroke-width="1.4"/>
  <text id="cw-active-badge" x="384" y="75" font-family="system-ui,-apple-system,sans-serif" font-size="11" font-weight="900" fill="#38bdf8" letter-spacing="0.5">1 ACROSS</text>
  <text id="cw-active-hint" x="384" y="96" font-family="system-ui,-apple-system,sans-serif" font-size="11.5" font-weight="700" fill="#f8fafc">Select any clue or square to begin.</text>
  ${$(`cw-btn-speak`,650,62,60,22,5,`#1d4ed8`,`#60a5fa`,`🔊 Read`,`#ffffff`,10,1)}
  ${$(`cw-btn-dir`,716,62,60,22,5,`#334155`,`#64748b`,`⇄ Dir`,`#f8fafc`,10,1)}

  <!-- Auto-Rendered Interactive Clues List -->
  <rect x="372" y="126" width="414" height="312" rx="9" fill="#0b1526" stroke="#1e293b" stroke-width="1.2"/>
  <g id="cw-clues-root" transform="translate(381 134)"/>

  <!-- Footer Status & Action Toolbar -->
  <rect x="0" y="446" width="800" height="34" fill="#0b1526" stroke="#1e293b" stroke-width="1"/>
  <text id="cw-status-text" x="16" y="467" font-family="system-ui,-apple-system,sans-serif" font-size="11" font-weight="700" fill="#e2e8f0">Tap any white square or clue, then type letters!</text>

  ${$(`cw-btn-check`,478,451,70,24,5,`#059669`,`#34d399`,`✓ Check`,`#ffffff`,10.5,1.1)}
  ${$(`cw-btn-hint`,554,451,70,24,5,`#6d28d9`,`#a78bfa`,`💡 Hint`,`#ffffff`,10.5,1.1)}
  ${$(`cw-btn-reveal`,630,451,72,24,5,`#b45309`,`#fbbf24`,`📖 Reveal`,`#ffffff`,10.5,1.1)}
  ${$(`cw-btn-reset`,708,451,72,24,5,`#334155`,`#64748b`,`↺ Reset`,`#f8fafc`,10.5,1.1)}
</svg>
`,stats:`${a.clues.length} words • ${a.cols}×${a.rows} grid • ${l?`Auto-Focus Camera (${u}px cells)`:`Full View (${u}px cells)`}${_.count>0?` • ${_.count} shared shape${_.count===1?``:`s`}`:``}`}}function dt(e){let t=e.kind===`drag-bucket`,n=e.id?Y(e.id,t?`sort`:`order`):Y(e.title,t?`sort`:`order`),r=`${n}-board`,o=(e.title||(t?`Category Sorting Lab`:`Sequencing Drag-and-Drop Lab`)).trim().slice(0,72),s=(e.stage||`KS3 CURRICULUM`).trim().toUpperCase().slice(0,32),c=(e.subtitle||(t?`Drag each card into the right category bucket — or tap a card, then tap a bucket`:`Drag each step into the right numbered slot — or tap a card, then tap a slot`)).trim(),l=e.customSvg&&/<svg[\s>]/i.test(e.customSvg)?O(e.customSvg,{x:18,y:58,width:764,height:240,pad:10,clipId:`mb-custom-svg-clip`,rx:10}):null,u=!!(l&&l.hasContent),d=(e.zones||[]).slice(0,u?6:t?3:6),f=(e.items||[]).slice(0,t?9:6),p=f.map((e,t)=>({it:e,idx:t}));if(p.length>2){let e=Math.ceil(p.length/2),t=[];for(let n=0;n<e;n++)n+e<p.length&&t.push(p[n+e]),t.push(p[n]);p.splice(0,p.length,...t)}let m=[],h=[],g=166,_=28;if(u&&l){let e=Math.max(1,Math.min(6,d.length)),n=i(e,{minX:112,minY:100,maxX:688,maxY:256});g=148,_=26,h.push(`  <rect x="18" y="58" width="764" height="240" rx="10" fill="#0b1526" stroke="#1e293b" stroke-width="1.3"/>`,l.framedGroupSvg);let r=d.slice(0,e),o=a(r.map((e,r)=>{let i=n[r],a=Math.max(110,Math.min(240,Math.round(e.w||(t?168:156)))),o=Math.max(36,Math.min(110,Math.round(e.h||(t?66:40))));return{anchorX:typeof e.x==`number`&&Number.isFinite(e.x)?e.x:i.x,anchorY:typeof e.y==`number`&&Number.isFinite(e.y)?e.y:i.y,w:a,h:o}}),{minX:24,minY:64,maxX:776,maxY:292},6);r.forEach((e,n)=>{let r=o[n],i=Math.round(r.x),a=Math.round(r.y),s=Math.round(r.w),c=Math.round(r.h),l=e.color||J[n%J.length];m.push(`    (:zone :id "${Z(e.id)}" :label "${Z(e.label)}" :accept "${Z(e.accept)}" :x ${i} :y ${a} :w ${s} :h ${c} :capacity ${t?4:1} :color "${l}" :hint "${Z(e.hint||`Target: ${e.label}`)}")`),h.push(`  <rect x="${i}" y="${a}" width="${s}" height="${c}" rx="7" fill="#07111f" fill-opacity="0.72" stroke="${l}" stroke-width="1.4" stroke-dasharray="4 3" pointer-events="none"/>`)})}else if(t){let e=Math.max(2,Math.min(3,d.length)),t=Math.floor((764-(e-1)*16)/e);g=Math.min(200,t-22),_=28,d.slice(0,e).forEach((e,n)=>{let r=18+n*(t+16),i=e.color||J[n%J.length];m.push(`    (:zone :id "${Z(e.id)}" :label "${Z(e.label)}" :accept "${Z(e.accept)}" :x ${r} :y 60 :w ${t} :h 232 :capacity 6 :color "${i}" :hint "${Z(e.hint||`Items belonging to ${e.label}`)}")`),h.push(`  <rect x="${r}" y="60" width="${t}" height="24" rx="6" fill="${i}" fill-opacity="0.16" pointer-events="none"/>`)})}else{let e=Math.max(2,Math.min(6,d.length)),t=e>4,n=Math.ceil(e/(t?2:1)),r=t?364:680,i=n<=3?52:44,a=n<=3?18:12,o=Math.round(64+(226-(n*i+(n-1)*a))*.5);g=t?228:340,_=30,d.slice(0,e).forEach((e,s)=>{let c=t?Math.floor(s/n):0,l=t?s%n:s,u=t?c===0?22:414:60,d=o+l*(i+a),f=e.color||J[s%J.length],p=u+(r-g-8),v=d+Math.round((i-(_+6))*.5);m.push(`    (:zone :id "${Z(e.id)}" :label "${Z(e.label||`Slot ${s+1}`)}" :accept "${Z(e.accept)}" :x ${p} :y ${v} :w ${g+6} :h ${_+6} :capacity 1 :color "${f}" :hint "${Z(e.hint||e.label)}")`),h.push(`  <g pointer-events="none"><rect x="${u}" y="${d}" width="${r}" height="${i}" rx="8" fill="#0b1526" stroke="#1e293b" stroke-width="1.2"/><circle cx="${u+20}" cy="${d+i*.5}" r="12" fill="${f}" fill-opacity="0.22" stroke="${f}" stroke-width="1.5"/><text x="${u+20}" y="${d+i*.5+4}" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="11.5" font-weight="900" fill="${f}">${s+1}</text><text x="${u+40}" y="${d+i*.5+4}" font-family="system-ui,-apple-system,sans-serif" font-size="10.8" font-weight="700" fill="#cbd5e1">${X((e.label||`Step ${s+1}`).slice(0,t?19:46))}</text></g>`)})}let v=p.length<=4?p.length:Math.min(4,Math.ceil(p.length/2)),y=Math.ceil(p.length/Math.max(1,v)),b=Math.min(g,Math.floor((740-(v-1)*12)/Math.max(1,v))),x=y<=2?28:22,S=y<=2?6:3,C=y<=2?364:356,w=[];p.forEach(({it:e,idx:t},n)=>{let r=Math.floor(n/v),i=n%v,a=Math.min(v,p.length-r*v),o=a*b+(a-1)*12,s=Math.round(18+(764-o)*.5)+i*(b+12),c=C+r*(x+S),l=e.id?Y(e.id,`it`):`item-${t+1}`,u=e.color||J[t%J.length];w.push(`    (:item :id "${Z(l)}" :label "${Z(e.label)}" :group "${Z(e.group)}" :x ${s} :y ${c} :w ${b} :h ${x} :color "${u}" :hint "${Z(e.hint||e.label)}")`)});let T=K(e.shapes),E=`;; ${Z(o)} — Generated Zero-JS Drag-and-Drop Cartridge${u?` (BYO-SVG)`:``}
(:scene :id "${Z(n)}"
  :title "${Z(o)}"
  :stage "${Z(s)}"
  :type "App"
  :duration 12

  (:use-skill "drag-match" :board "${Z(r)}" :prefix "mb")
${T.astBlock}
  (:match-board :id "${Z(r)}"
    :zones-target "#mb-zones-root"
    :tray-target "#mb-tray-root"
    :prefix "mb"
    :mode "${t?`bucket`:`order`}"
    :instant-check ${e.instantCheck?`true`:`false`}
    :snap-back true
    :item-w ${b}
    :item-h ${x}
    :rx 7
${m.join(`
`)}
${w.join(`
`)})

  (:bindings
    (:target "#mb-score-text"  :text "(concat mbCorrect ' / ' mbTotal ' Matched (' mbPercent '%)')")
    (:target "#mb-prog-bar"    :attr "width" :expr "(* (/ (max 0 mbCorrect) (max 1 mbTotal)) 222)")
    (:target "#mb-hint-text"   :text "(str mbSelectedHint)")
    (:target "#mb-status-text" :text "(str mbStatus)"))
)
`,D=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 480" width="800" height="480" role="img" aria-label="${X(o)}">
  <defs>
    <linearGradient id="bg-mb-gen" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#07111f"/>
      <stop offset="100%" stop-color="#0f172a"/>
    </linearGradient>${u&&l?`
    ${l.clipDefSvg}`:``}
  </defs>
  <rect x="0" y="0" width="800" height="480" fill="url(#bg-mb-gen)"/>
  <rect x="0" y="0" width="800" height="48" fill="#0b1526" stroke="#1e293b" stroke-width="1"/>
  <text x="18" y="21" font-family="system-ui,-apple-system,sans-serif" font-size="14" font-weight="900" fill="#f8fafc" letter-spacing="0.5">${X(o.toUpperCase())}</text>
  <text x="18" y="38" font-family="system-ui,-apple-system,sans-serif" font-size="10" font-weight="600" fill="#94a3b8">${X(s)} • ${X(c.slice(0,86))}</text>

  <text id="mb-score-text" x="782" y="19" text-anchor="end" font-family="system-ui,-apple-system,sans-serif" font-size="11.5" font-weight="800" fill="#34d399">0 / ${f.length} Matched (0%)</text>
  <rect x="560" y="27" width="222" height="9" rx="4.5" fill="#1e293b" stroke="#334155" stroke-width="1"/>
  <rect id="mb-prog-bar" x="560" y="27" width="0" height="9" rx="4.5" fill="#10b981"/>

  <!-- Zone Backdrop Decorations -->
${h.join(`
`)}
${T.svgLayer}

  <!-- Active Hint / Read-Aloud Strip -->
  <rect x="18" y="304" width="764" height="30" rx="7" fill="#0f172a" stroke="#334155" stroke-width="1.2"/>
  <text id="mb-hint-text" x="30" y="323" font-family="system-ui,-apple-system,sans-serif" font-size="10.8" font-weight="600" fill="#cbd5e1">Drag any label onto its matching target, or tap a label then tap a target.</text>
  ${$(`mb-btn-speak`,698,308,78,22,5,`#1d4ed8`,`#60a5fa`,`🔊 Hint`,`#f8fafc`,10.2,1.1)}

  <!-- Bottom Draggable Card Tray -->
  <rect id="mb-tray-bg" x="18" y="342" width="764" height="90" rx="9" fill="#0b1526" stroke="#334155" stroke-width="1.3" style="cursor:pointer"/>
  <text x="30" y="354" font-family="system-ui,-apple-system,sans-serif" font-size="9" font-weight="800" fill="#64748b" letter-spacing="0.8" pointer-events="none">LABEL TRAY — DRAG CARDS UP TO TARGETS (OR TAP TO PICK &amp; PLACE)</text>

  <g id="mb-zones-root"/>
  <g id="mb-tray-root"/>

  <!-- Footer Toolbar -->
  <rect x="0" y="438" width="800" height="42" fill="#0b1526" stroke="#1e293b" stroke-width="1"/>
  <text id="mb-status-text" x="18" y="463" font-family="system-ui,-apple-system,sans-serif" font-size="11.2" font-weight="700" fill="#e2e8f0">Drag a card onto a target — or tap a card, then tap a target.</text>
  ${$(`mb-btn-check`,462,446,74,26,6,`#059669`,`#34d399`,`✓ Check`,`#ffffff`,11,1.2)}
  ${$(`mb-btn-hint`,544,446,72,26,6,`#6d28d9`,`#a78bfa`,`💡 Hint`,`#ffffff`,11,1.2)}
  ${$(`mb-btn-reveal`,624,446,74,26,6,`#b45309`,`#fbbf24`,`📖 Reveal`,`#ffffff`,11,1.2)}
  ${$(`mb-btn-reset`,706,446,74,26,6,`#334155`,`#64748b`,`↺ Reset`,`#f8fafc`,11,1.2)}
</svg>
`;return{id:n,title:o,stage:s,kind:e.kind,astText:E,svgText:D,stats:`${d.length} target ${u?`diagram zones`:t?`buckets`:`slots`} • ${f.length} draggable cards${u?` • BYO-SVG`:``}${T.count>0?` • ${T.count} shared shape${T.count===1?``:`s`}`:``}`}}function en(e){let t=e.replace(/[^a-zA-Z']/g,``),n=t.toLowerCase(),r=[`igh`,`ear`,`air`,`ure`,`sh`,`ch`,`th`,`ng`,`ai`,`ee`,`oa`,`oo`,`ar`,`or`,`ur`,`ow`,`oi`,`er`,`qu`,`ck`,`ff`,`ll`,`ss`,`zz`],i=[],a=0;for(;a<n.length;){let e=``;for(let t of r)if(n.startsWith(t,a)){e=t;break}e?(i.push(e),a+=e.length):(i.push(n[a]),a+=1)}return{clean:t||e,phonemes:i.length>0?i:[n]}}function tn(e,t,n){let r=String(e||``).trim().split(/\s+/).filter(Boolean);if(r.length===0)return[];let i=[],a=``;for(let e of r){let r=a?`${a} ${e}`:e;if(r.length>t&&a){if(i.push(a),a=e,i.length>=n-1)break}else a=r}if(a&&i.length<n&&i.push(a),i.length===n&&r.join(` `).length>i.join(` `).length+3){let e=i[n-1];i[n-1]=e.length>t-1?`${e.slice(0,t-1)}…`:`${e}…`}return i}function nn(e){let t=e.id?Y(e.id,`drill`):Y(e.title,`drill`),n=(e.title||`Decision & Compliance Drill`).trim().slice(0,72),r=(e.stage||`DECISION DRILL`).trim().toUpperCase().slice(0,32),i=(e.subtitle||`Evaluate each scenario and choose the safest, most compliant action`).trim(),a=(e.questions||[]).slice(0,10);a.length===0&&a.push({situation:`You spot a frayed power cable feeding a workshop drill with exposed copper wires. What should you do first?`,options:[{label:`Isolate power, tag the tool Out of Service, and report it`,correct:!0,feedback:`Correct! Isolating and tagging prevents anyone else from receiving a shock.`},{label:`Wrap electrical tape around it and finish the job quickly`,correct:!1,feedback:`Unsafe: temporary tape repairs on damaged mains cables violate electrical safety rules.`},{label:`Leave it plugged in and mention it at next week’s meeting`,correct:!1,feedback:`Unsafe: leaving a live hazard puts the next colleague at immediate risk.`}]},{situation:`A fire alarm sounds continuously while you are midway through saving a report. What is the required response?`,options:[{label:`Leave immediately via the nearest safe fire exit to the muster point`,correct:!0,feedback:`Correct! Evacuate immediately without collecting belongings and report to your fire warden.`},{label:`Wait two minutes to see if it is only a drill`,correct:!1,feedback:`Incorrect: always treat every continuous alarm as a real emergency.`},{label:`Take the lift down to the lobby to save time`,correct:!1,feedback:`Unsafe: never use lifts during a fire evacuation.`}]});let o=a.length,s=`'${Q(a[o-1].situation)}'`;for(let e=o-2;e>=0;e--)s=`(if (= (round qIndex) ${e}) '${Q(a[e].situation)}' ${s})`;let c=[],l=[],u=[],d=[`A`,`B`,`C`,`D`];a.forEach((e,t)=>{u.push(`    (:t ${(o>1?t/(o-1):0).toFixed(2)} :title "Scenario ${t+1}" :rule "${Z(e.situation.slice(0,90))}")`),c.push(`    (:target "#q-card-${t}" :attr "display" :expr "(if (= (round qIndex) ${t}) 'inline' 'none')")`);let n=tn(e.situation,76,3).map((e,t)=>`<tspan x="44" dy="${t===0?0:20}">${X(e)}</tspan>`).join(``),r=(e.options||[]).slice(0,3).map((e,n)=>{let r=186+n*54,i=e.correct?`choice-btn choice-correct`:`choice-btn choice-wrong`,a=`q-${t}-opt-${n}`;c.push(`    (:target "#${a}-bg" :attr "stroke" :expr "(if (and (= answered 1) (= (round selectedOpt) ${n})) (if (= isCorrect 1) '#10b981' '#f43f5e') '#334155')")`,`    (:target "#${a}-bg" :attr "fill"   :expr "(if (and (= answered 1) (= (round selectedOpt) ${n})) (if (= isCorrect 1) '#064e3b' '#4c0519') '#0b1526')")`);let o=tn(e.label,70,2),s=o.map((e,t)=>`<tspan x="86" dy="${t===0?0:15}">${X(e)}</tspan>`).join(``);return`    <g id="${a}" class="${i}" data-opt="${n}" data-correct="${+!!e.correct}" data-feedback="${X(e.feedback)}" role="button" tabindex="0" style="cursor:pointer"><rect id="${a}-bg" x="44" y="${r}" width="712" height="44" rx="9" fill="#0b1526" stroke="#334155" stroke-width="1.4"/><rect x="54" y="${r+9}" width="24" height="26" rx="6" fill="#1e293b" stroke="#475569" stroke-width="1"/><text x="66" y="${r+27}" text-anchor="middle" font-family="system-ui,sans-serif" font-size="12" font-weight="900" fill="#38bdf8" pointer-events="none">${d[n]}</text><text x="86" y="${o.length>1?r+18:r+27}" font-family="system-ui,sans-serif" font-size="12.5" font-weight="700" fill="#f8fafc" pointer-events="none">${s}</text></g>`});l.push(`  <g id="q-card-${t}" display="${t===0?`inline`:`none`}">
    <rect x="24" y="64" width="752" height="106" rx="12" fill="#0c2440" stroke="#38bdf8" stroke-width="1.4"/>
    <text x="44" y="88" font-family="system-ui,sans-serif" font-size="10.5" font-weight="900" fill="#38bdf8" letter-spacing="0.8">SCENARIO ${t+1} OF ${o}</text>
    <text x="44" y="114" font-family="system-ui,sans-serif" font-size="15.5" font-weight="800" fill="#f8fafc">${n}</text>
${r.join(`
`)}
  </g>`)});let f=K(e.shapes);return{id:t,title:n,stage:r,kind:`scenario-quiz`,astText:`;; ${Z(n)} — Generated Zero-JS Decision & Compliance Scenario Cartridge
(:scene :id "${Z(t)}"
  :title "${Z(n)}"
  :stage "${Z(r)}"
  :type "App"
  :duration ${o*4}

  (:use-skill "scenario-quiz" :questions ${o})
${f.astBlock}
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
`,svgText:`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 480" width="800" height="480" role="img" aria-label="${X(n)}">
  <defs>
    <linearGradient id="bg-quiz-gen" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#07111f"/>
      <stop offset="100%" stop-color="#0f172a"/>
    </linearGradient>
  </defs>
  <rect x="0" y="0" width="800" height="480" fill="url(#bg-quiz-gen)"/>
  <rect x="0" y="0" width="800" height="48" fill="#0b1526" stroke="#1e293b" stroke-width="1"/>
  <text x="18" y="21" font-family="system-ui,-apple-system,sans-serif" font-size="14" font-weight="900" fill="#f8fafc" letter-spacing="0.5">${X(n.toUpperCase())}</text>
  <text x="18" y="38" font-family="system-ui,-apple-system,sans-serif" font-size="10" font-weight="700" fill="#94a3b8">${X(r)} • ${X(i.slice(0,68))}</text>

  <text id="quiz-score-text" x="782" y="19" text-anchor="end" font-family="system-ui,sans-serif" font-size="11.5" font-weight="800" fill="#34d399">Score: 0 / ${o}  •  Scenario 1 of ${o}</text>
  <rect x="582" y="27" width="200" height="8" rx="4" fill="#1e293b" stroke="#334155" stroke-width="1"/>
  <rect id="quiz-prog-bar" x="582" y="27" width="${Math.round(200/o)}" height="8" rx="4" fill="#10b981"/>

${l.join(`
`)}
${f.svgLayer}

  <!-- Live Feedback Banner -->
  <rect id="quiz-fb-box" x="24" y="362" width="752" height="56" rx="10" fill="#0b1526" stroke="#334155" stroke-width="1.5"/>
  <text id="quiz-fb-text" x="42" y="395" font-family="system-ui,sans-serif" font-size="12.5" font-weight="700" fill="#e2e8f0">Select the best response below to check your decision.</text>

  <!-- Uniform Footer Controls -->
  <rect x="0" y="432" width="800" height="48" fill="#0b1526" stroke="#1e293b" stroke-width="1"/>
  ${$(`btn-prev-q`,18,440,96,32,7,`#1e293b`,`#475569`,`◀ Prev`,`#f8fafc`,11.5,1.2)}
  ${$(`btn-read-q`,122,440,124,32,7,`#059669`,`#34d399`,`🔊 Read Prompt`,`#ffffff`,11.5,1.2)}
  ${$(`btn-reset-quiz`,546,440,104,32,7,`#334155`,`#64748b`,`↺ Restart`,`#f8fafc`,11.5,1.2)}
  ${$(`btn-next-q`,658,440,124,32,7,`#0284c7`,`#38bdf8`,`Next Scenario ▶`,`#ffffff`,11.5,1.2)}
</svg>
`,stats:`${o} decision scenarios • locked scoring • instant feedback${f.count>0?` • ${f.count} shared shape${f.count===1?``:`s`}`:``}`}}function rn(e){let t;return t=e.kind===`slide-deck`?function(e){let t=e.id?Y(e.id,`deck`):Y(e.title,`deck`),n=(e.title||`Interactive Briefing Deck`).trim().slice(0,72),r=(e.stage||`PRESENTATION DECK`).trim().toUpperCase().slice(0,32),i=(e.slides||[]).slice(0,10);i.length===0&&i.push({heading:`Executive Overview`,subtitle:`Core objectives and operational standards`,bullets:[`Standardise procedures with a single offline-ready interactive deck`,`Use arrow keys, slide dots, or Read Aloud for consistent delivery`,`Press N or click Notes anytime to reveal presenter guidance`],callout:`Key Metric: < 10 KB offline cartridge with zero cloud dependencies`,notes:`Welcome participants and outline the core objectives for this briefing.`,badge:`OVERVIEW`},{heading:`Standard Operating Steps`,subtitle:`Follow each stage in sequence before signing off`,bullets:[`Verify equipment readiness and clear access routes before starting`,`Log anomalies immediately using the designated escalation channel`,`Confirm completion checks with the shift supervisor`],callout:`Tip: Toggle the whiteboard pen (W) to annotate directly on any slide`,notes:`Walk through the three operational checkpoints and invite questions.`,badge:`PROCEDURE`});let a=i.length,o=`'${Q(`${i[a-1].heading}. ${(i[a-1].bullets||[]).join(`. `)}`)}'`,s=`'${Q(i[a-1].notes||i[a-1].callout||`Use arrow keys or Next to step through this deck.`)}'`;for(let e=a-2;e>=0;e--){let t=i[e],n=`${t.heading}. ${t.subtitle?`${t.subtitle}. `:``}${(t.bullets||[]).join(`. `)}`,r=t.notes||t.callout||`Presenter guidance for slide ${e+1}: ${t.heading}.`;o=`(if (= (round slide) ${e}) '${Q(n)}' ${o})`,s=`(if (= (round slide) ${e}) '${Q(r)}' ${s})`}let c=[],l=[],u=[],d=[],f=[];for(let e=0;e<a;e++){let t=i[e],n=J[e%J.length],r=(e/a).toFixed(2),o=((e+1)/a).toFixed(2),s=a>1?(e/(a-1)).toFixed(2):`0.00`;l.push(`    (:start ${r} :end ${o} :en "${Z(`${t.heading}: ${(t.bullets||[]).slice(0,2).join(`; `)}`)}")`),u.push(`    (:t ${s} :title "${Z(t.heading)}" :rule "${Z(t.subtitle||t.callout||t.heading)}")`),c.push(`    (:target "#slide-${e}"     :attr "display" :expr "(if (= (round slide) ${e}) 'inline' 'none')")`,`    (:target "#slide-dot-${e}" :attr "fill"    :expr "(if (= (round slide) ${e}) '#38bdf8' '#334155')")`,`    (:target "#slide-dot-${e}" :attr "r"       :expr "(if (= (round slide) ${e}) '7' '5')")`);let p=Math.round(400-(a-1)*24/2+e*24);f.push(`  <circle id="slide-dot-${e}" class="slide-dot" data-slide="${e}" cx="${p}" cy="456" r="${e===0?7:5}" fill="${e===0?`#38bdf8`:`#334155`}" stroke="#0f172a" stroke-width="1.2" role="button" tabindex="0" style="cursor:pointer"/>`);let m=(t.bullets||[]).slice(0,4).map((e,t)=>{let r=166+t*48,i=tn(e,64,2),a=i.map((e,t)=>`<tspan x="74" dy="${t===0?0:17}">${X(e)}</tspan>`).join(``);return`    <g><rect x="44" y="${r-18}" width="712" height="40" rx="8" fill="#0b1526" stroke="#1e293b" stroke-width="1.1"/><circle cx="60" cy="${r+2}" r="4.5" fill="${n}"/><text x="74" y="${i.length>1?r-2:r+6}" font-family="system-ui,-apple-system,sans-serif" font-size="13.5" font-weight="600" fill="#e2e8f0">${a}</text></g>`}),h=t.callout?`    <rect x="44" y="362" width="712" height="40" rx="9" fill="#0c2440" stroke="${n}" stroke-width="1.4"/><text x="60" y="387" font-family="system-ui,-apple-system,sans-serif" font-size="12.5" font-weight="800" fill="#f8fafc">★ ${X(t.callout.slice(0,84))}</text>`:``,g=(t.badge||`SLIDE ${e+1}`).toUpperCase().slice(0,18);d.push(`  <g id="slide-${e}" display="${e===0?`inline`:`none`}">
    <rect x="24" y="64" width="752" height="354" rx="14" fill="#0f172a" stroke="#1e293b" stroke-width="1.5"/>
    <rect x="24" y="64" width="752" height="6" rx="3" fill="${n}"/>
    <rect x="44" y="84" width="${Math.max(76,g.length*8+22)}" height="22" rx="6" fill="${n}" fill-opacity="0.18" stroke="${n}" stroke-width="1"/>
    <text x="${44+Math.max(76,g.length*8+22)/2}" y="99" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="10" font-weight="900" fill="${n}" letter-spacing="0.6">${X(g)}</text>
    <text x="44" y="132" font-family="system-ui,-apple-system,sans-serif" font-size="22" font-weight="900" fill="#f8fafc">${X(t.heading.slice(0,56))}</text>
    ${t.subtitle?`<text x="44" y="150" font-family="system-ui,-apple-system,sans-serif" font-size="12" font-weight="600" fill="#94a3b8">${X(t.subtitle.slice(0,86))}</text>`:``}
${m.join(`
`)}
${h}
  </g>`)}let p=K(e.shapes);return{id:t,title:n,stage:r,kind:`slide-deck`,astText:`;; ${Z(n)} — Generated Zero-JS Slide Deck Cartridge
(:scene :id "${Z(t)}"
  :title "${Z(n)}"
  :stage "${Z(r)}"
  :type "Slide"
  :duration ${a*4}

  (:use-skill "slide-deck" :slides ${a})
${p.astBlock}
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
`,svgText:`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 480" width="800" height="480" role="img" aria-label="${X(n)}">
  <defs>
    <linearGradient id="bg-deck-gen" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#07111f"/>
      <stop offset="100%" stop-color="#0f172a"/>
    </linearGradient>
  </defs>
  <rect x="0" y="0" width="800" height="480" fill="url(#bg-deck-gen)"/>
  <rect x="0" y="0" width="800" height="48" fill="#0b1526" stroke="#1e293b" stroke-width="1"/>
  <text x="18" y="21" font-family="system-ui,-apple-system,sans-serif" font-size="14" font-weight="900" fill="#f8fafc" letter-spacing="0.5">${X(n.toUpperCase())}</text>
  <text x="18" y="38" font-family="system-ui,-apple-system,sans-serif" font-size="10" font-weight="700" fill="#94a3b8">${X(r)} • Arrow keys to step • N for Notes • R to Read Aloud</text>

  <text id="deck-slide-num" x="782" y="19" text-anchor="end" font-family="system-ui,-apple-system,sans-serif" font-size="11.5" font-weight="800" fill="#38bdf8">Slide 1 of ${a}</text>
  <rect x="582" y="27" width="200" height="8" rx="4" fill="#1e293b" stroke="#334155" stroke-width="1"/>
  <rect id="deck-prog-bar" x="582" y="27" width="${Math.round(200/a)}" height="8" rx="4" fill="#38bdf8"/>

${d.join(`
`)}
${p.svgLayer}

  <!-- Presenter Notes Overlay (Toggled by #btn-toggle-notes or N) -->
  <g id="deck-notes-panel" display="none">
    <rect x="36" y="356" width="728" height="58" rx="10" fill="#020617" fill-opacity="0.96" stroke="#38bdf8" stroke-width="1.6"/>
    <text x="52" y="375" font-family="system-ui,-apple-system,sans-serif" font-size="10" font-weight="900" fill="#38bdf8" letter-spacing="0.6">PRESENTER NOTES</text>
    <text id="deck-notes-text" x="52" y="396" font-family="system-ui,-apple-system,sans-serif" font-size="12" font-weight="600" fill="#e2e8f0">Presenter guidance appears here.</text>
  </g>

  <!-- Uniform Footer Navigation Bar -->
  <rect x="0" y="432" width="800" height="48" fill="#0b1526" stroke="#1e293b" stroke-width="1"/>
  ${$(`btn-prev-slide`,18,440,96,32,7,`#1e293b`,`#475569`,`◀ Prev`,`#f8fafc`,11.5,1.2)}
  ${$(`btn-read-slide`,122,440,108,32,7,`#059669`,`#34d399`,`🔊 Read`,`#ffffff`,11.5,1.2)}
${f.join(`
`)}
  ${$(`btn-toggle-notes`,556,440,118,32,7,`#1e293b`,`#475569`,``,`#e2e8f0`,11,1.2,`<text id="btn-notes-txt" x="59" y="20" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="11" font-weight="800" fill="#e2e8f0" pointer-events="none">📝 Notes</text>`)}
  ${$(`btn-next-slide`,682,440,100,32,7,`#0284c7`,`#38bdf8`,`Next ▶`,`#ffffff`,11.5,1.2)}
</svg>
`,stats:`${a} interactive slides • speaker notes • TTS & keyboard nav${p.count>0?` • ${p.count} shared shape${p.count===1?``:`s`}`:``}`}}(e):e.kind===`hotspot-diagram`?function(e){var t;let n=e.id?Y(e.id,`hot`):Y(e.title,`hot`),r=(e.title||`Interactive Hotspot Diagram`).trim().slice(0,72),o=(e.stage||`INTERACTIVE DIAGRAM`).trim().toUpperCase().slice(0,32),s=(e.subtitle||`Click any numbered hotspot pin or use Arrow keys to inspect each component`).trim(),c=(e.pins||[]).slice(0,6);c.length===0&&c.push({label:`Emergency Stop Switch`,detail:`Red mushroom button immediately isolates primary power to all actuators.`,tag:`SAFETY`},{label:`Isolation Breaker`,detail:`Lock-out/tag-out rotary isolator used before any maintenance begins.`,tag:`LOTO`},{label:`Pressure Gauge`,detail:`Verify needle remains inside the green 4–6 bar operating band.`,tag:`MONITOR`},{label:`Ventilation Intake`,detail:`Keep unobstructed by at least 500 mm to prevent thermal shutdown.`,tag:`COOLING`});let l=c.length,u=i(l,{minX:86,minY:108,maxX:396,maxY:368}),d=c.map((e,t)=>{let n=u[t];return{px:typeof e.x==`number`&&e.x>=50&&e.x<=430?Math.round(e.x):Math.round(n.x),py:typeof e.y==`number`&&e.y>=94&&e.y<=390?Math.round(e.y):Math.round(n.y)}}),f=a(d.map(({px:e,py:t})=>({anchorX:e,anchorY:t+30,w:112,h:19})),{minX:32,minY:78,maxX:450,maxY:406},4),p=`'${Q(c[l-1].label)}'`,m=`'${Q(c[l-1].detail)}'`,h=`'${Q((c[l-1].tag||`HOTSPOT ${l}`).toUpperCase())}'`,g=`'${Q(`${c[l-1].label}. ${c[l-1].detail}`)}'`;for(let e=l-2;e>=0;e--){let t=c[e],n=e+1;p=`(if (= (round activePin) ${n}) '${Q(t.label)}' ${p})`,m=`(if (= (round activePin) ${n}) '${Q(t.detail)}' ${m})`,h=`(if (= (round activePin) ${n}) '${Q((t.tag||`HOTSPOT ${n}`).toUpperCase())}' ${h})`,g=`(if (= (round activePin) ${n}) '${Q(`${t.label}. ${t.detail}`)}' ${g})`}let _=[],v=[],y=[],b=[];c.forEach((e,t)=>{let n=t+1,{px:r,py:i}=d[t],a=f[t],o=J[t%J.length];b.push(`    (:t ${(l>1?t/(l-1):0).toFixed(2)} :title "${Z(e.label)}" :rule "${Z(e.detail)}")`),_.push(`    (:target "#pin-ring-${n}" :attr "opacity" :expr "(if (= (round activePin) ${n}) '1' '0.25')")`,`    (:target "#pin-dot-${n}"  :attr "r"       :expr "(if (= (round activePin) ${n}) '17' '14')")`,`    (:target "#pin-row-${n}"  :attr "fill"    :expr "(if (= (round activePin) ${n}) '#0c2440' '#0b1526')")`,`    (:target "#pin-row-${n}"  :attr "stroke"  :expr "(if (= (round activePin) ${n}) '#38bdf8' '#1e293b')")`,`    (:target "#pin-detail-card-${n}" :attr "display" :expr "(if (= (round activePin) ${n}) 'inline' 'none')")`);let s=a.distFromAnchor>12?`<line x1="${r}" y1="${i}" x2="${a.cx}" y2="${a.cy}" stroke="${o}" stroke-width="1.1" stroke-dasharray="3 2" opacity="0.72" pointer-events="none"/>`:``;v.push(`  <g id="hotspot-pin-${n}" class="hotspot-pin" data-pin="${n}" data-title="${X(e.label)}" data-detail="${X(e.detail)}" role="button" tabindex="0" style="cursor:pointer">`+s+`<circle id="pin-ring-${n}" cx="${r}" cy="${i}" r="24" fill="${o}" fill-opacity="0.2" stroke="${o}" stroke-width="1.6" opacity="${t===0?`1`:`0.25`}"/><circle id="pin-dot-${n}" cx="${r}" cy="${i}" r="${t===0?17:14}" fill="${o}" stroke="#020617" stroke-width="2.5"/><text x="${r}" y="${i+5}" text-anchor="middle" font-family="system-ui,sans-serif" font-size="13" font-weight="900" fill="#020617" pointer-events="none">${n}</text><rect x="${a.x}" y="${a.y}" width="112" height="19" rx="5" fill="#020617" fill-opacity="0.9" stroke="#334155" stroke-width="1" pointer-events="none"/><text x="${a.cx}" y="${(a.y+13).toFixed(1)}" text-anchor="middle" font-family="system-ui,sans-serif" font-size="9.5" font-weight="800" fill="#f8fafc" pointer-events="none">${X(e.label.slice(0,17))}</text></g>`);let c=232+t*29;y.push(`  <g id="hotspot-row-${n}" class="hotspot-pin" data-pin="${n}" data-title="${X(e.label)}" data-detail="${X(e.detail)}" role="button" tabindex="0" style="cursor:pointer"><rect id="pin-row-${n}" x="472" y="${c}" width="302" height="25" rx="6" fill="${t===0?`#0c2440`:`#0b1526`}" stroke="${t===0?`#38bdf8`:`#1e293b`}" stroke-width="1.2"/><circle cx="488" cy="${c+12.5}" r="8" fill="${o}"/><text x="488" y="${c+16}" text-anchor="middle" font-family="system-ui,sans-serif" font-size="10" font-weight="900" fill="#020617" pointer-events="none">${n}</text><text x="504" y="${c+16}" font-family="system-ui,sans-serif" font-size="11" font-weight="700" fill="#e2e8f0" pointer-events="none">${X(e.label.slice(0,34))}</text></g>`)});let x=c.map((e,t)=>{let n=t+1,r=J[t%J.length],i=tn(e.detail,40,4).map((e,t)=>`<tspan x="484" dy="${t===0?0:17}">${X(e)}</tspan>`).join(``);return`  <g id="pin-detail-card-${n}" display="${t===0?`inline`:`none`}"><text x="484" y="102" font-family="system-ui,sans-serif" font-size="10" font-weight="900" fill="${r}" letter-spacing="0.7">PIN ${n} OF ${l} • ${X((e.tag||`INSPECTION POINT`).toUpperCase().slice(0,20))}</text><text x="484" y="126" font-family="system-ui,sans-serif" font-size="16" font-weight="900" fill="#f8fafc">${X(e.label.slice(0,28))}</text><text x="484" y="150" font-family="system-ui,sans-serif" font-size="12" font-weight="600" fill="#cbd5e1">${i}</text></g>`}),S=K(e.shapes),C=`;; ${Z(r)} — Generated Zero-JS Hotspot Diagram Cartridge
(:scene :id "${Z(n)}"
  :title "${Z(r)}"
  :stage "${Z(o)}"
  :type "App"
  :duration 10

  (:use-skill "hotspot-diagram" :pins ${l})
${S.astBlock}
  (:computed
    (:name "pinTitle"     :expr "${p}")
    (:name "pinDetail"    :expr "${m}")
    (:name "pinTag"       :expr "${h}")
    (:name "pinSpeakText" :expr "${g}"))

  (:keyframes
${b.join(`
`)})

  (:bindings
${_.join(`
`)}
    (:target "#hot-counter-text" :text "(concat 'Hotspot ' (round activePin) ' / ${l}')")
    (:target "#hot-prog-bar"     :attr "width" :expr "(* (/ (round activePin) ${l}) 200)"))
)
`,w=e.customSvg&&/<svg[\s>]/i.test(e.customSvg)?O(e.customSvg,{x:26,y:72,width:430,height:340,pad:12,clipId:`hot-custom-svg-clip`,rx:12}):null,T=!!(w&&w.hasContent),E=T&&w?`  <!-- Bring-Your-Own-SVG Diagram Stage -->
  <rect x="26" y="72" width="430" height="340" rx="12" fill="#0b1526" stroke="#1e293b" stroke-width="1.4"/>
${w.framedGroupSvg}${S.count>0?`
${S.svgLayer}`:``}`:S.count>0?`  <!-- Shared Empty Primitives Custom Stage -->
  <rect x="26" y="72" width="430" height="340" rx="12" fill="#0b1526" stroke="#1e293b" stroke-width="1.4"/>
${S.svgLayer}`:(t=e.motif)===`chemistry`?`  <!-- Chemistry Lab Bench (Shared Empty Primitives) -->
  <rect x="26" y="72" width="430" height="340" rx="12" fill="#0b1526" stroke="#1e293b" stroke-width="1.4"/>
  ${G({kind:`panel`,id:`motif-chem-bench`,x:42,y:92,w:398,h:300,rx:10,bolts:!0,fill:`#091322`,stroke:`#334155`},{"pointer-events":`none`})}
  ${G({kind:`beaker`,id:`motif-chem-beaker`,x:74,y:184,w:84,h:112,ticks:5,fill:`#0c2440`,fillOpacity:.5,stroke:`#38bdf8`},{"pointer-events":`none`})}
  ${G({kind:`arrow`,id:`motif-chem-arrow`,x:184,y:232,w:72,h:24,head:18,fill:`#0284c7`,fillOpacity:.35,stroke:`#38bdf8`},{"pointer-events":`none`})}
  ${G({kind:`flask`,id:`motif-chem-flask`,x:280,y:180,w:96,h:116,fill:`#064e3b`,fillOpacity:.4,stroke:`#34d399`},{"pointer-events":`none`})}
  ${G({kind:`dial`,id:`motif-chem-gauge`,x:368,y:138,r:28,ticks:7,fill:`#0f172a`,stroke:`#f59e0b`},{"pointer-events":`none`})}`:t===`astronomy`?`  <!-- Astronomy & Atomic Physics Stage (Shared Empty Primitives) -->
  <rect x="26" y="72" width="430" height="340" rx="12" fill="#060d1f" stroke="#1e293b" stroke-width="1.4"/>
  ${G({kind:`planet`,id:`motif-astro-saturn`,x:148,y:188,r:44,ring:!0,ringTilt:-18,fill:`#1e3a5f`,stroke:`#fbbf24`,label:`Saturn`},{"pointer-events":`none`})}
  ${G({kind:`atom`,id:`motif-astro-atom`,x:334,y:292,r:54,shells:3,mode:`orbital`,nucleusR:10,nucleusFill:`#ef4444`,stroke:`#22d3ee`,label:`Atom`},{"pointer-events":`none`})}
  ${G({kind:`star`,id:`motif-astro-star`,x:356,y:138,points:5,r:24,innerR:10,fill:`#78350f`,fillOpacity:.45,stroke:`#fde047`},{"pointer-events":`none`})}
  ${G({kind:`planet`,id:`motif-astro-earth`,x:130,y:318,r:28,ring:!1,fill:`#0369a1`,stroke:`#38bdf8`,label:`Earth`},{"pointer-events":`none`})}`:t===`finance`?`  <!-- Currency & Finance Stage (Shared Empty Primitives) -->
  <rect x="26" y="72" width="430" height="340" rx="12" fill="#0b1526" stroke="#1e293b" stroke-width="1.4"/>
  ${G({kind:`banknote`,id:`motif-fin-note`,x:64,y:118,w:164,h:82,rx:6,fill:`#78350f`,fillOpacity:.35,stroke:`#f59e0b`,currency:`£`,value:`10`,labelFill:`#fef3c7`},{"pointer-events":`none`})}
  ${G({kind:`coin`,id:`motif-fin-50p`,x:344,y:160,r:34,sides:7,rim:!0,fill:`#1e293b`,stroke:`#cbd5e1`,value:`50p`,labelFill:`#f8fafc`},{"pointer-events":`none`})}
  ${G({kind:`coin`,id:`motif-fin-1p`,x:136,y:294,r:32,sides:12,rim:!0,fill:`#713f12`,stroke:`#facc15`,currency:`£`,value:`1`,labelFill:`#fef08a`},{"pointer-events":`none`})}
  ${G({kind:`card`,id:`motif-fin-ledger`,x:214,y:246,w:204,h:116,rx:10,header:26,fill:`#0f172a`,stroke:`#38bdf8`,label:`LEDGER CHECK`,labelFill:`#e0f2fe`},{"pointer-events":`none`})}`:t===`card-game`?`  <!-- Playing Card & Probability Stage (Shared Empty Primitives) -->
  <rect x="26" y="72" width="430" height="340" rx="12" fill="#052e16" stroke="#15803d" stroke-width="1.4"/>
  ${G({kind:`playing-card`,id:`motif-card-1`,x:74,y:146,w:80,h:114,rx:7,fill:`#ffffff`,stroke:`#cbd5e1`,rank:`A`,suit:`♠`},{"pointer-events":`none`})}
  ${G({kind:`playing-card`,id:`motif-card-2`,x:196,y:146,w:80,h:114,rx:7,fill:`#ffffff`,stroke:`#cbd5e1`,rank:`K`,suit:`♥`},{"pointer-events":`none`})}
  ${G({kind:`playing-card`,id:`motif-card-3`,x:318,y:146,w:80,h:114,rx:7,fill:`#1e3a8a`,stroke:`#93c5fd`,backFill:`#1d4ed8`,backStroke:`#bfdbfe`,faceDown:!0},{"pointer-events":`none`})}
  ${G({kind:`pill`,id:`motif-card-pill`,x:142,y:312,w:198,h:34,fill:`#064e3b`,stroke:`#34d399`,label:`DECK PROBABILITY`,labelFill:`#d1fae5`},{"pointer-events":`none`})}`:t===`machinery`?`  <!-- Industrial Machinery Panel (Shared Empty Primitives) -->
  <rect x="26" y="72" width="430" height="340" rx="12" fill="#0b1526" stroke="#1e293b" stroke-width="1.4"/>
  ${G({kind:`panel`,id:`motif-mach-chassis`,x:46,y:94,w:390,h:296,rx:10,bolts:!0,fill:`#091322`,stroke:`#475569`},{"pointer-events":`none`})}
  ${G({kind:`dial`,id:`motif-mach-gauge`,x:241,y:238,r:58,ticks:9,fill:`#0c2440`,stroke:`#38bdf8`},{"pointer-events":`none`})}
  ${G({kind:`pill`,id:`motif-mach-badge`,x:156,y:332,w:170,h:28,fill:`#0f172a`,stroke:`#38bdf8`,label:`CONTROL STATION`,labelFill:`#7dd3fc`,fontSize:10},{"pointer-events":`none`})}`:t===`safety`?`  <!-- Workplace / Safety Floorplan Schematic -->
  <rect x="26" y="72" width="430" height="340" rx="12" fill="#0b1526" stroke="#1e293b" stroke-width="1.4"/>
  <rect x="44" y="92" width="394" height="300" rx="6" fill="#091322" stroke="#334155" stroke-width="1.5" stroke-dasharray="6 4"/>
  <rect x="62" y="110" width="150" height="110" rx="6" fill="#1e293b" fill-opacity="0.45" stroke="#475569" stroke-width="1.2"/>
  <text x="137" y="170" text-anchor="middle" font-family="system-ui,sans-serif" font-size="11" font-weight="800" fill="#64748b">OPERATIONS BAY</text>
  <rect x="236" y="110" width="184" height="110" rx="6" fill="#1e293b" fill-opacity="0.45" stroke="#475569" stroke-width="1.2"/>
  <text x="328" y="170" text-anchor="middle" font-family="system-ui,sans-serif" font-size="11" font-weight="800" fill="#64748b">CONTROL &amp; STORAGE</text>
  <rect x="62" y="242" width="358" height="44" rx="6" fill="#065f46" fill-opacity="0.22" stroke="#10b981" stroke-width="1.2"/>
  <text x="241" y="268" text-anchor="middle" font-family="system-ui,sans-serif" font-size="10.5" font-weight="800" fill="#34d399" letter-spacing="1">CLEAR ESCAPE CORRIDOR → MUSTER POINT</text>
  <rect x="62" y="304" width="358" height="72" rx="6" fill="#1e293b" fill-opacity="0.35" stroke="#475569" stroke-width="1.2"/>
  <text x="241" y="344" text-anchor="middle" font-family="system-ui,sans-serif" font-size="10.5" font-weight="800" fill="#64748b">LOADING &amp; ACCESS PERIMETER</text>`:t===`architecture`?`  <!-- Layered System Architecture Schematic -->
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
  <text x="241" y="358" text-anchor="middle" font-family="system-ui,sans-serif" font-size="11" font-weight="800" fill="#6ee7b7">PERSISTENT DATA &amp; OFFLINE VAULT</text>`:`  <!-- Generic Equipment / Technical Schematic (Shared Empty Primitives) -->
  <rect x="26" y="72" width="430" height="340" rx="12" fill="#0b1526" stroke="#1e293b" stroke-width="1.4"/>
  ${G({kind:`grid-frame`,id:`motif-gen-grid`,x:36,y:82,w:410,h:320,cols:5,rows:5,rx:8,fill:`#091322`,stroke:`#1e293b`},{"pointer-events":`none`})}
  ${G({kind:`dial`,id:`motif-gen-dial`,x:241,y:242,r:68,ticks:9,fill:`#0c2440`,fillOpacity:.65,stroke:`#38bdf8`},{"pointer-events":`none`})}
  <text x="241" y="247" text-anchor="middle" font-family="system-ui,sans-serif" font-size="11" font-weight="800" fill="#7dd3fc" letter-spacing="0.8">INSPECTION STAGE</text>`;return{id:n,title:r,stage:o,kind:`hotspot-diagram`,astText:C,svgText:`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 480" width="800" height="480" role="img" aria-label="${X(r)}">
  <defs>
    <linearGradient id="bg-hot-gen" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#07111f"/>
      <stop offset="100%" stop-color="#0f172a"/>
    </linearGradient>${T&&w?`
    ${w.clipDefSvg}`:``}
  </defs>
  <rect x="0" y="0" width="800" height="480" fill="url(#bg-hot-gen)"/>
  <rect x="0" y="0" width="800" height="48" fill="#0b1526" stroke="#1e293b" stroke-width="1"/>
  <text x="18" y="21" font-family="system-ui,-apple-system,sans-serif" font-size="14" font-weight="900" fill="#f8fafc" letter-spacing="0.5">${X(r.toUpperCase())}</text>
  <text x="18" y="38" font-family="system-ui,-apple-system,sans-serif" font-size="10" font-weight="700" fill="#94a3b8">${X(o)} • ${X(s.slice(0,74))}</text>

  <text id="hot-counter-text" x="782" y="19" text-anchor="end" font-family="system-ui,-apple-system,sans-serif" font-size="11.5" font-weight="800" fill="#34d399">Hotspot 1 / ${l}</text>
  <rect x="582" y="27" width="200" height="8" rx="4" fill="#1e293b" stroke="#334155" stroke-width="1"/>
  <rect id="hot-prog-bar" x="582" y="27" width="${Math.round(200/l)}" height="8" rx="4" fill="#10b981"/>

${E}

  <!-- Interactive Numbered Hotspot Pins -->
${v.join(`
`)}

  <!-- Right Panel: Active Detail Inspector Card + Index List -->
  <rect x="472" y="72" width="302" height="148" rx="12" fill="#0c2440" stroke="#38bdf8" stroke-width="1.5"/>
${x.join(`
`)}
${y.join(`
`)}

  <!-- Uniform Footer Controls -->
  <rect x="0" y="432" width="800" height="48" fill="#0b1526" stroke="#1e293b" stroke-width="1"/>
  ${$(`btn-prev-pin`,18,440,108,32,7,`#1e293b`,`#475569`,`◀ Prev Pin`,`#f8fafc`,11.5,1.2)}
  ${$(`btn-next-pin`,134,440,108,32,7,`#0284c7`,`#38bdf8`,`Next Pin ▶`,`#ffffff`,11.5,1.2)}
  ${$(`btn-read-pin`,546,440,124,32,7,`#059669`,`#34d399`,`🔊 Read Detail`,`#ffffff`,11.5,1.2)}
  ${$(`btn-reset-pins`,678,440,104,32,7,`#334155`,`#64748b`,`↺ Reset`,`#f8fafc`,11.5,1.2)}
</svg>
`,stats:`${l} interactive hotspots • click or keyboard step • TTS${T?` • BYO-SVG`:``}${S.count>0?` • ${S.count} shared shape${S.count===1?``:`s`}`:``}`}}(e):e.kind===`interactive-map`?function(e){let t=(e.title||`Interactive Atlas`).trim().slice(0,72),n=(e.stage||`GEOGRAPHY & ATLAS`).trim().toUpperCase().slice(0,32),r=e.id?h(e.id,`map`):h(t,`map`),i=e.csvData?v(e.csvData):[],o=e.regions&&e.regions.length>0?e.regions:i,s=!!(e.customSvg&&e.customSvg.trim().includes(`<`)),c=i.length>0&&e.regions&&e.regions.length>0?I(e.regions,i).regions:i.length>0?i:o,l=s?function(e,t){let{innerMarkup:n,viewBox:r}=D(e),i=new Map,a=new Map,o=new Map,s=new Map,c=!1;for(let e of t)typeof e.shapeIndex==`number`&&(i.set(e.shapeIndex,e),c=!0),e.svgId&&(a.set(e.svgId.toLowerCase(),e),c=!0),e.code&&o.set(e.code.toLowerCase(),e),e.name&&s.set(g(e.name),e);let l=[],u=n.replace(/<defs\b[^>]*>[\s\S]*?<\/defs>/gi,e=>{let t=l.length;return l.push(e),`__AST_DEFS_BLOCK_${t}__`}),d=M(u,r),f=[],p=[],m=new Set,h=new Set;for(let e=0;e<d.length;e++){let n=d[e],r=N(n,e,new Set),l=r.rawId,u=r.elCode,v=r.elName,y=i.get(e)||l&&a.get(l.toLowerCase())||n.parentGroupId&&a.get(n.parentGroupId.toLowerCase())||u&&o.get(u.toLowerCase())||l&&o.get(l.toLowerCase())||n.parentGroupId&&o.get(n.parentGroupId.toLowerCase())||v&&s.get(g(v))||l&&s.get(g(l))||void 0;if(!y&&!c&&t[e]&&!h.has(t[e])&&(y=t[e]),y&&h.add(y),y?.excluded){f.push({excluded:!0});continue}let b=(y?.name||r.name).trim(),x=(y?.code||r.code).toUpperCase(),S=x&&!m.has(x)?x:_(b,e,m);m.add(S);let C={code:S,svgId:l||y?.svgId||`region-${S.toLowerCase()}`,shapeIndex:e,name:b,capital:y?.capital||n.attrs.get(`data-capital`)||b,group:y?.group||n.attrs.get(`data-group`)||`General`,pop:y?.pop||n.attrs.get(`data-pop`)||`—`,area:y?.area||n.attrs.get(`data-area`)||`—`,lang:y?.lang||n.attrs.get(`data-lang`)||`—`,currency:y?.currency||n.attrs.get(`data-currency`)||`—`,bloc:y?.bloc||n.attrs.get(`data-bloc`)||y?.group||`Interactive Region`,fact:y?.fact||n.attrs.get(`data-fact`)||`Explore ${b} (${y?.group||`Interactive Region`}).`,cx:y?.cx??Math.round(n.bbox.cx*10)/10,cy:y?.cy??Math.round(n.bbox.cy*10)/10,colors:y?.colors},w=p.length;p.push(C),f.push({excluded:!1,meta:C,cx:C.cx,cy:C.cy,resolvedIdx:w})}let v=ee(p),x=/<(path|polygon|rect|circle|ellipse)\b([^>]*?)(\/>|>([\s\S]*?)<\/\1>)/gi,C=0,w=u.replace(x,(e,t,n,i)=>{let a=t.toLowerCase(),o=y(n),s=S(a,o);if(!s||k(a,o,s,r))return e;let c=f[C++];if(!c)return e;if(c.excluded){let e=(o.get(`class`)||``).split(/\s+/).filter(e=>e&&e!==`map-region`);return e.length>0?o.set(`class`,e.join(` `)):o.delete(`class`),o.set(`pointer-events`,`none`),o.delete(`role`),o.delete(`tabindex`),o.has(`fill`)||o.set(`fill`,`#1e293b`),o.has(`opacity`)||o.set(`opacity`,`0.55`),`<${t} ${b(o)}${i}`}let l=v[c.resolvedIdx];if(!l)return e;let u=c.meta,d=(o.get(`class`)||``).trim().split(/\s+/).filter(Boolean);if(d.includes(`map-region`)||d.push(`map-region`),o.set(`id`,u.svgId||`region-${u.code.toLowerCase()}`),o.set(`class`,d.join(` `)),o.set(`data-code`,u.code),o.set(`data-name`,u.name),o.set(`data-capital`,u.capital||u.name),o.set(`data-group`,u.group||`General`),o.set(`data-pop`,u.pop||`—`),o.set(`data-area`,u.area||`—`),o.set(`data-lang`,u.lang||`—`),o.set(`data-currency`,u.currency||`—`),o.set(`data-bloc`,u.bloc||u.group||`Interactive Region`),o.set(`data-fact`,u.fact||`Explore ${u.name}.`),o.set(`data-cx`,String(c.cx)),o.set(`data-cy`,String(c.cy)),o.set(`data-color-0`,l[0]),o.set(`data-color-1`,l[1]),o.set(`data-color-2`,l[2]),o.set(`data-color-3`,l[3]),o.set(`fill`,l[0]),o.has(`stroke`)||o.set(`stroke`,`#0f172a`),!o.has(`stroke-width`)){let e=Math.max(.6,Math.min(3,Math.max(r.width,r.height)/550));o.set(`stroke-width`,e.toFixed(2))}o.set(`stroke-linejoin`,`round`);let p=(o.get(`style`)||``).replace(/;?\s*cursor\s*:[^;]+/gi,``).trim();return o.set(`style`,p?`${p};cursor:pointer`:`cursor:pointer`),o.set(`role`,`button`),o.set(`tabindex`,`0`),o.set(`aria-label`,u.name),`<${t} ${b(o)}${i}`});return w=w.replace(/__AST_DEFS_BLOCK_(\d+)__/g,(e,t)=>l[Number(t)]||``),{viewportInnerSvg:w,viewBox:r,resolvedRegions:p}}(e.customSvg,c):function(e){let t=new Set,n=e.map((e,n)=>{let r=String(e.name||`Region ${n+1}`).trim(),i=String(e.code||``).toUpperCase().replace(/[^A-Z0-9_-]/g,``),a=i&&!t.has(i)?i:_(r,n,t);return t.add(a),{...e,code:a,svgId:e.svgId||`region-${a.toLowerCase()}`,name:r,capital:e.capital||r,group:e.group||`General`,pop:e.pop||`—`,area:e.area||`—`,lang:e.lang||`—`,currency:e.currency||`—`,bloc:e.bloc||e.group||`Atlas Region`,fact:e.fact||`Explore ${r} in this interactive atlas.`}}),r=ee(n);if(n.length>0&&n.every(e=>!!(e.path&&e.path.trim()))){let e=1/0,t=1/0,i=-1/0,o=-1/0,s=[];n.forEach((n,a)=>{let c=x(n.path)||{minX:0,minY:0,maxX:100,maxY:100,cx:50,cy:50},l=n.cx===void 0?Math.round(c.cx*10)/10:n.cx,u=n.cy===void 0?Math.round(c.cy*10)/10:n.cy;n.cx=l,n.cy=u,c.minX<e&&(e=c.minX),c.minY<t&&(t=c.minY),c.maxX>i&&(i=c.maxX),c.maxY>o&&(o=c.maxY);let d=r[a];s.push(`    <path id="${p(n.svgId)}" class="map-region" d="${p(n.path)}" data-code="${p(n.code)}" data-name="${p(n.name)}" data-capital="${p(n.capital)}" data-group="${p(n.group)}" data-pop="${p(n.pop)}" data-area="${p(n.area)}" data-lang="${p(n.lang)}" data-currency="${p(n.currency)}" data-bloc="${p(n.bloc)}" data-fact="${p(n.fact)}" data-cx="${l}" data-cy="${u}" data-color-0="${d[0]}" data-color-1="${d[1]}" data-color-2="${d[2]}" data-color-3="${d[3]}" fill="${d[0]}" stroke="#0f172a" stroke-width="1.4" stroke-linejoin="round" role="button" tabindex="0" aria-label="${p(n.name)}" style="cursor:pointer"/>`)});let c=Math.max(20,(i-e)*.06),l=Math.max(20,(o-t)*.08),u={x:Math.round((e-c)*10)/10,y:Math.round((t-l)*10)/10,width:Math.max(100,Math.round((i-e+c*2)*10)/10),height:Math.max(80,Math.round((o-t+l*2)*10)/10)},d=a(n.map(e=>({anchorX:e.cx??u.x+u.width*.5,anchorY:e.cy??u.y+u.height*.5,w:Math.max(18,e.code.length*7.5+6),h:13})),{minX:u.x+4,minY:u.y+4,maxX:u.x+u.width-4,maxY:u.y+u.height-4},2),f=n.map((e,t)=>{let n=d[t];return`    <text x="${n.cx}" y="${(n.cy+3.5).toFixed(1)}" text-anchor="middle" font-family="system-ui,sans-serif" font-size="10.5" font-weight="800" fill="#ffffff" stroke="#0f172a" stroke-width="2.5" paint-order="stroke" pointer-events="none">${p(e.code)}</text>`});return{viewportInnerSvg:[...s,...f].join(`
`),viewBox:u,resolvedRegions:n}}let i=n.length,o=i<=4?2:i<=9?3:i<=16?4:5,s=Math.ceil(i/o),c=o*136+(o-1)*14+48,l=s*88+(s-1)*14+48,u=[];return n.forEach((e,t)=>{let n=t%o,i=Math.floor(t/o),a=24+n*150,s=24+i*102,c=Math.round((a+68)*10)/10,l=Math.round((s+44)*10)/10;e.cx=c,e.cy=l;let d=r[t];u.push(`    <rect id="${p(e.svgId)}" class="map-region" x="${a}" y="${s}" width="136" height="88" rx="12" data-code="${p(e.code)}" data-name="${p(e.name)}" data-capital="${p(e.capital)}" data-group="${p(e.group)}" data-pop="${p(e.pop)}" data-area="${p(e.area)}" data-lang="${p(e.lang)}" data-currency="${p(e.currency)}" data-bloc="${p(e.bloc)}" data-fact="${p(e.fact)}" data-cx="${c}" data-cy="${l}" data-color-0="${d[0]}" data-color-1="${d[1]}" data-color-2="${d[2]}" data-color-3="${d[3]}" fill="${d[0]}" stroke="#0f172a" stroke-width="1.6" role="button" tabindex="0" aria-label="${p(e.name)}" style="cursor:pointer"/>`);let f=e.name.length>16?`${e.name.slice(0,15)}…`:e.name,m=(e.capital&&e.capital!==e.name?e.capital:e.group||``).slice(0,18);u.push(`    <text x="${c}" y="${l-12}" text-anchor="middle" font-family="ui-monospace,monospace" font-size="11" font-weight="900" fill="rgba(255,255,255,0.85)" pointer-events="none">${p(e.code)}</text>`),u.push(`    <text x="${c}" y="${l+6}" text-anchor="middle" font-family="system-ui,sans-serif" font-size="12.5" font-weight="800" fill="#ffffff" pointer-events="none">${p(f)}</text>`),m&&u.push(`    <text x="${c}" y="${l+23}" text-anchor="middle" font-family="system-ui,sans-serif" font-size="9.5" font-weight="600" fill="#e2e8f0" pointer-events="none">${p(m)}</text>`)}),{viewportInnerSvg:u.join(`
`),viewBox:{x:0,y:0,width:c,height:l},resolvedRegions:n}}(o.length>0?o:[{code:`R1`,name:`North Region`,capital:`North Hub`,group:`North`,fact:`Add your own regions or drop an SVG to customise this atlas.`},{code:`R2`,name:`South Region`,capital:`South Hub`,group:`South`,fact:`Every region supports hover tooltips, focus zoom, and Quiz Mode.`}]),u=l.resolvedRegions,d=Math.max(1,u.length),f=Math.max(1,Math.min(d,Math.round(e.quizCount||Math.min(10,d)))),C=l.viewBox,w=Math.min(460/Math.max(1,C.width),340/Math.max(1,C.height)),T=C.x+C.width*.5,E=C.y+C.height*.5,O=262-T*w,A=240-E*w,j=(e.defaultBadge||`MAP`).toUpperCase().slice(0,4),P=`${d} Interactive Regions`,F=e.subtitle||`Click or tap any of the ${d} regions to inspect details, switch thematic layers, or launch Quiz Mode.`,L=function(e,t,n){let r=String(e||``).trim().split(/\s+/).filter(Boolean);if(r.length===0)return[];let i=[],a=``;for(let e of r)if(!a)a=e;else if(a.length+1+e.length<=t)a+=` `+e;else if(i.push(a),a=e,i.length>=2)break;return a&&i.length<n&&i.push(a),i}(F,34,3),R=(e.capitalLabel||`Capital / Key`).slice(0,18),z=(e.popLabel||`Population`).slice(0,16),B=(e.areaLabel||`Area`).slice(0,16),te=(e.langLabel||`Languages`).slice(0,16),ne=(e.currencyLabel||`Currency`).slice(0,16),V=e.layers&&e.layers.length>=2?e.layers.slice(0,4):[{label:`Political`,legend:`Overview · Tap any region to inspect & zoom`},{label:`Groups`,legend:`Grouped by Region / Category`},{label:`Status`,legend:`Grouped by Classification / Bloc`},{label:`Profile`,legend:`Grouped by Secondary Attribute`}];for(;V.length<4;)V.push({label:`Layer ${V.length+1}`,legend:`Thematic choropleth view`});let H=`(cond (= mapMode 1) 'Green: Correct · Blue: Hint Group · Gold: Target' (= (round mapLayer) 1) '${m(V[1].legend).replace(/'/g,``)}' (= (round mapLayer) 2) '${m(V[2].legend).replace(/'/g,``)}' (= (round mapLayer) 3) '${m(V[3].legend).replace(/'/g,``)}' true '${m(V[0].legend).replace(/'/g,``)}')`,re=`;; Cartridge: ${m(t)} (${r})
;; Stage: ${m(n)} | Mode: App | Skills: interactive-map${s?` | Source: Bring-Your-Own-SVG`:``}
(:scene :id "${r}"
  :type "App"
  :title "${m(t)}"
  :stage "${m(n)}"
  :duration 10.0

  (:use-skill "interactive-map"
    :quiz-count ${f}
    :default-title "${m(t)}"
    :default-group "${m(P)}"
    :default-fact "${m(F)}")

  (:vars (
    (:var :name "mapTotalCount"       :val ${d})
    (:var :name "mapSelectedCode"     :val "${m(j)}")
    (:var :name "mapSelectedCapital"  :val "Select a region")
    (:var :name "mapSelectedPop"      :val "—")
    (:var :name "mapSelectedArea"     :val "—")
    (:var :name "mapSelectedLang"     :val "—")
    (:var :name "mapSelectedCurrency" :val "—")
    (:var :name "mapSelectedBloc"     :val "Tap any region on the map")
    (:var :name "mapFactLine1"        :val "${m(L[0]||`Click or tap any region`)}")
    (:var :name "mapFactLine2"        :val "${m(L[1]||`to inspect its key facts`)}")
    (:var :name "mapFactLine3"        :val "${m(L[2]||`or try Quiz Mode.`)}")
    (:var :name "mapSpeakSummary"     :val "${m(`Welcome to ${t}. ${F}`)}")
  ))

  (:subtitles (
    (:start 0.00 :end 0.50 :en "${m(F)}")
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
    (:target "#map-legend-text"   :attr "textContent" :expr "${H}")

    (:target "#dossier-code"     :attr "textContent" :expr "(if (!= mapSelectedCode '') mapSelectedCode '${m(j)}')")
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
    (:target "#quiz-style-label"  :attr "textContent" :expr "(if (= mapQuizStyle 1) 'Style: Find by ${m(R).replace(/'/g,``)} (Tap to Switch)' 'Style: Find Region (Tap to Switch)')")
    (:target "#quiz-prompt"       :attr "textContent" :expr "(str mapQuizPrompt)")
    (:target "#quiz-subprompt"    :attr "textContent" :expr "(str mapQuizSubPrompt)")
    (:target "#quiz-score-val"    :attr "textContent" :expr "(str (round mapQuizScore) ' / ' (round mapQuizTotal))")
    (:target "#quiz-streak-val"   :attr "textContent" :expr "(str (round mapQuizStreak))")
    (:target "#quiz-feedback-1"   :attr "textContent" :expr "(str mapFeedbackLine1)")
    (:target "#quiz-feedback-2"   :attr "textContent" :expr "(str mapFeedbackLine2)")
  ))
)
`,U=V.map((e,t)=>{let n=16+t*82,r=e.label.slice(0,11);return`  <g id="btn-layer-${t}" class="map-layer-btn" data-layer="${t}" role="button" tabindex="0" style="cursor:pointer">
    <rect id="layer-bg-${t}" x="${n}" y="438" width="76" height="28" rx="6" fill="${t===0?`#0284c7`:`#111d33`}" stroke="${t===0?`#38bdf8`:`#334155`}" stroke-width="1.2"/>
    <text x="${n+38}" y="456" text-anchor="middle" font-family="system-ui,sans-serif" font-size="10.5" font-weight="800" fill="#f8fafc" pointer-events="none">${p(r)}</text>
  </g>`}).join(`
`);return{id:r,title:t,stage:n,kind:`interactive-map`,astText:re,svgText:`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 480" width="800" height="480">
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
  <text x="18" y="21" font-family="system-ui,sans-serif" font-size="14" font-weight="800" fill="#f8fafc">${p(t.slice(0,46))}</text>
  <text id="header-progress-text" x="18" y="37" font-family="ui-monospace,monospace" font-size="10" font-weight="700" fill="#38bdf8">Explored: 0 / ${d}</text>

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
      data-base-tx="${O.toFixed(2)}"
      data-base-ty="${A.toFixed(2)}"
      data-base-scale="${w.toFixed(4)}"
      data-box-cx="${262 .toFixed(1)}"
      data-box-cy="${240 .toFixed(1)}"
      data-map-cx="${T.toFixed(2)}"
      data-map-cy="${E.toFixed(2)}"
      transform="translate(${O.toFixed(2)}, ${A.toFixed(2)}) scale(${w.toFixed(4)})">
${l.viewportInnerSvg}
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
    <text id="dossier-code" x="557" y="86" text-anchor="middle" font-family="ui-monospace,monospace" font-size="11.5" font-weight="900" fill="#ffffff">${p(j)}</text>
    <text id="dossier-name" x="588" y="81" font-family="system-ui,sans-serif" font-size="13.5" font-weight="800" fill="#f8fafc">${p(t.slice(0,22))}</text>
    <text id="dossier-group" x="588" y="96" font-family="system-ui,sans-serif" font-size="10" font-weight="700" fill="#38bdf8">${p(P)}</text>

    <rect x="534" y="108" width="236" height="44" rx="8" fill="#111d33" stroke="#1e293b" stroke-width="1"/>
    <text x="544" y="123" font-family="system-ui,sans-serif" font-size="9" font-weight="700" fill="#94a3b8">${p(R.toUpperCase())}</text>
    <text id="dossier-capital" x="544" y="142" font-family="system-ui,sans-serif" font-size="13" font-weight="800" fill="#fde047">Select a region</text>

    <rect x="534" y="158" width="115" height="42" rx="7" fill="#111d33" stroke="#1e293b" stroke-width="1"/>
    <text x="542" y="172" font-family="system-ui,sans-serif" font-size="8.5" font-weight="700" fill="#94a3b8">${p(z.toUpperCase())}</text>
    <text id="dossier-pop" x="542" y="190" font-family="ui-monospace,monospace" font-size="11" font-weight="800" fill="#f8fafc">—</text>

    <rect x="655" y="158" width="115" height="42" rx="7" fill="#111d33" stroke="#1e293b" stroke-width="1"/>
    <text x="663" y="172" font-family="system-ui,sans-serif" font-size="8.5" font-weight="700" fill="#94a3b8">${p(B.toUpperCase())}</text>
    <text id="dossier-area" x="663" y="190" font-family="ui-monospace,monospace" font-size="11" font-weight="800" fill="#f8fafc">—</text>

    <rect x="534" y="206" width="115" height="42" rx="7" fill="#111d33" stroke="#1e293b" stroke-width="1"/>
    <text x="542" y="220" font-family="system-ui,sans-serif" font-size="8.5" font-weight="700" fill="#94a3b8">${p(te.toUpperCase())}</text>
    <text id="dossier-lang" x="542" y="238" font-family="system-ui,sans-serif" font-size="10.5" font-weight="700" fill="#e2e8f0">—</text>

    <rect x="655" y="206" width="115" height="42" rx="7" fill="#111d33" stroke="#1e293b" stroke-width="1"/>
    <text x="663" y="220" font-family="system-ui,sans-serif" font-size="8.5" font-weight="700" fill="#94a3b8">${p(ne.toUpperCase())}</text>
    <text id="dossier-currency" x="663" y="238" font-family="system-ui,sans-serif" font-size="10.5" font-weight="700" fill="#e2e8f0">—</text>

    <rect x="534" y="254" width="236" height="24" rx="6" fill="#0f2942" stroke="#1e3a5f" stroke-width="1"/>
    <text id="dossier-bloc" x="652" y="270" text-anchor="middle" font-family="system-ui,sans-serif" font-size="10" font-weight="700" fill="#7dd3fc">Tap any region on the map</text>

    <rect x="534" y="284" width="236" height="82" rx="8" fill="#0f172a" stroke="#1e293b" stroke-width="1"/>
    <text x="544" y="300" font-family="system-ui,sans-serif" font-size="8.5" font-weight="800" fill="#38bdf8">KEY FACTS</text>
    <text id="dossier-fact-1" x="544" y="317" font-family="system-ui,sans-serif" font-size="10.5" fill="#e2e8f0">${p(L[0]||``)}</text>
    <text id="dossier-fact-2" x="544" y="334" font-family="system-ui,sans-serif" font-size="10.5" fill="#e2e8f0">${p(L[1]||``)}</text>
    <text id="dossier-fact-3" x="544" y="351" font-family="system-ui,sans-serif" font-size="10.5" fill="#e2e8f0">${p(L[2]||``)}</text>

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
    <text id="quiz-progress-sub" x="536" y="99" font-family="ui-monospace,monospace" font-size="10.5" font-weight="700" fill="#94a3b8">Question 1 of ${f}</text>

    <g id="btn-quiz-style" role="button" tabindex="0" style="cursor:pointer">
      <rect x="534" y="110" width="236" height="28" rx="7" fill="#1e1b4b" stroke="#7c3aed" stroke-width="1.2"/>
      <text id="quiz-style-label" x="652" y="128" text-anchor="middle" font-family="system-ui,sans-serif" font-size="10.5" font-weight="700" fill="#ddd6fe" pointer-events="none">Style: Find Region (Tap to Switch)</text>
    </g>

    <rect x="534" y="146" width="236" height="72" rx="9" fill="#111d33" stroke="#38bdf8" stroke-width="1.4"/>
    <text id="quiz-prompt" x="652" y="176" text-anchor="middle" font-family="system-ui,sans-serif" font-size="15" font-weight="800" fill="#ffffff">Find a region</text>
    <text id="quiz-subprompt" x="652" y="198" text-anchor="middle" font-family="system-ui,sans-serif" font-size="10.5" fill="#94a3b8">Tap the matching shape on the map</text>

    <rect x="534" y="226" width="115" height="44" rx="8" fill="#0f172a" stroke="#1e293b" stroke-width="1"/>
    <text x="591" y="241" text-anchor="middle" font-family="system-ui,sans-serif" font-size="9" font-weight="700" fill="#94a3b8">SCORE</text>
    <text id="quiz-score-val" x="591" y="261" text-anchor="middle" font-family="ui-monospace,monospace" font-size="14" font-weight="900" fill="#34d399">0 / ${f}</text>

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
${U}
  <text id="map-legend-text" x="352" y="456" font-family="system-ui,sans-serif" font-size="10.5" font-weight="600" fill="#94a3b8">${p(V[0].legend)}</text>
</svg>
`,stats:`${d} interactive regions • 4 thematic layers • ${f}-Q quiz${s?` • BYO-SVG`:``}`}}(e):e.kind===`scenario-quiz`?nn(e):e.kind===`crossword`?ut(e):e.kind===`storybook`?function(e){let t=e.id?Y(e.id,`book`):Y(e.title,`book`),n=(e.title||`Decodable Phonics Storybook`).trim().slice(0,72),r=(e.stage||`EYFS/KS1 PHONICS`).trim().toUpperCase().slice(0,32),i=(e.focusSound||`Phonics Blending`).trim(),a=(e.pages||[]).slice(0,10);a.length===0&&a.push({heading:`Page 1`,text:`Sam can run in the bright sun.`,emoji:`☀️`},{heading:`Page 2`,text:`A big red ship is on the sea.`,emoji:`🚢`},{heading:`Page 3`,text:`Sam sits on a log by the pond.`,emoji:`🐸`});let o=a.length,s=`'${Q(a[o-1].text)}'`;for(let e=o-2;e>=0;e--)s=`(if (= (round page) ${e}) '${Q(a[e].text)}' ${s})`;let c=[],l=[],u=[],d=[],f=[],p=0;for(let e=0;e<o;e++){let t=a[e],n=(e/o).toFixed(2),r=((e+1)/o).toFixed(2),s=t.text.split(/\s+/).filter(Boolean).length;p+=Math.max(6,Math.ceil(s*.85+2.5)),l.push(`    (:start ${n} :end ${r} :en "${Z(t.text)}")`),u.push(`    (:t ${n} :title "${Z(t.heading||`Page ${e+1}`)}" :rule "${Z(t.text)}")`),c.push(`    (:target "#book-page-${e}" :attr "display" :expr "(if (= (round page) ${e}) 'inline' 'none')")`,`    (:target "#sb-page-${e}"   :attr "opacity" :expr "(if showButtons '1' '0')")`,`    (:target "#page-dot-${e}"  :attr "fill"    :expr "(if (= (round page) ${e}) '#0284c7' '#cbd5e1')")`);let m=Math.round(400-(o-1)*26/2+e*26);f.push(`  <circle id="page-dot-${e}" class="page-dot" data-page="${e}" cx="${m}" cy="442" r="7" fill="${e===0?`#0284c7`:`#cbd5e1`}" stroke="#0f172a" stroke-width="1.2" role="button" tabindex="0" style="cursor:pointer"/>`);let h=t.text.split(/\s+/).filter(Boolean).slice(0,14),g=[],_=[],v=64,y=236;for(let e of h){let t=en(e),n=Math.max(54,e.length*16+22);v+n>736&&(v=64,y+=66);let r=t.phonemes.join(` - `),i=`${t.clean}  →  ${r}`;g.push(`      <g class="book-word" data-word="${X(t.clean)}" data-phonemes="${X(t.phonemes.join(` `))}" data-hint="${X(i)}" role="button" tabindex="0" style="cursor:pointer"><rect x="${v}" y="${y}" width="${n}" height="44" rx="10" fill="#ffffff" stroke="#cbd5e1" stroke-width="1.8"/><text x="${v+n*.5}" y="${y+29}" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="22" font-weight="800" fill="#0f172a" pointer-events="none">${X(e)}</text></g>`);let a=t.phonemes.length,o=(n-16)/Math.max(1,a);t.phonemes.forEach((e,t)=>{let n=v+8+t*o+o*.5;e.length>1?_.push(`      <line x1="${(n-Math.min(10,o*.36)).toFixed(1)}" y1="${y+53}" x2="${(n+Math.min(10,o*.36)).toFixed(1)}" y2="${y+53}" stroke="#0284c7" stroke-width="3.5" stroke-linecap="round"/>`):_.push(`      <circle cx="${n.toFixed(1)}" cy="${y+53}" r="3.4" fill="#0284c7"/>`)}),v+=n+12}let b=J[e%J.length];d.push(`  <g id="book-page-${e}" display="${e===0?`inline`:`none`}">
    <rect x="44" y="64" width="712" height="142" rx="14" fill="#f8fafc" stroke="${b}" stroke-width="2.2"/>
    <circle cx="122" cy="135" r="44" fill="${b}" fill-opacity="0.18"/>
    <text x="122" y="152" text-anchor="middle" font-size="48">${X(t.emoji||`📖`)}</text>
    <text x="190" y="112" font-family="system-ui,-apple-system,sans-serif" font-size="13" font-weight="800" fill="#0369a1" letter-spacing="0.6">${X((t.heading||`PAGE ${e+1}`).toUpperCase())}</text>
    <text x="190" y="144" font-family="system-ui,-apple-system,sans-serif" font-size="20" font-weight="800" fill="#0f172a">${X(t.text.slice(0,48))}</text>
    <text x="190" y="170" font-family="system-ui,-apple-system,sans-serif" font-size="12" font-weight="600" fill="#475569">Focus: ${X(i)} • Tap any word tile below to hear &amp; blend its sounds</text>
    <g>
${g.join(`
`)}
    </g>
    <g id="sb-page-${e}" opacity="1" pointer-events="none">
${_.join(`
`)}
    </g>
  </g>`)}let m=K(e.shapes);return{id:t,title:n,stage:r,kind:`storybook`,astText:`;; ${Z(n)} — Generated Zero-JS Decodable Phonics Storybook
(:scene :id "${Z(t)}"
  :title "${Z(n)}"
  :stage "${Z(r)}"
  :type "Slide"
  :duration ${Math.max(o*6,p)}

  (:use-skill "storybook-reader" :pages ${o})
${m.astBlock}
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
`,svgText:`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 480" width="800" height="480" role="img" aria-label="${X(n)}">
  <rect x="0" y="0" width="800" height="480" fill="#f1f5f9"/>
  <rect x="0" y="0" width="800" height="50" fill="#0f172a"/>
  <text x="20" y="24" font-family="system-ui,-apple-system,sans-serif" font-size="15" font-weight="900" fill="#ffffff">${X(n)}</text>
  <text x="20" y="40" font-family="system-ui,-apple-system,sans-serif" font-size="10.5" font-weight="700" fill="#94a3b8">${X(r)} • ${X(i)}</text>
  <text id="book-page-num" x="780" y="31" text-anchor="end" font-family="system-ui,-apple-system,sans-serif" font-size="13" font-weight="800" fill="#38bdf8">Page 1 of ${o}</text>

${d.join(`
`)}
${m.svgLayer}

  <!-- Decoder Helper Bar -->
  <rect x="44" y="376" width="712" height="36" rx="9" fill="#e0f2fe" stroke="#7dd3fc" stroke-width="1.4"/>
  <text id="decoder-hint-txt" x="60" y="399" font-family="system-ui,-apple-system,sans-serif" font-size="13" font-weight="800" fill="#075985">Tap any word above to see &amp; hear its sounds</text>
  ${$(`btn-sound-out`,634,381,114,26,6,`#0284c7`,`#38bdf8`,`🔊 Sound Out`,`#ffffff`,11,1)}

  <!-- Navigation & Controls Footer -->
  ${$(`btn-prev-page`,44,426,106,34,8,`#1e293b`,`#475569`,`◀ Prev`,`#ffffff`,12,1)}
  ${$(`btn-read-page`,160,426,126,34,8,`#059669`,`#34d399`,`🔊 Read Page`,`#ffffff`,12,1)}
${f.join(`
`)}
  ${$(`btn-toggle-sb`,502,426,144,34,8,`#ffffff`,`#94a3b8`,``,`#0f172a`,10.5,1.4,`<text id="btn-toggle-sb-txt" x="72" y="21" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="10.5" font-weight="800" fill="#0f172a" pointer-events="none">● Sound Buttons: ON</text>`)}
  ${$(`btn-next-page`,656,426,100,34,8,`#0284c7`,`#38bdf8`,`Next ▶`,`#ffffff`,12,1)}
</svg>
`,stats:`${o} interactive pages • clickable phonics sound buttons${m.count>0?` • ${m.count} shared shape${m.count===1?``:`s`}`:``}`}}(e):e.kind===`basic-lab`?function(e){let t=e.id?Y(e.id,`bbc`):Y(e.title,`bbc`),n=(e.title||`BBC BASIC Computing Lab`).trim().slice(0,72),r=e.dialect===`classic-basic`?`classic-basic`:`bbc-basic`,i=(e.stage||(r===`classic-basic`?`CLASSIC BASIC · SVG`:`BBC MICRO · BASIC II`)).trim().toUpperCase().slice(0,32),a=String(e.basicSource||`10 MODE 7
20 PRINT "HELLO FROM LUMINA"
30 END`).replace(/\r\n/g,`
`).trim(),o=a.split(`
`).filter(e=>e.trim().length>0).length,s=r===`classic-basic`?`PROGRAM.BAS`:`$.MAIN`,c=C({format:`bas`,dialect:r,title:n,author:(e.author||`Lumina Studio`).trim().slice(0,28),discTitle:n.slice(0,12).toUpperCase(),entryFile:s,basicSource:a,lineCount:o,discFiles:[{name:s,length:a.length,isBasic:!0}],allBasicFiles:{[s]:a},binaryFiles:{}},t);return{id:t,title:n,stage:i,kind:`basic-lab`,astText:c.astSource.replace(/:stage\s+"[^"]*"/,`:stage "${Z(i)}"`),svgText:c.svgMarkup,stats:`${r===`classic-basic`?`Classic BASIC`:`BBC BASIC II`} • ${o} line${o===1?``:`s`} • Zero-ROM Pure-SVG CRT`}}(e):dt(e),function(e,t){let n=e.astText,r=e.svgText,i=Array.isArray(t.checkpoints)?t.checkpoints.filter(e=>e&&e.prompt&&e.prompt.trim()):[],a=Array.isArray(t.motions)?t.motions:[],o=Array.isArray(t.interactions)?t.interactions:[],s=Array.isArray(t.links)?t.links:[],c=t.audio?.theme||`classroom`,l=le(c);if(/^;;\s*Cartridge:/m.test(n.split(/\r?\n/).slice(0,3).join(`
`))||(n=`;; Cartridge: ${q(e.title)} (${q(e.id)})
;; Stage: ${q(e.stage)} | Engine: Lumina v${ae} | Template: ${e.kind}
;; Zero-JS declarative cartridge authored in Lumina Cartridge Studio
`+n.replace(/^;;[^\n]*\n/,``)),/:engine-version\s+"[^"]+"/.test(n)||(n=n.replace(/(\(:scene\s+:id\s+"[^"]+")/,`$1
  :engine-version "${ae}"`)),i.length>0&&/:type\s+"App"/.test(n)&&(n=n.replace(/:type\s+"App"/,`:type "Sim"`)),a.length>0){let e=a.map((e,t)=>function(e,t){let n=String(e.kind||``).trim().toLowerCase(),r=String(e.target||``).trim();if(!n||!r)return``;let i=r.startsWith(`#`)?r:`#${r}`,a=ce(e.id||``,`m-${ce(i,`el`)}-${t+1}`),o=[`(:use-motion "${q(n)}"`,`:id "${q(a)}"`,`:target "${q(i)}"`];for(let[t,n]of Object.entries(e)){if(tt.has(t)||n==null||n===``)continue;let e=se(t);if(de.has(t))o.push(`:${e} "${q(n)}"`);else if(et.has(t))o.push(`:${e} ${n?`true`:`false`}`);else{let t=Number(n);if(Number.isFinite(t)){let n=Math.round(t*100)/100;o.push(`:${e} ${Object.is(n,-0)?0:n}`)}}}return o.join(` `)+`)`}(e,t)).filter(Boolean);if(e.length>0){let t=rt(n,`motions`),r=`  (:motions
${e.map(e=>`    ${e}`).join(`
`)})`;if(t.start>=0&&t.end>t.start){let e=t.start;for(;e>0&&(n[e-1]===` `||n[e-1]===`	`);)e--;n=n.slice(0,e)+r+n.slice(t.end)}else n=it(n,r)}}if(i.length>0){let e=Math.max(40,Math.min(100,Math.round(t.assessment?.passMark??80))),r=t.assessment?.summary!==!1,a=!!t.assessment?.requireAll,o=`  (:assessment :pass-mark ${e} :summary ${r?`true`:`false`}${a?` :require-all true`:``})`;n=it(n,o);let s=`  (:interactive
    (:checkpoints
${i.map((e,t)=>{let n=Number.isFinite(e.t)?Math.max(.08,Math.min(.95,Number(e.t))):Math.round((t+1)/(i.length+1)*100)/100,r=Number.isFinite(e.rewindTo)?Math.max(0,Math.min(.9,Number(e.rewindTo))):Math.max(0,Math.round((n-.25)*100)/100),a=(e.options||[`Option A`,`Option B`,`Option C`]).slice(0,4),o=Math.max(0,Math.min(a.length-1,Math.round(e.answer||0))),s=a.map(e=>`"${q(e||`Choice`)}"`).join(` `);return`      (:checkpoint :t ${n.toFixed(2)} :title "${q(e.title||`Check ${t+1}`)}" :topic "${q(e.topic||e.title||`Topic ${t+1}`)}" :prompt "${q(e.prompt)}" :options (${s}) :answer ${o} :rewind-to ${r.toFixed(2)} :explanation "${q(e.explanation||`Review the key concept on stage.`)}")`}).join(`
`)}))`;n=it(n,s)}let u=[];for(let e of o){let t=nt(e,c);t&&u.push(t)}let{svg:d,gestureLines:f}=function(e){let t=e.map(e=>({label:String(e.label||``).trim().slice(0,22),cartridgeId:ce(e.cartridgeId||``,``)})).filter(e=>e.label&&e.cartridgeId).slice(0,3);if(!t.length)return{svg:``,gestureLines:[]};let n=[],r=[],i=t.length*114+(t.length-1)*6,a=Math.max(16,784-i);return t.forEach((e,t)=>{let i=a+t*120,o=`studio-link-${t}`;n.push(`    <g id="${o}" role="button" tabindex="0" style="cursor:pointer"><rect x="${i}" y="52" width="114" height="20" rx="10" fill="#0c2440" stroke="#38bdf8" stroke-width="1"/><text x="${i+57}" y="65" text-anchor="middle" font-family="system-ui,sans-serif" font-size="9.5" font-weight="800" fill="#bae6fd" pointer-events="none">↗ ${function(e){return String(e??``).replace(/&/g,`&amp;`).replace(/</g,`&lt;`).replace(/>/g,`&gt;`).replace(/"/g,`&quot;`).replace(/'/g,`&#39;`)}(e.label.slice(0,15))}</text></g>`),r.push(`(:clickable :target "#${o}" (:action "load-cartridge" :id "${q(e.cartridgeId)}"))`)}),{svg:`  <!-- Lumina v2.7.0 Cross-Cartridge Next-Step Links -->
  <g id="studio-cross-links-layer">
${n.join(`
`)}
  </g>`,gestureLines:r}}(s);if(d&&r.includes(`</svg>`)){r=r.replace(`</svg>`,`${d}
</svg>`);for(let e of f)u.push(l.clickPatch?e.replace(`(:action "load-cartridge"`,`(:seq (:tone "${q(l.clickPatch)}") (:action "load-cartridge"`).replace(/\)\)$/,`)))`):e)}c!==`silent`&&l.successPatch&&(i.length>0||o.length>0||t.audio?.theme)&&u.push(`(:key :code "m" :tone "${q(l.successPatch)}")`),u.length>0&&(n=function(e,t){let n=t.filter(Boolean);if(!n.length)return e;let{start:r,end:i}=rt(e,`gestures`);if(r>=0&&i>r){let t=i-1,r=e.slice(0,t).replace(/\s*$/,``),a=e.slice(t);return`${r}
${n.map(e=>`    ${e}`).join(`
`)}${a}`}return it(e,`  (:gestures
${n.map(e=>`    ${e}`).join(`
`)})`)}(n,u));let p=[`Lumina v${ae}`];return i.length>0&&p.push(`${i.length} checkpoint${i.length===1?``:`s`}`),a.length>0&&p.push(`${a.length} motion${a.length===1?``:`s`}`),o.length>0&&p.push(`${o.length} click action${o.length===1?``:`s`}`),s.length>0&&p.push(`${s.length} link${s.length===1?``:`s`}`),{...e,astText:n,svgText:r,stats:`${e.stats} • ${p.join(` • `)}`}}(t,e)}export{O as C,v as S,ie as _,ot as a,P as b,ct as c,at as d,ue as f,ne as g,B as h,nn as i,Y as l,r as m,ut as n,st as o,z as p,dt as r,lt as s,rn as t,oe as u,t as v,I as x,n as y};