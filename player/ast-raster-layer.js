(function(e){"use strict";let t=12e3,n=Object.freeze({LOW:.5,MED:.75,HIGH:1}),r=Object.freeze({LOW:.35,MED:.7,HIGH:1}),i=Object.freeze({"wave-interference":`
      vec2 uv = (v_uv - 0.5) * vec2(u_res.x / max(1.0, u_res.y), 1.0);
      float freq = mix(10.0, 48.0, clamp(u_p0, 0.0, 1.0));
      float sep = mix(0.06, 0.44, clamp(u_p1, 0.0, 1.0));
      float damp = mix(0.4, 2.6, clamp(u_p2, 0.0, 1.0));
      float speed = mix(1.0, 7.0, clamp(u_p3, 0.0, 1.0));
      float d1 = length(uv - vec2(-sep, 0.0));
      float d2 = length(uv - vec2( sep, 0.0));
      float w1 = sin(d1 * freq - u_time * speed) * exp(-d1 * damp);
      float w2 = sin(d2 * freq - u_time * speed) * exp(-d2 * damp);
      float sum = (w1 + w2) * 0.5;
      float energy = clamp(abs(sum) * 1.45, 0.0, 1.0);
      vec3 cPos = vec3(0.10, 0.78, 0.98);
      vec3 cNeg = vec3(0.95, 0.32, 0.62);
      vec3 cBg  = vec3(0.03, 0.06, 0.14);
      vec3 col = mix(cBg, sum >= 0.0 ? cPos : cNeg, energy);
      col += vec3(0.95, 0.98, 1.0) * smoothstep(0.76, 1.0, energy) * 0.45;
      float sDot = smoothstep(0.022, 0.008, min(d1, d2));
      col = mix(col, vec3(1.0, 0.92, 0.45), sDot);
      fragColor = vec4(col, 1.0);
    `,mandelbrot:`
      vec2 uv = (v_uv - 0.5) * vec2(u_res.x / max(1.0, u_res.y), 1.0);
      float zoom = pow(2.0, mix(0.0, 6.5, clamp(u_p0, 0.0, 1.0)));
      vec2 center = vec2(-0.7436 + (u_p1 - 0.5) * 0.6, 0.1318 + (u_p2 - 0.5) * 0.5);
      vec2 c = center + uv * (2.4 / zoom);
      vec2 z = vec2(0.0);
      float iter = 0.0;
      const float MAX_I = 72.0;
      for (int i = 0; i < 72; i++) {
        if (dot(z, z) > 4.0) break;
        z = vec2(z.x * z.x - z.y * z.y, 2.0 * z.x * z.y) + c;
        iter += 1.0;
      }
      if (iter >= MAX_I) {
        fragColor = vec4(0.02, 0.03, 0.08, 1.0);
      } else {
        float sm = iter - log2(log2(max(1.0001, dot(z, z)))) + 4.0;
        float h = sm * 0.085 + u_time * 0.12 + u_p3 * 3.14;
        vec3 col = 0.52 + 0.48 * cos(h + vec3(0.0, 1.8, 3.6));
        fragColor = vec4(col * 0.92, 1.0);
      }
    `,"magnetic-field":`
      vec2 uv = (v_uv - 0.5) * vec2(u_res.x / max(1.0, u_res.y), 1.0);
      float ang = (u_p1 - 0.5) * 3.14159 + u_time * mix(0.0, 1.2, clamp(u_p3, 0.0, 1.0));
      vec2 dir = vec2(cos(ang), sin(ang));
      vec2 nPos = dir * 0.22;
      vec2 sPos = -dir * 0.22;
      vec2 rN = uv - nPos;
      vec2 rS = uv - sPos;
      float dN = max(0.035, length(rN));
      float dS = max(0.035, length(rS));
      vec2 B = rN / (dN * dN * dN) - rS / (dS * dS * dS);
      float mag = length(B);
      float flux = atan(B.y, B.x);
      float lines = 0.5 + 0.5 * sin(flux * mix(8.0, 22.0, clamp(u_p0, 0.0, 1.0)) + log(mag + 1.0) * 5.0 - u_time * 2.0);
      float glow = clamp(log(mag * mix(0.02, 0.14, clamp(u_p2, 0.0, 1.0)) + 1.0) * 0.42, 0.0, 1.0);
      vec3 col = mix(vec3(0.03, 0.05, 0.12), vec3(0.15, 0.72, 0.98), glow);
      col += vec3(0.95, 0.78, 0.28) * pow(lines, 6.0) * glow * 0.85;
      col = mix(col, vec3(0.96, 0.25, 0.36), smoothstep(0.055, 0.032, dN));
      col = mix(col, vec3(0.22, 0.55, 0.98), smoothstep(0.055, 0.032, dS));
      fragColor = vec4(col, 1.0);
    `,"plasma-field":`
      vec2 uv = v_uv * mix(3.0, 9.0, clamp(u_p0, 0.0, 1.0));
      float spd = mix(0.4, 2.8, clamp(u_p3, 0.0, 1.0));
      float v = sin(uv.x + u_time * spd)
              + sin(uv.y * 1.3 - u_time * spd * 0.8)
              + sin((uv.x + uv.y) * 0.9 + u_time * spd * 0.6)
              + sin(length(uv - vec2(2.5, 1.8)) * 1.4 - u_time * spd);
      float n = 0.5 + 0.5 * sin(v * 1.2 + u_p1 * 4.0);
      vec3 col = 0.45 + 0.45 * cos(vec3(0.0, 2.1, 4.2) + n * 4.2 + u_p2 * 2.5);
      fragColor = vec4(col * 0.85, 1.0);
    `,"fluid-ripples":`
      vec2 uv = (v_uv - 0.5) * vec2(u_res.x / max(1.0, u_res.y), 1.0);
      float f = mix(12.0, 40.0, clamp(u_p0, 0.0, 1.0));
      float t = u_time * mix(1.0, 5.0, clamp(u_p3, 0.0, 1.0));
      float acc = 0.0;
      for (int i = 0; i < 4; i++) {
        float fi = float(i);
        vec2 o = vec2(cos(fi * 1.57 + t * 0.25), sin(fi * 1.57 + t * 0.2)) * mix(0.08, 0.34, clamp(u_p1, 0.0, 1.0));
        float d = length(uv - o);
        acc += sin(d * f - t) / (1.0 + d * 6.0);
      }
      float e = clamp(0.5 + acc * 0.38, 0.0, 1.0);
      vec3 col = mix(vec3(0.02, 0.08, 0.18), vec3(0.14, 0.88, 0.94), e);
      col += vec3(0.95, 0.98, 1.0) * smoothstep(0.82, 0.98, e) * 0.5;
      fragColor = vec4(col, 1.0);
    `}),a=Object.freeze({"orbit-galaxy":1,"kinetic-gas":1,vortex:1,fountain:1,"stadium-confetti":1});function o(e,t,n){let r=Number(e);return Number.isFinite(r)?r<t?t:r>n?n:r:t}function s(e){let t=String(e||`#38bdf8`).replace(`#`,``).trim();return t.length===3?[parseInt(t[0]+t[0],16)/255,parseInt(t[1]+t[1],16)/255,parseInt(t[2]+t[2],16)/255]:t.length>=6?[parseInt(t.slice(0,2),16)/255,parseInt(t.slice(2,4),16)/255,parseInt(t.slice(4,6),16)/255]:[.22,.74,.97]}function c(e,t,n){let r=e.createShader(e.VERTEX_SHADER),i=e.createShader(e.FRAGMENT_SHADER);if(!r||!i)return null;if(e.shaderSource(r,t),e.compileShader(r),!e.getShaderParameter(r,e.COMPILE_STATUS)||(e.shaderSource(i,n),e.compileShader(i),!e.getShaderParameter(i,e.COMPILE_STATUS)))return e.deleteShader(r),e.deleteShader(i),null;let a=e.createProgram();return e.attachShader(a,r),e.attachShader(a,i),e.linkProgram(a),e.deleteShader(r),e.deleteShader(i),e.getProgramParameter(a,e.LINK_STATUS)?a:(e.deleteProgram(a),null)}function l(e,n){if(!e||typeof e!=`object`)return null;let r=String(e.mode||`shader`).toLowerCase(),i=String(e.preset||(r===`tilemap`?`tilemap`:r===`particles`?`orbit-galaxy`:`wave-interference`)).toLowerCase(),a=typeof e.uniforms==`string`?e.uniforms.split(/[\s,]+/).map(e=>e.trim()).filter(Boolean).slice(0,8):Array.isArray(e.uniforms)?e.uniforms.map(String).slice(0,8):[],c=typeof e.palette==`string`?e.palette.split(/[\s,]+/).map(e=>e.trim()).filter(Boolean):Array.isArray(e.palette)&&e.palette.length>0?e.palette.map(String):[`#38bdf8`,`#a855f7`,`#fbbf24`,`#34d399`,`#f43f5e`],l=c.map(s),u=c.length>0?c:[`#38bdf8`,`#a855f7`,`#fbbf24`,`#34d399`,`#f43f5e`];return{id:String(e.id||`raster_${n+1}`),mode:r,preset:i,presetVar:e.presetVar?String(e.presetVar):``,modeVar:e.modeVar?String(e.modeVar):``,z:String(e.z||`under`).toLowerCase()===`over`?`over`:`under`,opacity:o(e.opacity===void 0?1:e.opacity,0,1),opacityVar:e.opacityVar?String(e.opacityVar):``,width:Math.round(o(e.width===void 0?800:e.width,64,1920)),height:Math.round(o(e.height===void 0?480:e.height,64,1080)),count:Math.round(o(e.count===void 0?4e3:e.count,64,t)),countVar:e.countVar?String(e.countVar):``,speedVar:e.speedVar?String(e.speedVar):``,uniforms:a,paletteRgb:l,paletteCss:u,glsl:typeof e.glsl==`string`?e.glsl:``,blend:String(e.blend||`normal`),tileSize:Math.round(o(e.tileSize===void 0?8:e.tileSize,4,32)),tiles:typeof e.tiles==`string`?e.tiles.trim().split(/[\s,]+/).filter(Boolean):Array.isArray(e.tiles)?e.tiles:[],mapRows:typeof e.map==`string`?e.map.trim().split(/\n|;/).map(e=>e.trim()).filter(Boolean):Array.isArray(e.map)?e.map:[],mapVar:e.mapVar?String(e.mapVar):``}}function u(e){let n=Math.min(t,Math.max(64,e|0)),r={cap:n,px:new Float32Array(n),py:new Float32Array(n),vx:new Float32Array(n),vy:new Float32Array(n),phase:new Float32Array(n),size:new Float32Array(n),colIdx:new Uint8Array(n),vboData:new Float32Array(n*6)},i=0x9e3779b9,a=()=>(i=Math.imul(i,1664525)+0x3c6ef35f>>>0)/0xffffffff;for(let e=0;e<n;e++){let t=e%4,n=.04+a()**.72*.44,i=Math.PI*.5*t+n*7.2+(a()-.5)*.55;r.px[e]=.5+Math.cos(i)*n*.72,r.py[e]=.5+Math.sin(i)*n,r.vx[e]=(a()-.5)*.22,r.vy[e]=(a()-.5)*.22,r.phase[e]=i,r.size[e]=1.6+a()*2.8,r.colIdx[e]=e%5}return r}function d(e,t,n,r,i,a,s,c,l){let u=Math.min(e.cap,n|0),d=e.px,f=e.py,p=e.vx,m=e.vy,h=e.phase,g=e.size,_=e.colIdx,v=e.vboData,y=l.length||1,b=.25+o(c,0,1)*2.4,x=o(r,.001,.05)*b;if(t===`orbit-galaxy`){let e=.55+o(i,0,1)*1.9,t=.08+o(a,0,1)*.35;for(let n=0;n<u;n++){let r=d[n]-.5,i=f[n]-.5,a=Math.sqrt(r*r+i*i)+.025,o=e/(a*3.8+.22)*x,s=Math.cos(o),c=Math.sin(o),u=r*s-i*c,p=r*c+i*s,m=1+Math.sin(h[n]+a*9)*t*x*.35;d[n]=.5+u*m,f[n]=.5+p*m,(d[n]<.01||d[n]>.99||f[n]<.01||f[n]>.99)&&(d[n]=.5+r*.5,f[n]=.5+i*.5);let b=l[_[n]%y],S=n*6;v[S]=d[n],v[S+1]=f[n],v[S+2]=g[n]*(.7+(1-Math.min(1,a*2))*.75),v[S+3]=b[0],v[S+4]=b[1],v[S+5]=b[2]}return u}if(t===`vortex`){let e=2+o(i,0,1)*6,t=.3+o(a,0,1)*1.4;for(let n=0;n<u;n++){let r=d[n],i=f[n],a=Math.sin(i*e+h[n]*.15)*Math.cos(r*e)*6.283,o=.5-r,s=.5-i;r+=(Math.cos(a)*.16*t-s*.55)*x,i+=(Math.sin(a)*.16*t+o*.55)*x,r<0?r+=1:r>1&&--r,i<0?i+=1:i>1&&--i,d[n]=r,f[n]=i;let c=l[_[n]%y],u=n*6;v[u]=r,v[u+1]=i,v[u+2]=g[n],v[u+3]=c[0],v[u+4]=c[1],v[u+5]=c[2]}return u}let S=t===`fountain`?.45+a*.9:t===`stadium-confetti`?.16:0,C=t===`kinetic-gas`?.45+o(i,0,1)*2.2:1;for(let e=0;e<u;e++){let n=d[e]+p[e]*x*C,r=f[e]+m[e]*x*C;m[e]+=S*x,n<.01?(n=.01,p[e]=Math.abs(p[e])):n>.99&&(n=.99,p[e]=-Math.abs(p[e])),r<.01?(r=.01,m[e]=Math.abs(m[e])):r>.99&&(t===`fountain`?(n=.5+p[e]*.08,r=.94,m[e]=-(.45+e%17*.025)):t===`stadium-confetti`?(r=.02,m[e]=.08+e%11*.015):(r=.99,m[e]=-Math.abs(m[e]))),d[e]=n,f[e]=r;let i=l[_[e]%y],a=e*6;v[a]=n,v[a+1]=r,v[a+2]=g[e],v[a+3]=i[0],v[a+4]=i[1],v[a+5]=i[2]}return u}class f{constructor(e){this.engine=e||null,this.layers=[],this.elapsedSec=0,this.frameCount=0,this._uniformBuf=new Float32Array(8)}_readUniforms(e){let t=this._uniformBuf,n=this.engine&&this.engine.vars||{},r=this.engine&&this.engine.scene&&this.engine.scene.vars||{};for(let i=0;i<8;i++){let a=e.uniforms[i];if(!a){t[i]=.5;continue}let s=Number(n[a]);if(!Number.isFinite(s)){t[i]=.5;continue}let c=r[a];c&&typeof c==`object`&&typeof c.min==`number`&&typeof c.max==`number`&&c.max>c.min?t[i]=o((s-c.min)/(c.max-c.min),0,1):t[i]=s}return t}_resolveModeAndPreset(e){let t=this.engine&&this.engine.vars||{},n=e.mode,r=e.preset;if(e.modeVar&&t[e.modeVar]!==void 0){let r=t[e.modeVar];typeof r==`string`&&r.trim()&&(n=r.trim().toLowerCase())}if(e.presetVar&&t[e.presetVar]!==void 0){let n=t[e.presetVar];if(typeof n==`string`&&n.trim())r=n.trim().toLowerCase();else if(typeof n==`number`&&Number.isFinite(n)){let e=Math.max(0,Math.round(n)),t=[`wave-interference`,`orbit-galaxy`,`magnetic-field`,`mandelbrot`,`vortex`,`fluid-ripples`,`kinetic-gas`,`plasma-field`];r=t[e%t.length]}}return n!==`tilemap`&&(a[r]?n=`particles`:i[r]&&(n=`shader`)),{mode:n,preset:r}}_getQualityKey(){let e=this.engine&&this.engine.renderQuality?String(this.engine.renderQuality).toUpperCase():`HIGH`;return n[e]?e:`HIGH`}_resolvePoolCapacity(e){let n=e.count,r=this.engine&&this.engine.scene&&this.engine.scene.vars||{};if(e.countVar&&r[e.countVar]&&typeof r[e.countVar]==`object`){let i=Number(r[e.countVar].max);Number.isFinite(i)&&i>n&&(n=Math.round(o(i,64,t)))}return n}_resolveHtmlHost(e,t){let n=e=>!!(e&&(e.namespaceURI===`http://www.w3.org/2000/svg`||typeof e.tagName==`string`&&/^(?:svg|g)$/i.test(e.tagName))),r=t||null;!r&&e&&(n(e)?r=typeof e.tagName==`string`&&e.tagName.toLowerCase()===`svg`?e:e.ownerSVGElement||(typeof e.closest==`function`?e.closest(`svg`):null):typeof e.querySelector==`function`&&(r=e.querySelector(`svg`)));let i=e||null;return n(i)?i=r&&(r.parentElement||r.parentNode)||(i.parentElement&&!n(i.parentElement)?i.parentElement:null)||(typeof document<`u`&&typeof document.getElementById==`function`?document.getElementById(`player-stage`):null):!i&&r&&(i=r.parentElement||r.parentNode||null),{host:i,svgEl:r}}_createLayerInstance(e,t,n){let r=this._resolvePoolCapacity(e),i={spec:e,canvas:null,gl:null,ctx2d:null,backend:`headless`,shaderPrograms:new Map,particleProg:null,particleVbo:null,pool:u(r),imgData:null,imgU32:null,lastActiveCount:0,lastMode:e.mode,lastPreset:e.preset,lastMapKey:``},{host:a,svgEl:o}=this._resolveHtmlHost(t,n);if(a&&typeof document<`u`&&typeof document.createElement==`function`){a.style&&(!a.style.position||a.style.position===`static`)&&(a.style.position=`relative`);let t=document.createElement(`canvas`);if(t.setAttribute(`data-ast-raster-layer`,e.id),t.width=e.width,t.height=e.height,t.style.position=`absolute`,t.style.inset=`0`,t.style.width=`100%`,t.style.height=`100%`,t.style.objectFit=`contain`,t.style.pointerEvents=`none`,t.style.opacity=String(e.opacity),t.style.zIndex=e.z===`over`?`3`:`1`,e.mode===`tilemap`&&(t.style.imageRendering=`pixelated`),o&&o.style&&(o.style.position=`relative`,o.style.zIndex=`2`,o.style.background=`transparent`),e.z===`under`&&o&&o.parentNode===a?a.insertBefore(t,o):a.appendChild(t),i.canvas=t,e.mode!==`tilemap`&&typeof t.getContext==`function`){let e=null;try{e=t.getContext(`webgl2`,{alpha:!0,antialias:!1,depth:!1,preserveDrawingBuffer:!1,powerPreference:`high-performance`})}catch{e=null}if(e){i.gl=e,i.backend=`webgl2`;let t=c(e,`#version 300 es
    precision highp float;
    layout(location = 0) in vec2 a_pos;
    layout(location = 1) in float a_size;
    layout(location = 2) in vec3 a_col;
    uniform float u_dpr;
    out vec3 v_col;
    void main() {
      v_col = a_col;
      gl_Position = vec4(a_pos.x * 2.0 - 1.0, 1.0 - a_pos.y * 2.0, 0.0, 1.0);
      gl_PointSize = max(1.0, a_size * u_dpr);
    }
  `,`#version 300 es
    precision mediump float;
    in vec3 v_col;
    out vec4 fragColor;
    void main() {
      vec2 d = gl_PointCoord - 0.5;
      float r2 = dot(d, d);
      if (r2 > 0.25) discard;
      float alpha = smoothstep(0.25, 0.03, r2);
      fragColor = vec4(v_col, alpha * 0.92);
    }
  `);t&&(i.particleProg=t,i.particleVbo=e.createBuffer())}}if(!i.gl&&typeof t.getContext==`function`)try{i.ctx2d=t.getContext(`2d`),i.ctx2d&&(i.backend=`canvas2d`)}catch{i.ctx2d=null}}return i}_getShaderProgram(e,t){let n=e.gl;if(!n)return null;let r=e.spec.glsl?`__custom__`:t;if(e.shaderPrograms.has(r))return e.shaderPrograms.get(r);let a=c(n,`#version 300 es
    precision highp float;
    out vec2 v_uv;
    void main() {
      vec2 p = vec2((gl_VertexID == 1) ? 3.0 : -1.0, (gl_VertexID == 2) ? 3.0 : -1.0);
      v_uv = p * 0.5 + 0.5;
      gl_Position = vec4(p, 0.0, 1.0);
    }
  `,function(e){let t=String(e||i[`wave-interference`]);return t.includes(`#version`)?t:`#version 300 es
      precision highp float;
      in vec2 v_uv;
      uniform float u_time;
      uniform vec2 u_res;
      uniform float u_quality;
      uniform float u_p0;
      uniform float u_p1;
      uniform float u_p2;
      uniform float u_p3;
      uniform float u_p4;
      uniform float u_p5;
      uniform float u_p6;
      uniform float u_p7;
      out vec4 fragColor;
      void main() {
        ${t}
      }
    `}(e.spec.glsl||i[t]||i[`wave-interference`]));return e.shaderPrograms.set(r,a),a}_renderShaderSoftware(e,t,n,r){let i=e.ctx2d;if(!i||!e.canvas)return;(e.canvas.width!==160||e.canvas.height!==96)&&(e.canvas.width=160,e.canvas.height=96,e.imgData=null),e.imgData||(e.imgData=i.createImageData(160,96),e.imgU32=new Uint32Array(e.imgData.data.buffer));let a=e.imgU32,o=10+n[0]*34,s=.08+n[1]*.36,c=1+n[3]*5;for(let e=0;e<96;e++){let i=e/96-.5,l=e*160;for(let u=0;u<160;u++){let d=(u/160-.5)*(160/96),f=10,p=18,m=38;if(t===`mandelbrot`){let e=2**(n[0]*4.5),t=-.7436+(n[1]-.5)*.5+2.4/e*d,a=.1318+(n[2]-.5)*.4+2.4/e*i,o=0,s=0,c=0;for(;o*o+s*s<=4&&c<28;){let e=o*o-s*s+t;s=2*o*s+a,o=e,c++}if(c<28){let e=c*.25+r*.3;f=Math.round((.5+.48*Math.cos(e))*255),p=Math.round((.5+.48*Math.cos(e+1.8))*255),m=Math.round((.5+.48*Math.cos(e+3.6))*255)}}else if(t===`magnetic-field`){let e=(n[1]-.5)*Math.PI+r*(n[3]*1.2),t=Math.cos(e)*.22,a=Math.sin(e)*.22,o=d-t,s=i-a,c=d+t,l=i+a,u=Math.max(.035,Math.hypot(o,s)),h=Math.max(.035,Math.hypot(c,l)),g=1/(u*u*u),_=1/(h*h*h),v=o*g-c*_,y=s*g-l*_,b=Math.hypot(v,y),x=.5+.5*Math.sin(Math.atan2(y,v)*(8+n[0]*14)+Math.log(b+1)*5-r*2),S=Math.min(1,Math.log(b*(.02+n[2]*.12)+1)*.42),C=x**5*S*.85;f=Math.min(255,Math.round((.03+.12*S+.95*C)*255)),p=Math.min(255,Math.round((.05+.67*S+.78*C)*255)),m=Math.min(255,Math.round((.12+.86*S+.28*C)*255)),u<.05?(f=245,p=64,m=92):h<.05&&(f=56,p=140,m=250)}else if(t===`plasma-field`){let t=u/160*(3+n[0]*6),i=e/96*(3+n[0]*6),a=.4+n[3]*2.4,o=Math.sin(t+r*a)+Math.sin(i*1.3-r*a*.8)+Math.sin((t+i)*.9+r*a*.6),s=.5+.5*Math.sin(o*1.2+n[1]*4);f=Math.round((.45+.45*Math.cos(s*4.2+n[2]*2.5))*217),p=Math.round((.45+.45*Math.cos(2.1+s*4.2+n[2]*2.5))*217),m=Math.round((.45+.45*Math.cos(4.2+s*4.2+n[2]*2.5))*217)}else{let e=Math.hypot(d+s,i),t=Math.hypot(d-s,i),n=(Math.sin(e*o-r*c)+Math.sin(t*o-r*c))*.5,a=Math.min(1,Math.abs(n)*1.35);n>=0?(f=Math.round(10+a*40),p=Math.round(18+a*210),m=Math.round(38+a*215)):(f=Math.round(10+a*235),p=Math.round(18+a*75),m=Math.round(38+a*145))}a[l+u]=255<<24|m<<16|p<<8|f}}i.putImageData(e.imgData,0,0)}_renderTilemap(e,t){let n=e.ctx2d,r=e.spec,i=r.mapRows,a=`__static__`;if(r.mapVar&&t&&typeof t[r.mapVar]==`string`&&t[r.mapVar].trim()&&(a=t[r.mapVar].trim(),i=a.split(/\n|;/).map(e=>e.trim()).filter(Boolean)),!n||!e.canvas||!i.length||e.lastMapKey===a)return;e.lastMapKey=a;let o=r.tileSize,s=i.length,c=i[0].length,l=Math.max(16,c*o),u=Math.max(16,s*o);(e.canvas.width!==l||e.canvas.height!==u)&&(e.canvas.width=l,e.canvas.height=u),n.clearRect(0,0,l,u);let d=r.paletteCss;for(let e=0;e<s;e++){let t=i[e];for(let i=0;i<t.length;i++){let a=parseInt(t[i],16);if(!Number.isFinite(a))continue;let s=r.tiles[a];if(!s)n.fillStyle=d[a%d.length],n.fillRect(i*o,e*o,o,o);else for(let t=0;t<o;t++)for(let r=0;r<o;r++){let a=parseInt(s[t*o+r],16);a&&(n.fillStyle=d[a%d.length],n.fillRect(i*o+r,e*o+t,1,1))}}}}mount(e,t,n){if(this.unmount(),!e||!Array.isArray(e.rasterLayers)||e.rasterLayers.length===0)return!1;this.elapsedSec=0,this.frameCount=0;for(let r=0;r<e.rasterLayers.length;r++){let i=l(e.rasterLayers[r],r);i&&this.layers.push(this._createLayerInstance(i,t,n))}return this.layers.length>0&&this.render(.016),this.layers.length>0}hasActive(){return this.layers.length>0}render(e){if(this.layers.length===0)return!1;let t=o(e===void 0?.016:e,0,.05);this.elapsedSec+=t,this.frameCount++;let i=this._getQualityKey(),a=n[i],s=r[i],c=this.engine&&this.engine.vars||{};for(let e=0;e<this.layers.length;e++){let n=this.layers[e],r=n.spec,{mode:i,preset:l}=this._resolveModeAndPreset(r);n.lastMode=i,n.lastPreset=l;let u=r.opacity;if(r.opacityVar&&c[r.opacityVar]!==void 0&&(u=o(c[r.opacityVar],0,1),n.canvas&&(n.canvas.style.opacity=String(u))),u<=.005){n.lastActiveCount=0;continue}let f=this._readUniforms(r);if(i===`tilemap`)this._renderTilemap(n,c);else if(i===`particles`){let e=r.countVar&&Number.isFinite(Number(c[r.countVar]))?Math.round(o(c[r.countVar],64,n.pool.cap)):r.count,i=Math.max(64,Math.min(n.pool.cap,Math.round(e*s)));n.lastActiveCount=d(n.pool,l,i,t,f[0],f[1],f[2],f[3],r.paletteRgb);let u=r.z===`over`;if(n.gl&&n.particleProg&&n.particleVbo){let e=n.gl,t=Math.max(64,Math.round(r.width*a)),o=Math.max(64,Math.round(r.height*a));(n.canvas.width!==t||n.canvas.height!==o)&&(n.canvas.width=t,n.canvas.height=o),e.viewport(0,0,t,o),u?(e.clearColor(0,0,0,0),e.clear(e.COLOR_BUFFER_BIT),e.enable(e.BLEND),e.blendFunc(e.SRC_ALPHA,e.ONE_MINUS_SRC_ALPHA)):(e.clearColor(.02,.04,.1,1),e.clear(e.COLOR_BUFFER_BIT),e.enable(e.BLEND),e.blendFunc(e.SRC_ALPHA,e.ONE)),e.useProgram(n.particleProg);let s=e.getUniformLocation(n.particleProg,`u_dpr`);s&&e.uniform1f(s,a),e.bindBuffer(e.ARRAY_BUFFER,n.particleVbo),e.bufferData(e.ARRAY_BUFFER,n.pool.vboData.subarray(0,i*6),e.STREAM_DRAW),e.enableVertexAttribArray(0),e.vertexAttribPointer(0,2,e.FLOAT,!1,24,0),e.enableVertexAttribArray(1),e.vertexAttribPointer(1,1,e.FLOAT,!1,24,8),e.enableVertexAttribArray(2),e.vertexAttribPointer(2,3,e.FLOAT,!1,24,12),e.drawArrays(e.POINTS,0,i)}else if(n.ctx2d&&n.canvas){let e=n.ctx2d,t=Math.max(64,Math.round(r.width*a)),o=Math.max(64,Math.round(r.height*a));(n.canvas.width!==t||n.canvas.height!==o)&&(n.canvas.width=t,n.canvas.height=o),u?e.clearRect(0,0,t,o):(e.fillStyle=`#050a19`,e.fillRect(0,0,t,o));let s=r.paletteCss,c=n.pool.px,l=n.pool.py,d=n.pool.size,f=n.pool.colIdx,p=Math.min(i,2500);for(let n=0;n<p;n++){e.fillStyle=s[f[n]%s.length];let r=d[n]*a;e.fillRect(c[n]*t,l[n]*o,r,r)}}}else if(n.gl){let e=this._getShaderProgram(n,l);if(e){let t=n.gl,i=Math.max(64,Math.round(r.width*a)),o=Math.max(64,Math.round(r.height*a));(n.canvas.width!==i||n.canvas.height!==o)&&(n.canvas.width=i,n.canvas.height=o),t.viewport(0,0,i,o),t.disable(t.BLEND),t.useProgram(e),t.uniform1f(t.getUniformLocation(e,`u_time`),this.elapsedSec),t.uniform2f(t.getUniformLocation(e,`u_res`),i,o),t.uniform1f(t.getUniformLocation(e,`u_quality`),a);for(let n=0;n<8;n++)t.uniform1f(t.getUniformLocation(e,`u_p${n}`),f[n]);t.drawArrays(t.TRIANGLES,0,3)}}else n.ctx2d&&this._renderShaderSoftware(n,l,f,this.elapsedSec)}return!0}reset(){this.elapsedSec=0;for(let e=0;e<this.layers.length;e++)this.layers[e].pool=u(this.layers[e].pool.cap);return this.render(.016)}unmount(){for(let e=0;e<this.layers.length;e++){let t=this.layers[e];if(t.gl)try{t.particleVbo&&t.gl.deleteBuffer(t.particleVbo),t.particleProg&&t.gl.deleteProgram(t.particleProg);for(let e of t.shaderPrograms.values())e&&t.gl.deleteProgram(e)}catch{}if(t.canvas&&t.canvas.parentNode)try{t.canvas.parentNode.removeChild(t.canvas)}catch{}}this.layers.length=0}getStats(){let e=this.layers[0]||null;return{mounted:this.layers.length>0,layerCount:this.layers.length,backend:e?e.backend:`none`,mode:e?e.lastMode:null,preset:e?e.lastPreset:null,activeParticles:e?e.lastActiveCount:0,frameCount:this.frameCount,elapsedSec:this.elapsedSec}}}let p={version:`1.0.0`,MAX_PARTICLES:t,SHADER_PRESETS:Object.keys(i),PARTICLE_PRESETS:Object.keys(a),normalizeLayerSpec:l,createParticlePool:u,stepParticlePool:d,RasterLayerRuntime:f};e.ASTRasterLayer=p,typeof window<`u`&&(window.ASTRasterLayer=p),typeof module<`u`&&module.exports&&(module.exports=p)})(typeof globalThis<`u`?globalThis:typeof window<`u`?window:this);