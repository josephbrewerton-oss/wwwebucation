const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["assets/nanoBslEnhancer-BkxikNrF.js","assets/rolldown-runtime-BLXQ4ufn.js"])))=>i.map(i=>d[i]);
import{n as e}from"./rolldown-runtime-BLXQ4ufn.js";import{F as t,I as n,T as r,z as i}from"./ai-core-ABXbY853.js";import{A as a,C as o,M as s,N as c,O as l,S as u,b as d,g as f,h as p,k as m,p as h,w as g,x as _}from"./boot-core-CzZS680E.js";var v={wrist:{x:-60,y:80,z:0},palm:{x:-50,y:30,z:10},fingertips:[{id:`A`,name:`Thumb`,x:-95,y:10,z:15},{id:`E`,name:`Index`,x:-75,y:-40,z:18},{id:`I`,name:`Middle`,x:-50,y:-50,z:20},{id:`O`,name:`Ring`,x:-28,y:-42,z:16},{id:`U`,name:`Pinky`,x:-10,y:-25,z:12}]},y={wrist:{x:-85,y:110,z:-10},palm:{x:-70,y:85,z:-5},fingertips:[{id:`A`,name:`Thumb`,x:-80,y:70,z:0},{id:`E`,name:`Index`,x:-65,y:60,z:0},{id:`I`,name:`Middle`,x:-50,y:62,z:0},{id:`O`,name:`Ring`,x:-38,y:68,z:0},{id:`U`,name:`Pinky`,x:-28,y:75,z:0}]},b={x:14,y:46,z:20},x={x:30,y:50,z:16},S={x:48,y:58,z:10},C={A:{letter:`A`,label:`Vowel A (Thumb Tip)`,rule:`Dominant index touches non-dominant thumb tip`,isVowel:!0,activeVowelIndex:0,baseHandMode:`vowel-board`,targetTip:{x:-95,y:10,z:16},targetKnuckle:{x:-35,y:25,z:8},targetWrist:{x:30,y:70,z:-10}},B:{letter:`B`,label:`Consonant B (Two Circles)`,rule:`Both hands join index and thumb into joined double loops`,isVowel:!1,baseHandMode:`mirror`,targetTip:{x:-45,y:-10,z:15},targetKnuckle:{x:10,y:15,z:5},targetWrist:{x:75,y:65,z:-10}},C:{letter:`C`,label:`Consonant C (Curved Arc)`,rule:`Dominant hand curves into a C shape facing non-dominant thumb/index web`,isVowel:!1,baseHandMode:`vowel-board`,targetTip:{x:-65,y:-12,z:15},targetKnuckle:{x:-10,y:10,z:8},targetWrist:{x:55,y:65,z:-10}},D:{letter:`D`,label:`Consonant D (Index Loop)`,rule:`Dominant index and thumb form a circle touching non-dominant index`,isVowel:!1,baseHandMode:`vowel-board`,targetTip:{x:-75,y:-30,z:18},targetKnuckle:{x:-15,y:-5,z:10},targetWrist:{x:50,y:55,z:-10}},E:{letter:`E`,label:`Vowel E (Index Tip)`,rule:`Dominant index touches non-dominant index fingertip`,isVowel:!0,activeVowelIndex:1,baseHandMode:`vowel-board`,targetTip:{x:-75,y:-40,z:18},targetKnuckle:{x:-15,y:-15,z:10},targetWrist:{x:45,y:45,z:-10}},F:{letter:`F`,label:`Consonant F (Crossed Fingers)`,rule:`Dominant index and middle fingers cross over non-dominant index and middle`,isVowel:!1,baseHandMode:`vowel-board`,targetTip:{x:-62,y:-45,z:19},targetKnuckle:{x:-5,y:-18,z:10},targetWrist:{x:55,y:45,z:-10}},G:{letter:`G`,label:`Consonant G (Fist Stack)`,rule:`Dominant fist rests directly on top of non-dominant fist`,isVowel:!1,baseHandMode:`base-hold`,targetTip:{x:-50,y:15,z:15},targetKnuckle:{x:0,y:25,z:10},targetWrist:{x:60,y:70,z:-10}},H:{letter:`H`,label:`Consonant H (Palm Sweep)`,rule:`Dominant open palm brushes along non-dominant palm toward fingertips`,isVowel:!1,baseHandMode:`vowel-board`,targetTip:{x:-50,y:5,z:14},targetKnuckle:{x:5,y:20,z:8},targetWrist:{x:65,y:65,z:-10}},I:{letter:`I`,label:`Vowel I (Middle Tip)`,rule:`Dominant index touches non-dominant middle fingertip`,isVowel:!0,activeVowelIndex:2,baseHandMode:`vowel-board`,targetTip:{x:-50,y:-50,z:20},targetKnuckle:{x:10,y:-20,z:12},targetWrist:{x:65,y:40,z:-10}},J:{letter:`J`,label:`Consonant J (Swoop Stroke)`,rule:`Dominant index touches middle fingertip and swoops into center palm`,isVowel:!1,baseHandMode:`vowel-board`,targetTip:{x:-50,y:-10,z:15},targetKnuckle:{x:15,y:15,z:10},targetWrist:{x:75,y:65,z:-10}},K:{letter:`K`,label:`Consonant K (Hook Knuckle)`,rule:`Dominant index hooks against the side knuckle of non-dominant index`,isVowel:!1,baseHandMode:`vowel-board`,targetTip:{x:-65,y:-18,z:16},targetKnuckle:{x:-8,y:0,z:10},targetWrist:{x:55,y:55,z:-10}},L:{letter:`L`,label:`Consonant L (Palm Rest)`,rule:`Dominant index rests flat across the non-dominant open palm`,isVowel:!1,baseHandMode:`vowel-board`,targetTip:{x:-50,y:20,z:13},targetKnuckle:{x:5,y:25,z:8},targetWrist:{x:65,y:70,z:-10}},M:{letter:`M`,label:`Consonant M (3-Finger Rest)`,rule:`Dominant index, middle, and ring fingers rest flat on non-dominant palm`,isVowel:!1,baseHandMode:`vowel-board`,targetTip:{x:-50,y:22,z:12},targetKnuckle:{x:10,y:28,z:8},targetWrist:{x:70,y:72,z:-10}},N:{letter:`N`,label:`Consonant N (2-Finger Rest)`,rule:`Dominant index and middle fingers rest flat on non-dominant palm`,isVowel:!1,baseHandMode:`vowel-board`,targetTip:{x:-50,y:24,z:12},targetKnuckle:{x:10,y:30,z:8},targetWrist:{x:70,y:74,z:-10}},O:{letter:`O`,label:`Vowel O (Ring Tip)`,rule:`Dominant index touches non-dominant ring fingertip`,isVowel:!0,activeVowelIndex:3,baseHandMode:`vowel-board`,targetTip:{x:-28,y:-42,z:16},targetKnuckle:{x:30,y:-15,z:10},targetWrist:{x:85,y:45,z:-10}},P:{letter:`P`,label:`Consonant P (Circle Stem)`,rule:`Dominant index and thumb form a loop touching vertical non-dominant index`,isVowel:!1,baseHandMode:`vowel-board`,targetTip:{x:-75,y:-22,z:18},targetKnuckle:{x:-18,y:2,z:10},targetWrist:{x:45,y:60,z:-10}},Q:{letter:`Q`,label:`Consonant Q (Thumb Ring)`,rule:`Dominant index and thumb form circle around the base of non-dominant thumb`,isVowel:!1,baseHandMode:`vowel-board`,targetTip:{x:-80,y:15,z:15},targetKnuckle:{x:-20,y:28,z:10},targetWrist:{x:40,y:75,z:-10}},R:{letter:`R`,label:`Consonant R (Hooked Palm)`,rule:`Dominant curved index finger rests curved in the center palm`,isVowel:!1,baseHandMode:`vowel-board`,targetTip:{x:-50,y:20,z:14},targetKnuckle:{x:8,y:26,z:9},targetWrist:{x:68,y:70,z:-10}},S:{letter:`S`,label:`Consonant S (Pinky Hook)`,rule:`Dominant curved pinky hooks around the non-dominant pinky`,isVowel:!1,baseHandMode:`vowel-board`,targetTip:{x:-10,y:-15,z:12},targetKnuckle:{x:45,y:0,z:8},targetWrist:{x:95,y:55,z:-10}},T:{letter:`T`,label:`Consonant T (Side Touch)`,rule:`Dominant index touches the lower outer side of non-dominant hand`,isVowel:!1,baseHandMode:`vowel-board`,targetTip:{x:-20,y:45,z:10},targetKnuckle:{x:38,y:48,z:6},targetWrist:{x:92,y:80,z:-10}},U:{letter:`U`,label:`Vowel U (Pinky Tip)`,rule:`Dominant index touches non-dominant pinky fingertip`,isVowel:!0,activeVowelIndex:4,baseHandMode:`vowel-board`,targetTip:{x:-10,y:-25,z:12},targetKnuckle:{x:45,y:-5,z:8},targetWrist:{x:95,y:50,z:-10}},V:{letter:`V`,label:`Consonant V (Victory Rest)`,rule:`Dominant index and middle spread into a V shape resting on non-dominant palm`,isVowel:!1,baseHandMode:`vowel-board`,targetTip:{x:-50,y:15,z:14},targetKnuckle:{x:10,y:24,z:8},targetWrist:{x:70,y:68,z:-10}},W:{letter:`W`,label:`Consonant W (Interlock)`,rule:`Dominant fingers interlock with non-dominant fingers`,isVowel:!1,baseHandMode:`mirror`,targetTip:{x:-50,y:-15,z:15},targetKnuckle:{x:8,y:5,z:10},targetWrist:{x:65,y:55,z:-10}},X:{letter:`X`,label:`Consonant X (Crossed Index)`,rule:`Dominant index crosses over non-dominant index forming an X`,isVowel:!1,baseHandMode:`vowel-board`,targetTip:{x:-75,y:-25,z:18},targetKnuckle:{x:-15,y:-2,z:10},targetWrist:{x:45,y:55,z:-10}},Y:{letter:`Y`,label:`Consonant Y (Thumb-Index Web)`,rule:`Dominant index rests in the V web between non-dominant thumb and index`,isVowel:!1,baseHandMode:`vowel-board`,targetTip:{x:-80,y:-10,z:16},targetKnuckle:{x:-20,y:8,z:10},targetWrist:{x:40,y:65,z:-10}},Z:{letter:`Z`,label:`Consonant Z (Palm Heel)`,rule:`Dominant bent hand rests along the heel of non-dominant palm`,isVowel:!1,baseHandMode:`vowel-board`,targetTip:{x:-45,y:60,z:10},targetKnuckle:{x:12,y:58,z:6},targetWrist:{x:72,y:85,z:-10}}},w=function(e,t,n){let r=Math.max(0,Math.min(1,n)),i=r*r*(3-2*r);return{x:e.x+(t.x-e.x)*i,y:e.y+(t.y-e.y)*i,z:e.z+(t.z-e.z)*i}};function T(e,t,n=400,r=240){if(typeof window<`u`&&window.AST3DWasmBridge?.isReady){let i=window.AST3DWasmBridge.projectPoint(e.x,e.y,e.z,t,n,r);if(i)return{x:i.x,y:i.y,scale:i.scale,depth:i.z}}let i=t.yaw*Math.PI/180,a=t.pitch*Math.PI/180,o=Math.cos(i),s=Math.sin(i),c=e.x*o+e.z*s,l=e.y,u=-e.x*s+e.z*o,d=Math.cos(a),f=Math.sin(a),p=c,m=l*d-u*f,h=l*f+u*d,g=t.distance||400,_=h+g,v=g/(_>20?_:20);return{x:n+p*v,y:r+m*v,scale:v,depth:h}}function E(e,t){let n=Math.max(0,Math.min(1,t));switch((e||`ease-out`).toLowerCase().replace(/^:/,``)){case`linear`:return n;case`snap`:return n<.2?0:1;case`bounce`:{let e=7.5625,t=2.75,r=n;return r<1/t?e*r*r:r<2/t?(r-=1.5/t,e*r*r+.75):r<2.5/t?(r-=2.25/t,e*r*r+.9375):(r-=2.625/t,e*r*r+.984375)}case`spring`:return n<=0?0:n>=1?1:1-Math.exp(-6.2*n)*Math.cos(6.8*n);case`ease-in`:return n*n;default:return n*n*(3-2*n)}}function D(e,t,n,r,i){let a={x:Number.isFinite(e?.x)?e.x:S.x,y:Number.isFinite(e?.y)?e.y:S.y,z:Number.isFinite(e?.z)?e.z:S.z},o={x:Number.isFinite(t?.x)?t.x:x.x,y:Number.isFinite(t?.y)?t.y:x.y,z:Number.isFinite(t?.z)?t.z:x.z},s={x:Number.isFinite(n?.x)?n.x:b.x,y:Number.isFinite(n?.y)?n.y:b.y,z:Number.isFinite(n?.z)?n.z:b.z},c=s.x-o.x,l=s.y-o.y,u=s.z-o.z;(isNaN(c)||isNaN(l)||isNaN(u)||!isFinite(c)||!isFinite(l)||!isFinite(u))&&(c=b.x-x.x,l=b.y-x.y,u=b.z-x.z),c=Math.max(-45,Math.min(45,c)),l=Math.max(-45,Math.min(45,l)),u=Math.max(-45,Math.min(45,u));let d=Math.hypot(c,l,u)||1,f=Math.min(45,d),p={x:o.x+c/d*f,y:o.y+l/d*f,z:o.z+u/d*f},m=r||`flat-closed`,h=o.x-a.x,g=o.y-a.y,_=o.z-a.z;(isNaN(h)||isNaN(g)||isNaN(_)||!isFinite(h)||!isFinite(g)||!isFinite(_))&&(h=x.x-S.x,g=x.y-S.y,_=x.z-S.z),h=Math.max(-55,Math.min(55,h)),g=Math.max(-55,Math.min(55,g)),_=Math.max(-55,Math.min(55,_));let v=Math.hypot(h,g,_)||1,y=h/v,C=g/v,w=_/v,T=-C*.9,E=y*.9,D=.4,O=Math.hypot(T,E,D)||1,k=T/O,A=E/O,ee=D/O,j=null;if(i){if(typeof i==`string`){let e=i.toLowerCase().replace(/^:/,``);e===`in`?j={x:0,y:0,z:-1}:e===`out`?j={x:0,y:0,z:1}:e===`down`?j={x:0,y:1,z:0}:e===`up`?j={x:0,y:-1,z:0}:e===`side`&&(j={x:-1,y:0,z:0})}else Array.isArray(i)&&i.length>=3?j={x:Number(i[0])||0,y:Number(i[1])||0,z:Number(i[2])||0}:typeof i==`object`&&`x`in i&&(j=i)}let M=0,N=0,P=1;if(j){let e=j.x*y+j.y*C+j.z*w,t=j.x-e*y,n=j.y-e*C,r=j.z-e*w,i=Math.hypot(t,n,r);if(i>.001){M=t/i,N=n/i,P=r/i;let e=C*P-w*N,a=w*M-y*P,o=y*N-C*M,s=Math.hypot(e,a,o)||1;k=e/s,A=a/s,ee=o/s}}else{let e=C*ee-w*A,t=w*k-y*ee,n=y*A-C*k,r=Math.hypot(e,t,n)||1;M=e/r,N=t/r,P=n/r}let F={x:a.x*.5+o.x*.5+k*12,y:a.y*.5+o.y*.5+A*12,z:a.z*.5+o.z*.5+ee*12},I={x:o.x+k*14-y*3,y:o.y+A*14-C*3,z:o.z+ee*14-w*3},L={x:o.x+k*25-y*7,y:o.y+A*25-C*7,z:o.z+ee*25-w*7},R={x:o.x+k*35-y*12,y:o.y+A*35-C*12,z:o.z+ee*35-w*12},te={x:F.x+k*6-y*4,y:F.y+A*6-C*4,z:F.z+8},z={x:F.x+k*16-y*6,y:F.y+A*16-C*6,z:F.z+6},B={x:F.x+k*24-y*8,y:F.y+A*24-C*8,z:F.z+4},ne={x:a.x*.65+o.x*.35-k*10,y:a.y*.65+o.y*.35-A*10,z:a.z*.65+o.z*.35+4},V={x:ne.x+y*12-k*5,y:ne.y+C*12-A*5,z:ne.z+6},H={x:a.x-y*36+k*6,y:a.y-C*36+A*6+28,z:a.z-20},U=p,W=te,G=z,K=B,q={x:o.x*.6+I.x*.4-y*4,y:o.y*.6+I.y*.4-C*4,z:o.z+8};switch(m){case`pinch`:{let e={x:o.x+y*18-M*8,y:o.y+C*18-N*8,z:o.z+w*18-P*8};U=e,q={x:e.x-k*2,y:e.y-A*2,z:e.z+2},W=te,G=z,K=B;break}case`point-l`:U=p,W=te,G=z,K=B,q={x:V.x+y*8-k*20,y:V.y+C*8-A*20,z:V.z+8};break;case`flat`:case`flat-closed`:U=p,W={x:I.x+y*27,y:I.y+C*27,z:I.z+w*27},G={x:L.x+y*24,y:L.y+C*24,z:L.z+w*24},K={x:R.x+y*19,y:R.y+C*19,z:R.z+w*19},q={x:o.x-k*7-y*2,y:o.y-A*7-C*2,z:o.z+4};break;case`spread`:case`flat-spread`:U={x:o.x+y*25-k*8,y:o.y+C*25-A*8,z:o.z+w*25},W={x:I.x+y*28,y:I.y+C*28,z:I.z+w*28},G={x:L.x+y*25+k*8,y:L.y+C*25+A*8,z:L.z+w*25},K={x:R.x+y*21+k*16,y:R.y+C*21+A*16,z:R.z+w*21},q={x:V.x+y*12-k*14,y:V.y+C*12-A*14,z:V.z+8};break;case`claw`:U={x:o.x+y*14-M*12,y:o.y+C*14-N*12,z:o.z+w*14-P*12},W={x:I.x+y*15-M*12,y:I.y+C*15-N*12,z:I.z+w*15-P*12},G={x:L.x+y*14-M*12,y:L.y+C*14-N*12,z:L.z+w*14-P*12},K={x:R.x+y*11-M*12,y:R.y+C*11-N*12,z:R.z+w*11-P*12},q={x:V.x+y*10-M*10,y:V.y+C*10-N*10,z:V.z+w*10-P*10};break;case`c-shape`:U={x:o.x+y*18-M*16,y:o.y+C*18-N*16,z:o.z+w*18-P*16},W={x:I.x+y*19-M*16,y:I.y+C*19-N*16,z:I.z+w*19-P*16},G={x:L.x+y*17-M*16,y:L.y+C*17-N*16,z:L.z+w*17-P*16},K={x:R.x+y*14-M*16,y:R.y+C*14-N*16,z:R.z+w*14-P*16},q={x:V.x+y*6+M*14,y:V.y+C*6+N*14,z:V.z+8};break;case`fist`:U={x:F.x-k*3-y*4,y:F.y-A*3-C*4,z:F.z+8},W=te,G=z,K=B,q={x:o.x+k*6+y*2,y:o.y+A*6+C*2,z:o.z+10};break;case`thumb-up`:U={x:F.x-k*3-y*4,y:F.y-A*3-C*4,z:F.z+8},W=te,G=z,K=B,q={x:V.x+y*10-k*16,y:V.y+C*10-A*16-14,z:V.z+10};break;case`v`:U={x:o.x+y*25-k*6,y:o.y+C*25-A*6,z:o.z+w*25},W={x:I.x+y*26+k*6,y:I.y+C*26+A*6,z:I.z+w*26},G=z,K=B,q={x:L.x-y*2,y:L.y-C*2,z:L.z+8};break;case`asl-f`:U={x:o.x+y*11-k*4-M*10,y:o.y+C*11-A*4-N*10,z:o.z+w*11-P*10},q={x:U.x+1,y:U.y+1,z:U.z+1},W={x:I.x+y*27-+k,y:I.y+C*27-+A,z:I.z+w*27},G={x:L.x+y*25+k*5,y:L.y+C*25+A*5,z:L.z+w*25},K={x:R.x+y*21+k*11,y:R.y+C*21+A*11,z:R.z+w*21};break;case`asl-i`:U={x:F.x-k*3-y*4,y:F.y-A*3-C*4,z:F.z+8},W=te,G=z,K={x:R.x+y*23+k*3,y:R.y+C*23+A*3,z:R.z+w*23},q={x:I.x+k*2+y*2,y:I.y+A*2+C*2,z:I.z+9};break;case`asl-y`:U={x:F.x-k*3-y*4,y:F.y-A*3-C*4,z:F.z+8},W=te,G=z,K={x:R.x+y*22+k*12,y:R.y+C*22+A*12,z:R.z+w*22},q={x:V.x+y*10-k*18,y:V.y+C*10-A*18,z:V.z+8};break;case`asl-k`:U={x:o.x+y*26-k*2,y:o.y+C*26-A*2,z:o.z+w*26},W={x:I.x+y*18+k*3-M*14,y:I.y+C*18+A*3-N*14,z:I.z+w*18-P*14},G=z,K=B,q={x:I.x+y*8-k*2-M*4,y:I.y+C*8-A*2-N*4,z:I.z+w*8+4};break;case`asl-m`:U={x:F.x-k*3+y*2-M*6,y:F.y-A*3+C*2-N*6,z:F.z+10},W={x:F.x+k*1+y*2-M*6,y:F.y+A*1+C*2-N*6,z:F.z+10},G={x:F.x+k*5+y*1-M*6,y:F.y+A*5+C*1-N*6,z:F.z+10},K=B,q={x:R.x-k*2+y*1,y:R.y-A*2+C*1,z:R.z+6};break;case`asl-n`:U={x:F.x-k*3+y*2-M*6,y:F.y-A*3+C*2-N*6,z:F.z+10},W={x:F.x+k*2+y*2-M*6,y:F.y+A*2+C*2-N*6,z:F.z+10},G=z,K=B,q={x:L.x-k*2+y*1,y:L.y-A*2+C*1,z:L.z+7};break;case`asl-r`:U={x:o.x+y*25+k*4,y:o.y+C*25+A*4,z:o.z+w*25+2},W={x:I.x+y*25-k*4,y:I.y+C*25-A*4,z:I.z+w*25-1},G=z,K=B,q={x:L.x-y*2,y:L.y-C*2,z:L.z+8};break;case`asl-t`:U={x:F.x-k*4-y*2,y:F.y-A*4-C*2,z:F.z+9},W=te,G=z,K=B,q={x:o.x+k*3+y*6-M*4,y:o.y+A*3+C*6-N*4,z:o.z+11};break;case`asl-w`:U={x:o.x+y*25-k*7,y:o.y+C*25-A*7,z:o.z+w*25},W={x:I.x+y*27,y:I.y+C*27,z:I.z+w*27},G={x:L.x+y*25+k*7,y:L.y+C*25+A*7,z:L.z+w*25},K=B,q={x:R.x-k*2-y,y:R.y-A*2-C,z:R.z+9};break;case`asl-x`:U={x:o.x+y*12-M*14,y:o.y+C*12-N*14,z:o.z+w*12-P*14},W=te,G=z,K=B,q={x:I.x-k*2+y*1,y:I.y-A*2+C*1,z:I.z+8};break;default:U=p,W=te,G=z,K=B}let J=(e,t)=>({x:Number.isFinite(e.x)?e.x:t.x,y:Number.isFinite(e.y)?e.y:t.y,z:Number.isFinite(e.z)?e.z:t.z});return{wrist:J(a,S),knuckleIndex:J(o,x),tipIndex:J(U,p),palm:J(F,o),kMid:J(I,o),kRing:J(L,o),kPinky:J(R,o),tipMid:J(W,te),tipRing:J(G,z),tipPinky:J(K,B),thumbBase:J(ne,a),thumbKnuckle:J(V,ne),thumbTip:J(q,V),forearm:J(H,a),shape:m,palmNormal:{x:Number.isFinite(M)?M:0,y:Number.isFinite(N)?N:0,z:Number.isFinite(P)?P:1}}}var O={triangles:`triangle`,triangular:`triangle`,pythagorean:`pythagoras`,triples:`number`,triple:`number`,handles:`select`,handle:`select`,drag:`drag`,dragging:`drag`,drags:`drag`,select:`select`,selecting:`select`,choose:`select`,test:`prove`,testing:`prove`,tests:`prove`,right:`right-angle`,hypotenuse:`hypotenuse`,squares:`square`,squared:`square`,angles:`angle`,angular:`angle`,lines:`line`,calculate:`calculate`,calculating:`calculate`,calculation:`calculate`,solve:`calculate`,solving:`calculate`,sum:`add`,plus:`add`,minus:`subtract`,takeaway:`subtract`,times:`multiply`,product:`multiply`,ratio:`fraction`,perimeter:`area`,surface:`area`,rule:`theorem`,formula:`theorem`,heliocentric:`solar-system`,solar:`sun`,planetary:`planet`,planets:`planet`,revolve:`orbit`,revolves:`orbit`,revolving:`orbit`,orbits:`orbit`,orbiting:`orbit`,rotates:`rotate`,rotating:`rotate`,rotation:`rotate`,spin:`rotate`,spinning:`rotate`,cosmic:`space`,universe:`space`,galaxy:`space`,gravitational:`gravity`,multiplier:`speed`,velocity:`velocity`,faster:`fast`,slower:`slow`,tap:`select`,click:`select`,card:`book`,cards:`book`,shows:`show`,showing:`show`,shown:`show`,looking:`look`,looks:`look`,looked:`look`,explains:`explain`,explaining:`explain`,explanation:`explain`,learning:`learn`,learnt:`learn`,reading:`read`,reads:`read`,writing:`write`,wrote:`write`,stopped:`stop`,stopping:`stop`,started:`start`,starting:`start`,understanding:`understand`,understood:`understand`,thinks:`think`,thinking:`think`,knows:`know`,knowing:`know`,knew:`know`,walks:`walk`,walking:`walk`,walked:`walk`},k=new Set([`face-center`,`crown`,`forehead`,`temple`,`brow`,`eye`,`nose`,`ear`,`cheek`,`lips`,`chin`,`neck`,`shoulder`,`chest`,`heart`,`stomach`]),A=new Set([`face-center`,`crown`,`forehead`,`temple`,`brow`,`eye`,`nose`,`ear`,`cheek`,`lips`,`chin`]);function ee(e,t){return!e||!e.headTilt||e.headTilt===`neutral`?{x:0,y:0}:{x:e.headTilt===`shake`?Math.sin(t*Math.PI*3.5)*6.5:e.headTilt===`tilt-left`?-6:e.headTilt===`tilt-right`?6:0,y:e.headTilt===`nod`?Math.sin(t*Math.PI*2)*4.5:0}}function j(e){let t=e=>Number.isInteger(e)?e.toString():String(Number(e.toFixed(4)));return`[${t(e.x)} ${t(e.y)} ${t(e.z)}]`}function M(e){return Array.isArray(e)&&e.length>=3?{x:Number(e[0])||0,y:Number(e[1])||0,z:Number(e[2])||0}:{x:0,y:0,z:0}}function N(e){return e?String(e).replace(/\\/g,`\\\\`).replace(/"/g,`\\"`).replace(/\r?\n/g,` `):``}function P(e){if(!e)return null;if(Array.isArray(e)){let t={};for(let n=0;n<e.length;n+=2){let r=String(e[n]).replace(/^:/,``),i=e[n+1];i!==void 0&&(t[r]=i)}return t}return typeof e==`object`?e.props?e.props:e:null}function F(e){if(!e)return``;let t=[`:type "${N(e.type)}"`];return e.aspect&&t.push(`:aspect "${N(e.aspect)}"`),e.fromLocus&&t.push(`:from "${N(e.fromLocus)}"`),e.toLocus&&t.push(`:to "${N(e.toLocus)}"`),e.manner&&t.push(`:manner "${N(e.manner)}"`),e.entityLabel&&t.push(`:entity-label "${N(e.entityLabel)}"`),` :classifier (cl ${t.join(` `)})`}function I(e){let t=P(e);if(!t)return;let n=t.type??t[`:type`];if(!n)return;let r={type:String(n).replace(/^:/,``)},i=t.aspect??t[`:aspect`];i&&(r.aspect=String(i).replace(/^:/,``));let a=t.from??t[`:from`];a&&(r.fromLocus=String(a));let o=t.to??t[`:to`];o&&(r.toLocus=String(o));let s=t.manner??t[`:manner`];s&&(r.manner=String(s));let c=t[`entity-label`]??t[`:entity-label`]??t.entityLabel;return c&&(r.entityLabel=String(c)),r}function L(e){if(!e)return``;let t=[`:type "${N(e.type)}"`];return e.locus&&t.push(`:locus "${N(e.locus)}"`),e.count!==void 0&&t.push(`:count ${e.count}`),e.label&&t.push(`:label "${N(e.label)}"`),` :buoy (buoy ${t.join(` `)})`}function R(e){let t=P(e);if(!t)return;let n=t.type??t[`:type`];if(!n)return;let r={type:String(n).replace(/^:/,``)},i=t.locus??t[`:locus`];i&&(r.locus=String(i));let a=t.count??t[`:count`];a!==void 0&&(r.count=Number(a));let o=t.label??t[`:label`];return o&&(r.label=String(o)),r}function te(e){let t=[],n=e.aliases&&e.aliases.length>0?` :aliases (${e.aliases.map(e=>`"${N(e)}"`).join(` `)})`:``;t.push(`  (sign :id "${N(e.id)}" :word "${N(e.word)}" :cat "${N(e.category)}" :gloss "${N(e.gloss)}"`),t.push(`    :label "${N(e.englishLabel)}"`);let r=e.makatonStage===void 0?``:` :makaton-stage ${e.makatonStage}`,i=e.isDirectional?` :directional true`:``,a=e.directionalType?` :directional-type "${N(e.directionalType)}"`:``,o=e.defaultLoci?` :default-loci (loci :from "${N(e.defaultLoci.from)}" :to "${N(e.defaultLoci.to)}")`:``,s=F(e.classifier),c=e.aspect?` :aspect :${e.aspect}`:``,l=L(e.buoy);t.push(`    :desc "${N(e.description)}"${n}${r}${i}${a}${o}${s}${c}${l}`);for(let n=0;n<e.keyframes.length;n++){let r=e.keyframes[n],i=r.durationWeight===void 0?``:` :weight ${r.durationWeight}`,a=r.shape?` :shape :${String(r.shape).replace(/^:/,``)}`:``,o=r.palm===void 0?``:typeof r.palm==`string`?` :palm :${String(r.palm).replace(/^:/,``)}`:Array.isArray(r.palm)?` :palm [${r.palm.join(` `)}]`:` :palm (pt :x ${r.palm.x} :y ${r.palm.y} :z ${r.palm.z})`,s=r.hold===void 0?``:` :hold ${r.hold}`,c=r.ease?` :ease :${String(r.ease).replace(/^:/,``)}`:``,l=r.baseHandMode?` :base-mode :${r.baseHandMode}`:``,u=r.activeVowelIndex===void 0?``:` :vowel ${r.activeVowelIndex}`,d=``;if(r.baseHandOverride){let e=r.baseHandOverride,t=[];e.wrist&&t.push(`:wrist ${j(e.wrist)}`),e.palm&&t.push(`:palm ${j(e.palm)}`),e.knuckle&&t.push(`:knuckle ${j(e.knuckle)}`),e.tip&&t.push(`:tip ${j(e.tip)}`),e.shape&&t.push(`:shape :${e.shape}`),e.palmOri&&typeof e.palmOri==`string`&&t.push(`:palm-ori :${e.palmOri.replace(/^:/,``)}`),e.shiftX!==void 0&&t.push(`:shift-x ${e.shiftX}`),e.shiftY!==void 0&&t.push(`:shift-y ${e.shiftY}`),e.shiftZ!==void 0&&t.push(`:shift-z ${e.shiftZ}`),t.length>0&&(d=` :base-override (base-override ${t.join(` `)})`)}let f=``;if(r.nmf){let e=[];r.nmf.eyebrows!==void 0&&e.push(`:brows "${N(r.nmf.eyebrows)}"`),r.nmf.mouth!==void 0&&e.push(`:mouth "${N(r.nmf.mouth)}"`),r.nmf.headTilt!==void 0&&e.push(`:tilt "${N(r.nmf.headTilt)}"`),r.nmf.gaze!==void 0&&(typeof r.nmf.gaze==`string`?e.push(`:gaze "${N(r.nmf.gaze)}"`):e.push(`:gaze ${j(r.nmf.gaze)}`)),f=` :nmf (nmf ${e.join(` `)})`}let p=F(r.classifier),m=r.aspect?` :aspect :${r.aspect}`:``,h=L(r.buoy),g=r.anchor?` :anchor :${r.anchor}`:``;t.push(`    (kf :idx ${n+1} :label "${N(r.label)}" :rule "${N(r.rule)}"${i} :tip ${j(r.targetTip)} :knuckle ${j(r.targetKnuckle)} :wrist ${j(r.targetWrist)}${a}${o}${s}${c}${l}${u}${d}${f}${p}${m}${h}${g})`)}return t.push(`  )`),t.join(`
`)}function z(e,t={}){let n=t.version||`1.0.0`,r=t.standard||`BANZSL`,i=t.title||`Lumina BSL Curriculum Lexicon`,a=new Map;for(let t of Object.values(e))t&&t.word&&!a.has(t.word)&&a.set(t.word,t);let o=[`;; =============================================================================`,`;; Lumina — British Sign Language (BSL) AST Lexicon`,`;; Canonical Procedural 3D Kinematic S-Expression Corpus (Phase 1)`,`;; Zero-Video Invariant: Ultra-compact mathematical representations of sign trajectories`,`;; =============================================================================`,`(bsl-lexicon :version "${N(n)}" :standard "${N(r)}" :title "${N(i)}" :signs-count ${a.size}`],s=Array.from(a.values()).map(e=>te(e));return`${o.join(`
`)}
${s.join(`

`)}
)
`}function B(e){if(!e||typeof e!=`object`)return[];let t=e.tag||e[`:tag`];return t===`sign`||t===`:sign`?[e]:(Array.isArray(e)?e:e.children||[]).flatMap(B)}function ne(e){if(!e)return null;let t=typeof e==`object`&&(e.tag===`sign`||e.tag===`:sign`),n=t?e.props:e[`:props`]||e,r=t?e.children:[],i=n.id||n[`:id`],a=n.word||n[`:word`]||(i?String(i).toUpperCase():null);if(!a)return null;let o=[],s=r.filter(e=>{let t=e&&(e.tag||e[`:tag`]);return t===`kf`||t===`:kf`});for(let e of s){let t=e.props||{},n=M(t.pos||t[`:pos`]),r=t.tip||t[`:tip`]?M(t.tip||t[`:tip`]):n,a=t.knuckle||t[`:knuckle`]?M(t.knuckle||t[`:knuckle`]):{x:n.x,y:n.y+10,z:n.z},s=t.wrist||t[`:wrist`]?M(t.wrist||t[`:wrist`]):{x:n.x,y:n.y+25,z:n.z-5},c={label:t.label||t[`:label`]||(i?String(i):`Pose`),rule:t.rule||t[`:rule`]||``,targetTip:r,targetKnuckle:a,targetWrist:s},l=t.weight===void 0?t[`:weight`]:t.weight;l!==void 0&&(c.durationWeight=Number(l));let u=t.shape||t[`:shape`];u&&(c.shape=String(u).replace(/^:/,``).toLowerCase());let d=t.palm??t[`:palm`]??t.ori??t[`:ori`];d!==void 0&&(typeof d==`string`?c.palm=String(d).replace(/^:/,``).toLowerCase():Array.isArray(d)&&d.length>=3?c.palm=[Number(d[0])||0,Number(d[1])||0,Number(d[2])||0]:typeof d==`object`&&d.props&&(c.palm={x:Number(d.props.x)||0,y:Number(d.props.y)||0,z:Number(d.props.z)||0}));let f=t.hold===void 0?t[`:hold`]:t.hold;f!==void 0&&(c.hold=Number(f));let p=t.ease||t[`:ease`];p&&(c.ease=String(p).replace(/^:/,``).toLowerCase());let m=t[`base-mode`]||t[`:base-mode`];m&&(c.baseHandMode=String(m).replace(/^:/,``).toLowerCase());let h=t.vowel===void 0?t[`:vowel`]:t.vowel;h!==void 0&&(c.activeVowelIndex=Number(h));let g=t[`base-override`]||t[`:base-override`],_=t[`base-shift`]||t[`:base-shift`];if(g){let e=P(g);if(e){let t={};e.wrist&&(t.wrist=M(e.wrist)),e.palm&&(t.palm=M(e.palm)),e.knuckle&&(t.knuckle=M(e.knuckle)),e.tip&&(t.tip=M(e.tip)),e.shape&&(t.shape=String(e.shape).replace(/^:/,``).toLowerCase());let n=e[`palm-ori`]??e.palmOri;n&&typeof n==`string`&&(t.palmOri=n.replace(/^:/,``).toLowerCase());let r=e[`shift-x`]??e.shiftX,i=e[`shift-y`]??e.shiftY,a=e[`shift-z`]??e.shiftZ;r!==void 0&&(t.shiftX=Number(r)),i!==void 0&&(t.shiftY=Number(i)),a!==void 0&&(t.shiftZ=Number(a)),Object.keys(t).length>0&&(c.baseHandOverride=t)}}else _&&Array.isArray(_)&&(c.baseHandOverride={shiftX:Number(_[0])||0,shiftY:Number(_[1])||0,shiftZ:Number(_[2])||0});let v=t.nmf||t[`:nmf`];if(v){let e=P(v);if(e){let t={},n=e.brows??e[`:brows`]??e.eyebrows,r=e.mouth??e[`:mouth`],i=e.tilt??e[`:tilt`]??e.headTilt,a=e.gaze??e[`:gaze`];n!==void 0&&(t.eyebrows=n),r!==void 0&&r!==``&&(t.mouth=r),i!==void 0&&(t.headTilt=i),a!==void 0&&(t.gaze=Array.isArray(a)?M(a):String(a)),c.nmf=t}}let y=I(t.classifier||t[`:classifier`]);y&&(c.classifier=y);let b=t.aspect||t[`:aspect`];b&&(c.aspect=String(b).replace(/^:/,``).toLowerCase());let x=R(t.buoy||t[`:buoy`]);x&&(c.buoy=x);let S=t.anchor||t[`:anchor`];if(S){let e=String(S).replace(/^:/,``).toLowerCase();k.has(e)&&(c.anchor=e)}o.push(c)}let c=i?String(i):String(a).toLowerCase(),l=String(a).toUpperCase(),u={id:c,word:l,category:n.cat||n[`:cat`]||`conversation`,englishLabel:n.label||n[`:label`]||n.viseme||n[`:viseme`]||l,gloss:n.gloss||n[`:gloss`]||l,description:n.desc||n[`:desc`]||``,keyframes:o},d=n.aliases||n[`:aliases`];Array.isArray(d)&&d.length>0&&(u.aliases=d.map(e=>String(e).toUpperCase())),(n.directional||n[`:directional`])&&(u.isDirectional=!0);let f=n[`directional-type`]||n[`:directional-type`]||n.directionalType;f&&(u.directionalType=String(f));let p=P(n[`default-loci`]||n[`:default-loci`]);p&&(p.from||p[`:from`])&&(u.defaultLoci={from:String(p.from||p[`:from`]),to:String(p.to||p[`:to`])});let m=n[`makaton-stage`]===void 0?n.makatonStage??n[`:makaton-stage`]:n[`makaton-stage`],h=m===void 0?void 0:Number(m);h!==void 0&&Number.isFinite(h)&&(u.makatonStage=h);let g=I(n.classifier||n[`:classifier`]);g&&(u.classifier=g);let _=n.aspect||n[`:aspect`];_&&(u.aspect=String(_).replace(/^:/,``).toLowerCase());let v=R(n.buoy||n[`:buoy`]);return v&&(u.buoy=v),u}function V(e){let t=r(e),n={};if(!t)return n;let i=B(t);for(let e of i){let t=ne(e);t&&(n[t.word]=t)}return n}function H(e){let t=r(e),n={};if(!t)return n;let i=B(t);for(let e of i){let t=ne(e);if(t&&(n[t.word]=t,n[t.id.toLowerCase()]=t,n[t.id]=t,t.aliases))for(let e of t.aliases)n[e.toUpperCase()]=t,n[e.toLowerCase()]=t}return n}var U=e({BSL_CURRICULUM_LEXICON:()=>W,MAKATON_CORE_STAGES:()=>ae,decomposeTextToBslStreamWithLexicon:()=>ie,getMakatonSigns:()=>oe,isMakatonWord:()=>se,lookupBslSign:()=>q,lookupMakatonSign:()=>ce,registerBslSigns:()=>K,signKeyframeToHandPose:()=>J}),W=V(`;; =============================================================================
;; St Joseph's Curriculum Portal — British Sign Language (BSL) AST Lexicon
;; Canonical Procedural 3D Kinematic S-Expression Corpus (Phase 1)
;; Zero-Video Invariant: Ultra-compact mathematical representations of sign trajectories
;; =============================================================================
(bsl-lexicon :version "1.1.0-PROPRIOCEPTIVE" :standard "BANZSL" :title "St Joseph's BSL & Makaton Curriculum Lexicon" :signs-count 291
  (sign :id "jesus" :word "JESUS" :cat "faith" :gloss "JESUS"
    :label "Jesus Christ"
    :desc "Index touches center of non-dominant palm, then dominant palm (the crucifixion nails in the hands)." :aliases ("CHRIST" "LORD" "SAVIOUR" "SAVIOR")
    (kf :idx 1 :label "Nail in Left Palm" :rule "Dominant index touches center of non-dominant open palm" :tip [-50 30 12] :knuckle [5 40 5] :wrist [65 75 -10] :shape :point :palm :in :base-mode :base-hold :nmf (nmf :brows "neutral" :mouth "Jesus"))
    (kf :idx 2 :label "Nail in Right Palm" :rule "Hands cross: index touches opposite palm center" :tip [35 25 14] :knuckle [60 45 5] :wrist [100 80 -10] :shape :point :palm :in :base-mode :override :base-override (base-override :shape :flat-closed :palm-ori :up :shift-x 20 :shift-y -10 :shift-z 0) :nmf (nmf :brows "neutral" :mouth "Christ"))
  )

  (sign :id "god" :word "GOD" :cat "faith" :gloss "GOD"
    :label "God the Father"
    :desc "Dominant index points reverently upward toward heaven with upward gaze." :aliases ("HEAVENLY-FATHER" "ALMIGHTY" "CREATOR")
    (kf :idx 1 :label "Raise Pointing Hand" :rule "Dominant index points upward at upper chest level" :tip [25 -50 25] :knuckle [45 -15 15] :wrist [75 35 0] :shape :point :palm :in :nmf (nmf :brows "raised" :mouth "God"))
    (kf :idx 2 :label "Reverent Point to Heaven" :rule "Dominant index extends higher toward the heavens" :tip [30 -85 35] :knuckle [50 -40 20] :wrist [80 10 5] :shape :point :palm :in :nmf (nmf :brows "raised" :mouth "God"))
  )

  (sign :id "pray" :word "PRAY" :cat "faith" :gloss "PRAY"
    :label "Pray / Prayer"
    :desc "Both flat palms join together at chest level in prayer steeple, bowing slightly." :aliases ("PRAYER" "PRAYING" "PRAYS" "AMEN")
    (kf :idx 1 :label "Palms Together at Chest" :rule "Both flat hands press palms together pointing upward in front of heart" :tip [-15 -15 25] :knuckle [20 20 12] :wrist [55 65 0] :shape :flat-closed :palm :side :base-mode :mirror :nmf (nmf :brows "neutral" :mouth "pray"))
    (kf :idx 2 :label "Reverent Dip" :rule "Prayer steeple hands dip forward in reverent contemplation" :tip [-15 5 30] :knuckle [20 35 18] :wrist [55 75 5] :shape :flat-closed :palm :side :base-mode :mirror :nmf (nmf :brows "neutral" :mouth "Amen" :tilt "nod"))
  )

  (sign :id "church" :word "CHURCH" :cat "faith" :gloss "CHURCH"
    :label "Church / Cathedral"
    :desc "Both hands form a peaked steeple/roof above chest, tapping together twice." :aliases ("CHAPEL" "CATHEDRAL" "SANCTUARY" "BASILICA")
    (kf :idx 1 :label "Form Steeples" :rule "Fingertips join in a triangular church roof spire" :tip [-5 -40 22] :knuckle [35 -5 12] :wrist [75 45 0] :shape :flat-closed :palm :down :base-mode :mirror :nmf (nmf :brows "neutral" :mouth "church"))
    (kf :idx 2 :label "Steeple Tap" :rule "Roof tap confirms the consecrated sacred architecture" :tip [-5 -30 22] :knuckle [35 5 12] :wrist [75 55 0] :shape :flat-closed :palm :down :base-mode :mirror :nmf (nmf :brows "neutral" :mouth "church"))
  )

  (sign :id "cross" :word "CROSS" :cat "faith" :gloss "CROSS"
    :label "Cross / Crucifix"
    :desc "Dominant index traces the vertical and horizontal beams of the Cross." :aliases ("CRUCIFIX" "CRUCIFIXION")
    (kf :idx 1 :label "Vertical Top" :rule "Index finger begins at top of cross near forehead" :tip [6.5 -75.6 25] :knuckle [31.5 -40.6 15] :wrist [70.5 11.7 0] :shape :point :palm :in :base-mode :rest :nmf (nmf :brows "neutral" :mouth "cross") :anchor :forehead)
    (kf :idx 2 :label "Vertical Base" :rule "Index finger traces downward to base at lower chest" :tip [0 35 25] :knuckle [25 65 15] :wrist [65 95 0] :shape :point :palm :in :base-mode :rest :nmf (nmf :brows "neutral" :mouth "cross"))
    (kf :idx 3 :label "Horizontal Beam Left" :rule "Index draws crossbeam starting from left" :tip [-45 -15 22] :knuckle [-10 15 12] :wrist [40 55 0] :shape :point :palm :in :base-mode :rest :nmf (nmf :brows "neutral" :mouth "cross"))
    (kf :idx 4 :label "Horizontal Beam Right" :rule "Index draws across to right shoulder" :tip [45 -15 22] :knuckle [75 15 12] :wrist [110 55 0] :shape :point :palm :in :base-mode :rest :nmf (nmf :brows "neutral" :mouth "cross"))
  )

  (sign :id "bible" :word "BIBLE" :cat "faith" :gloss "HOLY BOOK"
    :label "Bible / Holy Scripture"
    :desc "Hands join together and open like a book, indicating Sacred Scripture." :aliases ("SCRIPTURE" "GOSPEL" "TESTAMENT")
    (kf :idx 1 :label "Closed Book" :rule "Palms pressed together vertically" :tip [-10 15 20] :knuckle [25 45 10] :wrist [65 80 0] :shape :flat-closed :palm :side :base-mode :mirror :nmf (nmf :brows "neutral" :mouth "holy"))
    (kf :idx 2 :label "Open Scripture Book" :rule "Palms open upward side by side like pages of the Bible" :tip [25 20 15] :knuckle [55 50 10] :wrist [95 85 0] :shape :flat-closed :palm :up :base-mode :mirror :nmf (nmf :brows "neutral" :mouth "book"))
  )

  (sign :id "holy" :word "HOLY" :cat "faith" :gloss "HOLY"
    :label "Holy / Sacred"
    :desc "Flat open hand brushes upward from heart in a pure elevating gesture." :aliases ("SACRED" "SANCTUS")
    (kf :idx 1 :label "At Heart" :rule "Open flat hand rests near heart" :tip [-10 0 20] :knuckle [30 35 10] :wrist [75 70 0] :shape :flat :palm :in :nmf (nmf :brows "raised" :mouth "holy"))
    (kf :idx 2 :label "Elevate Upward" :rule "Hand sweeps upward in divine radiance" :tip [15 -45 30] :knuckle [50 -10 15] :wrist [90 35 0] :shape :flat :palm :in :nmf (nmf :brows "raised" :mouth "holy"))
  )

  (sign :id "love" :word "LOVE" :cat "faith" :gloss "LOVE"
    :label "Love / Charity"
    :desc "Fists crossed over heart in a warm embracing cross." :aliases ("CHARITY" "LOVING" "LOVES")
    (kf :idx 1 :label "Fists at Shoulders" :rule "Both hands loosely closed in front of chest" :tip [10 10 15] :knuckle [45 40 8] :wrist [85 75 0] :shape :fist :palm :in :base-mode :mirror :nmf (nmf :brows "neutral" :mouth "love"))
    (kf :idx 2 :label "Crossed Over Heart" :rule "Fists cross snugly over chest" :tip [-25 -5 22] :knuckle [15 25 12] :wrist [60 65 0] :shape :fist :palm :in :base-mode :mirror :nmf (nmf :brows "neutral" :mouth "love" :tilt "nod"))
  )

  (sign :id "peace" :word "PEACE" :cat "faith" :gloss "PEACE"
    :label "Peace / Pax"
    :desc "Both palms touch center then glide smoothly outward and downward." :aliases ("PAX" "CALM" "SERENITY")
    (kf :idx 1 :label "Joined Center" :rule "Open hands touch palms together in center" :tip [-10 5 20] :knuckle [25 35 10] :wrist [65 70 0] :shape :flat :palm :down :base-mode :mirror :nmf (nmf :brows "neutral" :mouth "peace"))
    (kf :idx 2 :label "Glide Outward" :rule "Hands smooth outward into serene open space" :tip [55 30 20] :knuckle [85 55 10] :wrist [120 85 0] :shape :flat :palm :down :base-mode :mirror :nmf (nmf :brows "neutral" :mouth "peace"))
  )

  (sign :id "chalice" :word "CHALICE" :cat "faith" :gloss "CHALICE"
    :label "Chalice / Sacred Vessel"
    :desc "Both hands cup the sacred stem of the chalice and elevate it reverently toward heaven during the Eucharistic sacrifice." :aliases ("CUP-SACRED" "GRAIL")
    (kf :idx 1 :label "Cup Chalice Stem" :rule "Both hands cup around chalice node at mid chest" :tip [0 15 25] :knuckle [28 35 18] :wrist [68 70 5] :shape :claw :palm :in :base-mode :base-hold :base-override (base-override :palm [-15 15 25]) :nmf (nmf :brows "raised" :mouth "chalice"))
    (kf :idx 2 :label "Reverent Eucharistic Elevation" :rule "Hands lift chalice reverently into high divine plane" :tip [0 -45 45] :knuckle [25 -20 32] :wrist [60 15 15] :shape :claw :palm :in :hold 250 :ease :smooth :base-mode :base-hold :nmf (nmf :brows "raised" :mouth "sacred" :tilt "nod"))
  )

  (sign :id "tabernacle" :word "TABERNACLE" :cat "faith" :gloss "TABERNACLE"
    :label "Tabernacle / Sanctuary Dwelling"
    :desc "Both flat hands form the golden sacred dwelling box, then make reverent sanctuary gesture before the Real Presence." :aliases ("ARK" "SANCTUARY-BOX")
    (kf :idx 1 :label "Outline Sacred Dwelling" :rule "Both flat hands outline vertical sides of the tabernacle" :tip [25 -10 30] :knuckle [50 15 20] :wrist [85 55 5] :shape :flat :palm :side :base-mode :mirror :nmf (nmf :brows "raised" :mouth "tabernacle"))
    (kf :idx 2 :label "Sanctuary Reverence Hold" :rule "Hands join gently in front of sanctuary doors with reverence" :tip [0 10 28] :knuckle [25 30 18] :wrist [65 65 5] :shape :flat :palm :in :hold 220 :ease :smooth :base-mode :mirror :nmf (nmf :brows "raised" :mouth "holy" :tilt "nod"))
  )

  (sign :id "eucharist" :word "EUCHARIST" :cat "faith" :gloss "EUCHARIST"
    :label "Holy Eucharist / Blessed Sacrament"
    :desc "Thumb and index hold the circular host reverently, raising it in adoration before receiving." :aliases ("COMMUNION" "BLESSED-SACRAMENT" "HOST")
    (kf :idx 1 :label "Elevate Consecrated Host" :rule "Pinch hand elevates round host reverently before eyes" :tip [10 -40 35] :knuckle [35 -15 22] :wrist [70 20 8] :shape :pinch :palm :in :base-mode :vowel-board :nmf (nmf :brows "raised" :mouth "eucharist"))
    (kf :idx 2 :label "Receive Blessed Sacrament" :rule "Hand brings host reverently toward heart in humble devotion" :tip [-10 5 22] :knuckle [15 25 12] :wrist [55 60 0] :shape :pinch :palm :in :hold 240 :ease :smooth :base-mode :vowel-board :nmf (nmf :brows "neutral" :mouth "Amen" :tilt "nod"))
  )

  (sign :id "consecrate" :word "CONSECRATE" :cat "faith" :gloss "CONSECRATE"
    :label "Consecrate / Eucharistic Epiclesis"
    :desc "Hands extend palms downward in prayer of Epiclesis over the gifts, calling down the Holy Spirit." :aliases ("CONSECRATION" "EPICLESIS" "HALLOW")
    (kf :idx 1 :label "Epiclesis Over Gifts" :rule "Both hands extended palms down invoking the Holy Spirit over gifts" :tip [0 5 35] :knuckle [25 25 22] :wrist [65 60 8] :shape :flat :palm :down :base-mode :mirror :nmf (nmf :brows "raised" :mouth "consecrate"))
    (kf :idx 2 :label "Solemn Sanctification Arc" :rule "Hands gently pulse downward sealing the sacred transformation" :tip [0 20 35] :knuckle [25 40 22] :wrist [65 72 8] :shape :flat :palm :down :hold 240 :ease :smooth :base-mode :mirror :nmf (nmf :brows "neutral" :mouth "holy" :tilt "nod"))
  )

  (sign :id "incense" :word "INCENSE" :cat "faith" :gloss "INCENSE"
    :label "Incense / Thurible"
    :desc "Dominant hand grasps thurible chain and swings rhythmically forward and back as fragrant prayer rises to heaven." :aliases ("THURIBLE" "CENSER")
    (kf :idx 1 :label "Swing Thurible Forward" :rule "Hand holds censer chains and swings forward in adoration" :tip [20 -10 45] :knuckle [45 15 30] :wrist [80 50 12] :shape :fist :palm :in :hold 140 :ease :smooth :nmf (nmf :brows "raised" :mouth "incense"))
    (kf :idx 2 :label "Draw Chain Back" :rule "Hand draws chains back as aromatic smoke ascends upward" :tip [10 15 25] :knuckle [35 35 15] :wrist [75 65 0] :shape :fist :palm :in :hold 180 :ease :smooth :nmf (nmf :brows "raised" :mouth "incense" :tilt "nod"))
  )

  (sign :id "genuflect" :word "GENUFLECT" :cat "faith" :gloss "GENUFLECT"
    :label "Genuflect / Knee Bow in Adoration"
    :desc "Inverted V fingers bend knee toward the ground in reverence before the Blessed Sacrament." :aliases ("GENUFLECTION" "KNEEL")
    (kf :idx 1 :label "Standing Before Sanctuary" :rule "Inverted V-fingers upright at mid space" :tip [0 -10 25] :knuckle [25 15 15] :wrist [60 50 0] :shape :v :palm :down :base-mode :vowel-board :nmf (nmf :brows "raised" :mouth "genuflect"))
    (kf :idx 2 :label "Bend Right Knee to Ground" :rule "V-fingers dip and bend down touching floor in profound humble reverence" :tip [0 35 25] :knuckle [25 55 15] :wrist [60 80 0] :shape :v :palm :down :hold 240 :ease :smooth :base-mode :vowel-board :nmf (nmf :brows "neutral" :mouth "reverence" :tilt "nod"))
  )

  (sign :id "school" :word "SCHOOL" :cat "school" :gloss "SCHOOL"
    :label "School"
    :desc "Dominant flat palm claps twice across non-dominant palm." :aliases ("CLASSROOM" "COLLEGE" "ACADEMY")
    (kf :idx 1 :label "First Palm Clap" :rule "Dominant flat hand claps down onto non-dominant palm" :tip [-45 20 12] :knuckle [5 35 5] :wrist [65 70 -10] :shape :flat :palm :down :base-mode :base-hold :nmf (nmf :brows "neutral" :mouth "school"))
    (kf :idx 2 :label "Lift" :rule "Hand rebounds upward slightly" :tip [-35 -10 25] :knuckle [15 15 15] :wrist [75 50 0] :shape :flat :palm :down :base-mode :base-hold :nmf (nmf :brows "neutral" :mouth "school"))
    (kf :idx 3 :label "Second Palm Clap" :rule "Second rhythmic clap confirming school activity" :tip [-45 20 12] :knuckle [5 35 5] :wrist [65 70 -10] :shape :flat :palm :down :base-mode :base-hold :nmf (nmf :brows "neutral" :mouth "school"))
  )

  (sign :id "teacher" :word "TEACHER" :cat "school" :gloss "TEACH PERSON"
    :label "Teacher / Educator"
    :desc "Pinched fingers move forward from temples (teaching) then hands move down (person)." :aliases ("TEACH" "TEACHING" "EDUCATOR" "INSTRUCTOR")
    (kf :idx 1 :label "From Mind" :rule "Pinched hands positioned near temples" :tip [50 -65 28] :knuckle [70 -35 15] :wrist [95 10 0] :shape :claw :palm :out :base-mode :mirror :nmf (nmf :brows "neutral" :mouth "teach"))
    (kf :idx 2 :label "Extend Knowledge Out" :rule "Hands extend forward sharing knowledge with pupils" :tip [30 -20 65] :knuckle [55 10 45] :wrist [85 50 20] :shape :spread :palm :out :base-mode :mirror :nmf (nmf :brows "neutral" :mouth "teacher"))
  )

  (sign :id "learn" :word "LEARN" :cat "school" :gloss "LEARN"
    :label "Learn / Student"
    :desc "Hand gathers knowledge from open palm book and places it into the mind/forehead." :aliases ("LEARNING" "STUDY")
    (kf :idx 1 :label "Gather from Book" :rule "Curved fingertips gather knowledge from flat non-dominant palm" :tip [-45 25 14] :knuckle [0 35 5] :wrist [60 70 -10] :shape :claw :palm :down :base-mode :base-hold :nmf (nmf :brows "neutral" :mouth "learn"))
    (kf :idx 2 :label "Place into Forehead" :rule "Hand closes and moves up to forehead with knowledge" :tip [6.4 -73.7 30] :knuckle [36.4 -38.7 15] :wrist [72.7 7.6 0] :shape :pinch :palm :in :base-mode :base-hold :nmf (nmf :brows "raised" :mouth "learn" :tilt "nod") :anchor :forehead)
  )

  (sign :id "book" :word "BOOK" :cat "school" :gloss "BOOK"
    :label "Book / Text"
    :desc "Palms pressed together vertically then opened like a book." :aliases ("TEXTBOOK" "READER" "PAGES")
    (kf :idx 1 :label "Closed Book" :rule "Palms pressed together" :tip [-10 15 20] :knuckle [25 45 10] :wrist [65 80 0] :shape :flat-closed :palm :side :base-mode :mirror :nmf (nmf :brows "neutral" :mouth "book"))
    (kf :idx 2 :label "Open Pages" :rule "Palms swing open upward" :tip [25 20 15] :knuckle [55 50 10] :wrist [95 85 0] :shape :flat-closed :palm :up :base-mode :mirror :nmf (nmf :brows "neutral" :mouth "book"))
  )

  (sign :id "read" :word "READ" :cat "school" :gloss "READ"
    :label "Read / Reading"
    :desc "V-fingers (eyes) scan down the non-dominant flat palm page." :aliases ("READING" "READS")
    (kf :idx 1 :label "Scan Top of Page" :rule "V-fingers point to top of non-dominant palm page" :tip [-60 -25 20] :knuckle [-10 -5 10] :wrist [50 40 -10] :shape :v :palm :down :base-mode :base-hold :nmf (nmf :brows "neutral" :mouth "read"))
    (kf :idx 2 :label "Scan Down Page" :rule "V-fingers scan down to bottom of palm page" :tip [-50 35 18] :knuckle [0 50 8] :wrist [60 85 -10] :shape :v :palm :down :base-mode :base-hold :nmf (nmf :brows "neutral" :mouth "read"))
  )

  (sign :id "write" :word "WRITE" :cat "school" :gloss "WRITE"
    :label "Write / Writing"
    :desc "Dominant pinched fingers pretend to write a pen stroke across non-dominant palm." :aliases ("WRITING" "PEN" "PENCIL")
    (kf :idx 1 :label "Pen Start" :rule "Pinched writing fingers touch left side of palm" :tip [-70 20 14] :knuckle [-20 30 8] :wrist [45 65 -10] :shape :pinch :palm :down :base-mode :base-hold :nmf (nmf :brows "neutral" :mouth "write"))
    (kf :idx 2 :label "Pen Stroke Across" :rule "Fingers scribble across to right side of palm" :tip [-30 25 14] :knuckle [15 35 8] :wrist [75 70 -10] :shape :pinch :palm :down :base-mode :base-hold :nmf (nmf :brows "neutral" :mouth "write"))
  )

  (sign :id "question" :word "QUESTION" :cat "school" :gloss "QUESTION"
    :label "Question / Ask"
    :desc "Dominant index traces a question mark hook in the air and dots it." :aliases ("QUERY" "QUIZ")
    (kf :idx 1 :label "Hook Top" :rule "Index finger curves upper hook in air" :tip [25 -35 30] :knuckle [45 -5 18] :wrist [80 40 0] :shape :point :palm :out :nmf (nmf :brows "furrowed" :mouth "question"))
    (kf :idx 2 :label "Stem" :rule "Index curves down straight" :tip [25 -5 30] :knuckle [45 25 18] :wrist [80 65 0] :shape :point :palm :out :nmf (nmf :brows "furrowed" :mouth "question"))
    (kf :idx 3 :label "Question Dot" :rule "Index jabs dot cleanly underneath" :tip [25 25 30] :knuckle [45 55 18] :wrist [80 90 0] :shape :point :palm :out :nmf (nmf :brows "raised" :mouth "question"))
  )

  (sign :id "listen" :word "LISTEN" :cat "school" :gloss "LISTEN"
    :label "Listen / Hear"
    :desc "Dominant cupped hand placed near ear, tilting head to listen attentively." :aliases ("HEAR" "HEARING" "LISTENING")
    (kf :idx 1 :label "Cup Ear" :rule "Cupped C-hand brought alongside right ear" :tip [21.8 -61.5 25] :knuckle [41.8 -26.5 15] :wrist [74.8 19.5 0] :shape :c-shape :palm :side :nmf (nmf :brows "raised" :mouth "listen" :tilt "tilt-right") :anchor :ear)
    (kf :idx 2 :label "Attentive Ear" :rule "Hand cups closer focusing sound" :tip [23.5 -61 20] :knuckle [43.5 -26 10] :wrist [73.5 18.6 0] :shape :c-shape :palm :side :nmf (nmf :brows "raised" :mouth "listen" :tilt "tilt-right") :anchor :ear)
  )

  (sign :id "look" :word "LOOK" :cat "grammar" :gloss "LOOK"
    :label "Look / See / Watch"
    :desc "Two fingers (V-shape) point outward from eyes toward the target locus." :aliases ("SEE" "WATCH" "VIEW" "OBSERVE" "LOOKS" "LOOKED" "LOOKING") :directional true :directional-type "subject-to-object" :default-loci (loci :from "ME" :to "YOU")
    (kf :idx 1 :label "From Eyes" :rule "V-fingers start pointing near eyes" :tip [35 -45 25] :knuckle [60 -15 15] :wrist [90 25 0] :shape :v :palm :out :nmf (nmf :brows "raised" :mouth "look"))
    (kf :idx 2 :label "Direct Outward" :rule "V-fingers thrust forward directing gaze to target locus" :tip [25 -25 65] :knuckle [50 5 45] :wrist [80 45 20] :shape :v :palm :out :nmf (nmf :brows "raised" :mouth "look"))
  )

  (sign :id "help" :word "HELP" :cat "school" :gloss "HELP"
    :label "Help / Support"
    :desc "Dominant closed fist with thumb up rests on open non-dominant palm, lifting forward." :aliases ("ASSIST" "SUPPORT")
    (kf :idx 1 :label "Rest on Palm" :rule "Dominant thumbs-up fist rests on flat non-dominant palm" :tip [-40 30 14] :knuckle [-5 40 5] :wrist [55 75 -10] :shape :thumb-up :palm :side :base-mode :base-hold :nmf (nmf :brows "raised" :mouth "help"))
    (kf :idx 2 :label "Lift Forward Together" :rule "Both hands move forward together offering supportive help" :tip [-25 5 45] :knuckle [10 15 35] :wrist [70 50 15] :shape :thumb-up :palm :side :base-mode :override :base-override (base-override :shape :flat-closed :palm-ori :up :shift-x 15 :shift-y -20 :shift-z 30) :nmf (nmf :brows "raised" :mouth "help" :tilt "nod"))
  )

  (sign :id "science" :word "SCIENCE" :cat "stem" :gloss "SCIENCE"
    :label "Science / Lab"
    :desc "Both hands form curved C-shapes and make alternating inward pouring motions like pouring between two laboratory beakers." :aliases ("SCIENTIFIC" "EXPERIMENT" "LAB" "LABORATORY")
    (kf :idx 1 :label "Pour Right Beaker" :rule "Dominant C-hand tilts inward pouring while non-dominant C-hand holds vessel upright" :tip [18 8 28] :knuckle [45 12 18] :wrist [82 32 4] :shape :c-shape :palm :side :ease :smooth :base-mode :override :base-override (base-override :wrist [-84 52 2] :knuckle [-48 26 16] :tip [-32 6 24] :shape :c-shape :palm-ori :side) :nmf (nmf :brows "neutral" :mouth "science"))
    (kf :idx 2 :label "Pour Left Beaker" :rule "Non-dominant C-hand tilts inward pouring while dominant C-hand holds vessel upright" :tip [32 6 24] :knuckle [48 26 16] :wrist [84 52 2] :shape :c-shape :palm :side :ease :smooth :base-mode :override :base-override (base-override :wrist [-82 32 4] :knuckle [-45 12 18] :tip [-18 8 28] :shape :c-shape :palm-ori :side) :nmf (nmf :brows "neutral" :mouth "science"))
    (kf :idx 3 :label "Alternate Right Pour" :rule "Dominant C-hand repeats inward pour completing the alternating BSL Science cycle" :tip [18 8 28] :knuckle [45 12 18] :wrist [82 32 4] :shape :c-shape :palm :side :ease :smooth :base-mode :override :base-override (base-override :wrist [-84 52 2] :knuckle [-48 26 16] :tip [-32 6 24] :shape :c-shape :palm-ori :side) :nmf (nmf :brows "neutral" :mouth "science"))
  )

  (sign :id "chemistry" :word "CHEMISTRY" :cat "stem" :gloss "CHEMISTRY"
    :label "Chemistry / Chemical Reaction"
    :desc "Both curved C-hands swirl and mix test tubes together in a rhythmic laboratory reaction motion." :aliases ("CHEMICAL" "CHEMICALS" "CHEMIST" "REACTION")
    (kf :idx 1 :label "Swirl Right Flask" :rule "Dominant C-hand swirls test tube clockwise beside non-dominant flask" :tip [28 0 30] :knuckle [52 18 20] :wrist [86 48 6] :shape :c-shape :palm :in :ease :smooth :base-mode :override :base-override (base-override :wrist [-86 54 6] :knuckle [-52 26 18] :tip [-28 10 26] :shape :c-shape :palm-ori :in) :nmf (nmf :brows "neutral" :mouth "chemistry"))
    (kf :idx 2 :label "Mix Solutions" :rule "Both C-hands swirl inward mixing chemical reactants" :tip [14 14 34] :knuckle [42 28 22] :wrist [78 56 8] :shape :c-shape :palm :down :ease :smooth :base-mode :override :base-override (base-override :wrist [-78 46 8] :knuckle [-42 18 22] :tip [-14 2 34] :shape :c-shape :palm-ori :down) :nmf (nmf :brows "neutral" :mouth "chemistry"))
  )

  (sign :id "biology" :word "BIOLOGY" :cat "stem" :gloss "BIOLOGY"
    :label "Biology / Living Science"
    :desc "Dominant pinched hand rises and opens upward from non-dominant base hand depicting living biological growth." :aliases ("BIOLOGICAL" "BIOLOGIST" "ORGANISM")
    (kf :idx 1 :label "Living Seed Core" :rule "Pinched dominant hand starts above non-dominant cupped base" :tip [-15 24 22] :knuckle [15 38 14] :wrist [58 70 0] :shape :pinch :palm :up :ease :smooth :base-mode :override :base-override (base-override :wrist [-76 62 0] :knuckle [-42 36 14] :tip [-20 26 20] :shape :c-shape :palm-ori :up) :nmf (nmf :brows "neutral" :mouth "biology"))
    (kf :idx 2 :label "Bloom Living Growth" :rule "Dominant hand rises and opens outward into living biological form" :tip [5 -28 32] :knuckle [32 2 22] :wrist [70 42 6] :shape :spread :palm :up :ease :smooth :base-mode :override :base-override (base-override :wrist [-76 62 0] :knuckle [-42 36 14] :tip [-20 26 20] :shape :c-shape :palm-ori :up) :nmf (nmf :brows "raised" :mouth "biology"))
  )

  (sign :id "physics" :word "PHYSICS" :cat "stem" :gloss "PHYSICS"
    :label "Physics / Forces & Energy"
    :desc "Both fists pulse forward and back in balanced opposition depicting physical forces and energy transfer." :aliases ("PHYSICAL" "PHYSICIST")
    (kf :idx 1 :label "Opposing Force Charge" :rule "Both closed fists poise in front of chest aligned horizontally" :tip [22 4 28] :knuckle [48 24 18] :wrist [82 58 4] :shape :fist :palm :in :ease :smooth :base-mode :mirror :nmf (nmf :brows "neutral" :mouth "physics"))
    (kf :idx 2 :label "Dynamic Energy Pulse" :rule "Both fists pulse sharply outward and apart demonstrating physical force" :tip [54 -4 44] :knuckle [78 18 30] :wrist [108 52 14] :shape :fist :palm :out :ease :snap :base-mode :mirror :nmf (nmf :brows "neutral" :mouth "physics" :tilt "nod"))
  )

  (sign :id "maths" :word "MATHS" :cat "stem" :gloss "MATHS"
    :label "Maths / Arithmetic"
    :desc "M-letter fingers tapping rhythmically across palm." :aliases ("MATH" "MATHEMATICS" "ARITHMETIC")
    (kf :idx 1 :label "Tap M Fingers" :rule "Three fingers of dominant hand tap non-dominant palm" :tip [-50 25 12] :knuckle [0 35 5] :wrist [60 70 -10] :shape :flat :palm :down :base-mode :base-hold :nmf (nmf :brows "neutral" :mouth "maths"))
    (kf :idx 2 :label "Tap Second Stroke" :rule "Second tap calculation rhythm" :tip [-40 20 12] :knuckle [10 30 5] :wrist [70 65 -10] :shape :flat :palm :down :base-mode :base-hold :nmf (nmf :brows "neutral" :mouth "maths"))
  )

  (sign :id "number" :word "NUMBER" :cat "stem" :gloss "NUMBER"
    :label "Number / Count"
    :desc "Fingertips tap together counting rhythmically." :aliases ("NUMBERS" "COUNT" "COUNTING")
    (kf :idx 1 :label "Fingertip Pinch" :rule "Dominant thumb and index pinch tapping non-dominant index" :tip [-65 -10 18] :knuckle [-10 15 8] :wrist [50 60 -10] :shape :pinch :palm :side :base-mode :base-hold :nmf (nmf :brows "neutral" :mouth "number"))
    (kf :idx 2 :label "Count Step" :rule "Rebound count tap" :tip [-55 10 18] :knuckle [0 25 8] :wrist [60 65 -10] :shape :pinch :palm :side :base-mode :base-hold :nmf (nmf :brows "neutral" :mouth "count"))
  )

  (sign :id "equal" :word "EQUAL" :cat "stem" :gloss "EQUAL"
    :label "Equals / Same"
    :desc "Both index fingers held parallel horizontally like an equals sign (=)." :aliases ("EQUALS" "SAME" "EQUIVALENT")
    (kf :idx 1 :label "Parallel Index Bars" :rule "Dominant index placed parallel just above non-dominant index" :tip [-35 0 20] :knuckle [15 10 10] :wrist [75 45 0] :shape :point :palm :in :hold 150 :ease :ease-out :base-mode :vowel-board :base-override (base-override :shift-x 0 :shift-y 15 :shift-z 0) :nmf (nmf :brows "neutral" :mouth "equal"))
    (kf :idx 2 :label "Press Equality" :rule "Both horizontal fingers tap together confirming equality" :tip [-35 15 20] :knuckle [15 25 10] :wrist [75 55 0] :shape :point :palm :in :hold 100 :ease :snap :base-mode :vowel-board :base-override (base-override :shift-x 0 :shift-y 15 :shift-z 0) :nmf (nmf :brows "neutral" :mouth "equal"))
  )

  (sign :id "water" :word "WATER" :cat "stem" :gloss "WATER"
    :label "Water / Liquid"
    :desc "Index finger taps side of chin twice (BSL water sign)." :aliases ("LIQUID")
    (kf :idx 1 :label "Tap Chin 1" :rule "Index finger touches right side of chin" :tip [1.4 -40.5 22] :knuckle [31.4 -10.5 12] :wrist [69.9 28.8 0] :shape :point :palm :in :nmf (nmf :brows "neutral" :mouth "water") :anchor :chin)
    (kf :idx 2 :label "Tap Chin 2" :rule "Index finger lifts slightly and taps chin second time" :tip [2.9 -38 24] :knuckle [30.9 -8 14] :wrist [68 30.1 4] :shape :point :palm :in :nmf (nmf :brows "neutral" :mouth "water") :anchor :chin)
  )

  (sign :id "light" :word "LIGHT" :cat "stem" :gloss "LIGHT"
    :label "Light / Shine"
    :desc "Pinched hand near temple opens outward into bright radiating fingers." :aliases ("SHINE" "BRIGHT")
    (kf :idx 1 :label "Spark Point" :rule "Fingers pinched near temple" :tip [17.2 -69.7 25] :knuckle [42.2 -39.7 15] :wrist [77.1 2.5 0] :shape :pinch :palm :out :nmf (nmf :brows "raised" :mouth "light") :anchor :temple)
    (kf :idx 2 :label "Radiate Light Rays" :rule "Fingers splay open wide projecting light downward and outward" :tip [30 -10 55] :knuckle [55 20 35] :wrist [85 60 15] :shape :spread :palm :out :nmf (nmf :brows "raised" :mouth "light"))
  )

  (sign :id "hello" :word "HELLO" :cat "conversation" :gloss "HELLO"
    :label "Hello / Greetings"
    :desc "Dominant open flat hand waves warmly from temple forward." :aliases ("HI" "GREETINGS")
    (kf :idx 1 :label "Temple Salute" :rule "Open flat hand near right temple" :tip [17.1 -68.6 28] :knuckle [42.1 -38.6 15] :wrist [73.5 3.4 0] :shape :flat :palm :out :nmf (nmf :brows "raised" :mouth "hello") :anchor :temple)
    (kf :idx 2 :label "Wave Forward" :rule "Hand sweeps warmly forward with open welcome" :tip [85 -40 50] :knuckle [110 -10 30] :wrist [135 30 10] :shape :flat :palm :out :nmf (nmf :brows "raised" :mouth "hello" :tilt "nod"))
  )

  (sign :id "thank-you" :word "THANK YOU" :cat "conversation" :gloss "THANK-YOU"
    :label "Thank You / Thanks"
    :desc "Flat hand fingertips touch chin and move forward toward conversational partner." :aliases ("THANKS" "THANK" "GRATITUDE")
    (kf :idx 1 :label "Touch Chin" :rule "Fingertips of flat dominant hand touch chin/lips" :tip [0 -45 24] :knuckle [35 -10 12] :wrist [80 35 0] :shape :flat-closed :palm :in :nmf (nmf :brows "raised" :mouth "thank you") :anchor :lips)
    (kf :idx 2 :label "Extend Gratitude Forward" :rule "Hand moves smoothly forward toward receiver" :tip [0 5 65] :knuckle [25 35 45] :wrist [70 70 20] :shape :flat-closed :palm :up :nmf (nmf :brows "raised" :mouth "thank you" :tilt "nod"))
  )

  (sign :id "please" :word "PLEASE" :cat "conversation" :gloss "PLEASE"
    :label "Please"
    :desc "Flat hand fingertips touch chin and move forward (identical root to thank you with please mouthing)." :aliases ("PRAY-THEE")
    (kf :idx 1 :label "Touch Lips/Chin" :rule "Flat fingertips rest at lips/chin" :tip [0 -45 24] :knuckle [35 -10 12] :wrist [80 35 0] :shape :flat-closed :palm :in :nmf (nmf :brows "raised" :mouth "please") :anchor :lips)
    (kf :idx 2 :label "Extend Forward" :rule "Hand moves forward gracefully" :tip [0 15 60] :knuckle [25 45 40] :wrist [70 80 15] :shape :flat-closed :palm :up :nmf (nmf :brows "raised" :mouth "please" :tilt "nod"))
  )

  (sign :id "yes" :word "YES" :cat "conversation" :gloss "YES"
    :label "Yes / Agree"
    :desc "Dominant fist nods up and down like an agreeing head." :aliases ("YEAH" "AFFIRMATIVE")
    (kf :idx 1 :label "Fist Up" :rule "Closed fist tilts back ready to nod" :tip [35 -10 25] :knuckle [60 15 15] :wrist [95 55 0] :shape :fist :palm :out :nmf (nmf :brows "raised" :mouth "yes"))
    (kf :idx 2 :label "Fist Nod Down" :rule "Fist nods down decisively like a head nod" :tip [35 30 25] :knuckle [60 55 15] :wrist [95 85 0] :shape :fist :palm :out :nmf (nmf :brows "raised" :mouth "yes" :tilt "nod"))
  )

  (sign :id "no" :word "NO" :cat "conversation" :gloss "NO"
    :label "No / Negative"
    :desc "Index and middle fingers snap shut against thumb twice." :aliases ("NOPE" "NEGATIVE")
    (kf :idx 1 :label "Beak Open" :rule "Index and middle fingers extend open from thumb" :tip [35 -25 25] :knuckle [60 5 15] :wrist [95 45 0] :shape :v :palm :out :nmf (nmf :brows "furrowed" :mouth "no"))
    (kf :idx 2 :label "Snap Shut" :rule "Fingers snap closed against thumb" :tip [35 0 25] :knuckle [60 25 15] :wrist [95 65 0] :shape :pinch :palm :out :nmf (nmf :brows "furrowed" :mouth "no"))
  )

  (sign :id "good" :word "GOOD" :cat "conversation" :gloss "GOOD"
    :label "Good / Well"
    :desc "Dominant thumbs-up fist held in front of chest moving forward with bright affirmation." :aliases ("WELL" "EXCELLENT" "FINE")
    (kf :idx 1 :label "Thumb Up at Chest" :rule "Thumbs up gesture held in front of heart" :tip [25 0 25] :knuckle [50 25 15] :wrist [85 65 0] :shape :thumb-up :palm :side :base-mode :rest :nmf (nmf :brows "raised" :mouth "good"))
    (kf :idx 2 :label "Affirmative Thrust" :rule "Thumbs up moves forward with bright affirmation" :tip [20 10 50] :knuckle [45 35 35] :wrist [80 70 15] :shape :thumb-up :palm :side :base-mode :rest :nmf (nmf :brows "raised" :mouth "good" :tilt "nod"))
  )

  (sign :id "friend" :word "FRIEND" :cat "conversation" :gloss "FRIEND"
    :label "Friend / Companionship"
    :desc "Dominant index hooks into non-dominant index in an affectionate interlocking clasp." :aliases ("FRIENDS" "COMPANION" "PARTNER")
    (kf :idx 1 :label "Approach Hook" :rule "Dominant hooked index approaches non-dominant hooked index" :tip [-45 -10 20] :knuckle [5 15 10] :wrist [65 55 -10] :shape :point :palm :in :base-mode :mirror :nmf (nmf :brows "raised" :mouth "friend"))
    (kf :idx 2 :label "Interlock Clasp" :rule "Both index fingers lock together warmly" :tip [-55 5 16] :knuckle [-10 20 8] :wrist [50 65 -10] :shape :point :palm :in :base-mode :mirror :nmf (nmf :brows "raised" :mouth "friend" :tilt "nod"))
  )

  (sign :id "sun" :word "SUN" :cat "stem" :gloss "SUN"
    :label "Sun / Solar"
    :desc "Dominant index traces a circle above head, then opens into a radiating open palm." :aliases ("SOLAR" "SUNLIGHT" "SUNSHINE")
    (kf :idx 1 :label "Trace Sun Circle" :rule "Index finger circles clockwise overhead" :tip [20 -70 30] :knuckle [45 -35 20] :wrist [75 10 0] :shape :point :palm :out :nmf (nmf :brows "raised" :mouth "sun"))
    (kf :idx 2 :label "Radiate Solar Rays" :rule "Hand opens wide into spread claw shining down on solar system" :tip [35 -40 50] :knuckle [60 -10 35] :wrist [90 35 15] :shape :spread :palm :out :nmf (nmf :brows "raised" :mouth "sun" :tilt "tilt-right"))
  )

  (sign :id "planet" :word "PLANET" :cat "stem" :gloss "PLANET"
    :label "Planet / World"
    :desc "Curved dominant hand traces an orbital arc around a spherical non-dominant base." :aliases ("PLANETS" "PLANETARY")
    (kf :idx 1 :label "Orbital Approach" :rule "Curved claw hand positions above spherical base fist" :tip [-25 0 25] :knuckle [10 20 15] :wrist [60 65 0] :shape :claw :palm :down :base-mode :override :base-override (base-override :shape :fist :palm-ori :in :shift-x -10 :shift-y 10 :shift-z 0) :nmf (nmf :brows "neutral" :mouth "planet"))
    (kf :idx 2 :label "Orbital Sweep" :rule "Dominant hand sweeps in a semi-circular orbital path around base" :tip [35 10 30] :knuckle [65 30 18] :wrist [105 70 5] :shape :claw :palm :down :base-mode :override :base-override (base-override :shape :fist :palm-ori :in :shift-x -10 :shift-y 10 :shift-z 0) :nmf (nmf :brows "neutral" :mouth "planet"))
  )

  (sign :id "orbit" :word "ORBIT" :cat "stem" :gloss "ORBIT"
    :label "Orbit / Revolution"
    :desc "Dominant index revolves continuously around non-dominant vertical index core." :aliases ("REVOLVE" "REVOLUTION" "ORBITAL")
    (kf :idx 1 :label "Start Behind Axis" :rule "Dominant index arcs behind non-dominant anchor axis" :tip [-40 10 15] :knuckle [-5 25 10] :wrist [55 65 -5] :shape :point :palm :down :base-mode :override :base-override (base-override :shape :point :palm-ori :in :shift-x -15 :shift-y 20 :shift-z 0) :nmf (nmf :brows "neutral" :mouth "orbit"))
    (kf :idx 2 :label "Sweep Across Front" :rule "Dominant index sweeps forward in a broad horizontal elliptic curve" :tip [25 15 45] :knuckle [55 35 30] :wrist [90 70 15] :shape :point :palm :down :base-mode :override :base-override (base-override :shape :point :palm-ori :in :shift-x -15 :shift-y 20 :shift-z 0) :nmf (nmf :brows "neutral" :mouth "orbit"))
    (kf :idx 3 :label "Complete Loop" :rule "Returns to start point confirming continuous closed Keplerian orbit" :tip [-35 10 20] :knuckle [0 25 12] :wrist [60 65 -5] :shape :point :palm :down :base-mode :override :base-override (base-override :shape :point :palm-ori :in :shift-x -15 :shift-y 20 :shift-z 0) :nmf (nmf :brows "neutral" :mouth "orbit"))
  )

  (sign :id "earth" :word "EARTH" :cat "stem" :gloss "EARTH"
    :label "Earth / Terra"
    :desc "Both curved open hands form a sphere, tilting slightly on its axial plane." :aliases ("GLOBE" "TERRA" "WORLD")
    (kf :idx 1 :label "Form Top Hemispheres" :rule "Both curved hands frame the northern sphere" :tip [-10 5 30] :knuckle [25 25 18] :wrist [70 60 5] :shape :claw :palm :side :base-mode :mirror :nmf (nmf :brows "neutral" :mouth "earth"))
    (kf :idx 2 :label "Rotate Axis" :rule "Hands tilt diagonally denoting axial tilt" :tip [15 15 32] :knuckle [45 35 20] :wrist [85 70 5] :shape :claw :palm :side :base-mode :mirror :nmf (nmf :brows "neutral" :mouth "earth" :tilt "tilt-left"))
  )

  (sign :id "moon" :word "MOON" :cat "stem" :gloss "MOON"
    :label "Moon / Lunar"
    :desc "C-hand (crescent shape) positioned near eye/temple, moving slightly upward." :aliases ("LUNAR" "CRESCENT")
    (kf :idx 1 :label "Crescent at Eye" :rule "Thumb and index form C-shape near dominant eye" :tip [8.7 -60.5 28] :knuckle [33.7 -30.5 18] :wrist [70.6 11.1 0] :shape :c-shape :palm :side :nmf (nmf :brows "raised" :mouth "moon") :anchor :eye)
    (kf :idx 2 :label "Ascend Lunar Arc" :rule "Crescent moves gently outward and upward into the night sky" :tip [70 -70 35] :knuckle [95 -40 22] :wrist [125 0 5] :shape :c-shape :palm :side :nmf (nmf :brows "raised" :mouth "moon" :tilt "tilt-right"))
  )

  (sign :id "gravity" :word "GRAVITY" :cat "stem" :gloss "GRAVITY"
    :label "Gravity / Attraction"
    :desc "Open flat hand drops abruptly downward into flat base palm with authoritative weight." :aliases ("GRAVITATIONAL" "WEIGHT")
    (kf :idx 1 :label "Suspended High" :rule "Dominant open hand suspended flat above base" :tip [-20 -20 30] :knuckle [15 0 20] :wrist [65 40 10] :shape :flat :palm :down :base-mode :override :base-override (base-override :shape :flat-closed :palm-ori :up :shift-x -10 :shift-y 25 :shift-z 0) :nmf (nmf :brows "furrowed" :mouth "gravity"))
    (kf :idx 2 :label "Sudden Downward Drop" :rule "Hand plunges straight down striking the base with gravitational mass" :tip [-40 30 15] :knuckle [-5 40 5] :wrist [55 75 -5] :shape :flat :palm :down :base-mode :override :base-override (base-override :shape :flat-closed :palm-ori :up :shift-x -10 :shift-y 25 :shift-z 0) :nmf (nmf :brows "furrowed" :mouth "down" :tilt "nod"))
  )

  (sign :id "fast" :word "FAST" :cat "stem" :gloss "FAST"
    :label "Fast / Rapid / Quick"
    :desc "Dominant index flicks rapidly across non-dominant index in a high-velocity spark." :aliases ("QUICK" "RAPID" "SPEED" "FASTEST")
    (kf :idx 1 :label "Cock Finger" :rule "Dominant hooked index poised right behind base index" :tip [-45 0 20] :knuckle [0 15 12] :wrist [60 55 0] :shape :point :palm :out :base-mode :override :base-override (base-override :shape :point :palm-ori :in :shift-x -15 :shift-y 10 :shift-z 0) :nmf (nmf :brows "raised" :mouth "fast"))
    (kf :idx 2 :label "High-Velocity Flick" :rule "Dominant index snaps rapidly forward in an instant strike" :tip [10 -10 50] :knuckle [40 10 35] :wrist [85 45 15] :shape :point :palm :out :base-mode :override :base-override (base-override :shape :point :palm-ori :in :shift-x -15 :shift-y 10 :shift-z 0) :nmf (nmf :brows "raised" :mouth "fast" :tilt "nod"))
  )

  (sign :id "time" :word "TIME" :cat "stem" :gloss "TIME"
    :label "Time / Period"
    :desc "Dominant index finger taps the wrist watch face twice on non-dominant carpal." :aliases ("CLOCK" "PERIOD" "DURATION" "HOUR")
    (kf :idx 1 :label "Tap Wrist 1" :rule "Dominant index taps outer wrist face of base hand" :tip [-55 35 10] :knuckle [-10 40 5] :wrist [45 70 -10] :shape :point :palm :down :base-mode :override :base-override (base-override :shape :flat-closed :palm-ori :down :shift-x -20 :shift-y 20 :shift-z 0) :nmf (nmf :brows "neutral" :mouth "time"))
    (kf :idx 2 :label "Lift" :rule "Slight rebound lift" :tip [-50 15 20] :knuckle [-5 25 12] :wrist [50 60 -5] :shape :point :palm :down :base-mode :override :base-override (base-override :shape :flat-closed :palm-ori :down :shift-x -20 :shift-y 20 :shift-z 0) :nmf (nmf :brows "neutral" :mouth "time"))
    (kf :idx 3 :label "Tap Wrist 2" :rule "Second tap confirming temporal measurement" :tip [-55 35 10] :knuckle [-10 40 5] :wrist [45 70 -10] :shape :point :palm :down :base-mode :override :base-override (base-override :shape :flat-closed :palm-ori :down :shift-x -20 :shift-y 20 :shift-z 0) :nmf (nmf :brows "neutral" :mouth "time"))
  )

  (sign :id "energy" :word "ENERGY" :cat "stem" :gloss "ENERGY"
    :label "Energy / Power"
    :desc "Curved claw hand sweeps firmly downward in front of upper chest/arm depicting kinetic energy and power." :aliases ("POWER" "FORCE-FIELD")
    (kf :idx 1 :label "High Arm Start" :rule "Clawed fingertips touch upper forearm" :tip [40 -15 20] :knuckle [65 10 12] :wrist [100 50 0] :shape :claw :palm :in :nmf (nmf :brows "neutral" :mouth "energy"))
    (kf :idx 2 :label "Power Stroke Down" :rule "Hand pulls down flexing wrist with kinetic vigor" :tip [25 25 25] :knuckle [50 45 15] :wrist [85 80 0] :shape :claw :palm :in :nmf (nmf :brows "raised" :mouth "energy" :tilt "nod"))
  )

  (sign :id "force" :word "FORCE" :cat "stem" :gloss "FORCE"
    :label "Force / Push"
    :desc "Both flat open palms face forward at shoulder height and push outward with muscular effort." :aliases ("PUSH" "FORCES")
    (kf :idx 1 :label "Poised at Chest" :rule "Both flat hands held vertical in front of shoulders" :tip [0 -10 20] :knuckle [30 15 10] :wrist [75 55 0] :shape :flat :palm :out :base-mode :mirror :nmf (nmf :brows "furrowed" :mouth "force"))
    (kf :idx 2 :label "Muscular Push Out" :rule "Both palms thrust forward driving against resistance" :tip [0 -5 65] :knuckle [25 20 50] :wrist [70 60 25] :shape :flat :palm :out :base-mode :mirror :nmf (nmf :brows "furrowed" :mouth "force" :tilt "nod"))
  )

  (sign :id "pressure" :word "PRESSURE" :cat "stem" :gloss "PRESSURE"
    :label "Pressure / Force over Area"
    :desc "Both flat palms press firmly against each other downward, showing compressive stress and force over surface area." :aliases ("COMPRESSION" "STRESS")
    (kf :idx 1 :label "Align Opposing Palms" :rule "Both flat hands hover opposed at mid chest" :tip [0 -5 22] :knuckle [25 15 12] :wrist [65 55 0] :shape :flat :palm :down :base-mode :mirror :nmf (nmf :brows "furrowed" :mouth "pressure"))
    (kf :idx 2 :label "Compress Surface" :rule "Palms compress together firmly with sustained tension" :tip [0 15 22] :knuckle [25 35 12] :wrist [65 70 0] :shape :flat :palm :down :hold 200 :ease :snap :base-mode :mirror :nmf (nmf :brows "furrowed" :mouth "tight-lips" :tilt "nod"))
  )

  (sign :id "current" :word "CURRENT" :cat "stem" :gloss "CURRENT"
    :label "Electric Current / Amperage"
    :desc "Non-dominant arm forms stationary conductor while dominant index/bent hand ripples swiftly along it showing electron drift." :aliases ("AMPERE" "AMPS" "ELECTRIC-CURRENT")
    (kf :idx 1 :label "Anchor Conductor Wire" :rule "Non-dominant forearm extends horizontally as conductor; dominant index poises at proximal end" :tip [-45 15 20] :knuckle [-15 35 12] :wrist [35 65 0] :shape :point :palm :lateral :base-mode :base-hold :base-override (base-override :palm [-50 30 15]) :nmf (nmf :brows "neutral" :mouth "current"))
    (kf :idx 2 :label "Electron Drift Sweep" :rule "Dominant index ripples swiftly along wire toward distal terminal" :tip [35 10 25] :knuckle [60 30 15] :wrist [95 60 0] :shape :point :palm :lateral :hold 160 :ease :ease-out :base-mode :base-hold :nmf (nmf :brows "neutral" :mouth "current" :tilt "nod"))
  )

  (sign :id "voltage" :word "VOLTAGE" :cat "stem" :gloss "VOLTAGE"
    :label "Voltage / Potential Difference"
    :desc "Both V-hands oppose each other with electric charge tension, pulsing outward showing electromotive potential." :aliases ("VOLTS" "POTENTIAL-DIFFERENCE")
    (kf :idx 1 :label "Form V Potential" :rule "Both hands form V-shape facing each other at chest height" :tip [-15 0 25] :knuckle [15 25 15] :wrist [55 65 0] :shape :v :palm :lateral :base-mode :mirror :nmf (nmf :brows "neutral" :mouth "volt"))
    (kf :idx 2 :label "Pulse Potential Gradient" :rule "V-hands pulse outward with energetic electromotive snap" :tip [30 -5 35] :knuckle [55 20 22] :wrist [90 55 5] :shape :v :palm :out :hold 180 :ease :snap :base-mode :mirror :nmf (nmf :brows "raised" :mouth "volt" :tilt "nod"))
  )

  (sign :id "resistance" :word "RESISTANCE" :cat "stem" :gloss "RESISTANCE"
    :label "Resistance / Ohms"
    :desc "Dominant fist attempts to push through but is impeded by non-dominant flat barrier hand." :aliases ("OHMS" "IMPEDANCE" "RESIST")
    (kf :idx 1 :label "Impede at Barrier" :rule "Non-dominant flat hand forms barrier; dominant fist pushes against it" :tip [-10 10 20] :knuckle [20 35 10] :wrist [60 70 -5] :shape :fist :palm :in :base-mode :base-hold :base-override (base-override :palm [-25 15 20]) :nmf (nmf :brows "furrowed" :mouth "tight-lips"))
    (kf :idx 2 :label "Resist and Hold" :rule "Tension locks against the barrier demonstrating electrical opposition" :tip [-5 12 22] :knuckle [25 37 12] :wrist [65 72 -3] :shape :fist :palm :in :hold 220 :ease :snap :base-mode :base-hold :nmf (nmf :brows "furrowed" :mouth "tight-lips" :tilt "nod"))
  )

  (sign :id "atom" :word "ATOM" :cat "stem" :gloss "ATOM"
    :label "Atom / Atomic Nucleus & Orbitals"
    :desc "Dominant pinch handshape circles non-dominant fist or core showing orbiting electrons and atomic structure." :aliases ("ATOMIC" "NUCLEUS" "ELECTRON" "MOLECULE")
    (kf :idx 1 :label "Core Nucleus" :rule "Dominant pinched fingers hover directly over stationary base fist" :tip [-10 0 25] :knuckle [15 20 15] :wrist [55 55 0] :shape :pinch :palm :in :base-mode :vowel-board :nmf (nmf :brows "raised" :mouth "atom"))
    (kf :idx 2 :label "Orbital Shell Loop" :rule "Pinched hand sweeps an orbital ellipse around nucleus" :tip [25 -10 35] :knuckle [50 10 22] :wrist [85 45 5] :shape :pinch :palm :in :hold 180 :ease :smooth :base-mode :vowel-board :nmf (nmf :brows "raised" :mouth "atom" :tilt "nod"))
  )

  (sign :id "bohr-model" :word "BOHR MODEL" :cat "stem" :gloss "BOHR-MODEL"
    :label "Bohr Model / Quantized Energy Levels"
    :desc "Non-dominant fist anchors atomic nucleus while dominant index steps between discrete circular orbital shells." :aliases ("BOHR" "BOHR-LAW" "QUANTIZED-ORBITS")
    (kf :idx 1 :label "Nucleus Locus" :rule "Non-dominant fist holds stationary nucleus anchor at center" :tip [-15 5 22] :knuckle [15 25 12] :wrist [55 60 0] :shape :fist :palm :in :base-mode :vowel-board :nmf (nmf :brows "raised" :mouth "bohr"))
    (kf :idx 2 :label "Inner Shell n=1" :rule "Dominant index traces tight inner ground-state orbit" :tip [5 -5 30] :knuckle [30 15 20] :wrist [70 50 5] :shape :point :palm :down :hold 140 :ease :smooth :base-mode :vowel-board :nmf (nmf :brows "neutral" :mouth "atom"))
    (kf :idx 3 :label "Outer Shell n=2" :rule "Dominant index expands out to step into discrete higher energy shell" :tip [35 -15 40] :knuckle [60 10 25] :wrist [95 45 10] :shape :point :palm :down :hold 180 :ease :smooth :base-mode :vowel-board :nmf (nmf :brows "raised" :mouth "level" :tilt "nod"))
  )

  (sign :id "kepler-law" :word "KEPLER LAW" :cat "stem" :gloss "KEPLER-HARMONIC-LAW"
    :label "Kepler's Third (Harmonic) Law"
    :desc "Non-dominant fist anchors the Sun focus while dominant index traces variable-speed elliptical orbits." :aliases ("KEPLER" "HARMONIC-LAW" "PLANETARY-ORBITS")
    (kf :idx 1 :label "Solar Center Anchor" :rule "Non-dominant fist anchors the Sun locus; dominant index begins outer ellipse" :tip [-20 0 25] :knuckle [10 20 15] :wrist [55 60 0] :shape :point :palm :down :base-mode :vowel-board :nmf (nmf :brows "raised" :mouth "kepler"))
    (kf :idx 2 :label "Elliptic Sweep Fast-Slow" :rule "Dominant index accelerates through perihelion sweep" :tip [30 15 45] :knuckle [55 35 30] :wrist [90 70 15] :shape :point :palm :down :hold 180 :ease :smooth :base-mode :vowel-board :nmf (nmf :brows "neutral" :mouth "orbit" :tilt "nod"))
  )

  (sign :id "velocity" :word "VELOCITY" :cat "stem" :gloss "VELOCITY"
    :label "Velocity / Vector Speed"
    :desc "Dominant V or index hand slices forward along a strict directional vector combining speed with heading." :aliases ("SPEED-VECTOR" "DIRECTIONAL-SPEED")
    (kf :idx 1 :label "Poise Vector Origin" :rule "Flat hand with extended index points along trajectory axis at origin" :tip [-25 5 20] :knuckle [5 25 10] :wrist [45 55 0] :shape :point :palm :lateral :nmf (nmf :brows "neutral" :mouth "velocity"))
    (kf :idx 2 :label "Swift Directional Displacement" :rule "Hand slices forward through 3D space with constant velocity" :tip [45 -15 55] :knuckle [70 5 38] :wrist [105 35 18] :shape :point :palm :lateral :hold 170 :ease :ease-out :nmf (nmf :brows "neutral" :mouth "velocity" :tilt "nod"))
  )

  (sign :id "acceleration" :word "ACCELERATION" :cat "stem" :gloss "ACCELERATION"
    :label "Acceleration / Rate of Change of Velocity"
    :desc "Hand starts in steady poise then surges forward with explosive speed and increasing displacement." :aliases ("ACCELERATE" "ACCELERATING" "SURGE")
    (kf :idx 1 :label "Initial Low Velocity" :rule "Flat hand begins with slow creeping motion at origin" :tip [-30 10 18] :knuckle [-5 30 10] :wrist [35 60 0] :shape :flat :palm :lateral :hold 140 :ease :ease-in :nmf (nmf :brows "furrowed" :mouth "mm"))
    (kf :idx 2 :label "Explosive Acceleration Surge" :rule "Hand surges forward rapidly with wide displacement and snap terminal hold" :tip [55 -20 70] :knuckle [80 0 50] :wrist [115 30 25] :shape :flat :palm :lateral :hold 200 :ease :snap :nmf (nmf :brows "raised" :mouth "puffed-cheeks" :tilt "nod"))
  )

  (sign :id "fraction" :word "FRACTION" :cat "stem" :gloss "FRACTION"
    :label "Fraction / Numerator over Denominator"
    :desc "Dominant flat hand slices horizontally between upper numerator and lower denominator loci." :aliases ("FRACTIONS" "NUMERATOR" "DENOMINATOR" "DIVISION")
    (kf :idx 1 :label "Numerator Plane" :rule "Dominant index/flat hand indicates upper value above horizontal fraction bar" :tip [15 -30 25] :knuckle [40 -5 15] :wrist [75 30 0] :shape :point :palm :down :nmf (nmf :brows "raised" :mouth "fraction"))
    (kf :idx 2 :label "Horizontal Fraction Bar Slice" :rule "Flat hand slices horizontally across separating numerator and denominator" :tip [0 5 25] :knuckle [25 25 15] :wrist [65 55 0] :shape :flat :palm :down :hold 120 :ease :snap :nmf (nmf :brows "neutral" :mouth "fraction"))
    (kf :idx 3 :label "Denominator Plane" :rule "Hand points downward indicating lower denominator quantity" :tip [15 35 22] :knuckle [40 60 12] :wrist [75 90 0] :shape :point :palm :down :hold 160 :ease :ease-out :nmf (nmf :brows "neutral" :mouth "fraction" :tilt "nod"))
  )

  (sign :id "slope" :word "SLOPE" :cat "stem" :gloss "SLOPE"
    :label "Slope / Gradient / Calculus Tangent"
    :desc "Non-dominant flat horizontal baseline anchors origin while dominant flat hand pivots at an angle to demonstrate gradient." :aliases ("GRADIENT" "TANGENT" "PITCH")
    (kf :idx 1 :label "Horizontal Run Baseline" :rule "Non-dominant hand forms horizontal run; dominant hand rests flat at base" :tip [-20 20 20] :knuckle [10 40 10] :wrist [50 70 0] :shape :flat :palm :down :base-mode :base-hold :base-override (base-override :palm [-30 25 20]) :nmf (nmf :brows "neutral" :mouth "slope"))
    (kf :idx 2 :label "Rise Angle Gradient" :rule "Dominant hand tilts upward to display rise over run tangent angle" :tip [25 -25 40] :knuckle [50 5 25] :wrist [80 45 8] :shape :flat :palm :lateral :hold 200 :ease :snap :base-mode :base-hold :nmf (nmf :brows "raised" :mouth "slope" :tilt "nod"))
  )

  (sign :id "pendulum" :word "PENDULUM" :cat "stem" :gloss "PENDULUM"
    :label "Pendulum / Harmonic Oscillation"
    :desc "Non-dominant index holds fixed upper suspension pivot while dominant hand swings below in harmonic sinusoidal arc." :aliases ("OSCILLATION" "HARMONIC" "SWING")
    (kf :idx 1 :label "Pivot Suspension Point" :rule "Non-dominant index points horizontally at top ceiling pivot; dominant hand at left amplitude" :tip [-35 20 25] :knuckle [-10 40 15] :wrist [30 68 0] :shape :point :palm :down :base-mode :base-hold :base-override (base-override :palm [0 -40 30]) :nmf (nmf :brows "neutral" :mouth "pendulum"))
    (kf :idx 2 :label "Harmonic Right Swing" :rule "Dominant hand swings through nadir to right maximum amplitude" :tip [35 20 25] :knuckle [60 40 15] :wrist [95 68 0] :shape :point :palm :down :hold 180 :ease :smooth :base-mode :base-hold :nmf (nmf :brows "neutral" :mouth "pendulum" :tilt "nod"))
  )

  (sign :id "why-rhq" :word "WHY-RHQ" :cat "grammar" :gloss "WHY[RHQ]"
    :label "Why? (Rhetorical Question Marker)"
    :desc "Dominant index taps chest with eyebrows raised and head tilted right, posing the rhetorical clausal question." :aliases ("WHY-RH" "RHQ-WHY" "WHY-CLAUSETIE")
    (kf :idx 1 :label "Touch Chest Brow Raised" :rule "Dominant index taps upper chest with eyebrows raised in rhetorical anticipation" :tip [-20 -10 20] :knuckle [15 15 12] :wrist [65 55 0] :shape :point :palm :in :hold 140 :ease :snap :nmf (nmf :brows "raised" :mouth "why" :tilt "tilt-right"))
    (kf :idx 2 :label "Rebound & Hold Pause" :rule "Dominant index rebounds slightly holding rhetorical suspense before cause clause" :tip [-5 -20 35] :knuckle [30 5 25] :wrist [80 45 10] :shape :point :palm :in :hold 220 :ease :ease-out :nmf (nmf :brows "raised" :mouth "why" :tilt "tilt-right"))
  )

  (sign :id "reason" :word "REASON" :cat "grammar" :gloss "REASON"
    :label "Reason / Because / Cause"
    :desc "Dominant index taps temple/forehead then extends forward with affirmative head nod." :aliases ("BECAUSE" "CAUSE" "EXPLANATION" "WHY-BECAUSE")
    (kf :idx 1 :label "Index at Temple" :rule "Dominant index tip contacts right side of forehead/temple" :tip [17.2 -69.7 25] :knuckle [42.2 -39.7 15] :wrist [76.4 1 0] :shape :point :palm :in :hold 120 :ease :snap :nmf (nmf :brows "neutral" :mouth "reason") :anchor :temple)
    (kf :idx 2 :label "Extend Forward Asserting Cause" :rule "Index moves forward and slightly down with firm affirmative nod" :tip [25 -20 50] :knuckle [50 5 35] :wrist [85 40 15] :shape :point :palm :in :hold 180 :ease :smooth :nmf (nmf :brows "neutral" :mouth "because" :tilt "nod"))
  )

  (sign :id "suppose" :word "SUPPOSE" :cat "grammar" :gloss "SUPPOSE"
    :label "Suppose / If / Hypothesis"
    :desc "Dominant pinky finger touches high cheekbone near eye twice with raised eyebrows, signaling condition." :aliases ("IF" "HYPOTHESIS" "ASSUME" "CONDITION" "WHETHER")
    (kf :idx 1 :label "Pinky to Cheekbone" :rule "Dominant little finger tip touches high cheekbone near outer eye" :tip [42 -60 24] :knuckle [68 -30 14] :wrist [98 15 0] :shape :point :palm :in :hold 140 :ease :snap :nmf (nmf :brows "raised" :mouth "if" :tilt "tilt-left"))
    (kf :idx 2 :label "Cheek Tap Rebound" :rule "Little finger rebounds slightly and taps again while maintaining condition brow raise" :tip [13.8 -51.9 28] :knuckle [38.8 -21.9 18] :wrist [72.7 22.6 5] :shape :point :palm :in :hold 200 :ease :ease-out :nmf (nmf :brows "raised" :mouth "suppose" :tilt "tilt-left") :anchor :cheek)
  )

  (sign :id "result" :word "RESULT" :cat "grammar" :gloss "RESULT"
    :label "Result / Therefore / Consequence"
    :desc "Both flat hands drop forward and outward from chest with decisive affirmative nod." :aliases ("THEREFORE" "CONSEQUENCE" "SO-RESULT" "THUS")
    (kf :idx 1 :label "Hands Poised at Chest" :rule "Both flat open hands held parallel at upper chest palms inward" :tip [0 -15 25] :knuckle [30 10 15] :wrist [70 45 0] :shape :flat :palm :in :hold 100 :ease :snap :base-mode :mirror :nmf (nmf :brows "neutral" :mouth "result"))
    (kf :idx 2 :label "Drop Forward Decisive" :rule "Both hands sweep forward and turn palms up in decisive conclusion" :tip [20 10 55] :knuckle [50 30 40] :wrist [90 65 20] :shape :flat :palm :up :hold 220 :ease :ease-out :base-mode :mirror :nmf (nmf :brows "neutral" :mouth "therefore" :tilt "nod"))
  )

  (sign :id "compare" :word "COMPARE" :cat "grammar" :gloss "COMPARE"
    :label "Compare / Contrast / Difference"
    :desc "Alternating flat hands dip between Locus A (left) and Locus B (right) establishing spatial contrast." :aliases ("CONTRAST" "DIFFERENCE" "VERSUS" "WHILE")
    (kf :idx 1 :label "Dip Left Locus A" :rule "Non-dominant left hand dips down at Locus A while right hand rises" :tip [-35 -10 35] :knuckle [-5 15 25] :wrist [45 50 10] :shape :flat :palm :down :hold 150 :ease :smooth :base-mode :mirror :nmf (nmf :brows "raised" :mouth "compare" :tilt "tilt-left"))
    (kf :idx 2 :label "Dip Right Locus B" :rule "Dominant right hand dips down at Locus B while left hand rises in contrast" :tip [45 10 35] :knuckle [75 30 25] :wrist [110 65 10] :shape :flat :palm :down :hold 180 :ease :smooth :base-mode :mirror :nmf (nmf :brows "raised" :mouth "contrast" :tilt "tilt-right"))
  )

  (sign :id "prove" :word "PROVE" :cat "stem" :gloss "PROVE"
    :label "Prove / Confirm / Verify"
    :desc "Dominant flat open hand strikes firmly down onto horizontal non-dominant palm, confirming empirical truth." :aliases ("CONFIRM" "VERIFY" "PROOF" "EVIDENCE" "EVIDENT")
    (kf :idx 1 :label "Raise Above Palm" :rule "Dominant flat hand poised vertically above flat horizontal base palm" :tip [-40 -15 28] :knuckle [0 5 18] :wrist [55 45 5] :shape :flat :palm :down :hold 110 :ease :snap :base-mode :vowel-board :nmf (nmf :brows "neutral" :mouth "prove"))
    (kf :idx 2 :label "Firm Downward Strike" :rule "Dominant flat hand strikes down firmly onto base palm in authoritative confirmation" :tip [-45 22 14] :knuckle [5 38 5] :wrist [65 72 -8] :shape :flat :palm :down :hold 240 :ease :snap :base-mode :vowel-board :nmf (nmf :brows "neutral" :mouth "prove" :tilt "nod"))
  )

  (sign :id "what" :word "WHAT" :cat "conversation" :gloss "WHAT"
    :label "What / Query"
    :desc "Both open hands held forward palms up, swinging gently side to side with inquisitive furrowed brows." :aliases ("WHATS")
    (kf :idx 1 :label "Palms Up Chest Level" :rule "Both open flat hands held forward palms up at chest" :tip [15 10 30] :knuckle [45 30 20] :wrist [80 65 5] :shape :flat :palm :up :base-mode :mirror :nmf (nmf :brows "furrowed" :mouth "what"))
    (kf :idx 2 :label "Inquisitive Side Swing" :rule "Both open palms swing outward slightly in inquiry" :tip [45 15 35] :knuckle [75 35 25] :wrist [110 70 10] :shape :flat :palm :up :base-mode :mirror :nmf (nmf :brows "furrowed" :mouth "what" :tilt "nod"))
  )

  (sign :id "where" :word "WHERE" :cat "conversation" :gloss "WHERE"
    :label "Where / Location"
    :desc "Both flat palms facing upward held at chest level move in small horizontal circles with furrowed brows." :aliases ("WHERES")
    (kf :idx 1 :label "Palms Up Center" :rule "Open palms face upward held at mid chest" :tip [20 15 25] :knuckle [50 35 15] :wrist [85 70 0] :shape :flat :palm :up :base-mode :mirror :nmf (nmf :brows "furrowed" :mouth "where"))
    (kf :idx 2 :label "Horizontal Search Circles" :rule "Hands circle slightly outward searching for location" :tip [40 15 35] :knuckle [70 35 25] :wrist [105 70 10] :shape :flat :palm :up :base-mode :mirror :nmf (nmf :brows "furrowed" :mouth "where" :tilt "tilt-left"))
  )

  (sign :id "who" :word "WHO" :cat "conversation" :gloss "WHO"
    :label "Who / Person"
    :desc "Dominant index finger circles in small clockwise circles beside chin with furrowed inquisitive brows." :aliases ("WHOM" "WHOSE")
    (kf :idx 1 :label "Index Near Chin" :rule "Dominant index points upward beside right side of chin" :tip [1.4 -40 24] :knuckle [26.4 -10 14] :wrist [65.7 29.3 0] :shape :point :palm :out :nmf (nmf :brows "furrowed" :mouth "who") :anchor :chin)
    (kf :idx 2 :label "Inquisitive Circle" :rule "Dominant index circles gently beside mouth" :tip [1.4 -46.8 26] :knuckle [26.4 -16.8 16] :wrist [64.9 24.2 0] :shape :point :palm :out :nmf (nmf :brows "furrowed" :mouth "who" :tilt "nod") :anchor :lips)
  )

  (sign :id "why" :word "WHY" :cat "conversation" :gloss "WHY"
    :label "Why / Inquisitive"
    :desc "Dominant index finger points and touches non-dominant chest/shoulder with furrowed inquiring brows." :aliases ("QUERY-WHY" "WHEREFORE")
    (kf :idx 1 :label "Touch Chest" :rule "Dominant index finger taps left upper chest" :tip [-20 -10 20] :knuckle [15 15 12] :wrist [65 55 0] :shape :point :palm :in :nmf (nmf :brows "furrowed" :mouth "why"))
    (kf :idx 2 :label "Inquiring Rebound" :rule "Dominant index rebounds slightly outward with quizzical expression" :tip [-5 -20 35] :knuckle [30 5 25] :wrist [80 45 10] :shape :point :palm :in :nmf (nmf :brows "furrowed" :mouth "why" :tilt "tilt-right"))
  )

  (sign :id "when" :word "WHEN" :cat "conversation" :gloss "WHEN"
    :label "When / Time Point"
    :desc "Dominant fingers flutter lightly forward across cheek from right to left like passing time." :aliases ("WHENEVER")
    (kf :idx 1 :label "Cheek Flutter Start" :rule "Fingertips poised near right cheekbone" :tip [13.9 -52.9 25] :knuckle [38.9 -22.9 15] :wrist [73.6 17.5 0] :shape :spread :palm :out :nmf (nmf :brows "furrowed" :mouth "when") :anchor :cheek)
    (kf :idx 2 :label "Temporal Flutter Forward" :rule "Fingers flutter forward with furrowed questioning brows" :tip [55 -35 45] :knuckle [80 -5 30] :wrist [110 35 15] :shape :spread :palm :out :nmf (nmf :brows "furrowed" :mouth "when" :tilt "nod"))
  )

  (sign :id "how" :word "HOW" :cat "conversation" :gloss "HOW"
    :label "How / Manner"
    :desc "Both curved hands with knuckles touching twist inward and outward from wrists, questioning brows." :aliases ("MANNER")
    (kf :idx 1 :label "Knuckles Touching" :rule "Both curved hands held knuckles together at chest" :tip [-10 10 25] :knuckle [25 30 15] :wrist [70 65 0] :shape :claw :palm :down :base-mode :mirror :nmf (nmf :brows "furrowed" :mouth "how"))
    (kf :idx 2 :label "Twist Outward" :rule "Wrists rotate turning palms upward in inquiry" :tip [25 20 35] :knuckle [55 40 25] :wrist [95 75 10] :shape :flat :palm :up :base-mode :mirror :nmf (nmf :brows "furrowed" :mouth "how" :tilt "tilt-left"))
  )

  (sign :id "goodbye" :word "GOODBYE" :cat "conversation" :gloss "GOODBYE"
    :label "Goodbye / Farewell"
    :desc "Dominant open flat hand waves warmly side-to-side at shoulder height." :aliases ("BYE" "FAREWELL" "SEE-YOU")
    (kf :idx 1 :label "Wave Left" :rule "Open flat hand tilts toward left at upper shoulder level" :tip [45 -50 30] :knuckle [70 -20 20] :wrist [100 20 5] :shape :flat :palm :out :nmf (nmf :brows "raised" :mouth "bye"))
    (kf :idx 2 :label "Wave Right" :rule "Open flat hand tilts smoothly toward right with warm farewell smile" :tip [75 -45 35] :knuckle [95 -15 25] :wrist [120 25 10] :shape :flat :palm :out :nmf (nmf :brows "raised" :mouth "goodbye" :tilt "tilt-right"))
  )

  (sign :id "name" :word "NAME" :cat "conversation" :gloss "NAME"
    :label "Name / Called"
    :desc "Dominant index and middle fingers (two-finger shape) touch the forehead and sweep cleanly outward." :aliases ("NAMES" "CALLED" "NAMED")
    (kf :idx 1 :label "Forehead Left" :rule "Two fingers touch left side of forehead" :tip [17.2 -69.7 25] :knuckle [52.2 -39.7 15] :wrist [92.4 1 0] :shape :v :palm :in :nmf (nmf :brows "neutral" :mouth "name") :anchor :temple)
    (kf :idx 2 :label "Forehead Sweep Across" :rule "Two fingers sweep outward across forehead" :tip [45 -65 32] :knuckle [70 -35 20] :wrist [100 5 5] :shape :v :palm :out :nmf (nmf :brows "neutral" :mouth "name" :tilt "nod"))
  )

  (sign :id "sorry" :word "SORRY" :cat "conversation" :gloss "SORRY"
    :label "Sorry / Apology"
    :desc "Dominant closed fist makes gentle circular rubbing motion over heart with apologetic expression." :aliases ("APOLOGY" "APOLOGISE" "APOLOGIZE" "FORGIVE")
    (kf :idx 1 :label "Fist at Heart" :rule "Closed fist placed against left chest over heart" :tip [-15 0 20] :knuckle [15 25 10] :wrist [60 60 0] :shape :fist :palm :in :nmf (nmf :brows "furrowed" :mouth "sorry"))
    (kf :idx 2 :label "Circular Rub Over Heart" :rule "Fist rubs circularly over heart with sincere head bow" :tip [-20 10 22] :knuckle [10 35 12] :wrist [55 70 0] :shape :fist :palm :in :nmf (nmf :brows "furrowed" :mouth "sorry" :tilt "nod"))
  )

  (sign :id "welcome" :word "WELCOME" :cat "conversation" :gloss "WELCOME"
    :label "Welcome / Receive"
    :desc "Both open hands with palms facing inward sweep from outside inward toward heart in a welcoming embrace." :aliases ("HOSPITALITY" "WELCOME-ALL")
    (kf :idx 1 :label "Open Arms Wide" :rule "Both open hands spread outward welcoming visitor" :tip [65 0 30] :knuckle [90 25 20] :wrist [120 60 5] :shape :flat :palm :in :base-mode :mirror :nmf (nmf :brows "raised" :mouth "welcome"))
    (kf :idx 2 :label "Gather to Heart" :rule "Hands sweep inward toward chest warmly receiving guest" :tip [15 5 25] :knuckle [45 30 15] :wrist [80 65 0] :shape :flat :palm :in :base-mode :mirror :nmf (nmf :brows "raised" :mouth "welcome" :tilt "nod"))
  )

  (sign :id "start" :word "START" :cat "school" :gloss "START"
    :label "Start / Begin"
    :desc "Dominant index finger twists clockwise between non-dominant index and middle fingers like turning a key." :aliases ("BEGIN" "COMMENCE" "STARTS")
    (kf :idx 1 :label "Key in Ignition" :rule "Dominant index inserted between non-dominant index and middle" :tip [-45 15 16] :knuckle [5 25 8] :wrist [60 65 -10] :shape :point :palm :lateral :base-mode :vowel-board :nmf (nmf :brows "raised" :mouth "start"))
    (kf :idx 2 :label "Twist Ignition Key" :rule "Dominant wrist rotates sharply turning key forward to initiate" :tip [-35 10 25] :knuckle [15 20 15] :wrist [70 55 0] :shape :point :palm :lateral :base-mode :vowel-board :nmf (nmf :brows "raised" :mouth "begin" :tilt "nod"))
  )

  (sign :id "stop" :word "STOP" :cat "school" :gloss "STOP"
    :label "Stop / Halt"
    :desc "Dominant flat open hand chops down vertically onto flat horizontal palm of non-dominant hand." :aliases ("HALT" "CEASE" "STOPS" "FREEZE")
    (kf :idx 1 :label "Raise Chopping Hand" :rule "Dominant flat hand poised vertically above horizontal base palm" :tip [-40 -10 25] :knuckle [0 10 15] :wrist [55 50 0] :shape :flat :palm :lateral :base-mode :vowel-board :nmf (nmf :brows "furrowed" :mouth "stop"))
    (kf :idx 2 :label "Decisive Palm Chop" :rule "Dominant hand chops firmly down striking base palm into complete halt" :tip [-45 25 12] :knuckle [5 35 5] :wrist [65 70 -10] :shape :flat :palm :down :base-mode :vowel-board :nmf (nmf :brows "furrowed" :mouth "stop" :tilt "nod"))
  )

  (sign :id "sit" :word "SIT" :cat "school" :gloss "SIT"
    :label "Sit / Be Seated"
    :desc "Dominant hooked two fingers press downward onto non-dominant horizontal fingers like legs sitting down." :aliases ("SIT-DOWN" "SEAT" "SEATED")
    (kf :idx 1 :label "Legs Poised Above Seat" :rule "Hooked two fingers hover above base fingers" :tip [-45 0 22] :knuckle [0 15 12] :wrist [55 55 0] :shape :claw :palm :down :base-mode :vowel-board :nmf (nmf :brows "neutral" :mouth "sit"))
    (kf :idx 2 :label "Press Down to Sit" :rule "Fingers press firmly down onto base denoting sitting down" :tip [-45 25 14] :knuckle [5 35 5] :wrist [65 70 -10] :shape :claw :palm :down :base-mode :vowel-board :nmf (nmf :brows "neutral" :mouth "sit" :tilt "nod"))
  )

  (sign :id "stand" :word "STAND" :cat "school" :gloss "STAND"
    :label "Stand / Stand Up"
    :desc "Dominant inverted V-fingers stand upright on non-dominant flat palm, then elevate upward." :aliases ("STAND-UP")
    (kf :idx 1 :label "Standing on Palm" :rule "Inverted V-fingers stand upright on non-dominant palm" :tip [-45 20 14] :knuckle [0 0 20] :wrist [55 -20 25] :shape :v :palm :down :base-mode :vowel-board :nmf (nmf :brows "raised" :mouth "stand"))
    (kf :idx 2 :label "Rise Tall" :rule "Hand lifts upward asserting tall upright posture" :tip [-35 -25 30] :knuckle [10 -45 35] :wrist [65 -65 40] :shape :v :palm :down :base-mode :vowel-board :nmf (nmf :brows "raised" :mouth "up" :tilt "nod"))
  )

  (sign :id "wait" :word "WAIT" :cat "school" :gloss "WAIT"
    :label "Wait / Hold On"
    :desc "Both flat open hands held out palm forward at mid-chest in reassuring calm posture." :aliases ("HOLD-ON" "PAUSE" "PATIENCE")
    (kf :idx 1 :label "Palm Forward Halt" :rule "Both flat hands pushed forward facing listener at mid-chest" :tip [25 -10 45] :knuckle [55 15 30] :wrist [90 55 10] :shape :flat :palm :out :base-mode :mirror :nmf (nmf :brows "neutral" :mouth "wait"))
    (kf :idx 2 :label "Calm Reassurance" :rule "Hands pulse gently forward reminding student to hold on" :tip [25 -5 55] :knuckle [55 20 40] :wrist [90 60 20] :shape :flat :palm :out :base-mode :mirror :nmf (nmf :brows "neutral" :mouth "wait" :tilt "nod"))
  )

  (sign :id "finish" :word "FINISH" :cat "school" :gloss "FINISH"
    :label "Finish / Completed"
    :desc "Both flat open hands held out in front flick outward from wrists decisively confirming completion." :aliases ("DONE" "COMPLETED" "FINISHED" "END")
    (kf :idx 1 :label "Hands Poised Inward" :rule "Both open flat hands held facing inward at chest level" :tip [-10 5 25] :knuckle [25 25 15] :wrist [70 60 0] :shape :flat :palm :in :base-mode :mirror :nmf (nmf :brows "raised" :mouth "finish"))
    (kf :idx 2 :label "Flick Outward Done" :rule "Both hands flick outward shaking off tasks in finality" :tip [45 20 35] :knuckle [75 40 25] :wrist [110 75 10] :shape :spread :palm :out :base-mode :mirror :nmf (nmf :brows "raised" :mouth "done" :tilt "nod"))
  )

  (sign :id "correct" :word "CORRECT" :cat "school" :gloss "CORRECT"
    :label "Correct / Right"
    :desc "Dominant extended index finger taps firmly onto non-dominant index finger twice in clear affirmation." :aliases ("RIGHT" "ACCURATE" "EXACT")
    (kf :idx 1 :label "Poise Above Index" :rule "Dominant index poises slightly above non-dominant index ready to strike" :tip [-42 -4 22] :knuckle [6 10 12] :wrist [66 46 -4] :shape :point :palm :down :base-mode :override :base-override (base-override :shape :point :palm-ori :in :shift-x -14 :shift-y 16 :shift-z 0) :nmf (nmf :brows "raised" :mouth "correct"))
    (kf :idx 2 :label "Affirmative Tap" :rule "Dominant index strikes firmly down onto non-dominant index confirming correct answer" :tip [-45 18 16] :knuckle [5 28 8] :wrist [65 62 -10] :shape :point :palm :down :base-mode :override :base-override (base-override :shape :point :palm-ori :in :shift-x -14 :shift-y 16 :shift-z 0) :nmf (nmf :brows "raised" :mouth "right" :tilt "nod"))
  )

  (sign :id "wrong" :word "WRONG" :cat "school" :gloss "WRONG"
    :label "Wrong / Incorrect"
    :desc "Dominant crooked finger taps against chin/cheek, shaking head with furrowed brows." :aliases ("INCORRECT" "MISTAKE" "ERROR" "FALSE")
    (kf :idx 1 :label "Tap Chin" :rule "Dominant hooked finger touches side of chin" :tip [1.4 -40.5 22] :knuckle [31.4 -10.5 12] :wrist [70.5 28.7 0] :shape :claw :palm :lateral :nmf (nmf :brows "furrowed" :mouth "wrong" :tilt "tilt-left") :anchor :chin)
    (kf :idx 2 :label "Rebound Shake" :rule "Hooked finger rebounds outward from chin with firm negative head shake" :tip [36 -40 32] :knuckle [64 -10 20] :wrist [98 30 6] :shape :claw :palm :out :nmf (nmf :brows "furrowed" :mouth "no" :tilt "shake"))
  )

  (sign :id "happy" :word "HAPPY" :cat "conversation" :gloss "HAPPY"
    :label "Happy / Joyful"
    :desc "Dominant flat open hand brushes upward twice across the chest in cheerful light strokes with broad smile." :aliases ("GLAD" "JOY" "JOYFUL" "DELIGHT")
    (kf :idx 1 :label "Brush Up Chest 1" :rule "Flat open hand brushes up across chest" :tip [-10 10 20] :knuckle [25 35 10] :wrist [70 70 0] :shape :flat :palm :in :base-mode :vowel-board :nmf (nmf :brows "raised" :mouth "happy"))
    (kf :idx 2 :label "Brush Up Chest 2" :rule "Second light buoyant upward stroke beaming with joyful enthusiasm" :tip [10 -25 30] :knuckle [45 0 18] :wrist [85 40 5] :shape :flat :palm :in :base-mode :vowel-board :nmf (nmf :brows "raised" :mouth "smile" :tilt "nod"))
  )

  (sign :id "sad" :word "SAD" :cat "conversation" :gloss "SAD"
    :label "Sad / Unhappy"
    :desc "Dominant open hand fingertips stroke slowly downward past cheek and chest with downcast expression." :aliases ("UNHAPPY" "SORROW" "GLUM" "DOWN")
    (kf :idx 1 :label "Touch High Cheek" :rule "Fingertips gently touch upper cheek near eye" :tip [8.8 -61.5 25] :knuckle [33.8 -31.5 15] :wrist [68.5 10.2 0] :shape :flat :palm :in :nmf (nmf :brows "furrowed" :mouth "sad") :anchor :eye)
    (kf :idx 2 :label "Slow Downward Draw" :rule "Hand draws slowly down toward lower chest reflecting downcast emotion" :tip [20 25 20] :knuckle [45 50 10] :wrist [80 85 0] :shape :flat :palm :in :nmf (nmf :brows "furrowed" :mouth "sad" :tilt "nod"))
  )

  (sign :id "more" :word "MORE" :cat "conversation" :gloss "MORE"
    :label "More / Additional"
    :desc "Dominant flat hand rests on non-dominant flat hand then scoops forward adding more." :aliases ("ADDITIONAL" "EXTRA")
    (kf :idx 1 :label "Rest on Base Hand" :rule "Dominant flat hand rests on horizontal base palm" :tip [-45 20 14] :knuckle [5 35 5] :wrist [65 70 -10] :shape :flat :palm :up :base-mode :vowel-board :nmf (nmf :brows "raised" :mouth "more"))
    (kf :idx 2 :label "Scoop Forward Adding More" :rule "Hand sweeps forward and upward gathering additional quantity" :tip [-20 0 45] :knuckle [15 15 35] :wrist [75 50 15] :shape :flat :palm :up :base-mode :vowel-board :nmf (nmf :brows "raised" :mouth "more" :tilt "nod"))
  )

  (sign :id "again" :word "AGAIN" :cat "conversation" :gloss "AGAIN"
    :label "Again / Repeat"
    :desc "Dominant two fingers (V-shape) arc over and tap non-dominant palm in repetition." :aliases ("REPEAT" "ONCE-MORE" "ENCORE")
    (kf :idx 1 :label "Arc Above Palm" :rule "Two fingers arc above non-dominant open palm" :tip [-45 -10 25] :knuckle [0 10 15] :wrist [55 50 0] :shape :v :palm :down :base-mode :vowel-board :nmf (nmf :brows "raised" :mouth "again"))
    (kf :idx 2 :label "Tap Palm Again" :rule "Two fingers tap down decisively onto base palm confirming repetition" :tip [-45 25 14] :knuckle [5 35 5] :wrist [65 70 -10] :shape :v :palm :down :base-mode :vowel-board :nmf (nmf :brows "raised" :mouth "again" :tilt "nod"))
  )

  (sign :id "slow" :word "SLOW" :cat "stem" :gloss "SLOW"
    :label "Slow / Deliberate"
    :desc "Dominant flat hand glides slowly and smoothly up the back of non-dominant forearm." :aliases ("SLOWLY" "DELAY" "GENTLE")
    (kf :idx 1 :label "Glide Start at Wrist" :rule "Dominant fingertips touch back of non-dominant wrist" :tip [-65 35 10] :knuckle [-20 40 5] :wrist [35 70 -10] :shape :flat :palm :down :base-mode :vowel-board :nmf (nmf :brows "neutral" :mouth "slow"))
    (kf :idx 2 :label "Smooth Upward Stroke" :rule "Hand glides slowly up forearm toward elbow" :tip [-30 15 16] :knuckle [15 25 8] :wrist [70 55 0] :shape :flat :palm :down :base-mode :vowel-board :nmf (nmf :brows "neutral" :mouth "slow" :tilt "nod"))
  )

  (sign :id "big" :word "BIG" :cat "stem" :gloss "BIG"
    :label "Big / Large"
    :desc "Both curved claw hands start together in center and spread widely apart indicating vast scale." :aliases ("LARGE" "HUGE" "GREAT" "GIANT")
    (kf :idx 1 :label "Center Bounds" :rule "Curved hands held together framing moderate boundary" :tip [-10 0 25] :knuckle [20 20 15] :wrist [65 55 0] :shape :claw :palm :lateral :base-mode :mirror :nmf (nmf :brows "raised" :mouth "big"))
    (kf :idx 2 :label "Expand Wide Apart" :rule "Hands push widely outward with puffed cheeks indicating immense size" :tip [75 -15 40] :knuckle [105 10 28] :wrist [140 45 12] :shape :claw :palm :lateral :base-mode :mirror :nmf (nmf :brows "raised" :mouth "puffed-cheeks" :tilt "nod"))
  )

  (sign :id "small" :word "SMALL" :cat "stem" :gloss "SMALL"
    :label "Small / Little"
    :desc "Dominant thumb and index finger pinch close together showing a tiny gap with squinted eyes." :aliases ("LITTLE" "TINY" "MINIATURE")
    (kf :idx 1 :label "Measure Tiny Gap" :rule "Thumb and index pinched closely apart in front of eye" :tip [35 -35 30] :knuckle [60 -10 18] :wrist [95 35 0] :shape :claw :palm :out :nmf (nmf :brows "furrowed" :mouth "small"))
    (kf :idx 2 :label "Pinch Narrower" :rule "Fingers narrow gap closer showing minuscule dimension" :tip [30 -30 35] :knuckle [55 -5 22] :wrist [90 40 5] :shape :claw :palm :out :nmf (nmf :brows "furrowed" :mouth "pursed" :tilt "nod"))
  )

  (sign :id "all" :word "ALL" :cat "conversation" :gloss "ALL"
    :label "All / Everyone"
    :desc "Both open hands sweep from outward inward in a broad inclusive embrace gathering everything." :aliases ("EVERYONE" "EVERYBODY" "WHOLE")
    (kf :idx 1 :label "Broad Perimeter" :rule "Both open hands reach out wide encompassing entire perimeter" :tip [60 -10 30] :knuckle [85 15 20] :wrist [115 50 5] :shape :flat :palm :up :base-mode :mirror :nmf (nmf :brows "raised" :mouth "all"))
    (kf :idx 2 :label "Inclusive Circle Inward" :rule "Hands sweep inward completing circle to join at center" :tip [-10 10 25] :knuckle [25 30 15] :wrist [70 65 0] :shape :flat :palm :up :base-mode :mirror :nmf (nmf :brows "raised" :mouth "all" :tilt "nod"))
  )

  (sign :id "give" :word "GIVE" :cat "grammar" :gloss "GIVE"
    :label "Give / Provide"
    :desc "Flat cupped hand sweeps forward from sender locus to recipient locus with slight wrist flick." :aliases ("PROVIDE" "GIVES" "GAVE" "GIVING") :directional true :directional-type "subject-to-object" :default-loci (loci :from "ME" :to "YOU")
    (kf :idx 1 :label "Source Origin" :rule "Hand holds open palm up near body at origin locus" :tip [20 25 20] :knuckle [45 45 12] :wrist [80 75 0] :shape :flat :palm :up :nmf (nmf :brows "neutral" :mouth "give"))
    (kf :idx 2 :label "Deliver to Destination" :rule "Hand sweeps outward and presents palm to destination locus" :tip [10 -15 60] :knuckle [35 10 45] :wrist [75 45 30] :shape :flat :palm :out :nmf (nmf :brows "neutral" :mouth "give" :tilt "nod"))
  )

  (sign :id "tell" :word "TELL" :cat "grammar" :gloss "TELL"
    :label "Tell / Inform"
    :desc "Dominant index fingertip touches side of chin/lips and projects forward towards recipient." :aliases ("INFORM" "TELLS" "TOLD" "TELLING") :directional true :directional-type "subject-to-object" :default-loci (loci :from "ME" :to "YOU")
    (kf :idx 1 :label "Touch Lips" :rule "Index finger touches side of chin below bottom lip" :tip [1.4 -47.4 24] :knuckle [27.4 -20.4 15] :wrist [66 28.9 0] :shape :point :palm :out :nmf (nmf :brows "neutral" :mouth "tell") :anchor :lips)
    (kf :idx 2 :label "Project Forward to Addressee" :rule "Index finger flicks forward from lips straight toward recipient locus" :tip [8 -25 58] :knuckle [32 0 40] :wrist [70 35 25] :shape :point :palm :out :nmf (nmf :brows "neutral" :mouth "tell"))
  )

  (sign :id "ask" :word "ASK" :cat "grammar" :gloss "ASK"
    :label "Ask / Inquire"
    :desc "Hooked index finger points towards recipient locus with inquisitive slight forward head tilt." :aliases ("INQUIRE" "ASKS" "ASKED" "ASKING") :directional true :directional-type "subject-to-object" :default-loci (loci :from "ME" :to "YOU")
    (kf :idx 1 :label "Inquisitive Origin" :rule "Hooked index points forward from chest" :tip [15 10 30] :knuckle [42 32 20] :wrist [80 65 5] :shape :point :palm :out :nmf (nmf :brows "furrowed" :mouth "ask"))
    (kf :idx 2 :label "Direct Query to Locus" :rule "Index extends forward reaching toward destination locus" :tip [5 -15 62] :knuckle [30 8 45] :wrist [72 40 28] :shape :point :palm :out :nmf (nmf :brows "furrowed" :mouth "ask" :tilt "nod"))
  )

  (sign :id "show" :word "SHOW" :cat "grammar" :gloss "SHOW"
    :label "Show / Demonstrate"
    :desc "Non-dominant flat palm faces forward, dominant index presses palm pushing forward towards recipient." :aliases ("DEMONSTRATE" "DISPLAY" "SHOWS" "SHOWED" "SHOWING") :directional true :directional-type "subject-to-object" :default-loci (loci :from "ME" :to "YOU")
    (kf :idx 1 :label "Index to Base Palm" :rule "Dominant index presses into center of open non-dominant palm facing target" :tip [-35 5 25] :knuckle [5 20 15] :wrist [55 60 0] :shape :point :palm :out :base-mode :vowel-board :nmf (nmf :brows "neutral" :mouth "show"))
    (kf :idx 2 :label "Push Outward Together" :rule "Both hands push forward in unison presenting the evidence to destination locus" :tip [-20 -20 55] :knuckle [15 -2 42] :wrist [60 30 25] :shape :point :palm :out :base-mode :vowel-board :base-override (base-override :shift-x 15 :shift-y -20 :shift-z 30) :nmf (nmf :brows "raised" :mouth "show" :tilt "nod"))
  )

  (sign :id "explain" :word "EXPLAIN" :cat "grammar" :gloss "EXPLAIN"
    :label "Explain / Clarify"
    :desc "Both hands open and close alternating fingers pushing forward towards recipient." :aliases ("CLARIFY" "DESCRIBE" "EXPLAINS" "EXPLAINED" "EXPLAINING") :directional true
    (kf :idx 1 :label "Alternating Right Forward" :rule "Right hand pushes forward with fingers fluttering open" :tip [25 -10 45] :knuckle [50 15 30] :wrist [85 50 15] :shape :spread :palm :out :base-mode :mirror :nmf (nmf :brows "neutral" :mouth "explain"))
    (kf :idx 2 :label "Alternating Left Forward" :rule "Left hand pushes forward while right recedes" :tip [10 5 30] :knuckle [40 25 20] :wrist [75 60 5] :shape :claw :palm :out :base-mode :mirror :base-override (base-override :shift-x 25 :shift-y -15 :shift-z 20) :nmf (nmf :brows "neutral" :mouth "explain"))
  )

  (sign :id "yesterday" :word "YESTERDAY" :cat "temporal" :gloss "YESTERDAY"
    :label "Yesterday / Past Day"
    :desc "Thumb of dominant fist points backwards over shoulder into the past timeline." :aliases ("PAST-DAY")
    (kf :idx 1 :label "Thumb at Cheek" :rule "Fist with extended thumb begins beside cheek" :tip [14 -53.8 22] :knuckle [34 -28.8 12] :wrist [68.7 12.5 -5] :shape :fist :palm :in :nmf (nmf :brows "neutral" :mouth "yesterday") :anchor :cheek)
    (kf :idx 2 :label "Thumb Points Over Shoulder" :rule "Thumb flicks backward past shoulder into past timeline" :tip [60 -60 -10] :knuckle [80 -30 -15] :wrist [105 10 -25] :shape :fist :palm :in :nmf (nmf :brows "neutral" :mouth "yesterday" :tilt "tilt-right"))
  )

  (sign :id "today" :word "TODAY" :cat "temporal" :gloss "TODAY"
    :label "Today / Present Day"
    :desc "Both open hands palm up drop firmly twice in front of waist indicating this day." :aliases ("THIS-DAY" "CURRENT-DAY")
    (kf :idx 1 :label "Hands Raised" :rule "Both open flat hands palm up held at waist level" :tip [35 15 25] :knuckle [60 35 15] :wrist [95 65 0] :shape :flat :palm :up :base-mode :mirror :nmf (nmf :brows "neutral" :mouth "today"))
    (kf :idx 2 :label "Firm Downward Pulse" :rule "Both hands drop firmly downward asserting the present moment" :tip [35 40 25] :knuckle [60 55 15] :wrist [95 85 0] :shape :flat :palm :up :base-mode :mirror :nmf (nmf :brows "neutral" :mouth "today" :tilt "nod"))
  )

  (sign :id "tomorrow" :word "TOMORROW" :cat "temporal" :gloss "TOMORROW"
    :label "Tomorrow / Next Day"
    :desc "Thumb of dominant fist flicks forward from cheek into the future timeline." :aliases ("NEXT-DAY")
    (kf :idx 1 :label "Thumb at Jawline" :rule "Thumb tip touches side of jaw near ear" :tip [14.2 -55 18] :knuckle [37.2 -33 10] :wrist [71.4 12.3 -5] :shape :fist :palm :out :nmf (nmf :brows "neutral" :mouth "tomorrow") :anchor :cheek)
    (kf :idx 2 :label "Forward Arc into Future" :rule "Thumb arches forward away from jawline into upcoming future space" :tip [30 -30 52] :knuckle [55 -5 35] :wrist [90 30 18] :shape :fist :palm :out :nmf (nmf :brows "neutral" :mouth "tomorrow"))
  )

  (sign :id "now" :word "NOW" :cat "temporal" :gloss "NOW"
    :label "Now / Immediately"
    :desc "Both hands bend downward firmly in front of body at present waist level." :aliases ("CURRENTLY" "PRESENT" "IMMEDIATELY")
    (kf :idx 1 :label "Wrists Poised" :rule "Both flat hands point slightly upward at lower chest" :tip [30 10 25] :knuckle [55 30 15] :wrist [90 60 0] :shape :flat :palm :down :base-mode :mirror :nmf (nmf :brows "raised" :mouth "now"))
    (kf :idx 2 :label "Crisp Downward Drop" :rule "Both hands drop crisply downward snapping into present plane" :tip [30 35 25] :knuckle [55 50 15] :wrist [90 80 0] :shape :flat :palm :down :base-mode :mirror :nmf (nmf :brows "raised" :mouth "now" :tilt "nod"))
  )

  (sign :id "future" :word "FUTURE" :cat "temporal" :gloss "FUTURE"
    :label "Future / Ahead"
    :desc "Flat open hand sweeps forward from side of temple into distant space." :aliases ("AHEAD" "LATER" "UPCOMING" "SOON")
    (kf :idx 1 :label "Temple Origin" :rule "Flat open hand held vertical beside eye/temple" :tip [17.4 -70.8 22] :knuckle [40.4 -40.8 12] :wrist [75 1.6 0] :shape :flat :palm :out :nmf (nmf :brows "raised" :mouth "future") :anchor :temple)
    (kf :idx 2 :label "Long Forward Sweep" :rule "Flat hand sweeps far forward slicing through upcoming future timeline" :tip [20 -35 70] :knuckle [45 -5 50] :wrist [80 25 30] :shape :flat :palm :out :nmf (nmf :brows "raised" :mouth "future"))
  )

  (sign :id "past" :word "PAST" :cat "temporal" :gloss "PAST"
    :label "Past / Ago"
    :desc "Flat hand waves backward over dominant shoulder into history." :aliases ("AGO" "BEFORE" "PREVIOUSLY" "HISTORY")
    (kf :idx 1 :label "At Shoulder" :rule "Flat hand vertical in front of dominant shoulder" :tip [40 -30 20] :knuckle [62 -5 10] :wrist [90 35 0] :shape :flat :palm :in :nmf (nmf :brows "neutral" :mouth "past"))
    (kf :idx 2 :label "Wave Backward Over Shoulder" :rule "Hand sweeps backward past shoulder into past timeline" :tip [55 -50 -15] :knuckle [75 -20 -20] :wrist [100 15 -30] :shape :flat :palm :in :nmf (nmf :brows "neutral" :mouth "past" :tilt "tilt-right"))
  )

  (sign :id "morning" :word "MORNING" :cat "temporal" :gloss "MORNING"
    :label "Morning / Dawn"
    :desc "Dominant hand rises like the dawn sun rising above horizontal non-dominant arm." :aliases ("DAWN" "AM")
    (kf :idx 1 :label "Below Horizon" :rule "Cupped hand rests beneath non-dominant forearm" :tip [-10 35 20] :knuckle [20 55 12] :wrist [60 85 0] :shape :flat :palm :up :base-mode :vowel-board :nmf (nmf :brows "neutral" :mouth "morning"))
    (kf :idx 2 :label "Sun Rises Above Horizon" :rule "Hand rises upward above forearm spreading light" :tip [0 -20 32] :knuckle [25 10 20] :wrist [65 50 5] :shape :spread :palm :up :base-mode :vowel-board :nmf (nmf :brows "raised" :mouth "morning" :tilt "nod"))
  )

  (sign :id "afternoon" :word "AFTERNOON" :cat "temporal" :gloss "AFTERNOON"
    :label "Afternoon / PM"
    :desc "Dominant flat hand rests on non-dominant arm and tilts gently downward." :aliases ("PM" "MIDDAY")
    (kf :idx 1 :label "Arm Rest High" :rule "Dominant elbow rests on non-dominant fingertips pointing slightly up" :tip [15 -30 30] :knuckle [40 0 20] :wrist [75 40 5] :shape :flat :palm :down :base-mode :vowel-board :nmf (nmf :brows "neutral" :mouth "afternoon"))
    (kf :idx 2 :label "Tilt Downward" :rule "Hand tilts gently downward as afternoon progresses" :tip [25 5 30] :knuckle [45 25 18] :wrist [75 55 5] :shape :flat :palm :down :base-mode :vowel-board :nmf (nmf :brows "neutral" :mouth "afternoon"))
  )

  (sign :id "understand" :word "UNDERSTAND" :cat "grammar" :gloss "UNDERSTAND"
    :label "Understand / Comprehend"
    :desc "Index finger flicks upward next to temple like an enlightened spark of comprehension." :aliases ("COMPREHEND" "GET-IT" "UNDERSTOOD")
    (kf :idx 1 :label "Fist at Temple" :rule "Fist held beside temple with index curled" :tip [17.6 -72.3 18] :knuckle [40.6 -49.3 10] :wrist [72.8 -2.7 0] :shape :fist :palm :out :nmf (nmf :brows "raised" :mouth "understand") :anchor :temple)
    (kf :idx 2 :label "Index Sparks Upward" :rule "Index finger springs upright in comprehension" :tip [32 -72 25] :knuckle [55 -40 15] :wrist [85 5 0] :shape :point :palm :out :nmf (nmf :brows "raised" :mouth "understand" :tilt "nod"))
  )

  (sign :id "agree" :word "AGREE" :cat "grammar" :gloss "AGREE"
    :label "Agree / Concur"
    :desc "Index points to head, then dominant flat hand drops firmly onto non-dominant palm." :aliases ("CONCUR" "CONSENT" "AGREES" "AGREED")
    (kf :idx 1 :label "Point to Head" :rule "Dominant index touches temple (same thought)" :tip [17.5 -71.5 20] :knuckle [42.5 -44.5 10] :wrist [74.4 1.4 0] :shape :point :palm :in :nmf (nmf :brows "raised" :mouth "agree") :anchor :temple)
    (kf :idx 2 :label "Hands Unite in Agreement" :rule "Dominant flat hand drops firmly into non-dominant open palm" :tip [-30 15 22] :knuckle [5 32 12] :wrist [55 68 0] :shape :flat :palm :down :base-mode :vowel-board :nmf (nmf :brows "raised" :mouth "agree" :tilt "nod"))
  )

  (sign :id "disagree" :word "DISAGREE" :cat "grammar" :gloss "DISAGREE"
    :label "Disagree / Differ"
    :desc "Index points to head then index fingers cross with a firm head shake." :aliases ("DIFFER" "DISAGREES" "DISAGREED")
    (kf :idx 1 :label "Point to Head" :rule "Index points to temple" :tip [17.5 -71.5 20] :knuckle [42.5 -44.5 10] :wrist [74.4 1.4 0] :shape :point :palm :in :nmf (nmf :brows "furrowed" :mouth "differ") :anchor :temple)
    (kf :idx 2 :label "Cross Fingers No" :rule "Both index fingers cross in negation with head shake" :tip [0 5 28] :knuckle [30 25 18] :wrist [70 60 5] :shape :point :palm :in :base-mode :mirror :nmf (nmf :brows "furrowed" :mouth "no" :tilt "shake"))
  )

  (sign :id "remember" :word "REMEMBER" :cat "grammar" :gloss "REMEMBER"
    :label "Remember / Recall"
    :desc "Dominant thumb touches forehead then drops to join non-dominant thumb in memory locked." :aliases ("RECALL" "MEMORIZE" "REMEMBERS")
    (kf :idx 1 :label "Touch Forehead" :rule "Thumb of dominant fist touches side of forehead" :tip [17.4 -70.8 22] :knuckle [42.4 -43.8 12] :wrist [73.5 1.6 0] :shape :fist :palm :in :nmf (nmf :brows "raised" :mouth "remember") :anchor :temple)
    (kf :idx 2 :label "Lock Thumbs Together" :rule "Dominant thumb drops and locks onto non-dominant thumb" :tip [-15 10 25] :knuckle [15 30 15] :wrist [60 65 0] :shape :fist :palm :side :base-mode :vowel-board :nmf (nmf :brows "neutral" :mouth "remember" :tilt "nod"))
  )

  (sign :id "forget" :word "FORGET" :cat "grammar" :gloss "FORGET"
    :label "Forget / Blank"
    :desc "Flat open hand wipes across forehead as if clearing thoughts from mind." :aliases ("FORGOT" "FORGOTTEN")
    (kf :idx 1 :label "Hand at Temple" :rule "Open flat hand rests across temple and forehead" :tip [17.2 -69.7 25] :knuckle [52.2 -44.7 15] :wrist [89.6 -3.2 0] :shape :flat :palm :in :nmf (nmf :brows "furrowed" :mouth "forget") :anchor :temple)
    (kf :idx 2 :label "Wipe Across" :rule "Hand sweeps laterally across forehead into space" :tip [45 -60 25] :knuckle [75 -35 15] :wrist [105 5 0] :shape :flat :palm :out :nmf (nmf :brows "furrowed" :mouth "blank" :tilt "shake"))
  )

  (sign :id "think" :word "THINK" :cat "grammar" :gloss "THINK"
    :label "Think / Ponder"
    :desc "Dominant index finger taps or gently circles temple in reflection." :aliases ("PONDER" "CONSIDER" "THINKS" "THOUGHT")
    (kf :idx 1 :label "Index at Temple" :rule "Index finger touches side of temple" :tip [17.4 -70.8 22] :knuckle [44.4 -43.8 12] :wrist [76 2 0] :shape :point :palm :in :nmf (nmf :brows "raised" :mouth "think") :anchor :temple)
    (kf :idx 2 :label "Reflective Tap" :rule "Index finger taps temple in contemplation" :tip [19 -70 18] :knuckle [46 -43 8] :wrist [76.1 1.7 0] :shape :point :palm :in :nmf (nmf :brows "raised" :mouth "think") :anchor :temple)
  )

  (sign :id "know" :word "KNOW" :cat "grammar" :gloss "KNOW"
    :label "Know / Aware"
    :desc "Fingertips of dominant flat hand touch side of forehead twice." :aliases ("AWARE" "KNOWS" "KNEW" "KNOWN")
    (kf :idx 1 :label "Touch Forehead" :rule "Fingertips of bent flat hand tap side of forehead" :tip [6.6 -76.7 22] :knuckle [33.6 -51.7 12] :wrist [66.3 -3.4 0] :shape :flat :palm :in :nmf (nmf :brows "raised" :mouth "know") :anchor :forehead)
    (kf :idx 2 :label "Second Tap" :rule "Fingertips confirm contact on forehead with head nod" :tip [6.6 -77.5 20] :knuckle [33.6 -52.5 10] :wrist [66.4 -3.8 0] :shape :flat :palm :in :nmf (nmf :brows "raised" :mouth "know" :tilt "nod") :anchor :forehead)
  )

  (sign :id "want" :word "WANT" :cat "grammar" :gloss "WANT"
    :label "Want / Desire"
    :desc "Both clawed hands palm up pull smoothly inwards toward the chest." :aliases ("DESIRE" "WANTS" "WANTED")
    (kf :idx 1 :label "Reach Outward" :rule "Both hands open clawed palms up reaching forward" :tip [25 0 45] :knuckle [50 25 30] :wrist [85 60 15] :shape :claw :palm :up :base-mode :mirror :nmf (nmf :brows "raised" :mouth "want"))
    (kf :idx 2 :label "Pull Inward" :rule "Both clawed hands pull inward towards body" :tip [20 20 25] :knuckle [45 40 15] :wrist [80 70 0] :shape :claw :palm :up :base-mode :mirror :nmf (nmf :brows "neutral" :mouth "want" :tilt "nod"))
  )

  (sign :id "need" :word "NEED" :cat "grammar" :gloss "NEED"
    :label "Need / Require"
    :desc "Bent index finger nods firmly downward in front of body in requirement." :aliases ("REQUIRE" "MUST-HAVE" "NEEDS" "NEEDED")
    (kf :idx 1 :label "Hook Up" :rule "Bent hooked index finger held at mid chest" :tip [20 5 30] :knuckle [45 25 20] :wrist [80 60 5] :shape :point :palm :in :nmf (nmf :brows "furrowed" :mouth "need"))
    (kf :idx 2 :label "Firm Downward Bend" :rule "Hooked index nods firmly downward expressing imperative necessity" :tip [20 28 30] :knuckle [45 45 20] :wrist [80 75 5] :shape :point :palm :down :nmf (nmf :brows "furrowed" :mouth "need" :tilt "nod"))
  )

  (sign :id "can" :word "CAN" :cat "grammar" :gloss "CAN"
    :label "Can / Able"
    :desc "Both fists nod downward firmly in affirmative capability." :aliases ("ABLE" "COULD" "POSSIBLE")
    (kf :idx 1 :label "Fists Poised" :rule "Both fists held in front of body at waist level" :tip [25 15 25] :knuckle [50 35 15] :wrist [85 65 0] :shape :fist :palm :down :base-mode :mirror :nmf (nmf :brows "raised" :mouth "can"))
    (kf :idx 2 :label "Affirmative Nod Down" :rule "Both fists drop firmly downward confirming ability" :tip [25 38 25] :knuckle [50 55 15] :wrist [85 85 0] :shape :fist :palm :down :base-mode :mirror :nmf (nmf :brows "raised" :mouth "can" :tilt "nod"))
  )

  (sign :id "cannot" :word "CANNOT" :cat "grammar" :gloss "CANNOT"
    :label "Cannot / Unable"
    :desc "Dominant index crosses and strikes down off non-dominant index with head shake." :aliases ("CAN'T" "UNABLE" "IMPOSSIBLE")
    (kf :idx 1 :label "Index Raised Above Non-Dominant" :rule "Dominant index raised above non-dominant extended index finger" :tip [-25 -5 25] :knuckle [5 15 15] :wrist [50 55 0] :shape :point :palm :down :base-mode :vowel-board :nmf (nmf :brows "furrowed" :mouth "cant"))
    (kf :idx 2 :label "Strike Down and Past" :rule "Dominant index strikes past non-dominant index with emphatic head shake" :tip [-25 30 25] :knuckle [5 45 15] :wrist [50 80 0] :shape :point :palm :down :base-mode :vowel-board :nmf (nmf :brows "furrowed" :mouth "no" :tilt "shake"))
  )

  (sign :id "must" :word "MUST" :cat "grammar" :gloss "MUST"
    :label "Must / Obligation"
    :desc "Index finger points down firmly with strong downward thrust." :aliases ("HAVE-TO" "OBLIGATED")
    (kf :idx 1 :label "Point Raised" :rule "Index finger points forward at chest level" :tip [20 -10 30] :knuckle [45 15 20] :wrist [80 55 5] :shape :point :palm :out :nmf (nmf :brows "furrowed" :mouth "must"))
    (kf :idx 2 :label "Forceful Downward Thrust" :rule "Index thrusts firmly downward in absolute mandate" :tip [20 35 30] :knuckle [45 55 20] :wrist [80 85 5] :shape :point :palm :down :nmf (nmf :brows "furrowed" :mouth "must" :tilt "nod"))
  )

  (sign :id "me" :word "ME" :cat "grammar" :gloss "ME"
    :label "Me / I"
    :desc "Dominant index points directly to the center of own chest." :aliases ("I" "MYSELF")
    (kf :idx 1 :label "Approach Chest" :rule "Dominant index points towards heart" :tip [10 0 15] :knuckle [40 20 10] :wrist [75 55 0] :shape :point :palm :in :nmf (nmf :brows "neutral" :mouth "me"))
    (kf :idx 2 :label "Touch Center Chest" :rule "Index touches center of own chest establishing 1st person locus" :tip [0 10 8] :knuckle [30 25 5] :wrist [70 60 -5] :shape :point :palm :in :nmf (nmf :brows "neutral" :mouth "me"))
  )

  (sign :id "you" :word "YOU" :cat "grammar" :gloss "YOU"
    :label "You / Addressee"
    :desc "Dominant index points directly forward to the addressee (2nd person locus)." :aliases ("YOURSELF")
    (kf :idx 1 :label "Raise Point" :rule "Dominant index points forward at upper chest level" :tip [10 -10 35] :knuckle [35 15 25] :wrist [75 50 10] :shape :point :palm :out :nmf (nmf :brows "neutral" :mouth "you"))
    (kf :idx 2 :label "Direct Point to Addressee" :rule "Index finger extends forward directly toward 2nd person locus" :tip [0 -20 65] :knuckle [25 0 45] :wrist [65 35 25] :shape :point :palm :out :nmf (nmf :brows "neutral" :mouth "you"))
  )

  (sign :id "they" :word "THEY" :cat "grammar" :gloss "THEY"
    :label "They / Them"
    :desc "Dominant index sweeps horizontally across 3rd person space." :aliases ("THEM" "THOSE-PEOPLE")
    (kf :idx 1 :label "Start Sweep Left" :rule "Index points towards Locus A on left" :tip [-45 -5 35] :knuckle [-15 15 25] :wrist [35 55 10] :shape :point :palm :out :nmf (nmf :brows "neutral" :mouth "they"))
    (kf :idx 2 :label "Sweep to Locus B Right" :rule "Index sweeps across to Locus B on right encompassing the group" :tip [45 -5 35] :knuckle [70 15 25] :wrist [105 55 10] :shape :point :palm :out :nmf (nmf :brows "neutral" :mouth "they"))
  )

  (sign :id "pupil" :word "PUPIL" :cat "school" :gloss "PUPIL"
    :label "Pupil / Student"
    :desc "Sign for LEARN (taps forehead from palm) followed by person drop." :aliases ("STUDENT" "LEARNER" "SCHOLAR")
    (kf :idx 1 :label "Gather from Palm" :rule "Dominant fingertips touch non-dominant open palm (gathering knowledge)" :tip [-40 20 15] :knuckle [0 35 10] :wrist [50 70 0] :shape :claw :palm :down :base-mode :vowel-board :nmf (nmf :brows "neutral" :mouth "student"))
    (kf :idx 2 :label "Knowledge to Forehead" :rule "Hand rises and touches forehead (internalizing learning)" :tip [6.6 -76.7 22] :knuckle [32.6 -49.7 12] :wrist [66.9 -3 0] :shape :flat :palm :in :base-mode :vowel-board :nmf (nmf :brows "raised" :mouth "pupil" :tilt "nod") :anchor :forehead)
  )

  (sign :id "family" :word "FAMILY" :cat "conversation" :gloss "FAMILY"
    :label "Family / Relatives"
    :desc "Both curved hands draw an inclusive horizontal circle and join pinkies together." :aliases ("HOUSEHOLD" "RELATIVES")
    (kf :idx 1 :label "Hands Apart" :rule "Both curved hands in front of chest facing each other" :tip [30 5 30] :knuckle [55 25 20] :wrist [90 60 5] :shape :claw :palm :in :base-mode :mirror :nmf (nmf :brows "raised" :mouth "family"))
    (kf :idx 2 :label "Circle Together" :rule "Both hands sweep in a circle and unite together in loving unity" :tip [0 15 25] :knuckle [30 35 15] :wrist [70 70 0] :shape :claw :palm :in :base-mode :mirror :nmf (nmf :brows "raised" :mouth "family" :tilt "nod"))
  )

  (sign :id "eat" :word "EAT" :cat "conversation" :gloss "EAT"
    :label "Eat / Food"
    :desc "Dominant hand brings pinched fingertips to mouth twice in authentic UK Makaton eating gesture." :aliases ("FOOD" "EATING" "EATS" "MEAL" "DINNER" "LUNCH" "BREAKFAST") :makaton-stage 1
    (kf :idx 1 :label "Hand to Mouth" :rule "Fingertips brought close to lips" :tip [5 -45 22] :knuckle [25 -20 12] :wrist [60 15 0] :shape :fist :palm :in :hold 120 :nmf (nmf :brows "neutral" :mouth "eat") :anchor :lips)
    (kf :idx 2 :label "Double Tap Food" :rule "Second tap at lips confirming nourishment request" :tip [0 -46 24] :knuckle [20 -22 14] :wrist [55 10 0] :shape :fist :palm :in :hold 150 :nmf (nmf :brows "neutral" :mouth "eat" :tilt "nod") :anchor :lips)
  )

  (sign :id "drink" :word "DRINK" :cat "conversation" :gloss "DRINK"
    :label "Drink / Cup"
    :desc "Dominant C-shape hand tilts upward towards mouth as if holding and sipping from a cup." :aliases ("DRINKING" "DRINKS" "BEVERAGE" "CUP" "THIRSTY") :makaton-stage 1
    (kf :idx 1 :label "Hold Cup" :rule "C-handshape holding cup at chin level" :tip [1.4 -41.1 20] :knuckle [21.4 -18.1 12] :wrist [57.7 17.4 0] :shape :c-shape :palm :side :hold 100 :nmf (nmf :brows "neutral" :mouth "drink") :anchor :chin)
    (kf :idx 2 :label "Tilt and Sip" :rule "Tilt hand towards lips as drinking" :tip [5 -44 24] :knuckle [22 -22 16] :wrist [50 10 2] :shape :c-shape :palm :in :hold 150 :nmf (nmf :brows "neutral" :mouth "drink" :tilt "nod") :anchor :lips)
  )

  (sign :id "toilet" :word "TOILET" :cat "school" :gloss "TOILET"
    :label "Toilet / Bathroom"
    :desc "Dominant middle finger taps the opposite shoulder twice in standard UK Makaton/BSL." :aliases ("BATHROOM" "RESTROOM" "WASHROOM" "LOO") :makaton-stage 1
    (kf :idx 1 :label "Touch Shoulder" :rule "Middle finger reaches across chest to touch opposite shoulder" :tip [-35 -18 15] :knuckle [-5 5 10] :wrist [35 45 0] :shape :point :palm :in :hold 120 :nmf (nmf :brows "neutral" :mouth "toilet"))
    (kf :idx 2 :label "Double Tap Shoulder" :rule "Tap shoulder second time clearly" :tip [-38 -18 12] :knuckle [-8 5 8] :wrist [32 45 -2] :shape :point :palm :in :hold 150 :nmf (nmf :brows "neutral" :mouth "toilet"))
  )

  (sign :id "bed" :word "BED" :cat "conversation" :gloss "BED"
    :label "Bed / Sleep"
    :desc "Both flat palms together placed against the side of the tilted face/cheek like a resting pillow." :aliases ("SLEEP" "SLEEPING" "BEDTIME" "REST" "ASLEEP") :makaton-stage 1
    (kf :idx 1 :label "Hands to Cheek" :rule "Flat hands together brought up to cheek" :tip [14.1 -54.4 20] :knuckle [34.1 -29.4 12] :wrist [62.2 7 0] :shape :flat :palm :side :hold 150 :base-mode :mirror :nmf (nmf :brows "neutral" :mouth "bed" :tilt "tilt-right") :anchor :cheek)
    (kf :idx 2 :label "Pillow Rest" :rule "Head tilts gently resting on hands" :tip [38 -42 22] :knuckle [58 -18 14] :wrist [82 18 2] :shape :flat :palm :side :hold 200 :base-mode :mirror :nmf (nmf :brows "neutral" :mouth "sleep" :tilt "tilt-right"))
  )

  (sign :id "mum" :word "MUM" :cat "conversation" :gloss "MUM"
    :label "Mum / Mother"
    :desc "Dominant index finger taps the right corner of the mouth/chin twice rhythmically." :aliases ("MOTHER" "MOM" "MAMMY" "MUMMY") :makaton-stage 2
    (kf :idx 1 :label "Tap Corner of Mouth" :rule "Index finger touches corner of mouth" :tip [1.4 -48 22] :knuckle [21.4 -24 12] :wrist [55.9 14.9 0] :shape :point :palm :in :hold 120 :nmf (nmf :brows "neutral" :mouth "Mum") :anchor :lips)
    (kf :idx 2 :label "Second M Tap" :rule "Repeat tap for the double M syllable" :tip [20 -40 22] :knuckle [40 -16 12] :wrist [72 22 0] :shape :point :palm :in :hold 150 :nmf (nmf :brows "neutral" :mouth "Mother" :tilt "nod"))
  )

  (sign :id "dad" :word "DAD" :cat "conversation" :gloss "DAD"
    :label "Dad / Father"
    :desc "Dominant index and middle fingers tap the non-dominant index and middle fingers twice." :aliases ("FATHER" "DADDY" "PAPA") :makaton-stage 2
    (kf :idx 1 :label "Two-Finger Tap" :rule "Dominant index and middle tap non-dominant two fingers" :tip [-5 10 25] :knuckle [25 30 15] :wrist [65 65 0] :shape :point :palm :down :hold 120 :base-mode :vowel-board :nmf (nmf :brows "neutral" :mouth "Dad"))
    (kf :idx 2 :label "Second Tap" :rule "Second rhythmic tap for double D syllable" :tip [-5 8 26] :knuckle [25 28 16] :wrist [65 62 2] :shape :point :palm :down :hold 150 :base-mode :vowel-board :nmf (nmf :brows "neutral" :mouth "Father" :tilt "nod"))
  )

  (sign :id "home" :word "HOME" :cat "conversation" :gloss "HOME"
    :label "Home / House"
    :desc "Both flat hands touch at fingertips forming an apex triangular roof over the chest." :aliases ("HOUSE" "HOMES") :makaton-stage 2
    (kf :idx 1 :label "Form Roof Apex" :rule "Both flat hands touch fingertips forming pitched roof" :tip [0 -15 28] :knuckle [30 10 18] :wrist [70 50 5] :shape :flat :palm :in :hold 150 :base-mode :mirror :nmf (nmf :brows "raised" :mouth "home"))
    (kf :idx 2 :label "Shelter Hold" :rule "Firm hold establishing warmth and security" :tip [0 -12 28] :knuckle [30 12 18] :wrist [70 52 5] :shape :flat :palm :in :hold 180 :base-mode :mirror :nmf (nmf :brows "neutral" :mouth "home" :tilt "nod"))
  )

  (sign :id "play" :word "PLAY" :cat "school" :gloss "PLAY"
    :label "Play / Game"
    :desc "Both open flat hands with palms facing upward rotate forward in alternating joyful cycles." :aliases ("PLAYING" "GAME" "GAMES" "PLAYED") :makaton-stage 3
    (kf :idx 1 :label "Open Palms Up" :rule "Both hands open palms upward at waist level" :tip [25 20 25] :knuckle [50 40 15] :wrist [80 70 0] :shape :flat :palm :up :hold 120 :base-mode :mirror :nmf (nmf :brows "raised" :mouth "play"))
    (kf :idx 2 :label "Playful Rotation" :rule "Hands cycle forward in alternating play motion" :tip [35 15 30] :knuckle [60 35 20] :wrist [85 65 5] :shape :flat :palm :up :hold 150 :base-mode :mirror :nmf (nmf :brows "raised" :mouth "game" :tilt "nod"))
  )

  (sign :id "like" :word "LIKE" :cat "conversation" :gloss "LIKE"
    :label "Like / Enjoy"
    :desc "Dominant flat hand rests over chest and moves forward with appreciation." :aliases ("LIKING" "LIKES" "ENJOY" "PREFER") :makaton-stage 4
    (kf :idx 1 :label "Hand on Chest" :rule "Flat hand rests over heart locus" :tip [-10 -5 20] :knuckle [15 15 12] :wrist [50 50 0] :shape :flat :palm :in :hold 120 :nmf (nmf :brows "raised" :mouth "like"))
    (kf :idx 2 :label "Move Forward Warmly" :rule "Hand pushes forward with appreciative nod" :tip [5 -5 35] :knuckle [25 15 22] :wrist [60 45 8] :shape :flat :palm :in :hold 150 :nmf (nmf :brows "raised" :mouth "like" :tilt "nod"))
  )

  (sign :id "wash" :word "WASH" :cat "school" :gloss "WASH"
    :label "Wash / Clean"
    :desc "Dominant fist rubs over the back of the non-dominant hand in a circular hand-washing motion." :aliases ("WASHING" "WASHED" "SOAP") :makaton-stage 4
    (kf :idx 1 :label "Fist on Hand Back" :rule "Dominant fist touches back of non-dominant hand" :tip [-5 15 20] :knuckle [20 35 12] :wrist [55 70 0] :shape :fist :palm :down :hold 130 :base-mode :vowel-board :nmf (nmf :brows "neutral" :mouth "wash"))
    (kf :idx 2 :label "Circular Scrub" :rule "Fist circular scrub cleaning hands" :tip [5 12 22] :knuckle [30 32 14] :wrist [65 68 2] :shape :fist :palm :down :hold 150 :base-mode :vowel-board :nmf (nmf :brows "neutral" :mouth "wash"))
  )

  (sign :id "walk" :word "WALK" :cat "conversation" :gloss "WALK"
    :label "Walk / Step"
    :desc "Dominant inverted V-handshape moves downward and forward like legs stepping along a path." :aliases ("WALKING" "WALKED" "STEP" "GO-OUT") :makaton-stage 4
    (kf :idx 1 :label "First Leg Forward" :rule "Inverted V fingers pointing down stepping forward" :tip [10 25 25] :knuckle [25 0 18] :wrist [55 -20 5] :shape :v :palm :in :hold 120 :nmf (nmf :brows "neutral" :mouth "walk"))
    (kf :idx 2 :label "Second Leg Step" :rule "Second finger steps forward completing walking motion" :tip [20 28 32] :knuckle [35 2 22] :wrist [65 -18 8] :shape :v :palm :in :hold 150 :nmf (nmf :brows "neutral" :mouth "walk" :tilt "nod"))
  )

  (sign :id "baby" :word "BABY" :cat "conversation" :gloss "BABY"
    :label "Baby / Infant"
    :desc "Both arms fold gently together across the chest rocking side to side as if cradling a baby." :aliases ("INFANT" "NEWBORN" "BABIES") :makaton-stage 2
    (kf :idx 1 :label "Cradle Arms Left" :rule "Both flat forearms cradle gently in front of chest swaying left" :tip [-20 12 24] :knuckle [8 24 16] :wrist [45 42 4] :shape :flat :palm :up :hold 130 :base-mode :mirror :nmf (nmf :brows "raised" :mouth "smile" :tilt "tilt-left"))
    (kf :idx 2 :label "Cradle Rock Right" :rule "Arms rock gently right in tender cradling cadence" :tip [-10 14 26] :knuckle [18 26 18] :wrist [55 44 6] :shape :flat :palm :up :hold 150 :base-mode :mirror :nmf (nmf :brows "raised" :mouth "smile" :tilt "tilt-right"))
  )

  (sign :id "boy" :word "BOY" :cat "conversation" :gloss "BOY"
    :label "Boy / Lad"
    :desc "Dominant cupped hand strokes briskly upward twice under the chin." :aliases ("BOYS" "LAD" "SON") :makaton-stage 2
    (kf :idx 1 :label "Cup Hand Under Chin" :rule "Dominant C-shape hand cups lightly beneath chin" :tip [4 -38 20] :knuckle [26 -16 14] :wrist [58 22 2] :shape :c-shape :palm :in :hold 110 :nmf (nmf :brows "neutral" :mouth "boy") :anchor :chin)
    (kf :idx 2 :label "Brisk Forward Brush" :rule "Hand flicks lightly forward off the chin" :tip [6 -34 32] :knuckle [28 -12 22] :wrist [60 24 8] :shape :c-shape :palm :in :hold 140 :nmf (nmf :brows "neutral" :mouth "boy" :tilt "nod") :anchor :chin)
  )

  (sign :id "girl" :word "GIRL" :cat "conversation" :gloss "GIRL"
    :label "Girl / Daughter"
    :desc "Dominant curved index finger traces softly down the cheek twice (bonnet ribbon)." :aliases ("GIRLS" "DAUGHTER") :makaton-stage 2
    (kf :idx 1 :label "Index Top of Cheek" :rule "Dominant index rests lightly at upper right cheek" :tip [18 -56 18] :knuckle [42 -30 12] :wrist [72 12 0] :shape :point :palm :in :hold 110 :nmf (nmf :brows "neutral" :mouth "girl") :anchor :cheek)
    (kf :idx 2 :label "Trace Down Cheekbone" :rule "Index glides smoothly down cheek toward jawline" :tip [15.5 -52.3 20] :knuckle [39.5 -26.3 13] :wrist [68 14 2] :shape :point :palm :in :hold 140 :nmf (nmf :brows "neutral" :mouth "girl" :tilt "nod") :anchor :cheek)
  )

  (sign :id "music" :word "MUSIC" :cat "school" :gloss "MUSIC"
    :label "Music / Sing / Rhythm"
    :desc "Dominant open flat hand conducts rhythmically above the horizontally extended non-dominant forearm." :aliases ("SING" "SONG" "HYMN" "MELODY") :makaton-stage 3
    (kf :idx 1 :label "Conduct Left Over Forearm" :rule "Dominant open hand sweeps gracefully left above base forearm" :tip [-45 5 24] :knuckle [-12 25 15] :wrist [35 58 2] :shape :flat :palm :down :hold 120 :base-mode :base-hold :nmf (nmf :brows "raised" :mouth "music"))
    (kf :idx 2 :label "Conduct Right Cadence" :rule "Dominant hand sweeps back right in musical phrasing arc" :tip [10 2 28] :knuckle [36 22 18] :wrist [70 54 4] :shape :flat :palm :down :hold 150 :base-mode :base-hold :nmf (nmf :brows "raised" :mouth "smile" :tilt "nod"))
  )

  (sign :id "ball" :word "BALL" :cat "school" :gloss "BALL"
    :label "Ball / Sphere"
    :desc "Both curved claw hands face each other framing a round spherical ball shape." :aliases ("BALLS" "SPHERE") :makaton-stage 3
    (kf :idx 1 :label "Cup Spherical Left-Right" :rule "Both curved claw hands frame round ball in mid chest space" :tip [18 -4 28] :knuckle [42 16 18] :wrist [74 50 4] :shape :claw :palm :in :hold 120 :base-mode :mirror :nmf (nmf :brows "raised" :mouth "round"))
    (kf :idx 2 :label "Gentle Bounce Hold" :rule "Both curved hands bounce sphere gently upward" :tip [18 -14 30] :knuckle [42 6 20] :wrist [74 40 6] :shape :claw :palm :in :hold 150 :base-mode :mirror :nmf (nmf :brows "raised" :mouth "round" :tilt "nod"))
  )

  (sign :id "go" :word "GO" :cat "conversation" :gloss "GO"
    :label "Go / Move Forward"
    :desc "Both upright index fingers tilt forward together toward the addressee." :aliases ("GOES" "GOING" "WENT" "DEPART") :makaton-stage 4
    (kf :idx 1 :label "Indices Upright Ready" :rule "Dominant index poised upright in chest signing space" :tip [12 -15 22] :knuckle [35 12 14] :wrist [66 48 2] :shape :point :palm :in :hold 100 :base-mode :mirror :nmf (nmf :brows "neutral" :mouth "go"))
    (kf :idx 2 :label "Arc Forward Together" :rule "Both index fingers arc decisively forward" :tip [12 -8 54] :knuckle [35 18 38] :wrist [66 50 18] :shape :point :palm :out :hold 150 :base-mode :mirror :nmf (nmf :brows "raised" :mouth "go" :tilt "nod"))
  )

  (sign :id "night" :word "NIGHT" :cat "temporal" :gloss "NIGHT"
    :label "Night / Evening / Dark"
    :desc "Both flat open hands cross downward over the chest like curtains closing for darkness." :aliases ("NIGHTS" "EVENING" "DARK" "DARKNESS") :makaton-stage 6
    (kf :idx 1 :label "Hands Open Above Chest" :rule "Both open flat hands poised wide at upper chest" :tip [35 -25 26] :knuckle [58 0 16] :wrist [85 36 2] :shape :flat :palm :in :hold 120 :base-mode :mirror :nmf (nmf :brows "neutral" :mouth "night"))
    (kf :idx 2 :label "Curtain Close Across Chest" :rule "Both flat hands sweep inward across chest shutting out daylight" :tip [-12 -8 24] :knuckle [16 16 14] :wrist [52 50 2] :shape :flat :palm :in :hold 160 :base-mode :mirror :nmf (nmf :brows "neutral" :mouth "night" :tilt "nod"))
  )

  (sign :id "rain" :word "RAIN" :cat "stem" :gloss "RAIN"
    :label "Rain / Showers"
    :desc "Both splayed open 5-hands descend gently with fluttering fingers from forehead to chest." :aliases ("RAINING" "RAINY" "SHOWERS" "RAINDROP") :makaton-stage 6
    (kf :idx 1 :label "Cloud Height Splay" :rule "Open spread fingers poised at upper signing space" :tip [24 -45 28] :knuckle [48 -18 18] :wrist [76 20 4] :shape :spread :palm :down :hold 110 :base-mode :mirror :nmf (nmf :brows "neutral" :mouth "rain"))
    (kf :idx 2 :label "Falling Raindrops" :rule "Both spread hands drift downward mimicking falling rain" :tip [24 15 28] :knuckle [48 40 18] :wrist [76 74 4] :shape :spread :palm :down :hold 160 :base-mode :mirror :nmf (nmf :brows "neutral" :mouth "mm" :tilt "nod"))
  )

  (sign :id "star" :word "STAR" :cat "stem" :gloss "STAR"
    :label "Star / Sparkle"
    :desc "Dominant index and thumb open repeatedly into a twinkling sparkle up in the high sky register." :aliases ("STARS" "TWINKLE" "STARLIGHT") :makaton-stage 6
    (kf :idx 1 :label "Pinch in High Sky" :rule "Dominant hand raised high in pinched closed position" :tip [32 -62 32] :knuckle [52 -32 20] :wrist [80 8 4] :shape :pinch :palm :out :hold 110 :nmf (nmf :brows "raised" :mouth "star"))
    (kf :idx 2 :label "Sparkle Open Starburst" :rule "Fingers flick open in twinkling starlight burst" :tip [34 -66 34] :knuckle [54 -36 22] :wrist [82 4 6] :shape :spread :palm :out :hold 160 :nmf (nmf :brows "raised" :mouth "star" :tilt "nod"))
  )

  (sign :id "altar" :word "ALTAR" :cat "faith" :gloss "ALTAR"
    :label "Altar / Sanctuary Table"
    :desc "Both flat hands outline the consecrated flat surface of the altar and drop vertically down the sides." :aliases ("SANCTUARY-TABLE" "ALTARS")
    (kf :idx 1 :label "Center Surface" :rule "Both flat hands touch lightly at chest height, palms down" :tip [0 15 30] :knuckle [25 35 20] :wrist [65 65 0] :shape :flat :palm :down :hold 120 :base-mode :mirror :nmf (nmf :brows "neutral" :mouth "altar"))
    (kf :idx 2 :label "Spread Across Table" :rule "Both hands sweep outward to define the broad width of the altar slab" :tip [35 15 30] :knuckle [65 35 20] :wrist [95 65 0] :shape :flat :palm :down :hold 140 :base-mode :mirror :nmf (nmf :brows "neutral" :mouth "altar"))
    (kf :idx 3 :label "Drop Edges" :rule "Both hands turn 90 degrees down, marking the solid stone sides" :tip [40 40 30] :knuckle [68 60 20] :wrist [98 85 0] :shape :flat :palm :in :hold 180 :base-mode :mirror :nmf (nmf :brows "neutral" :mouth "altar" :tilt "nod"))
  )

  (sign :id "priest" :word "PRIEST" :cat "faith" :gloss "PRIEST"
    :label "Priest / Clergy / Father"
    :desc "Index and thumb of dominant hand trace the Roman white collar across the throat." :aliases ("PRIESTS" "CLERGY" "FATHER-PRIEST" "PRESBYTER")
    (kf :idx 1 :label "Collar Right" :rule "Dominant G-handshape index and thumb positioned at right collar" :tip [15 -45 18] :knuckle [35 -20 12] :wrist [65 20 0] :shape :pinch :palm :in :hold 120 :nmf (nmf :brows "neutral" :mouth "priest"))
    (kf :idx 2 :label "Collar Sweep Left" :rule "Dominant hand traces across throat indicating the clerical white collar" :tip [2.8 -29.7 18] :knuckle [27.8 -4.7 12] :wrist [60.1 33 0] :shape :pinch :palm :in :hold 200 :nmf (nmf :brows "neutral" :mouth "priest" :tilt "nod") :anchor :neck)
  )

  (sign :id "mass" :word "MASS" :cat "faith" :gloss "MASS"
    :label "Holy Mass / Liturgy"
    :desc "Both hands elevate the sacred Host/Chalice, followed by the Sign of the Cross." :aliases ("LITURGY" "HOLY-MASS")
    (kf :idx 1 :label "Elevation of Host" :rule "Both cupped hands lift gently upward toward heaven" :tip [5 -50 32] :knuckle [28 -20 22] :wrist [65 20 5] :shape :c-shape :palm :in :hold 180 :base-mode :mirror :nmf (nmf :brows "raised" :mouth "mass"))
    (kf :idx 2 :label "Sacred Cross Stroke" :rule "Dominant index traces small sign of cross in blessing" :tip [10 -20 28] :knuckle [30 10 18] :wrist [68 45 0] :shape :point :palm :out :hold 180 :nmf (nmf :brows "neutral" :mouth "mass" :tilt "nod"))
  )

  (sign :id "sacrament" :word "SACRAMENT" :cat "faith" :gloss "SACRAMENT"
    :label "Sacrament / Holy Mystery"
    :desc "HOLY (sweeping open palm at heart) followed by BLESS (palms descend in grace)." :aliases ("SACRAMENTS" "SACRAMENTAL" "MYSTERY")
    (kf :idx 1 :label "Heart Sanctuary" :rule "Open flat hand rests gently near heart" :tip [-10 -5 20] :knuckle [25 25 12] :wrist [65 60 0] :shape :flat :palm :in :hold 140 :nmf (nmf :brows "raised" :mouth "sacrament"))
    (kf :idx 2 :label "Grace Bestowed" :rule "Both open hands descend smoothly forward dispensing divine sanctifying grace" :tip [15 20 35] :knuckle [42 45 22] :wrist [75 75 5] :shape :flat :palm :down :hold 200 :base-mode :mirror :nmf (nmf :brows "neutral" :mouth "grace" :tilt "nod"))
  )

  (sign :id "spirit" :word "SPIRIT" :cat "faith" :gloss "HOLY SPIRIT"
    :label "Holy Spirit / Spiritus Sanctus"
    :desc "Both relaxed open hands descend gently like a dove fluttering down from heaven." :aliases ("HOLY-SPIRIT" "GHOST" "HOLY-GHOST" "SPIRITUS")
    (kf :idx 1 :label "High Dove Descent" :rule "Both hands poised high with fluttering fingers representing the divine dove" :tip [10 -70 35] :knuckle [35 -40 25] :wrist [70 -5 10] :shape :flat-spread :palm :down :hold 140 :base-mode :mirror :nmf (nmf :brows "raised" :mouth "spirit"))
    (kf :idx 2 :label "Descent to Heart" :rule "Hands float smoothly downward and inward settling peacefully over the chest" :tip [5 -10 25] :knuckle [28 15 15] :wrist [65 55 0] :shape :flat :palm :in :hold 220 :base-mode :mirror :nmf (nmf :brows "neutral" :mouth "spirit" :tilt "nod"))
  )

  (sign :id "easter" :word "EASTER" :cat "faith" :gloss "EASTER"
    :label "Easter / Resurrection of the Lord"
    :desc "CROSS sign followed by both hands rising joyfully upward in Resurrection triumph." :aliases ("RESURRECTION" "RISEN" "PASCHAL")
    (kf :idx 1 :label "Cross Beam" :rule "Dominant index traces crossbeam of suffering and victory" :tip [0 -30 25] :knuckle [25 5 15] :wrist [65 45 0] :shape :point :palm :out :hold 120 :nmf (nmf :brows "neutral" :mouth "Easter"))
    (kf :idx 2 :label "Joyful Resurrection Rise" :rule "Both open palms rise joyfully upward in radiant resurrection light" :tip [18 -65 32] :knuckle [45 -30 20] :wrist [80 10 5] :shape :spread :palm :up :hold 220 :base-mode :mirror :nmf (nmf :brows "raised" :mouth "risen" :tilt "nod"))
  )

  (sign :id "catholic" :word "CATHOLIC" :cat "faith" :gloss "CATHOLIC"
    :label "Catholic / Universal Church"
    :desc "C-handshape traces a gentle arc from right to left across heart (universal unity)." :aliases ("CATHOLICS" "CATHOLICISM" "UNIVERSAL")
    (kf :idx 1 :label "C at Right Shoulder" :rule "Dominant hand forms C shape near right shoulder" :tip [28 -30 25] :knuckle [50 -5 18] :wrist [80 35 0] :shape :c-shape :palm :in :hold 120 :nmf (nmf :brows "neutral" :mouth "Catholic"))
    (kf :idx 2 :label "Universal Arc Across Heart" :rule "C-handshape sweeps across the upper chest in universal fellowship" :tip [-18 -25 25] :knuckle [8 0 18] :wrist [48 40 0] :shape :c-shape :palm :in :hold 200 :nmf (nmf :brows "neutral" :mouth "Catholic" :tilt "nod"))
  )

  (sign :id "bless" :word "BLESS" :cat "faith" :gloss "BLESS"
    :label "Bless / Blessing / Consecrate"
    :desc "Dominant hand traces cross in air then both hands extend outward palms down with blessing." :aliases ("BLESSING" "BLESSED" "CONSECRATED" "CONSECRATING")
    (kf :idx 1 :label "Cross In Air" :rule "Dominant hand traces small cross in air before congregation" :tip [12 -35 32] :knuckle [35 -5 20] :wrist [70 35 5] :shape :point :palm :out :hold 140 :nmf (nmf :brows "raised" :mouth "bless"))
    (kf :idx 2 :label "Hands of Benediction" :rule "Both hands press forward and gently down in sacerdotal benediction" :tip [15 10 42] :knuckle [42 35 30] :wrist [75 65 12] :shape :flat :palm :down :hold 220 :base-mode :mirror :nmf (nmf :brows "neutral" :mouth "bless" :tilt "nod"))
  )

  (sign :id "saint" :word "SAINT" :cat "faith" :gloss "SAINT"
    :label "Saint / Holy Person"
    :desc "Closed fist touches left shoulder then sweeps upward tracing a holy halo." :aliases ("SAINTS" "ST" "SANTO")
    (kf :idx 1 :label "Fist Touch Shoulder" :rule "Dominant fist touches opposite left shoulder representing the cross-sash" :tip [-18 -30 20] :knuckle [10 -5 14] :wrist [48 35 0] :shape :fist :palm :in :hold 130 :nmf (nmf :brows "neutral" :mouth "saint"))
    (kf :idx 2 :label "Halo Radiance" :rule "Dominant index traces halo circle above head indicating sanctity" :tip [12 -80 25] :knuckle [38 -45 18] :wrist [72 -5 5] :shape :point :palm :down :hold 200 :nmf (nmf :brows "raised" :mouth "saint" :tilt "nod"))
  )

  (sign :id "station" :word "STATION" :cat "faith" :gloss "STATION"
    :label "Station / Station of the Cross / Place"
    :desc "Dominant index indicates a precise standing stop/checkpoint along a pilgrimage path." :aliases ("STATIONS" "CHECKPOINT" "PLACE" "STAGE")
    (kf :idx 1 :label "Lift Above Spot" :rule "Dominant index hovers above non-dominant flat base palm" :tip [-35 -10 25] :knuckle [-5 15 18] :wrist [45 55 5] :shape :point :palm :down :hold 120 :base-mode :vowel-board :nmf (nmf :brows "raised" :mouth "station"))
    (kf :idx 2 :label "Firm Placement" :rule "Dominant index firmly taps base palm marking the fixed spiritual station" :tip [-42 20 14] :knuckle [5 38 5] :wrist [65 72 -8] :shape :point :palm :down :hold 200 :base-mode :vowel-board :nmf (nmf :brows "neutral" :mouth "station" :tilt "nod"))
  )

  (sign :id "bread" :word "BREAD" :cat "faith" :gloss "BREAD"
    :label "Bread / Eucharistic Bread"
    :desc "Dominant little-finger edge slices across non-dominant back of hand like slicing bread." :aliases ("BREADS" "LOAF")
    (kf :idx 1 :label "Poised to Slice" :rule "Dominant flat hand positioned vertically above non-dominant fist/hand" :tip [-35 0 22] :knuckle [-5 22 14] :wrist [45 58 2] :shape :flat :palm :lateral :hold 120 :base-mode :vowel-board :nmf (nmf :brows "neutral" :mouth "bread"))
    (kf :idx 2 :label "Slice Downward" :rule "Dominant hand cuts gently down across the base hand twice" :tip [-38 25 16] :knuckle [-2 42 8] :wrist [52 75 -5] :shape :flat :palm :lateral :hold 180 :base-mode :vowel-board :nmf (nmf :brows "neutral" :mouth "bread" :tilt "nod"))
  )

  (sign :id "wine" :word "WINE" :cat "faith" :gloss "WINE"
    :label "Wine / Precious Blood"
    :desc "Spread fingertips brush in a gentle circular motion beside the dominant cheek." :aliases ("WINES" "VINTAGE")
    (kf :idx 1 :label "Cheek Contact" :rule "Dominant fingertips touch cheek in gentle circular motion" :tip [14.2 -55 18] :knuckle [36.2 -28 12] :wrist [65 13.5 0] :shape :spread :palm :in :hold 140 :nmf (nmf :brows "neutral" :mouth "wine") :anchor :cheek)
    (kf :idx 2 :label "Cheek Swirl" :rule "Fingertips circle gently twice on cheek" :tip [15.7 -53.5 16] :knuckle [37.7 -26.5 10] :wrist [65.3 14 0] :shape :spread :palm :in :hold 180 :nmf (nmf :brows "neutral" :mouth "wine" :tilt "nod") :anchor :cheek)
  )

  (sign :id "body" :word "BODY" :cat "faith" :gloss "BODY"
    :label "Body / Corpus Christi"
    :desc "Both flat hands touch upper chest then move down to touch waist/hips." :aliases ("BODIES" "PHYSICAL-BODY" "CORPUS")
    (kf :idx 1 :label "Upper Chest" :rule "Both flat hands rest lightly on upper chest, palms in" :tip [0 -20 18] :knuckle [28 8 10] :wrist [68 48 0] :shape :flat :palm :in :hold 130 :base-mode :mirror :nmf (nmf :brows "neutral" :mouth "body"))
    (kf :idx 2 :label "Lower Torso" :rule "Both flat hands glide down to touch waist/hip level" :tip [0 30 18] :knuckle [30 55 10] :wrist [70 88 0] :shape :flat :palm :in :hold 180 :base-mode :mirror :nmf (nmf :brows "neutral" :mouth "body" :tilt "nod"))
  )

  (sign :id "blood" :word "BLOOD" :cat "faith" :gloss "BLOOD"
    :label "Blood / Precious Blood of Christ"
    :desc "RED (index brushes lips) then trickle downward with fluttering fingers." :aliases ("BLEED" "BLEEDING")
    (kf :idx 1 :label "Brush Lip Red" :rule "Dominant index brushes across lower lip indicating red" :tip [6 -48 16] :knuckle [30 -20 10] :wrist [65 22 0] :shape :point :palm :in :hold 120 :nmf (nmf :brows "neutral" :mouth "blood") :anchor :lips)
    (kf :idx 2 :label "Flow Downward" :rule "Dominant hand ripples fingers downward like flowing liquid" :tip [10 15 25] :knuckle [35 40 15] :wrist [70 72 2] :shape :spread :palm :down :hold 180 :nmf (nmf :brows "neutral" :mouth "blood" :tilt "nod"))
  )

  (sign :id "divine" :word "DIVINE" :cat "faith" :gloss "DIVINE"
    :label "Divine / Heavenly / Sacred"
    :desc "Both hands sweep upward toward heaven opening like rays of golden glory." :aliases ("HEAVENLY" "DIVINITY")
    (kf :idx 1 :label "Heart Poise" :rule "Hands crossed over chest" :tip [0 -10 22] :knuckle [26 18 14] :wrist [65 55 0] :shape :flat :palm :in :hold 120 :base-mode :mirror :nmf (nmf :brows "raised" :mouth "divine"))
    (kf :idx 2 :label "Heavenly Radiance" :rule "Both hands ascend high toward heaven spreading outward in radiant glory" :tip [25 -75 35] :knuckle [50 -40 22] :wrist [85 5 8] :shape :spread :palm :up :hold 220 :base-mode :mirror :nmf (nmf :brows "raised" :mouth "glory" :tilt "nod"))
  )

  (sign :id "glory" :word "GLORY" :cat "faith" :gloss "GLORY"
    :label "Glory / Glorious"
    :desc "Dominant hand touches base palm then rises with shimmering radiating fingers." :aliases ("GLORIOUS" "PRAISE" "HONOUR" "HONOR")
    (kf :idx 1 :label "Touch Base Palm" :rule "Dominant flat hand rests on non-dominant palm" :tip [-40 15 15] :knuckle [-5 35 8] :wrist [50 70 -5] :shape :flat :palm :down :hold 110 :base-mode :vowel-board :nmf (nmf :brows "raised" :mouth "glory"))
    (kf :idx 2 :label "Ascend Shimmering" :rule "Dominant hand sweeps high upward fluttering fingers like celestial rays" :tip [20 -70 35] :knuckle [45 -35 22] :wrist [80 10 5] :shape :spread :palm :up :hold 220 :nmf (nmf :brows "raised" :mouth "glory" :tilt "nod"))
  )

  (sign :id "king" :word "KING" :cat "faith" :gloss "KING"
    :label "King / Christ the King / Royalty"
    :desc "Both hands place a royal crown atop the head." :aliases ("QUEEN" "ROYAL" "SOVEREIGN" "CROWN")
    (kf :idx 1 :label "Crown Poised Above Head" :rule "Both claw hands hover near temples above head" :tip [18 -85 22] :knuckle [45 -55 15] :wrist [78 -15 5] :shape :claw :palm :down :hold 140 :base-mode :mirror :nmf (nmf :brows "raised" :mouth "king"))
    (kf :idx 2 :label "Crown Placed" :rule "Both hands settle gently onto head placing the crown" :tip [16 -72 20] :knuckle [42 -45 14] :wrist [75 -8 5] :shape :claw :palm :down :hold 200 :base-mode :mirror :nmf (nmf :brows "neutral" :mouth "king" :tilt "nod"))
  )

  (sign :id "life" :word "LIFE" :cat "faith" :gloss "LIFE"
    :label "Life / Living / Alive"
    :desc "Both open hands sweep up the chest from abdomen in revitalizing breath." :aliases ("LIVING" "ALIVE" "LIVES")
    (kf :idx 1 :label "At Abdomen" :rule "Both flat hands poised at lower abdomen, palms in" :tip [0 40 22] :knuckle [28 65 14] :wrist [65 95 0] :shape :flat :palm :in :hold 120 :base-mode :mirror :nmf (nmf :brows "raised" :mouth "life"))
    (kf :idx 2 :label "Rise to Chest Breath" :rule "Both hands sweep up to upper chest taking a deep revitalizing breath" :tip [0 -15 25] :knuckle [28 15 16] :wrist [65 50 0] :shape :flat :palm :in :hold 200 :base-mode :mirror :nmf (nmf :brows "raised" :mouth "life" :tilt "nod"))
  )

  (sign :id "death" :word "DEATH" :cat "faith" :gloss "DIE"
    :label "Death / Die / Dead"
    :desc "Both flat hands (one palm up, one palm down) flip over simultaneously, indicating passing." :aliases ("DIE" "DEAD" "DYING" "PASSED")
    (kf :idx 1 :label "Hands Poised" :rule "Dominant palm down, non-dominant palm up in front of chest" :tip [15 10 30] :knuckle [40 35 18] :wrist [75 65 0] :shape :flat :palm :down :hold 120 :base-mode :override :base-override (base-override :wrist [-75 65 0] :knuckle [-40 35 18] :tip [-15 10 30] :shape :flat :palm-ori :up) :nmf (nmf :brows "neutral" :mouth "die"))
    (kf :idx 2 :label "Flip Over" :rule "Both hands invert together decisively" :tip [15 10 30] :knuckle [40 35 18] :wrist [75 65 0] :shape :flat :palm :up :hold 200 :base-mode :override :base-override (base-override :wrist [-75 65 0] :knuckle [-40 35 18] :tip [-15 10 30] :shape :flat :palm-ori :down) :nmf (nmf :brows "neutral" :mouth "dead" :tilt "nod"))
  )

  (sign :id "cell" :word "CELL" :cat "stem" :gloss "CELL"
    :label "Cell / Biological Cell"
    :desc "Both hands form C-shapes that join together to form a circular cellular membrane enclosing nucleus." :aliases ("CELLS" "CELLULAR" "MICROSCOPIC")
    (kf :idx 1 :label "Open C Curves" :rule "Both hands form curved C-shapes facing each other at chest" :tip [8 -10 30] :knuckle [32 15 20] :wrist [70 50 0] :shape :c-shape :palm :in :hold 120 :base-mode :mirror :nmf (nmf :brows "neutral" :mouth "cell"))
    (kf :idx 2 :label "Enclosed Membrane" :rule "Fingertips and thumbs join together forming complete biological cell boundary" :tip [0 -5 30] :knuckle [25 18 20] :wrist [65 52 0] :shape :c-shape :palm :in :hold 200 :base-mode :mirror :nmf (nmf :brows "neutral" :mouth "cell" :tilt "nod"))
  )

  (sign :id "leaf" :word "LEAF" :cat "stem" :gloss "LEAF"
    :label "Leaf / Foliage"
    :desc "Dominant index/thumb outline an oval leaf flutter attached to non-dominant branch." :aliases ("LEAVES" "FOLIAGE" "VEIN")
    (kf :idx 1 :label "Leaf Stem Attachment" :rule "Dominant pinch fingers attach to non-dominant index finger stem" :tip [-30 -5 24] :knuckle [0 18 16] :wrist [50 52 5] :shape :pinch :palm :side :hold 120 :base-mode :vowel-board :nmf (nmf :brows "neutral" :mouth "leaf"))
    (kf :idx 2 :label "Fluttering Leaf Blade" :rule "Dominant hand opens flat and flutters gently like a green leaf in breeze" :tip [0 -12 28] :knuckle [28 12 18] :wrist [65 48 5] :shape :flat :palm :down :hold 180 :nmf (nmf :brows "neutral" :mouth "leaf" :tilt "nod"))
  )

  (sign :id "plant" :word "PLANT" :cat "stem" :gloss "PLANT"
    :label "Plant / Grow / Flora"
    :desc "Dominant hand emerges upward through non-dominant fist like a sprouting seedling." :aliases ("PLANTS" "GROW" "GROWING" "FLORA" "SEEDLING")
    (kf :idx 1 :label "Sprout Beneath Soil" :rule "Dominant pinch hand poised inside non-dominant fist" :tip [-35 25 18] :knuckle [-5 45 10] :wrist [45 78 -2] :shape :pinch :palm :up :hold 120 :base-mode :vowel-board :nmf (nmf :brows "neutral" :mouth "grow"))
    (kf :idx 2 :label "Bloom and Unfurl" :rule "Dominant hand rises upward opening into full blooming five-finger leaf spread" :tip [-10 -35 30] :knuckle [20 -5 20] :wrist [60 35 5] :shape :spread :palm :up :hold 220 :nmf (nmf :brows "raised" :mouth "plant" :tilt "nod"))
  )

  (sign :id "gas" :word "GAS" :cat "stem" :gloss "GAS"
    :label "Gas / Vapor / Atmospheric"
    :desc "Both hands flutter fingers rapidly and disperse outward from tight center into vapor." :aliases ("GASES" "VAPOR" "VAPOUR" "GASEOUS" "DISPERSE")
    (kf :idx 1 :label "Dense Core" :rule "Both pinch hands touching at center of chest" :tip [0 5 25] :knuckle [25 28 16] :wrist [65 60 0] :shape :pinch :palm :in :hold 110 :base-mode :mirror :nmf (nmf :brows "furrowed" :mouth "gas"))
    (kf :idx 2 :label "Disperse Vapor" :rule "Hands burst open and flutter outward widely representing rapid kinetic gas molecules" :tip [40 -35 35] :knuckle [68 -8 22] :wrist [98 30 5] :shape :spread :palm :out :hold 200 :base-mode :mirror :nmf (nmf :brows "raised" :mouth "puffed-cheeks" :tilt "nod"))
  )

  (sign :id "solid" :word "SOLID" :cat "stem" :gloss "SOLID"
    :label "Solid / Rigid / Hard"
    :desc "Dominant fist knocks firmly twice on back of non-dominant fist (rigid matter)." :aliases ("RIGID" "HARD" "FIRM" "DENSE")
    (kf :idx 1 :label "Poised to Knock" :rule "Dominant fist hovers directly above non-dominant horizontal fist" :tip [-35 5 25] :knuckle [-5 28 16] :wrist [45 60 0] :shape :fist :palm :down :hold 110 :base-mode :vowel-board :nmf (nmf :brows "neutral" :mouth "solid"))
    (kf :idx 2 :label "Firm Strike Knock" :rule "Dominant fist strikes down firmly on base fist proving solid density" :tip [-38 22 18] :knuckle [-2 40 10] :wrist [50 72 -5] :shape :fist :palm :down :hold 200 :base-mode :vowel-board :nmf (nmf :brows "neutral" :mouth "tight-lips" :tilt "nod"))
  )

  (sign :id "heat" :word "HEAT" :cat "stem" :gloss "HOT"
    :label "Heat / Hot / Thermal"
    :desc "Clawed hand moves quickly away from mouth with breath puff (hot temperature)." :aliases ("HOT" "WARMTH" "THERMAL" "HEATED")
    (kf :idx 1 :label "Claw Near Mouth" :rule "Dominant claw hand touches chin/lower lip" :tip [1.4 -49.8 16] :knuckle [26.4 -24.8 10] :wrist [60.7 15.9 0] :shape :claw :palm :in :hold 110 :nmf (nmf :brows "furrowed" :mouth "f-mouth") :anchor :lips)
    (kf :idx 2 :label "Pull Away Hot" :rule "Dominant hand jerks quickly forward and twists outward from intense heat" :tip [22 -20 35] :knuckle [48 5 25] :wrist [80 42 8] :shape :claw :palm :out :hold 180 :nmf (nmf :brows "raised" :mouth "puffed-cheeks" :tilt "nod"))
  )

  (sign :id "oxygen" :word "OXYGEN" :cat "stem" :gloss "OXYGEN"
    :label "Oxygen / O2 Gas"
    :desc "Finger-shape O followed by breath inhalation at mouth (life-giving element)." :aliases ("O2" "OXYGEN-GAS")
    (kf :idx 1 :label "Trace Letter O" :rule "Dominant index and thumb form circular O in front of mouth" :tip [1.4 -48 22] :knuckle [26.4 -24 15] :wrist [60.7 16.9 0] :shape :pinch :palm :out :hold 140 :nmf (nmf :brows "neutral" :mouth "round") :anchor :lips)
    (kf :idx 2 :label "Breathe In Gas" :rule "Hand sweeps toward chest as mouth inhales pure oxygen gas" :tip [2.9 -47.1 18] :knuckle [28.9 -17.1 10] :wrist [66.2 24 0] :shape :flat :palm :in :hold 180 :nmf (nmf :brows "raised" :mouth "open" :tilt "nod") :anchor :lips)
  )

  (sign :id "carbon" :word "CARBON" :cat "stem" :gloss "CARBON"
    :label "Carbon / Carbon Dioxide / C Element"
    :desc "C-handshape taps twice in space, indicating carbon atomic element." :aliases ("CO2" "CARBON-DIOXIDE" "ELEMENT-C")
    (kf :idx 1 :label "Form C Shape" :rule "Dominant hand forms distinct C-shape in mid-signing space" :tip [15 -20 28] :knuckle [40 8 20] :wrist [75 45 0] :shape :c-shape :palm :lateral :hold 130 :nmf (nmf :brows "neutral" :mouth "carbon"))
    (kf :idx 2 :label "Decisive C Tap" :rule "C-handshape pulses forward twice confirming atomic identity" :tip [18 -15 35] :knuckle [44 12 25] :wrist [78 48 5] :shape :c-shape :palm :lateral :hold 180 :nmf (nmf :brows "neutral" :mouth "carbon" :tilt "nod"))
  )

  (sign :id "line" :word "LINE" :cat "stem" :gloss "LINE"
    :label "Line / Straight Line / Axis"
    :desc "Both pinky fingers or index fingers touch at center and pull outward straight." :aliases ("LINES" "STRAIGHT-LINE" "AXIS")
    (kf :idx 1 :label "Center Touch" :rule "Both index or little fingers touch at center of chest" :tip [0 0 25] :knuckle [25 22 15] :wrist [65 55 0] :shape :point :palm :down :hold 110 :base-mode :mirror :nmf (nmf :brows "neutral" :mouth "line"))
    (kf :idx 2 :label "Pull Outward Straight" :rule "Both fingers pull cleanly horizontally outward in a dead-straight linear path" :tip [40 0 25] :knuckle [68 22 15] :wrist [98 55 0] :shape :point :palm :down :hold 200 :base-mode :mirror :nmf (nmf :brows "neutral" :mouth "pursed" :tilt "nod"))
  )

  (sign :id "circle" :word "CIRCLE" :cat "stem" :gloss "CIRCLE"
    :label "Circle / Circular / Orbit"
    :desc "Dominant index traces a full 360-degree perfect circle in vertical air." :aliases ("CIRCLES" "CIRCULAR" "ROUND-SHAPE")
    (kf :idx 1 :label "Top of Circle" :rule "Dominant index begins at 12 o clock apex" :tip [10 -50 28] :knuckle [35 -20 18] :wrist [70 25 0] :shape :point :palm :out :hold 110 :nmf (nmf :brows "neutral" :mouth "circle"))
    (kf :idx 2 :label "Bottom Sweep 6 o clock" :rule "Index arcs down right to bottom of circle" :tip [10 15 28] :knuckle [35 40 18] :wrist [70 75 0] :shape :point :palm :out :hold 120 :nmf (nmf :brows "neutral" :mouth "round"))
    (kf :idx 3 :label "Return to Apex" :rule "Index sweeps up left completing full 360 geometric closure" :tip [10 -50 28] :knuckle [35 -20 18] :wrist [70 25 0] :shape :point :palm :out :hold 180 :nmf (nmf :brows "neutral" :mouth "circle" :tilt "nod"))
  )

  (sign :id "triangle" :word "TRIANGLE" :cat "stem" :gloss "TRIANGLE"
    :label "Triangle / Triangular"
    :desc "Both index fingers meet at top apex, trace downward diagonals, then close the horizontal base." :aliases ("TRIANGLES" "TRIANGULAR")
    (kf :idx 1 :label "Apex Peak" :rule "Both index fingertips touch at high triangular vertex" :tip [0 -45 26] :knuckle [26 -18 16] :wrist [65 25 0] :shape :point :palm :out :hold 120 :base-mode :mirror :nmf (nmf :brows "neutral" :mouth "triangle"))
    (kf :idx 2 :label "Slope Down Sides" :rule "Fingers draw downward and outward along equilateral slopes" :tip [30 15 26] :knuckle [55 38 16] :wrist [88 70 0] :shape :point :palm :out :hold 140 :base-mode :mirror :nmf (nmf :brows "neutral" :mouth "three"))
    (kf :idx 3 :label "Close Horizontal Base" :rule "Dominant index traces straight across non-dominant finger completing triangle" :tip [-30 15 26] :knuckle [-5 38 16] :wrist [45 70 0] :shape :point :palm :in :hold 180 :nmf (nmf :brows "neutral" :mouth "triangle" :tilt "nod"))
  )

  (sign :id "graph" :word "GRAPH" :cat "stem" :gloss "GRAPH"
    :label "Graph / Chart / Coordinate Plane"
    :desc "Non-dominant L-shape forms axes (x and y), while dominant index traces curve across them." :aliases ("GRAPHS" "CHART" "COORDINATE-PLANE" "PLOT")
    (kf :idx 1 :label "Establish Axes" :rule "Non-dominant hand forms L-shape representing horizontal and vertical axes" :tip [-35 0 25] :knuckle [-5 25 15] :wrist [45 60 0] :shape :point-l :palm :out :hold 120 :base-mode :vowel-board :nmf (nmf :brows "neutral" :mouth "graph"))
    (kf :idx 2 :label "Plot Function Curve" :rule "Dominant index curves smoothly upward from origin across the plotted coordinate plane" :tip [15 -30 28] :knuckle [42 -2 18] :wrist [75 40 2] :shape :point :palm :out :hold 200 :nmf (nmf :brows "neutral" :mouth "curve" :tilt "nod"))
  )

  (sign :id "curve" :word "CURVE" :cat "stem" :gloss "CURVE"
    :label "Curve / Curved / Parabola"
    :desc "Dominant flat or index hand traces a smooth arc/curve through 3D space." :aliases ("CURVES" "CURVED" "PARABOLA" "ARC")
    (kf :idx 1 :label "Curve Start" :rule "Dominant hand poised at left entry of trajectory" :tip [-25 15 26] :knuckle [0 38 16] :wrist [50 70 0] :shape :flat :palm :lateral :hold 110 :nmf (nmf :brows "neutral" :mouth "curve"))
    (kf :idx 2 :label "Crest Parabola" :rule "Hand sweeps high smoothly arching at quadratic vertex" :tip [8 -35 30] :knuckle [35 -5 20] :wrist [70 38 5] :shape :flat :palm :lateral :hold 130 :nmf (nmf :brows "raised" :mouth "mm"))
    (kf :idx 3 :label "Curve Exit" :rule "Hand sweeps downward to right completing parabolic trajectory" :tip [35 15 26] :knuckle [62 38 16] :wrist [92 70 0] :shape :flat :palm :lateral :hold 180 :nmf (nmf :brows "neutral" :mouth "curve" :tilt "nod"))
  )

  (sign :id "area" :word "AREA" :cat "stem" :gloss "AREA"
    :label "Area / Surface Area / Region"
    :desc "Both flat palms circle horizontally flat over a 2D surface region." :aliases ("SURFACE-AREA" "REGION" "SPACE-2D")
    (kf :idx 1 :label "Palms Flat Surface" :rule "Both flat palms face downward hovering in front of waist" :tip [0 20 28] :knuckle [26 42 18] :wrist [65 72 0] :shape :flat :palm :down :hold 120 :base-mode :mirror :nmf (nmf :brows "neutral" :mouth "area"))
    (kf :idx 2 :label "Circle Perimeter Surface" :rule "Both hands sweep in outward circles mapping the interior surface area" :tip [32 20 28] :knuckle [58 42 18] :wrist [88 72 0] :shape :flat :palm :down :hold 190 :base-mode :mirror :nmf (nmf :brows "neutral" :mouth "area" :tilt "nod"))
  )

  (sign :id "vertical" :word "VERTICAL" :cat "stem" :gloss "VERTICAL"
    :label "Vertical / Upright / Perpendicular"
    :desc "Dominant flat hand drops or rises plumb straight vertically." :aliases ("UPRIGHT" "PERPENDICULAR" "Y-AXIS")
    (kf :idx 1 :label "Vertical Top" :rule "Dominant flat hand placed vertically at upper chest level" :tip [12 -50 25] :knuckle [38 -20 15] :wrist [70 25 0] :shape :flat :palm :lateral :hold 120 :nmf (nmf :brows "neutral" :mouth "vertical"))
    (kf :idx 2 :label "Vertical Plumb Drop" :rule "Hand moves plumb straight down along vertical axis" :tip [12 25 25] :knuckle [38 55 15] :wrist [70 92 0] :shape :flat :palm :lateral :hold 180 :nmf (nmf :brows "neutral" :mouth "pursed" :tilt "nod"))
  )

  (sign :id "horizontal" :word "HORIZONTAL" :cat "stem" :gloss "HORIZONTAL"
    :label "Horizontal / Level / Flat"
    :desc "Dominant flat hand sweeps horizontally flat across chest level from left to right." :aliases ("LEVEL" "FLAT-LEVEL" "X-AXIS")
    (kf :idx 1 :label "Horizontal Left" :rule "Dominant flat hand poised palm-down at left chest" :tip [-28 5 28] :knuckle [-2 28 18] :wrist [48 60 0] :shape :flat :palm :down :hold 120 :nmf (nmf :brows "neutral" :mouth "horizontal"))
    (kf :idx 2 :label "Sweep Level Right" :rule "Hand glides perfectly level across to right side" :tip [32 5 28] :knuckle [60 28 18] :wrist [92 60 0] :shape :flat :palm :down :hold 190 :nmf (nmf :brows "neutral" :mouth "level" :tilt "nod"))
  )

  (sign :id "vector" :word "VECTOR" :cat "stem" :gloss "VECTOR"
    :label "Vector / Direction and Magnitude"
    :desc "Dominant index aims from origin point and shoots forward with velocity and direction." :aliases ("VECTORS" "RAY" "DIRECTED-LINE")
    (kf :idx 1 :label "Origin Point" :rule "Dominant index touches base origin knuckle" :tip [-30 15 20] :knuckle [0 35 12] :wrist [50 68 0] :shape :point :palm :down :hold 110 :base-mode :vowel-board :nmf (nmf :brows "furrowed" :mouth "vector"))
    (kf :idx 2 :label "Arrow Shot Forward" :rule "Dominant index shoots forward diagonally defining magnitude and angle" :tip [25 -25 45] :knuckle [50 2 32] :wrist [80 38 15] :shape :point :palm :out :hold 200 :nmf (nmf :brows "raised" :mouth "pursed" :tilt "nod"))
  )

  (sign :id "angle" :word "ANGLE" :cat "stem" :gloss "ANGLE"
    :label "Angle / Degrees / Vertex"
    :desc "Both index fingers meet at vertex, opening outward like an acute/obtuse geometric angle." :aliases ("ANGLES" "DEGREES" "VERTEX")
    (kf :idx 1 :label "Angle Vertex Meet" :rule "Both index fingers join at single vertex point" :tip [0 5 26] :knuckle [26 28 16] :wrist [65 60 0] :shape :point :palm :out :hold 120 :base-mode :mirror :nmf (nmf :brows "neutral" :mouth "angle"))
    (kf :idx 2 :label "Open Subtended Rays" :rule "Dominant finger pivots upward while base finger stays horizontal showing angle theta" :tip [18 -30 28] :knuckle [42 -2 18] :wrist [75 38 2] :shape :point :palm :out :hold 190 :base-mode :vowel-board :nmf (nmf :brows "raised" :mouth "angle" :tilt "nod"))
  )

  (sign :id "equation" :word "EQUATION" :cat "stem" :gloss "EQUATION"
    :label "Equation / Formula"
    :desc "Both flat hands balance horizontally like scale pans, settling into equal equilibrium." :aliases ("EQUATIONS" "FORMULA" "BALANCE-EQUATION")
    (kf :idx 1 :label "Alternating Scale Pans" :rule "Both flat hands hover palms up, oscillating gently like an algebraic balance" :tip [15 15 30] :knuckle [42 38 20] :wrist [75 70 0] :shape :flat :palm :up :hold 140 :base-mode :mirror :nmf (nmf :brows "furrowed" :mouth "equation"))
    (kf :idx 2 :label "Exact Balance Equilibrium" :rule "Both hands lock into perfect horizontal alignment marking equality" :tip [15 20 30] :knuckle [42 42 20] :wrist [75 72 0] :shape :flat :palm :up :hold 200 :base-mode :mirror :nmf (nmf :brows "neutral" :mouth "equal" :tilt "nod"))
  )

  (sign :id "word" :word "WORD" :cat "school" :gloss "WORD"
    :label "Word / Term / Vocabulary"
    :desc "Dominant pinched index and thumb tap twice against upright non-dominant index finger." :aliases ("WORDS" "TERM" "TERMS" "VOCABULARY")
    (kf :idx 1 :label "Pinch Tap Against Finger" :rule "Dominant index and thumb pinch and touch non-dominant vertical index" :tip [-32 -6 24] :knuckle [-2 18 15] :wrist [48 52 2] :shape :pinch :palm :side :hold 120 :base-mode :override :base-override (base-override :shape :point :palm-ori :in :shift-x -18 :shift-y 6 :shift-z 0) :nmf (nmf :brows "neutral" :mouth "word"))
    (kf :idx 2 :label "Word Tap Rebound" :rule "Dominant pinched fingers pulse slightly back and tap again" :tip [-18 -10 30] :knuckle [12 14 20] :wrist [62 48 6] :shape :pinch :palm :side :hold 180 :base-mode :override :base-override (base-override :shape :point :palm-ori :in :shift-x -18 :shift-y 6 :shift-z 0) :nmf (nmf :brows "neutral" :mouth "word" :tilt "nod"))
  )

  (sign :id "sound" :word "SOUND" :cat "school" :gloss "SOUND"
    :label "Sound / Audio / Noise"
    :desc "Dominant index touches ear, then hand opens and ripples outward in sound waves." :aliases ("SOUNDS" "NOISE" "AUDIO" "PHONICS")
    (kf :idx 1 :label "Touch Ear" :rule "Dominant index points and touches ear lobe" :tip [22.5 -64.9 15] :knuckle [45.5 -34.9 10] :wrist [74.4 6.6 0] :shape :point :palm :in :hold 130 :nmf (nmf :brows "raised" :mouth "sound") :anchor :ear)
    (kf :idx 2 :label "Acoustic Waves Ripple" :rule "Hand opens into flat-spread wave oscillating outward into classroom space" :tip [25 -15 38] :knuckle [52 15 25] :wrist [82 48 10] :shape :spread :palm :out :hold 190 :nmf (nmf :brows "neutral" :mouth "sound" :tilt "nod"))
  )

  (sign :id "sign" :word "SIGN" :cat "school" :gloss "SIGN"
    :label "Sign / Sign Language / BSL"
    :desc "Both flat hands alternate circular rolling motions toward signer in fluent sign conversation." :aliases ("SIGNING" "SIGNS" "SIGNED" "SIGN-LANGUAGE" "BSL")
    (kf :idx 1 :label "Circle Hand One" :rule "Both hands cycle in inward rolling ellipses toward body" :tip [12 -10 28] :knuckle [38 15 18] :wrist [72 48 0] :shape :flat :palm :in :hold 140 :base-mode :mirror :nmf (nmf :brows "neutral" :mouth "sign"))
    (kf :idx 2 :label "Fluent Cycle Two" :rule "Alternating rotation confirms authentic British Sign Language motion" :tip [8 -18 28] :knuckle [34 8 18] :wrist [68 42 0] :shape :flat :palm :in :hold 190 :base-mode :mirror :nmf (nmf :brows "neutral" :mouth "sign" :tilt "nod"))
  )

  (sign :id "table" :word "TABLE" :cat "school" :gloss "TABLE"
    :label "Table / Desk / Flat Surface"
    :desc "Both flat forearms rest horizontally parallel, tapping lightly to show flat sturdy desk surface." :aliases ("DESK" "TABLES" "BENCH")
    (kf :idx 1 :label "Forearms Parallel" :rule "Dominant forearm rests across non-dominant horizontal forearm" :tip [-30 15 24] :knuckle [0 35 14] :wrist [50 68 0] :shape :flat :palm :down :hold 130 :base-mode :vowel-board :nmf (nmf :brows "neutral" :mouth "table"))
    (kf :idx 2 :label "Sturdy Tap" :rule "Dominant forearm taps firmly down twice confirming solid desk" :tip [-30 20 24] :knuckle [0 40 14] :wrist [50 72 0] :shape :flat :palm :down :hold 180 :base-mode :vowel-board :nmf (nmf :brows "neutral" :mouth "table" :tilt "nod"))
  )

  (sign :id "red" :word "RED" :cat "school" :gloss "RED"
    :label "Red / Crimson"
    :desc "Dominant index finger strokes down across the lower lip twice (red lips)." :aliases ("CRIMSON" "SCARLET")
    (kf :idx 1 :label "Index at Lip" :rule "Dominant index touches lower lip" :tip [5 -48 16] :knuckle [28 -20 10] :wrist [65 22 0] :shape :point :palm :in :hold 120 :nmf (nmf :brows "neutral" :mouth "red") :anchor :lips)
    (kf :idx 2 :label "Stroke Down" :rule "Index strokes downward from lip to chin" :tip [5 -38 16] :knuckle [28 -10 10] :wrist [65 32 0] :shape :point :palm :in :hold 180 :nmf (nmf :brows "neutral" :mouth "red" :tilt "nod") :anchor :chin)
  )

  (sign :id "green" :word "GREEN" :cat "school" :gloss "GREEN"
    :label "Green / Emerald"
    :desc "Dominant four fingertips brush up non-dominant wrist/forearm twice." :aliases ("EMERALD")
    (kf :idx 1 :label "Fingertips at Wrist" :rule "Dominant open fingertips touch inner wrist of non-dominant arm" :tip [-45 30 15] :knuckle [-10 50 8] :wrist [40 82 -5] :shape :flat-spread :palm :up :hold 120 :base-mode :vowel-board :nmf (nmf :brows "neutral" :mouth "green"))
    (kf :idx 2 :label "Brush Up Arm" :rule "Fingertips stroke upward toward elbow twice" :tip [-35 15 18] :knuckle [-2 35 10] :wrist [48 68 0] :shape :flat-spread :palm :up :hold 180 :base-mode :vowel-board :nmf (nmf :brows "neutral" :mouth "green" :tilt "nod"))
  )

  (sign :id "pure" :word "PURE" :cat "faith" :gloss "PURE"
    :label "Pure / Clean / Clear"
    :desc "Dominant open flat hand brushes cleanly across non-dominant palm leaving it pristine." :aliases ("PURITY" "CLEAN" "PRISTINE" "CLEAR")
    (kf :idx 1 :label "Poised on Palm" :rule "Dominant flat palm rests on non-dominant flat base palm" :tip [-40 12 16] :knuckle [-5 32 8] :wrist [50 68 -5] :shape :flat :palm :down :hold 120 :base-mode :vowel-board :nmf (nmf :brows "neutral" :mouth "pure"))
    (kf :idx 2 :label "Clean Sweep" :rule "Dominant palm sweeps cleanly forward off fingertips in pristine gesture" :tip [-15 5 35] :knuckle [18 25 22] :wrist [62 60 5] :shape :flat :palm :down :hold 190 :nmf (nmf :brows "neutral" :mouth "pursed" :tilt "nod"))
  )

  (sign :id "day" :word "DAY" :cat "temporal" :gloss "DAY"
    :label "Day / Daytime / Date"
    :desc "Flat hand sweeps in an arc across chest space like the sun traversing daytime." :aliases ("DAYS" "DAYTIME" "DAILY")
    (kf :idx 1 :label "Sunrise East" :rule "Dominant flat hand begins at left chest level" :tip [-25 10 26] :knuckle [2 32 16] :wrist [50 65 0] :shape :flat :palm :in :hold 110 :nmf (nmf :brows "neutral" :mouth "day"))
    (kf :idx 2 :label "Sunset West Arc" :rule "Hand sweeps in graceful daylight arc across to right side" :tip [30 10 26] :knuckle [58 32 16] :wrist [90 65 0] :shape :flat :palm :in :hold 180 :nmf (nmf :brows "neutral" :mouth "day" :tilt "nod"))
  )

  (sign :id "sunday" :word "SUNDAY" :cat "faith" :gloss "SUNDAY"
    :label "Sunday / Lord's Day / Sabbath"
    :desc "Both flat palms face forward at chest and clap gently twice in holy celebration." :aliases ("SUNDAYS" "SABBATH" "LORDS-DAY")
    (kf :idx 1 :label "Celebration Palms Forward" :rule "Both hands poised palms forward at chest height" :tip [12 -15 28] :knuckle [38 12 18] :wrist [72 48 0] :shape :flat :palm :out :hold 130 :base-mode :mirror :nmf (nmf :brows "raised" :mouth "Sunday"))
    (kf :idx 2 :label "Joyful Sacred Clap" :rule "Hands clap palms together twice celebrating the resurrection day" :tip [0 -10 26] :knuckle [25 15 16] :wrist [65 50 0] :shape :flat :palm :in :hold 190 :base-mode :mirror :nmf (nmf :brows "raised" :mouth "Sunday" :tilt "nod"))
  )

  (sign :id "we" :word "WE" :cat "conversation" :gloss "WE"
    :label "We / Us / Together"
    :desc "Dominant index touches right chest, arcs outward in inclusion circle, then touches left chest." :aliases ("US" "OUR" "OURS" "TOGETHER-WE")
    (kf :idx 1 :label "Touch Right Chest" :rule "Dominant index touches right upper chest" :tip [15 -25 18] :knuckle [38 2 10] :wrist [70 38 0] :shape :point :palm :in :hold 120 :nmf (nmf :brows "neutral" :mouth "we"))
    (kf :idx 2 :label "Inclusive Arc to Left Chest" :rule "Index sweeps outward in warm inclusive circle and lands on left chest" :tip [-15 -25 18] :knuckle [12 2 10] :wrist [48 38 0] :shape :point :palm :in :hold 200 :nmf (nmf :brows "raised" :mouth "we" :tilt "nod"))
  )

  (sign :id "from" :word "FROM" :cat "grammar" :gloss "FROM"
    :label "From / Origin / Deriving"
    :desc "Dominant index hooks onto non-dominant index and pulls cleanly back towards signer." :aliases ("ORIGINATING" "SINCE" "OUT-OF")
    (kf :idx 1 :label "Hook at Origin" :rule "Dominant index touches non-dominant index finger at locus" :tip [-30 0 28] :knuckle [0 22 18] :wrist [50 55 2] :shape :point :palm :down :hold 110 :base-mode :vowel-board :nmf (nmf :brows "neutral" :mouth "from"))
    (kf :idx 2 :label "Retract Toward Signer" :rule "Dominant index curls back pulling directly inward toward body" :tip [10 -10 20] :knuckle [35 15 12] :wrist [68 48 0] :shape :point :palm :in :hold 180 :nmf (nmf :brows "neutral" :mouth "from" :tilt "nod"))
  )

  (sign :id "into" :word "INTO" :cat "grammar" :gloss "INTO"
    :label "Into / Inside / Enter"
    :desc "Dominant flat hand inserts directly into non-dominant cupped C-hand." :aliases ("INSIDE" "ENTER" "WITHIN")
    (kf :idx 1 :label "Poised Above Opening" :rule "Dominant flat fingers poised above non-dominant open C cylinder" :tip [-30 -15 25] :knuckle [0 10 15] :wrist [50 45 0] :shape :flat :palm :down :hold 110 :base-mode :vowel-board :nmf (nmf :brows "neutral" :mouth "into"))
    (kf :idx 2 :label "Insert Cleanly Inside" :rule "Dominant fingers slide down deep inside the non-dominant container" :tip [-30 20 20] :knuckle [0 42 10] :wrist [50 75 -5] :shape :flat :palm :down :hold 190 :base-mode :vowel-board :nmf (nmf :brows "neutral" :mouth "in" :tilt "nod"))
  )

  (sign :id "through" :word "THROUGH" :cat "grammar" :gloss "THROUGH"
    :label "Through / Passage / Across"
    :desc "Dominant flat hand passes cleanly between fingers of non-dominant open spread hand." :aliases ("ACROSS" "PASSING-THROUGH")
    (kf :idx 1 :label "Enter Gate" :rule "Dominant flat hand moves between index and middle fingers of base hand" :tip [-35 10 22] :knuckle [-5 32 14] :wrist [45 65 0] :shape :flat :palm :lateral :hold 120 :base-mode :vowel-board :nmf (nmf :brows "neutral" :mouth "through"))
    (kf :idx 2 :label "Emerge on Other Side" :rule "Dominant hand pushes forward emerging cleanly on opposite side of barrier" :tip [-20 5 40] :knuckle [12 28 28] :wrist [58 62 12] :shape :flat :palm :lateral :hold 190 :nmf (nmf :brows "neutral" :mouth "through" :tilt "nod"))
  )

  (sign :id "under" :word "UNDER" :cat "grammar" :gloss "UNDER"
    :label "Under / Below / Beneath"
    :desc "Dominant thumbs-up or flat hand ducks underneath horizontal non-dominant palm." :aliases ("BELOW" "BENEATH" "LOWER-THAN")
    (kf :idx 1 :label "Beneath Palm Surface" :rule "Dominant hand poised directly below horizontal non-dominant flat hand" :tip [-35 25 20] :knuckle [-5 45 12] :wrist [45 78 0] :shape :flat :palm :up :hold 120 :base-mode :vowel-board :nmf (nmf :brows "neutral" :mouth "under"))
    (kf :idx 2 :label "Pass Underneath" :rule "Hand pushes forward deeper beneath the protective overhead ceiling" :tip [-30 28 32] :knuckle [0 48 22] :wrist [48 80 8] :shape :flat :palm :up :hold 180 :base-mode :vowel-board :nmf (nmf :brows "neutral" :mouth "under" :tilt "nod"))
  )

  (sign :id "fall" :word "FALL" :cat "conversation" :gloss "FALL"
    :label "Fall / Drop / Collapse"
    :desc "Dominant inverted V-legs topple over and drop flat onto non-dominant base palm." :aliases ("FALLS" "FELL" "FALLING" "DROP" "COLLAPSE")
    (kf :idx 1 :label "Upright Legs Poised" :rule "Dominant inverted V-legs poised upright above base palm" :tip [-35 -10 25] :knuckle [-5 15 18] :wrist [45 55 5] :shape :v :palm :down :hold 110 :base-mode :vowel-board :nmf (nmf :brows "furrowed" :mouth "fall"))
    (kf :idx 2 :label "Topple and Hit Ground" :rule "Inverted V topples sideways and drops flat on base palm with impact" :tip [-38 22 15] :knuckle [-2 40 8] :wrist [50 72 -5] :shape :v :palm :up :hold 200 :base-mode :vowel-board :nmf (nmf :brows "raised" :mouth "th" :tilt "nod"))
  )

  (sign :id "first" :word "FIRST" :cat "temporal" :gloss "FIRST"
    :label "First / 1st / Initial"
    :desc "Dominant thumb extended upright, tapped and flicked forward with non-dominant index marking first place." :aliases ("1ST" "INITIAL" "PRIMO")
    (kf :idx 1 :label "Thumb Up with Index Contact" :rule "Dominant thumb-up poised as non-dominant index touches thumb" :tip [12 -20 25] :knuckle [38 5 15] :wrist [70 40 0] :shape :thumb-up :palm :lateral :hold 120 :base-mode :override :base-override (base-override :wrist [-65 48 0] :knuckle [-30 14 14] :tip [4 -18 24] :shape :point :palm-ori :in) :nmf (nmf :brows "neutral" :mouth "first"))
    (kf :idx 2 :label "Twist Forward Decisive" :rule "Thumb flicks forward decisively indicating ordinal primacy" :tip [15 -18 32] :knuckle [40 8 22] :wrist [72 42 5] :shape :thumb-up :palm :out :hold 180 :base-mode :override :base-override (base-override :wrist [-70 52 0] :knuckle [-38 20 12] :tip [-12 -8 22] :shape :point :palm-ori :in) :nmf (nmf :brows "neutral" :mouth "first" :tilt "nod"))
  )

  (sign :id "second" :word "SECOND" :cat "temporal" :gloss "SECOND"
    :label "Second / 2nd / Following"
    :desc "Dominant V-handshape twists forward from wrist marking 2nd place." :aliases ("2ND" "SECONDO")
    (kf :idx 1 :label "V Poised Inward" :rule "Dominant V handshape held at chest level palm inward" :tip [12 -20 25] :knuckle [38 5 15] :wrist [70 40 0] :shape :v :palm :in :hold 120 :nmf (nmf :brows "neutral" :mouth "second"))
    (kf :idx 2 :label "Twist V Outward" :rule "V handshape snaps outward 90 degrees" :tip [15 -18 32] :knuckle [40 8 22] :wrist [72 42 5] :shape :v :palm :out :hold 180 :nmf (nmf :brows "neutral" :mouth "second" :tilt "nod"))
  )

  (sign :id "third" :word "THIRD" :cat "temporal" :gloss "THIRD"
    :label "Third / 3rd"
    :desc "Dominant 3-finger handshape (thumb, index, middle) twists forward marking 3rd place." :aliases ("3RD" "TERTIO")
    (kf :idx 1 :label "Three Poised Inward" :rule "Dominant 3 fingers extended held at chest palm inward" :tip [12 -20 25] :knuckle [38 5 15] :wrist [70 40 0] :shape :spread :palm :in :hold 120 :nmf (nmf :brows "neutral" :mouth "third"))
    (kf :idx 2 :label "Twist Three Outward" :rule "Three fingers snap outward marking ordinal third" :tip [15 -18 32] :knuckle [40 8 22] :wrist [72 42 5] :shape :spread :palm :out :hold 180 :nmf (nmf :brows "neutral" :mouth "third" :tilt "nod"))
  )

  (sign :id "one" :word "ONE" :cat "temporal" :gloss "ONE"
    :label "One / Single / Unit"
    :desc "Dominant index finger raised vertically at chest, palm facing inward." :aliases ("1" "SINGLE" "SOLITARY")
    (kf :idx 1 :label "Index Poise" :rule "Dominant index finger begins rising in front of lower chest" :tip [12 -10 22] :knuckle [35 15 14] :wrist [68 50 0] :shape :point :palm :in :hold 110 :nmf (nmf :brows "neutral" :mouth "one"))
    (kf :idx 2 :label "Index Up" :rule "Dominant index finger held erect in front of chest" :tip [15 -30 25] :knuckle [38 -2 16] :wrist [70 35 0] :shape :point :palm :in :hold 180 :nmf (nmf :brows "neutral" :mouth "one" :tilt "nod"))
  )

  (sign :id "two" :word "TWO" :cat "temporal" :gloss "TWO"
    :label "Two / Pair / Double"
    :desc "Dominant index and middle fingers raised vertically in V-shape, palm facing inward." :aliases ("2" "PAIR" "DOUBLE" "BOTH")
    (kf :idx 1 :label "V Poise" :rule "Dominant V begins rising in front of lower chest" :tip [12 -10 22] :knuckle [35 15 14] :wrist [68 50 0] :shape :v :palm :in :hold 110 :nmf (nmf :brows "neutral" :mouth "two"))
    (kf :idx 2 :label "V Up" :rule "Dominant index and middle fingers held upright in front of chest" :tip [15 -30 25] :knuckle [38 -2 16] :wrist [70 35 0] :shape :v :palm :in :hold 180 :nmf (nmf :brows "neutral" :mouth "two" :tilt "nod"))
  )

  (sign :id "three" :word "THREE" :cat "temporal" :gloss "THREE"
    :label "Three / Trio / Triple"
    :desc "Dominant thumb, index, and middle fingers extended upright, palm facing inward." :aliases ("3" "TRIO" "TRIPLE")
    (kf :idx 1 :label "Three Poise" :rule "Dominant three fingers begin rising in front of lower chest" :tip [12 -10 22] :knuckle [35 15 14] :wrist [68 50 0] :shape :spread :palm :in :hold 110 :nmf (nmf :brows "neutral" :mouth "three"))
    (kf :idx 2 :label "Three Up" :rule "Dominant thumb, index, and middle held upright in front of chest" :tip [15 -30 25] :knuckle [38 -2 16] :wrist [70 35 0] :shape :spread :palm :in :hold 180 :nmf (nmf :brows "neutral" :mouth "three" :tilt "nod"))
  )

  (sign :id "his" :word "HIS" :cat "conversation" :gloss "POSS-3RD"
    :label "His / Her / Their / Possessive 3rd Person"
    :desc "Flat open palm pushes gently toward 3rd-person spatial locus indicating possession." :aliases ("HER" "HERS" "THEIR" "THEIRS" "ITS")
    (kf :idx 1 :label "Poise at Locus Entry" :rule "Flat open hand positioned near torso facing 3rd-person locus" :tip [20 -5 25] :knuckle [45 20 18] :wrist [75 52 5] :shape :flat :palm :out :hold 110 :nmf (nmf :brows "neutral" :mouth "his"))
    (kf :idx 2 :label "Possessive Palm at Locus" :rule "Flat open hand pushes forward towards 3rd-person locus at right" :tip [35 -10 35] :knuckle [62 15 25] :wrist [92 48 10] :shape :flat :palm :out :hold 180 :nmf (nmf :brows "neutral" :mouth "his" :tilt "nod"))
  )

  (sign :id "my" :word "MY" :cat "conversation" :gloss "POSS-1ST"
    :label "My / Mine / Me / Possessive 1st Person"
    :desc "Flat open palm rests firmly flat against center of upper chest (heart)." :aliases ("MINE")
    (kf :idx 1 :label "Approach Chest" :rule "Flat open hand hovers slightly in front of heart" :tip [0 -15 26] :knuckle [26 12 18] :wrist [65 50 5] :shape :flat :palm :in :hold 110 :nmf (nmf :brows "neutral" :mouth "my"))
    (kf :idx 2 :label "Flat Palm on Chest" :rule "Flat open palm pats gently against center of upper chest" :tip [0 -20 18] :knuckle [26 8 10] :wrist [65 45 0] :shape :flat :palm :in :hold 180 :nmf (nmf :brows "neutral" :mouth "my" :tilt "nod"))
  )

  (sign :id "your" :word "YOUR" :cat "conversation" :gloss "POSS-2ND"
    :label "Your / Yours / Possessive 2nd Person"
    :desc "Flat open palm pushes directly forward toward addressee/viewer." :aliases ("YOURS")
    (kf :idx 1 :label "Poised Near Body" :rule "Flat open hand held at chest facing viewer" :tip [8 -5 28] :knuckle [35 22 20] :wrist [68 55 5] :shape :flat :palm :out :hold 110 :nmf (nmf :brows "neutral" :mouth "your"))
    (kf :idx 2 :label "Flat Palm Toward Viewer" :rule "Flat open palm extends directly forward toward audience locus" :tip [10 -10 42] :knuckle [38 18 30] :wrist [72 52 12] :shape :flat :palm :out :hold 180 :nmf (nmf :brows "neutral" :mouth "your" :tilt "nod"))
  )

  (sign :id "hand" :word "HAND" :cat "conversation" :gloss "HAND"
    :label "Hand / Hands"
    :desc "Dominant flat hand gently clasps or strokes the non-dominant open flat hand." :aliases ("HANDS" "MANUAL")
    (kf :idx 1 :label "Poised Above Base Hand" :rule "Dominant flat hand poised over non-dominant palm" :tip [-30 0 28] :knuckle [0 22 18] :wrist [50 55 5] :shape :flat :palm :down :hold 110 :base-mode :vowel-board :nmf (nmf :brows "neutral" :mouth "hand"))
    (kf :idx 2 :label "Open Hands Meet" :rule "Dominant flat hand strokes over non-dominant flat palm" :tip [-30 10 24] :knuckle [0 32 14] :wrist [50 65 0] :shape :flat :palm :down :hold 180 :base-mode :vowel-board :nmf (nmf :brows "neutral" :mouth "hand" :tilt "nod"))
  )

  (sign :id "hold" :word "HOLD" :cat "conversation" :gloss "HOLD"
    :label "Hold / Keep / Grasp / Grip"
    :desc "Both hands close firmly into grasping fists at mid chest." :aliases ("HOLDS" "HELD" "HOLDING" "GRIP" "GRASP" "KEEP")
    (kf :idx 1 :label "Hands Open Poised" :rule "Both hands open in front of chest ready to grasp" :tip [12 -5 32] :knuckle [38 20 22] :wrist [72 52 5] :shape :claw :palm :in :hold 110 :base-mode :mirror :nmf (nmf :brows "neutral" :mouth "hold"))
    (kf :idx 2 :label "Firm Grip in Space" :rule "Both hands close into solid fists holding an object in front of chest" :tip [12 0 28] :knuckle [38 25 18] :wrist [72 58 0] :shape :fist :palm :in :hold 190 :base-mode :mirror :nmf (nmf :brows "neutral" :mouth "hold" :tilt "nod"))
  )

  (sign :id "real" :word "REAL" :cat "grammar" :gloss "TRUE"
    :label "Real / True / Actual / Really"
    :desc "Dominant index finger moves straight out forward from mouth (speaking truth)." :aliases ("REALLY" "TRUE" "TRULY" "TRUTH" "ACTUAL")
    (kf :idx 1 :label "Index at Lips" :rule "Dominant index touches lips" :tip [5 -45 16] :knuckle [28 -18 10] :wrist [65 22 0] :shape :point :palm :lateral :hold 110 :nmf (nmf :brows "neutral" :mouth "true") :anchor :lips)
    (kf :idx 2 :label "Straight Out Forward" :rule "Index finger shoots straight forward proving authentic truth" :tip [10 -35 35] :knuckle [35 -5 24] :wrist [70 35 8] :shape :point :palm :lateral :hold 190 :nmf (nmf :brows "neutral" :mouth "true" :tilt "nod"))
  )

  (sign :id "act" :word "ACT" :cat "conversation" :gloss "DO"
    :label "Act / Action / Do / Perform"
    :desc "Both C-hands or bent hands swing synchronously side-to-side (doing action)." :aliases ("ACTION" "ACTIONS" "DO" "DOING" "PERFORM")
    (kf :idx 1 :label "Action Swing Left" :rule "Both hands sweep toward left side" :tip [-20 15 28] :knuckle [10 38 18] :wrist [50 70 0] :shape :claw :palm :down :hold 130 :base-mode :mirror :nmf (nmf :brows "neutral" :mouth "action"))
    (kf :idx 2 :label "Action Swing Right" :rule "Both hands sweep across to right side completing dynamic motion" :tip [25 15 28] :knuckle [52 38 18] :wrist [85 70 0] :shape :claw :palm :down :hold 180 :base-mode :mirror :nmf (nmf :brows "neutral" :mouth "action" :tilt "nod"))
  )

  (sign :id "times" :word "TIMES" :cat "stem" :gloss "MULTIPLY"
    :label "Times / Multiply / Multiplication"
    :desc "Both index fingers cross in an X shape in front of chest (multiplication symbol)." :aliases ("MULTIPLY" "MULTIPLICATION" "PRODUCT" "BY-TIMES")
    (kf :idx 1 :label "Fingers Poised to Cross" :rule "Both index fingers held in front of chest angled toward each other" :tip [12 -5 25] :knuckle [38 18 16] :wrist [70 52 0] :shape :point :palm :in :hold 110 :base-mode :mirror :nmf (nmf :brows "neutral" :mouth "times"))
    (kf :idx 2 :label "Cross Fingers X" :rule "Both index fingers meet and cross diagonally forming multiplication cross" :tip [0 -10 28] :knuckle [26 15 18] :wrist [65 50 0] :shape :point :palm :in :hold 200 :base-mode :mirror :nmf (nmf :brows "neutral" :mouth "times" :tilt "nod"))
  )

  (sign :id "square" :word "SQUARE" :cat "stem" :gloss "SQUARE"
    :label "Square / Quadratic / Box"
    :desc "Both index fingers draw the top, sides, and bottom of a four-sided equilateral square." :aliases ("SQUARES" "SQUARED" "BOX" "QUADRILATERAL")
    (kf :idx 1 :label "Top Horizontal Edge" :rule "Both index fingers meet at top center and pull apart horizontally" :tip [25 -30 26] :knuckle [50 -5 16] :wrist [82 32 0] :shape :point :palm :out :hold 120 :base-mode :mirror :nmf (nmf :brows "neutral" :mouth "square"))
    (kf :idx 2 :label "Drop Vertical Sides" :rule "Both fingers trace straight down the two vertical edges" :tip [25 15 26] :knuckle [50 38 16] :wrist [82 70 0] :shape :point :palm :out :hold 130 :base-mode :mirror :nmf (nmf :brows "neutral" :mouth "square"))
    (kf :idx 3 :label "Close Bottom Base" :rule "Fingers draw inward meeting together at bottom center" :tip [0 15 26] :knuckle [26 38 16] :wrist [65 70 0] :shape :point :palm :out :hold 190 :base-mode :mirror :nmf (nmf :brows "neutral" :mouth "square" :tilt "nod"))
  )

  (sign :id "bishop" :word "BISHOP" :cat "faith" :gloss "BISHOP"
    :label "Bishop / Mitre / Episcopus"
    :desc "Both hands outline the tall peaked mitre on top of head, then kiss episcopal ring." :aliases ("BISHOPS" "EPISCOPAL" "ARCHBISHOP" "MITRE")
    (kf :idx 1 :label "Mitre Peak on Head" :rule "Both flat hands meet above head forming the pointed triangular episcopal mitre" :tip [0 -95 22] :knuckle [28 -65 14] :wrist [68 -25 5] :shape :flat :palm :in :hold 140 :base-mode :mirror :nmf (nmf :brows "raised" :mouth "bishop"))
    (kf :idx 2 :label "Episcopal Ring Kiss" :rule "Dominant ring finger touched to lips in reverent greeting of bishop" :tip [1.4 -49.8 16] :knuckle [25.4 -22.8 10] :wrist [62.4 17.9 0] :shape :point :palm :in :hold 200 :nmf (nmf :brows "neutral" :mouth "bishop" :tilt "nod") :anchor :lips)
  )

  (sign :id "commandment" :word "COMMANDMENT" :cat "faith" :gloss "LAW"
    :label "Commandment / Law / Rule of God"
    :desc "Dominant flat hand strikes against non-dominant vertical palm (tablets of the law)." :aliases ("COMMANDMENTS" "LAW" "RULES" "DECALOGUE")
    (kf :idx 1 :label "Tablet High Law" :rule "Dominant flat hand strikes upper part of non-dominant vertical tablet palm" :tip [-30 -15 24] :knuckle [0 12 14] :wrist [50 48 0] :shape :flat :palm :out :hold 120 :base-mode :vowel-board :nmf (nmf :brows "furrowed" :mouth "law"))
    (kf :idx 2 :label "Tablet Lower Law" :rule "Dominant hand strikes lower part of tablet palm confirming Divine Law" :tip [-30 15 24] :knuckle [0 38 14] :wrist [50 70 0] :shape :flat :palm :out :hold 200 :base-mode :vowel-board :nmf (nmf :brows "neutral" :mouth "law" :tilt "nod"))
  )

  (sign :id "baptism" :word "BAPTISM" :cat "faith" :gloss "BAPTISM"
    :label "Baptism / Christening / Holy Water"
    :desc "Cupped hand pours sacred water three times over head or baby font." :aliases ("BAPTISMAL" "BAPTISED" "BAPTIZED" "BAPTISE" "CHRISTENING")
    (kf :idx 1 :label "Cup Water Font" :rule "Dominant cupped hand scoops holy water from baptismal font" :tip [10 15 28] :knuckle [35 38 18] :wrist [70 70 0] :shape :c-shape :palm :up :hold 120 :nmf (nmf :brows "neutral" :mouth "baptism"))
    (kf :idx 2 :label "Pour Holy Water" :rule "Hand tips over gently pouring sanctifying waters of rebirth" :tip [12 -15 32] :knuckle [38 15 22] :wrist [72 52 5] :shape :c-shape :palm :down :hold 200 :nmf (nmf :brows "raised" :mouth "water" :tilt "nod"))
  )

  (sign :id "adoration" :word "ADORATION" :cat "faith" :gloss "ADORATION"
    :label "Adoration / Blessed Sacrament / Monstrance"
    :desc "Both hands elevate gazing up with deep reverence toward the consecrated Host." :aliases ("ADORE" "EXPOSITION" "MONSTRANCE")
    (kf :idx 1 :label "Hands of Awe" :rule "Both hands lifted palms forward gazing up in sacred awe before Monstrance" :tip [15 -45 32] :knuckle [42 -15 22] :wrist [75 25 5] :shape :flat :palm :out :hold 150 :base-mode :mirror :nmf (nmf :brows "raised" :mouth "adore"))
    (kf :idx 2 :label "Reverent Genuflection Bow" :rule "Hands draw toward heart and head bows deeply before the Real Presence" :tip [0 -10 25] :knuckle [26 18 15] :wrist [65 55 0] :shape :flat :palm :in :hold 220 :base-mode :mirror :nmf (nmf :brows "neutral" :mouth "Amen" :tilt "nod"))
  )

  (sign :id "anointing" :word "ANOINTING" :cat "faith" :gloss "ANOINT"
    :label "Anointing / Holy Chrism / Healing of Sick"
    :desc "Dominant thumb traces Sign of Cross with holy chrism on forehead." :aliases ("ANOINT" "ANOINTED" "CHRISM" "OIL-HOLY")
    (kf :idx 1 :label "Chrism on Forehead" :rule "Dominant thumb touches center of forehead" :tip [6.7 -78.2 18] :knuckle [31.7 -48.2 12] :wrist [70.7 -6.2 0] :shape :point :palm :in :hold 130 :nmf (nmf :brows "raised" :mouth "anoint") :anchor :forehead)
    (kf :idx 2 :label "Cross Anointing Stroke" :rule "Thumb traces cross in holy oil dispensing the healing seal" :tip [0 -50 18] :knuckle [25 -20 12] :wrist [65 20 0] :shape :point :palm :in :hold 200 :nmf (nmf :brows "neutral" :mouth "anoint" :tilt "nod"))
  )

  (sign :id "slide" :word "SLIDE" :cat "school" :gloss "SLIDE"
    :label "Slide / Glide / Smooth Motion"
    :desc "Dominant flat hand glides smoothly across non-dominant horizontal palm." :aliases ("GLIDE" "SLIDING" "SLIDES")
    (kf :idx 1 :label "Poised to Slide" :rule "Dominant flat hand rests on heel of non-dominant palm" :tip [-45 15 18] :knuckle [-10 35 10] :wrist [40 68 -5] :shape :flat :palm :down :hold 110 :base-mode :vowel-board :nmf (nmf :brows "neutral" :mouth "slide"))
    (kf :idx 2 :label "Smooth Forward Glide" :rule "Dominant hand glides effortlessly forward across fingertips and into air" :tip [-15 10 38] :knuckle [18 32 25] :wrist [62 65 8] :shape :flat :palm :down :hold 190 :nmf (nmf :brows "neutral" :mouth "mm" :tilt "nod"))
  )

  (sign :id "drag" :word "DRAG" :cat "school" :gloss "DRAG"
    :label "Drag / Pull / Move"
    :desc "Both hands pull firmly backward as if dragging an interactive object across screen." :aliases ("DRAGGING" "PULL" "PULLING")
    (kf :idx 1 :label "Grasp Object" :rule "Both hands grasp object forward in interactive canvas space" :tip [15 5 42] :knuckle [42 28 30] :wrist [75 60 10] :shape :fist :palm :lateral :hold 120 :base-mode :mirror :nmf (nmf :brows "furrowed" :mouth "drag"))
    (kf :idx 2 :label "Heave Back" :rule "Both hands haul firmly back toward torso" :tip [10 15 20] :knuckle [35 38 12] :wrist [70 70 0] :shape :fist :palm :lateral :hold 190 :base-mode :mirror :nmf (nmf :brows "furrowed" :mouth "puffed-cheeks" :tilt "nod"))
  )

  (sign :id "golden" :word "GOLDEN" :cat "faith" :gloss "GOLD"
    :label "Gold / Golden / Chalice Metal"
    :desc "Dominant index touches earlobe (gold earring) then shakes open hand in shimmering yellow radiance." :aliases ("GOLD" "GILT" "YELLOW-SHIMMER")
    (kf :idx 1 :label "Touch Ear Gold" :rule "Dominant index touches earlobe" :tip [22.5 -64.9 15] :knuckle [45.5 -34.9 10] :wrist [74.4 6.6 0] :shape :point :palm :in :hold 120 :nmf (nmf :brows "raised" :mouth "gold") :anchor :ear)
    (kf :idx 2 :label "Radiant Gold Shimmer" :rule "Hand moves down and forward fluttering fingers with golden radiance" :tip [20 -15 32] :knuckle [48 15 20] :wrist [80 48 5] :shape :spread :palm :up :hold 200 :nmf (nmf :brows "raised" :mouth "gold" :tilt "nod"))
  )

  (sign :id "faith" :word "FAITH" :cat "faith" :gloss "FAITH"
    :label "Faith / Trust / Belief in God"
    :desc "Dominant index touches forehead (mind belief) then clasps non-dominant fist firmly (heart trust)." :aliases ("BELIEF" "BELIEVE" "TRUST" "FIDELITY")
    (kf :idx 1 :label "Mind Belief" :rule "Dominant index touches temple/forehead" :tip [17.6 -72.3 18] :knuckle [42.6 -42.3 12] :wrist [73 -1.2 0] :shape :point :palm :in :hold 120 :nmf (nmf :brows "raised" :mouth "faith") :anchor :temple)
    (kf :idx 2 :label "Firm Fist Clasp" :rule "Dominant hand descends and locks firmly over non-dominant fist in steadfast trust" :tip [-30 10 22] :knuckle [0 32 14] :wrist [50 65 0] :shape :fist :palm :down :hold 200 :base-mode :vowel-board :nmf (nmf :brows "neutral" :mouth "trust" :tilt "nod"))
  )

  (sign :id "white" :word "WHITE" :cat "school" :gloss "WHITE"
    :label "White / Pure White"
    :desc "Dominant fingertips stroke up chest from heart in pure white radiance." :aliases ("ALB" "SNOW-WHITE")
    (kf :idx 1 :label "Chest Poise" :rule "Dominant open flat hand rests lightly at heart" :tip [0 -20 20] :knuckle [28 10 12] :wrist [65 50 0] :shape :flat :palm :in :hold 110 :nmf (nmf :brows "neutral" :mouth "white"))
    (kf :idx 2 :label "Chest Stroke" :rule "Dominant open flat hand brushes upward from upper chest towards neck" :tip [2.8 -29.3 20] :knuckle [30.8 0.7 12] :wrist [67.4 39.1 0] :shape :flat :palm :in :hold 180 :nmf (nmf :brows "raised" :mouth "white" :tilt "nod") :anchor :neck)
  )

  (sign :id "stone" :word "STONE" :cat "stem" :gloss "STONE"
    :label "Stone / Rock / Altar Mensa"
    :desc "Back of dominant fist taps under chin twice (hard rock/stone)." :aliases ("ROCK" "STONES" "MINERAL" "MENSA")
    (kf :idx 1 :label "Fist Poise Under Chin" :rule "Back of dominant fist poised slightly below chin" :tip [1.4 -42.2 16] :knuckle [26.4 -17.2 10] :wrist [60.7 20.4 0] :shape :fist :palm :down :hold 110 :nmf (nmf :brows "neutral" :mouth "stone") :anchor :chin)
    (kf :idx 2 :label "Knock Under Chin" :rule "Back of dominant fist taps lightly under chin twice" :tip [2.9 -40.7 14] :knuckle [27.9 -14.7 8] :wrist [60.7 21.4 0] :shape :fist :palm :down :hold 180 :nmf (nmf :brows "neutral" :mouth "stone" :tilt "nod") :anchor :chin)
  )

  (sign :id "lamp" :word "LAMP" :cat "faith" :gloss "LIGHT"
    :label "Lamp / Sanctuary Light / Flame"
    :desc "Dominant hand blossoms open upward from pinched bulb into shining sanctuary flame." :aliases ("FLAME" "CANDLE" "LANTERN" "BURNING")
    (kf :idx 1 :label "Flame Base Bulb" :rule "Dominant pinch hand poised upright" :tip [10 -25 28] :knuckle [35 2 18] :wrist [70 38 0] :shape :pinch :palm :up :hold 120 :nmf (nmf :brows "raised" :mouth "lamp"))
    (kf :idx 2 :label "Flame Flare Open" :rule "Fingers burst open radiating warm sacred flame" :tip [12 -45 32] :knuckle [38 -15 22] :wrist [72 25 5] :shape :spread :palm :up :hold 190 :nmf (nmf :brows "raised" :mouth "light" :tilt "nod"))
  )

  (sign :id "balance" :word "BALANCE" :cat "stem" :gloss "BALANCE"
    :label "Balance / Equilibrium / Weigh"
    :desc "Both flat hands hover palms up oscillating like scales of justice." :aliases ("EQUILIBRIUM" "SCALES" "BALANCED" "WEIGH")
    (kf :idx 1 :label "Scales Left Down" :rule "Left palm dips slightly while right rises in dynamic oscillation" :tip [15 10 30] :knuckle [42 32 20] :wrist [75 65 0] :shape :flat :palm :up :hold 130 :base-mode :mirror :nmf (nmf :brows "neutral" :mouth "balance"))
    (kf :idx 2 :label "Scales Hover" :rule "Both palms settle horizontal facing up in perfect equilibrium" :tip [15 15 30] :knuckle [42 38 20] :wrist [75 70 0] :shape :flat :palm :up :hold 190 :base-mode :mirror :nmf (nmf :brows "neutral" :mouth "balance" :tilt "nod"))
  )

  (sign :id "center" :word "CENTER" :cat "stem" :gloss "CENTER"
    :label "Center / Middle / Core"
    :desc "Dominant bent-hand circles above non-dominant open palm and plunges into exact center." :aliases ("CENTRE" "MIDDLE" "CORE" "CENTRAL")
    (kf :idx 1 :label "Hover Above Center" :rule "Dominant bent hand circles above non-dominant open flat palm" :tip [-30 -5 25] :knuckle [0 18 15] :wrist [50 52 0] :shape :claw :palm :down :hold 120 :base-mode :vowel-board :nmf (nmf :brows "neutral" :mouth "center"))
    (kf :idx 2 :label "Plunge to Center" :rule "Fingertips plunge decisively into the exact focal center of base palm" :tip [-35 15 18] :knuckle [-5 35 10] :wrist [45 68 -5] :shape :point :palm :down :hold 190 :base-mode :vowel-board :nmf (nmf :brows "neutral" :mouth "middle" :tilt "nod"))
  )

  (sign :id "make" :word "MAKE" :cat "conversation" :gloss "MAKE"
    :label "Make / Create / Produce"
    :desc "Both fists placed one atop the other twist back and forth like shaping materials." :aliases ("MAKES" "MADE" "MAKING" "CREATE" "BUILD")
    (kf :idx 1 :label "Fists Twist 1" :rule "Dominant fist on top of non-dominant fist twists inward" :tip [-32 4 24] :knuckle [-2 26 14] :wrist [48 58 0] :shape :fist :palm :down :hold 120 :base-mode :override :base-override (base-override :shape :fist :palm-ori :in :shift-x -20 :shift-y 18 :shift-z 0) :nmf (nmf :brows "neutral" :mouth "make"))
    (kf :idx 2 :label "Fists Twist 2" :rule "Fists twist counter-direction completing constructive creation" :tip [-20 10 28] :knuckle [10 32 18] :wrist [60 64 4] :shape :fist :palm :in :hold 180 :base-mode :override :base-override (base-override :shape :fist :palm-ori :down :shift-x -20 :shift-y 18 :shift-z 0) :nmf (nmf :brows "neutral" :mouth "make" :tilt "nod"))
  )

  (sign :id "add" :word "ADD" :cat "stem" :gloss "ADD"
    :label "Add / Addition / Plus"
    :desc "Dominant hand joins together with non-dominant hand gathering quantities into a single sum." :aliases ("ADDITION" "PLUS" "ADDED" "ADDING")
    (kf :idx 1 :label "Separate Quantities" :rule "Hands held apart open ready to combine" :tip [25 5 30] :knuckle [52 28 20] :wrist [85 60 0] :shape :flat-spread :palm :down :hold 110 :base-mode :mirror :nmf (nmf :brows "neutral" :mouth "add"))
    (kf :idx 2 :label "Bring Together In Sum" :rule "Both hands sweep together meeting at center closing into a single unified whole" :tip [0 10 26] :knuckle [26 32 16] :wrist [65 65 0] :shape :flat :palm :down :hold 190 :base-mode :mirror :nmf (nmf :brows "neutral" :mouth "plus" :tilt "nod"))
  )

  (sign :id "out" :word "OUT" :cat "grammar" :gloss "OUT"
    :label "Out / Outside / Exterior"
    :desc "Dominant flat hand pulls cleanly out and away from non-dominant container hand." :aliases ("OUTSIDE" "EXTERIOR" "AWAY")
    (kf :idx 1 :label "Inside Base" :rule "Dominant flat fingers placed inside non-dominant cupped C hand" :tip [-30 20 20] :knuckle [0 42 10] :wrist [50 75 -5] :shape :flat :palm :in :hold 110 :base-mode :vowel-board :nmf (nmf :brows "neutral" :mouth "out"))
    (kf :idx 2 :label "Pull Outward to Freedom" :rule "Dominant hand pulls straight up and out away into open space" :tip [10 -20 35] :knuckle [38 8 24] :wrist [72 42 8] :shape :flat :palm :out :hold 190 :nmf (nmf :brows "raised" :mouth "out" :tilt "nod"))
  )

  (sign :id "up" :word "UP" :cat "stem" :gloss "UP"
    :label "Up / Upward / Ascend"
    :desc "Dominant index finger points and moves straight upward." :aliases ("UPWARD" "ABOVE" "HIGHER" "ASCEND")
    (kf :idx 1 :label "Index Poise Mid" :rule "Dominant index points upward at mid chest level" :tip [15 -30 25] :knuckle [38 -2 16] :wrist [70 35 0] :shape :point :palm :in :hold 110 :nmf (nmf :brows "neutral" :mouth "up"))
    (kf :idx 2 :label "Index Shoots Upward" :rule "Dominant index points and moves straight up into high spatial locus" :tip [15 -70 25] :knuckle [40 -35 16] :wrist [72 5 0] :shape :point :palm :in :hold 180 :nmf (nmf :brows "raised" :mouth "up" :tilt "nod"))
  )

  (sign :id "base" :word "BASE" :cat "stem" :gloss "BASE"
    :label "Base / Foundation / Bottom"
    :desc "Dominant flat palm pats under non-dominant horizontal forearm supporting it." :aliases ("FOUNDATION" "BOTTOM" "SUBSTRATE")
    (kf :idx 1 :label "Hover Below Arm" :rule "Dominant flat hand hovers below non-dominant horizontal forearm" :tip [-35 40 20] :knuckle [-5 60 12] :wrist [45 92 0] :shape :flat :palm :up :hold 110 :base-mode :vowel-board :nmf (nmf :brows "neutral" :mouth "base"))
    (kf :idx 2 :label "Support Underneath" :rule "Dominant flat hand pats upward against bottom of non-dominant horizontal forearm" :tip [-35 25 20] :knuckle [-5 45 12] :wrist [45 78 0] :shape :flat :palm :up :hold 180 :base-mode :vowel-board :nmf (nmf :brows "neutral" :mouth "base" :tilt "nod"))
  )

  (sign :id "blue" :word "BLUE" :cat "conversation" :gloss "BLUE"
    :label "Blue"
    :desc "Dominant flat fingertips rub in a small circle across back of non-dominant wrist." :aliases ("NAVY" "AZURE") :makaton-stage 3
    (kf :idx 1 :label "Wrist Rub 1" :rule "Dominant flat fingers touch back of base wrist" :tip [-28 22 24] :knuckle [2 36 16] :wrist [44 58 6] :shape :flat-closed :palm :down :hold 100 :base-mode :vowel-board :nmf (nmf :brows "neutral" :mouth "blue"))
    (kf :idx 2 :label "Wrist Rub 2" :rule "Dominant flat fingers circle gently over base wrist" :tip [-16 18 28] :knuckle [14 32 20] :wrist [52 54 8] :shape :flat-closed :palm :down :hold 170 :base-mode :vowel-board :nmf (nmf :brows "neutral" :mouth "blue"))
  )

  (sign :id "yellow" :word "YELLOW" :cat "conversation" :gloss "YELLOW"
    :label "Yellow"
    :desc "Dominant index brushes outward across base thumb-web (two-handed BSL Y) with clear mouthing." :aliases ("LEMON") :makaton-stage 3
    (kf :idx 1 :label "Thumb-Web Start" :rule "Dominant index rests in non-dominant thumb-index web" :tip [-24 14 26] :knuckle [6 28 18] :wrist [46 52 8] :shape :point :palm :down :hold 100 :base-mode :vowel-board :nmf (nmf :brows "neutral" :mouth "yellow"))
    (kf :idx 2 :label "Brush Forward" :rule "Dominant index strokes smoothly along base thumb web" :tip [-10 18 34] :knuckle [20 32 24] :wrist [56 54 10] :shape :point :palm :down :hold 170 :base-mode :vowel-board :nmf (nmf :brows "neutral" :mouth "yellow"))
  )

  (sign :id "orange" :word "ORANGE" :cat "conversation" :gloss "ORANGE"
    :label "Orange (Colour / Fruit)"
    :desc "Curved hand squeezes gently twice beside cheek like squeezing a juicy orange." :aliases ("TANGERINE") :makaton-stage 3
    (kf :idx 1 :label "Curved Open" :rule "Curved hand opens beside right cheek" :tip [13.8 -51.9 28] :knuckle [31.8 -29.9 20] :wrist [55.9 5.3 8] :shape :c-shape :palm :in :hold 95 :base-mode :rest :nmf (nmf :brows "neutral" :mouth "orange") :anchor :cheek)
    (kf :idx 2 :label "Squeeze Closed" :rule "Hand squeezes firmly into closed fist" :tip [26 -42 26] :knuckle [44 -20 18] :wrist [66 14 8] :shape :fist :palm :in :hold 170 :base-mode :rest :nmf (nmf :brows "neutral" :mouth "orange"))
  )

  (sign :id "black" :word "BLACK" :cat "conversation" :gloss "BLACK"
    :label "Black"
    :desc "Curved index and middle fingers brush downward along right cheek." :aliases ("EBONY") :makaton-stage 3
    (kf :idx 1 :label "Upper Cheek" :rule "Bent fist touches upper right cheek" :tip [14 -53.8 22] :knuckle [34 -31.8 16] :wrist [57.5 2.5 6] :shape :fist :palm :in :hold 95 :base-mode :rest :nmf (nmf :brows "neutral" :mouth "black") :anchor :cheek)
    (kf :idx 2 :label "Stroke Down Cheek" :rule "Hand draws downward smoothly to lower jaw" :tip [15.4 -51.7 22] :knuckle [35.4 -31.7 16] :wrist [57.1 4.6 8] :shape :fist :palm :in :hold 170 :base-mode :rest :nmf (nmf :brows "neutral" :mouth "black") :anchor :cheek)
  )

  (sign :id "pink" :word "PINK" :cat "conversation" :gloss "PINK"
    :label "Pink"
    :desc "Dominant index strokes gently downward across right cheek." :aliases ("ROSE") :makaton-stage 3
    (kf :idx 1 :label "Cheek Touch" :rule "Index fingertip touches right cheekbone" :tip [14 -53.8 22] :knuckle [34 -31.8 16] :wrist [57.2 2.5 6] :shape :point :palm :in :hold 95 :base-mode :rest :nmf (nmf :brows "neutral" :mouth "pink") :anchor :cheek)
    (kf :idx 2 :label "Stroke Cheek" :rule "Index glides softly down cheek toward jaw" :tip [15.4 -51.7 22] :knuckle [35.4 -31.7 16] :wrist [58.5 4 8] :shape :point :palm :in :hold 170 :base-mode :rest :nmf (nmf :brows "neutral" :mouth "pink") :anchor :cheek)
  )

  (sign :id "purple" :word "PURPLE" :cat "conversation" :gloss "PURPLE"
    :label "Purple"
    :desc "Pinched index and thumb tap twice cleanly against upright non-dominant index tip (BSL P)." :aliases ("VIOLET") :makaton-stage 3
    (kf :idx 1 :label "Poise Near Index" :rule "Dominant pinch poised beside upright base index" :tip [4 -4 30] :knuckle [30 12 22] :wrist [58 40 10] :shape :pinch :palm :side :hold 95 :base-mode :override :base-override (base-override :shape :point :palm-ori :side :shift-x -16 :shift-y -6 :shift-z 4) :nmf (nmf :brows "neutral" :mouth "purple"))
    (kf :idx 2 :label "Tap Base Index" :rule "Dominant pinch taps cleanly onto upright base index" :tip [-12 -4 28] :knuckle [18 12 20] :wrist [50 40 8] :shape :pinch :palm :side :hold 170 :base-mode :override :base-override (base-override :shape :point :palm-ori :side :shift-x -16 :shift-y -6 :shift-z 4) :nmf (nmf :brows "neutral" :mouth "purple"))
  )

  (sign :id "brown" :word "BROWN" :cat "conversation" :gloss "BROWN"
    :label "Brown"
    :desc "Dominant flat hand sweeps smoothly upward twice along outer edge of non-dominant forearm." :aliases ("CHESTNUT") :makaton-stage 3
    (kf :idx 1 :label "Touch Lower Forearm" :rule "Dominant flat palm touches lower base forearm" :tip [-32 26 24] :knuckle [-2 40 16] :wrist [40 62 6] :shape :flat-closed :palm :in :hold 95 :base-mode :vowel-board :nmf (nmf :brows "neutral" :mouth "brown"))
    (kf :idx 2 :label "Sweep Up Forearm" :rule "Dominant flat palm glides upward toward base wrist" :tip [-16 10 28] :knuckle [14 24 20] :wrist [52 48 8] :shape :flat-closed :palm :in :hold 170 :base-mode :vowel-board :nmf (nmf :brows "neutral" :mouth "brown"))
  )

  (sign :id "dog" :word "DOG" :cat "conversation" :gloss "DOG"
    :label "Dog / Puppy"
    :desc "Both curved hands bounce gently downward at chest like puppy paws." :aliases ("DOGS" "PUPPY") :makaton-stage 2
    (kf :idx 1 :label "Paws Up" :rule "Both curved hands held upright at chest" :tip [22 4 32] :knuckle [44 20 22] :wrist [68 44 10] :shape :claw :palm :down :hold 90 :base-mode :mirror :nmf (nmf :brows "raised" :mouth "dog"))
    (kf :idx 2 :label "Paws Bounce Down" :rule "Both curved paws bounce cheerfully downward twice" :tip [22 24 36] :knuckle [44 36 24] :wrist [68 56 10] :shape :claw :palm :down :hold 170 :base-mode :mirror :nmf (nmf :brows "raised" :mouth "dog"))
  )

  (sign :id "cat" :word "CAT" :cat "conversation" :gloss "CAT"
    :label "Cat / Kitten"
    :desc "Both spread hands stroke outward from cheeks tracing soft cat whiskers." :aliases ("CATS" "KITTEN") :makaton-stage 2
    (kf :idx 1 :label "Cheek Whiskers In" :rule "Both spread fingertips touch cheeks near nose" :tip [1.4 -55.1 24] :knuckle [23.4 -33.1 18] :wrist [51.3 2.6 8] :shape :spread :palm :in :hold 90 :base-mode :mirror :nmf (nmf :brows "raised" :mouth "cat") :anchor :nose)
    (kf :idx 2 :label "Draw Whiskers Out" :rule "Both hands glide gracefully outward from cheeks" :tip [48 -42 32] :knuckle [64 -20 22] :wrist [80 14 10] :shape :spread :palm :in :hold 170 :base-mode :mirror :nmf (nmf :brows "raised" :mouth "cat"))
  )

  (sign :id "bird" :word "BIRD" :cat "conversation" :gloss "BIRD"
    :label "Bird"
    :desc "Index and thumb open and pinch shut in front of nose like a bird beak." :aliases ("BIRDS" "CHICK") :makaton-stage 2
    (kf :idx 1 :label "Beak Open" :rule "Index and thumb open cleanly before nose" :tip [1.4 -52.6 32] :knuckle [23.4 -30.6 24] :wrist [52.4 4.1 10] :shape :point-l :palm :out :hold 90 :base-mode :rest :nmf (nmf :brows "raised" :mouth "bird") :anchor :nose)
    (kf :idx 2 :label "Beak Snap Shut" :rule "Index and thumb pinch neatly closed twice" :tip [8 -48 36] :knuckle [30 -26 24] :wrist [58 8 10] :shape :pinch :palm :out :hold 170 :base-mode :rest :nmf (nmf :brows "raised" :mouth "bird"))
  )

  (sign :id "fish" :word "FISH" :cat "conversation" :gloss "FISH"
    :label "Fish"
    :desc "Vertical flat hand undulates smoothly forward like a swimming fish." :aliases ("FISHES") :makaton-stage 2
    (kf :idx 1 :label "Swim Left" :rule "Vertical flat blade poised forward-left" :tip [8 10 34] :knuckle [32 24 24] :wrist [58 46 10] :shape :flat-closed :palm :side :hold 90 :base-mode :rest :nmf (nmf :brows "neutral" :mouth "fish"))
    (kf :idx 2 :label "Swim Forward Right" :rule "Vertical flat blade glides forward swishing tail" :tip [28 8 52] :knuckle [48 22 36] :wrist [70 44 16] :shape :flat-closed :palm :side :hold 170 :base-mode :rest :nmf (nmf :brows "neutral" :mouth "fish"))
  )

  (sign :id "frog" :word "FROG" :cat "conversation" :gloss "FROG"
    :label "Frog"
    :desc "Curved fingers flick outward from beneath the chin like a frog's throat croaking." :aliases ("FROGS" "TOAD") :makaton-stage 3
    (kf :idx 1 :label "Under Chin Closed" :rule "Closed fist tucked lightly under chin" :tip [1.4 -40 24] :knuckle [23.4 -22 18] :wrist [52.1 12.1 8] :shape :fist :palm :down :hold 90 :base-mode :rest :nmf (nmf :brows "raised" :mouth "frog") :anchor :chin)
    (kf :idx 2 :label "Flick Open" :rule "Fingers flick briskly forward into V-shape beneath chin" :tip [2.9 -39 20] :knuckle [24.9 -21 8] :wrist [51 12 0.3] :shape :v :palm :down :hold 170 :base-mode :rest :nmf (nmf :brows "raised" :mouth "frog") :anchor :chin)
  )

  (sign :id "duck" :word "DUCK" :cat "conversation" :gloss "DUCK"
    :label "Duck"
    :desc "Flat fingers and thumb open and close wide before mouth like a flat duck bill." :aliases ("DUCKS" "DUCKLING") :makaton-stage 2
    (kf :idx 1 :label "Bill Wide" :rule "Flat open hand poised horizontally before mouth" :tip [1.3 -44.5 34] :knuckle [23.3 -22.5 24] :wrist [52.3 12.2 10] :shape :c-shape :palm :down :hold 90 :base-mode :rest :nmf (nmf :brows "raised" :mouth "duck") :anchor :lips)
    (kf :idx 2 :label "Bill Quack Close" :rule "Fingers close cleanly onto thumb forming flat bill" :tip [8 -40 38] :knuckle [30 -18 24] :wrist [58 16 10] :shape :flat-closed :palm :down :hold 170 :base-mode :rest :nmf (nmf :brows "raised" :mouth "duck"))
  )

  (sign :id "horse" :word "HORSE" :cat "conversation" :gloss "HORSE"
    :label "Horse / Pony"
    :desc "Both fists hold reins firmly in front of chest and bob smoothly forward." :aliases ("HORSES" "PONY") :makaton-stage 3
    (kf :idx 1 :label "Hold Reins Back" :rule "Both fists hold imaginary reins near chest" :tip [22 10 26] :knuckle [44 24 18] :wrist [68 46 8] :shape :fist :palm :side :hold 90 :base-mode :mirror :nmf (nmf :brows "neutral" :mouth "horse"))
    (kf :idx 2 :label "Trot Forward" :rule "Both fists rise and bob forward rhythmically" :tip [24 -2 40] :knuckle [46 14 28] :wrist [68 38 12] :shape :fist :palm :side :hold 170 :base-mode :mirror :nmf (nmf :brows "neutral" :mouth "horse"))
  )

  (sign :id "cow" :word "COW" :cat "conversation" :gloss "COW"
    :label "Cow"
    :desc "Both hands curve upward from temples showing a cow's horns." :aliases ("COWS" "CALF") :makaton-stage 3
    (kf :idx 1 :label "Temples Base" :rule "Both hands touch temples above ears" :tip [28 -78 22] :knuckle [46 -54 16] :wrist [68 -20 6] :shape :point :palm :out :hold 95 :base-mode :mirror :nmf (nmf :brows "neutral" :mouth "cow"))
    (kf :idx 2 :label "Horns Curve Up" :rule "Both hands arc smoothly upward and outward forming curved horns" :tip [48 -96 28] :knuckle [62 -68 20] :wrist [78 -32 8] :shape :c-shape :palm :out :hold 175 :base-mode :mirror :nmf (nmf :brows "neutral" :mouth "cow"))
  )

  (sign :id "sheep" :word "SHEEP" :cat "conversation" :gloss "SHEEP"
    :label "Sheep / Lamb"
    :desc "Dominant curved hand makes gentle shearing snips across back of non-dominant arm." :aliases ("LAMB" "WOOL") :makaton-stage 3
    (kf :idx 1 :label "Shears Open" :rule "Dominant V-fingers open above base forearm" :tip [-12 6 30] :knuckle [18 20 22] :wrist [52 44 10] :shape :v :palm :down :hold 90 :base-mode :vowel-board :nmf (nmf :brows "neutral" :mouth "sheep"))
    (kf :idx 2 :label "Shears Snip" :rule "Dominant fingers close briskly along base forearm" :tip [-24 18 28] :knuckle [6 30 20] :wrist [44 52 8] :shape :flat-closed :palm :down :hold 170 :base-mode :vowel-board :nmf (nmf :brows "neutral" :mouth "sheep"))
  )

  (sign :id "pig" :word "PIG" :cat "conversation" :gloss "PIG"
    :label "Pig"
    :desc "Closed fist presses lightly near nose and circles gently like a pig's snout." :aliases ("PIGS" "PIGLET") :makaton-stage 3
    (kf :idx 1 :label "Snout Touch" :rule "Closed fist approaches tip of nose" :tip [4 -50 28] :knuckle [26 -28 20] :wrist [56 6 8] :shape :fist :palm :in :hold 90 :base-mode :rest :nmf (nmf :brows "neutral" :mouth "pig") :anchor :nose)
    (kf :idx 2 :label "Snout Circle" :rule "Fist makes a small playful circle before nose" :tip [2.9 -50.4 32] :knuckle [24.9 -28.4 22] :wrist [51 5 10] :shape :fist :palm :in :hold 170 :base-mode :rest :nmf (nmf :brows "neutral" :mouth "pig") :anchor :nose)
  )

  (sign :id "head" :word "HEAD" :cat "conversation" :gloss "HEAD"
    :label "Head"
    :desc "Flat fingertips touch cleanly at right temple then side of head." :aliases ("HEADS") :makaton-stage 3
    (kf :idx 1 :label "Touch Temple" :rule "Flat fingertips touch upper right side of head" :tip [17.4 -70.8 22] :knuckle [37.4 -44.8 16] :wrist [60.4 -10.8 6] :shape :flat-closed :palm :in :hold 95 :base-mode :rest :nmf (nmf :brows "neutral" :mouth "head") :anchor :temple)
    (kf :idx 2 :label "Tap Side of Head" :rule "Flat fingertips tap cleanly beside lower temple" :tip [18.8 -68.6 22] :knuckle [36.8 -44.6 16] :wrist [57.5 -11.5 8] :shape :flat-closed :palm :in :hold 170 :base-mode :rest :nmf (nmf :brows "neutral" :mouth "head" :tilt "nod") :anchor :temple)
  )

  (sign :id "eye" :word "EYE" :cat "conversation" :gloss "EYE"
    :label "Eye / Eyes"
    :desc "Index fingertip points clearly beside the right eye." :aliases ("EYES") :makaton-stage 3
    (kf :idx 1 :label "Approach Eye" :rule "Index finger lifts toward right eye" :tip [24 -62 30] :knuckle [42 -38 22] :wrist [64 -4 10] :shape :point :palm :in :hold 90 :base-mode :rest :nmf (nmf :brows "neutral" :mouth "eye"))
    (kf :idx 2 :label "Point Beside Eye" :rule "Index fingertip holds cleanly beside right eye" :tip [17.4 -70.8 22] :knuckle [37.4 -46.8 16] :wrist [61.2 -11.5 6] :shape :point :palm :in :hold 170 :base-mode :rest :nmf (nmf :brows "neutral" :mouth "eye") :anchor :temple)
  )

  (sign :id "ear" :word "EAR" :cat "conversation" :gloss "EAR"
    :label "Ear / Ears"
    :desc "Index and thumb gently pinch beside the right earlobe." :aliases ("EARS") :makaton-stage 3
    (kf :idx 1 :label "Approach Ear" :rule "Pinch hand lifts beside right ear" :tip [21.9 -61.8 24] :knuckle [35.9 -37.8 18] :wrist [54.9 -3.2 8] :shape :pinch :palm :side :hold 90 :base-mode :rest :nmf (nmf :brows "neutral" :mouth "ear") :anchor :ear)
    (kf :idx 2 :label "Pinch Earlobe" :rule "Pinch fingertips tap gently beside right ear" :tip [23.8 -62.4 16] :knuckle [39.8 -38.4 12] :wrist [58.1 -4.7 6] :shape :pinch :palm :side :hold 170 :base-mode :rest :nmf (nmf :brows "neutral" :mouth "ear") :anchor :ear)
  )

  (sign :id "nose" :word "NOSE" :cat "conversation" :gloss "NOSE"
    :label "Nose"
    :desc "Index fingertip taps neatly on the tip of the nose." :aliases ("NOSES") :makaton-stage 3
    (kf :idx 1 :label "Approach Nose" :rule "Index finger lifts toward nose" :tip [1.4 -52.6 32] :knuckle [23.4 -30.6 24] :wrist [50.7 3.8 10] :shape :point :palm :in :hold 90 :base-mode :rest :nmf (nmf :brows "neutral" :mouth "nose") :anchor :nose)
    (kf :idx 2 :label "Tap Nose Tip" :rule "Index fingertip taps tip of nose gently" :tip [2 -50 22] :knuckle [26 -28 18] :wrist [56 6 8] :shape :point :palm :in :hold 170 :base-mode :rest :nmf (nmf :brows "neutral" :mouth "nose") :anchor :nose)
  )

  (sign :id "mouth" :word "MOUTH" :cat "conversation" :gloss "MOUTH"
    :label "Mouth"
    :desc "Index finger traces a neat small circle around the lips." :aliases ("MOUTHS" "LIPS") :makaton-stage 3
    (kf :idx 1 :label "Mouth Left" :rule "Index touches left corner of lips" :tip [1.4 -47.4 24] :knuckle [29.4 -25.4 18] :wrist [60.3 9.4 8] :shape :point :palm :in :hold 90 :base-mode :rest :nmf (nmf :brows "neutral" :mouth "open") :anchor :lips)
    (kf :idx 2 :label "Mouth Right" :rule "Index traces smoothly across to right corner of lips" :tip [2.9 -45.9 22] :knuckle [24.9 -23.9 16] :wrist [51 9.4 8] :shape :point :palm :in :hold 170 :base-mode :rest :nmf (nmf :brows "neutral" :mouth "open") :anchor :lips)
  )

  (sign :id "heart" :word "HEART" :cat "conversation" :gloss "HEART"
    :label "Heart"
    :desc "Flat hand pats warmly twice over the left side of the chest like a heartbeat." :aliases ("HEARTS" "HEARTBEAT") :makaton-stage 5
    (kf :idx 1 :label "Poise Over Heart" :rule "Flat palm hovers just in front of left chest" :tip [-10 4 28] :knuckle [16 20 20] :wrist [50 44 8] :shape :flat-closed :palm :in :hold 90 :base-mode :rest :nmf (nmf :brows "neutral" :mouth "heart"))
    (kf :idx 2 :label "Beat Over Chest" :rule "Flat palm presses gently against left chest" :tip [-14 6 18] :knuckle [12 22 14] :wrist [48 46 6] :shape :flat-closed :palm :in :hold 170 :base-mode :rest :nmf (nmf :brows "raised" :mouth "heart" :tilt "nod"))
  )

  (sign :id "foot" :word "FOOT" :cat "conversation" :gloss "FOOT"
    :label "Foot / Feet"
    :desc "Dominant index points cleanly downward indicating the foot." :aliases ("FEET") :makaton-stage 3
    (kf :idx 1 :label "Point Down Start" :rule "Index finger points down at waist height" :tip [18 28 32] :knuckle [38 38 22] :wrist [62 56 10] :shape :point :palm :down :hold 90 :base-mode :rest :nmf (nmf :brows "neutral" :mouth "foot"))
    (kf :idx 2 :label "Tap Downward" :rule "Index finger dips cleanly downward" :tip [18 50 32] :knuckle [38 54 22] :wrist [62 66 10] :shape :point :palm :down :hold 170 :base-mode :rest :nmf (nmf :brows "neutral" :mouth "foot"))
  )

  (sign :id "angry" :word "ANGRY" :cat "conversation" :gloss "ANGRY"
    :label "Angry / Cross"
    :desc "Clawed hand rises tensely upward from lower chest with furrowed brows." :aliases ("MAD" "FURIOUS") :makaton-stage 5
    (kf :idx 1 :label "Claw Low" :rule "Clawed hand tenses at lower chest" :tip [10 26 24] :knuckle [34 38 16] :wrist [60 58 6] :shape :claw :palm :in :hold 90 :base-mode :rest :nmf (nmf :brows "furrowed" :mouth "tight-lips"))
    (kf :idx 2 :label "Rise Sharply" :rule "Clawed hand rises abruptly upward in front of chest" :tip [10 -10 34] :knuckle [34 10 24] :wrist [60 38 10] :shape :claw :palm :in :hold 180 :base-mode :rest :nmf (nmf :brows "furrowed" :mouth "tight-lips"))
  )

  (sign :id "scared" :word "SCARED" :cat "conversation" :gloss "SCARED"
    :label "Scared / Frightened"
    :desc "Both spread hands pull back protectively in front of chest with wide-eyed raised brows." :aliases ("AFRAID" "FRIGHTENED" "FEAR") :makaton-stage 5
    (kf :idx 1 :label "Hands Forward" :rule "Both spread hands poised ahead of chest" :tip [28 6 42] :knuckle [48 22 28] :wrist [70 46 12] :shape :spread :palm :out :hold 85 :base-mode :mirror :nmf (nmf :brows "raised" :mouth "open"))
    (kf :idx 2 :label "Pull Back Tense" :rule "Both clawed hands draw quickly back toward chest" :tip [12 8 22] :knuckle [34 22 16] :wrist [60 46 6] :shape :claw :palm :in :hold 180 :base-mode :mirror :nmf (nmf :brows "raised" :mouth "open"))
  )

  (sign :id "tired" :word "TIRED" :cat "conversation" :gloss "TIRED"
    :label "Tired / Sleepy"
    :desc "Both open hands slide heavily downward across upper chest as eyes soften." :aliases ("EXHAUSTED" "SLEEPY" "WEARY") :makaton-stage 5
    (kf :idx 1 :label "Hands High Chest" :rule "Both curved hands touch upper chest" :tip [16 -4 18] :knuckle [38 14 14] :wrist [62 38 6] :shape :claw :palm :in :hold 110 :base-mode :mirror :nmf (nmf :brows "furrowed" :mouth "puffed-cheeks"))
    (kf :idx 2 :label "Droop Down" :rule "Both hands sag slowly downward showing fatigue" :tip [16 28 22] :knuckle [38 40 16] :wrist [62 60 6] :shape :claw :palm :down :hold 190 :base-mode :mirror :nmf (nmf :brows "furrowed" :mouth "puffed-cheeks"))
  )

  (sign :id "excited" :word "EXCITED" :cat "conversation" :gloss "EXCITED"
    :label "Excited"
    :desc "Both open hands flutter briskly upward and downward at chest with bright smile." :aliases ("THRILLED" "EAGER") :makaton-stage 5
    (kf :idx 1 :label "Flutter Up" :rule "Both open hands lift excitedly at chest" :tip [18 -6 32] :knuckle [40 12 22] :wrist [66 38 10] :shape :spread :palm :in :hold 85 :base-mode :mirror :nmf (nmf :brows "raised" :mouth "smile"))
    (kf :idx 2 :label "Flutter Cheerful" :rule "Both open hands bounce brightly forward" :tip [22 14 38] :knuckle [44 26 26] :wrist [68 48 12] :shape :spread :palm :up :hold 170 :base-mode :mirror :nmf (nmf :brows "raised" :mouth "smile"))
  )

  (sign :id "hungry" :word "HUNGRY" :cat "conversation" :gloss "HUNGRY"
    :label "Hungry"
    :desc "Flat hand rubs gently in a circle over the tummy." :aliases ("STARVING") :makaton-stage 1
    (kf :idx 1 :label "Tummy Circle Top" :rule "Flat palm presses lightly over stomach" :tip [4 28 20] :knuckle [28 40 14] :wrist [56 60 6] :shape :flat-closed :palm :in :hold 95 :base-mode :rest :nmf (nmf :brows "furrowed" :mouth "hungry"))
    (kf :idx 2 :label "Tummy Circle Low" :rule "Flat palm circles gently around tummy" :tip [-8 42 22] :knuckle [18 52 14] :wrist [50 68 6] :shape :flat-closed :palm :in :hold 170 :base-mode :rest :nmf (nmf :brows "furrowed" :mouth "hungry"))
  )

  (sign :id "hurt" :word "HURT" :cat "conversation" :gloss "HURT"
    :label "Hurt / Pain"
    :desc "Both index fingers point at each other and twist sharply inward showing pain." :aliases ("PAIN" "ACHE" "SORE") :makaton-stage 1
    (kf :idx 1 :label "Indexes Poised" :rule "Both index fingers face each other cleanly" :tip [14 8 34] :knuckle [36 22 24] :wrist [62 46 10] :shape :point :palm :in :hold 90 :base-mode :mirror :nmf (nmf :brows "furrowed" :mouth "tight-lips"))
    (kf :idx 2 :label "Twist Together" :rule "Both index fingers twist sharply inward toward midline" :tip [4 12 32] :knuckle [28 26 22] :wrist [56 48 10] :shape :point :palm :down :hold 175 :base-mode :mirror :nmf (nmf :brows "furrowed" :mouth "tight-lips"))
  )

  (sign :id "sick" :word "SICK" :cat "conversation" :gloss "ILL"
    :label "Sick / Ill"
    :desc "Flat palm touches forehead gently while other hand rests at stomach showing unwellness." :aliases ("ILL" "UNWELL") :makaton-stage 1
    (kf :idx 1 :label "Approach Brow" :rule "Flat palm lifts slowly toward forehead" :tip [6.5 -74.4 28] :knuckle [28.5 -48.4 20] :wrist [53.9 -14.6 8] :shape :flat-closed :palm :in :hold 95 :base-mode :override :base-override (base-override :shape :flat-closed :palm-ori :in :shift-x -10 :shift-y 32 :shift-z 0) :nmf (nmf :brows "furrowed" :mouth "tight-lips") :anchor :forehead)
    (kf :idx 2 :label "Rest on Forehead" :rule "Flat palm rests gently across forehead" :tip [4 -80 20] :knuckle [28 -54 14] :wrist [56 -18 6] :shape :flat-closed :palm :in :hold 180 :base-mode :override :base-override (base-override :shape :flat-closed :palm-ori :in :shift-x -10 :shift-y 32 :shift-z 0) :nmf (nmf :brows "furrowed" :mouth "tight-lips" :tilt "tilt-left") :anchor :forehead)
  )

  (sign :id "quiet" :word "QUIET" :cat "conversation" :gloss "QUIET"
    :label "Quiet / Shh"
    :desc "Index finger holds softly against lips then both flat palms lower calmly." :aliases ("SILENT" "SHH" "HUSH") :makaton-stage 4
    (kf :idx 1 :label "Index at Lips" :rule "Upright index touches gently before lips" :tip [2 -42 22] :knuckle [24 -18 18] :wrist [54 16 8] :shape :point :palm :side :hold 100 :base-mode :rest :nmf (nmf :brows "neutral" :mouth "pursed") :anchor :lips)
    (kf :idx 2 :label "Palms Lower Calmly" :rule "Both flat palms press smoothly downward" :tip [26 22 32] :knuckle [46 34 22] :wrist [68 54 10] :shape :flat-closed :palm :down :hold 170 :base-mode :mirror :nmf (nmf :brows "neutral" :mouth "pursed"))
  )

  (sign :id "loud" :word "LOUD" :cat "conversation" :gloss "LOUD"
    :label "Loud / Noisy"
    :desc "Index touches ear then both spread hands burst wide outward." :aliases ("NOISY" "VOLUME") :makaton-stage 4
    (kf :idx 1 :label "Point Ear" :rule "Index taps near right ear" :tip [22.2 -63.2 20] :knuckle [38.2 -39.2 14] :wrist [58 -4.1 6] :shape :point :palm :in :hold 90 :base-mode :rest :nmf (nmf :brows "raised" :mouth "open") :anchor :ear)
    (kf :idx 2 :label "Burst Out Wide" :rule "Both spread hands push outward boldly from sides" :tip [48 2 44] :knuckle [64 18 30] :wrist [80 42 12] :shape :spread :palm :out :hold 175 :base-mode :mirror :nmf (nmf :brows "raised" :mouth "open"))
  )

  (sign :id "dirty" :word "DIRTY" :cat "conversation" :gloss "DIRTY"
    :label "Dirty / Messy"
    :desc "Back of curved hand wiggles fingers under chin with grimace." :aliases ("MUDDY" "MESSY") :makaton-stage 4
    (kf :idx 1 :label "Under Chin" :rule "Back of hand tucked cleanly under chin" :tip [1.4 -39.5 26] :knuckle [23.4 -21.5 20] :wrist [52.1 12.5 8] :shape :spread :palm :down :hold 90 :base-mode :rest :nmf (nmf :brows "furrowed" :mouth "tight-lips") :anchor :chin)
    (kf :idx 2 :label "Wiggle Fingers" :rule "Fingers curl and wiggle beneath chin" :tip [2.9 -36.3 30] :knuckle [24.9 -18.3 20] :wrist [52.4 14.3 8] :shape :claw :palm :down :hold 170 :base-mode :rest :nmf (nmf :brows "furrowed" :mouth "tight-lips") :anchor :chin)
  )

  (sign :id "apple" :word "APPLE" :cat "conversation" :gloss "APPLE"
    :label "Apple"
    :desc "Curved hand holds an apple before the mouth and takes a crisp bite motion." :aliases ("APPLES") :makaton-stage 3
    (kf :idx 1 :label "Hold Apple" :rule "Curved hand lifts toward mouth" :tip [1.4 -45.1 32] :knuckle [21.4 -25.1 24] :wrist [49.3 10.3 10] :shape :c-shape :palm :in :hold 90 :base-mode :rest :nmf (nmf :brows "neutral" :mouth "apple") :anchor :lips)
    (kf :idx 2 :label "Twist at Mouth" :rule "Curved hand rotates gently near mouth" :tip [2.9 -45.9 22] :knuckle [24.9 -23.9 16] :wrist [53.8 9.7 8] :shape :claw :palm :side :hold 170 :base-mode :rest :nmf (nmf :brows "neutral" :mouth "apple") :anchor :lips)
  )

  (sign :id "milk" :word "MILK" :cat "conversation" :gloss "MILK"
    :label "Milk"
    :desc "Both closed fists pump gently downward in an alternating milking motion." :aliases ("DAIRY") :makaton-stage 1
    (kf :idx 1 :label "Milk Pull 1" :rule "Dominant fist pulls down while base fist rises" :tip [22 18 32] :knuckle [44 30 22] :wrist [68 52 10] :shape :fist :palm :side :hold 95 :base-mode :override :base-override (base-override :shape :fist :palm-ori :side :shift-x -22 :shift-y 2 :shift-z 4) :nmf (nmf :brows "neutral" :mouth "milk"))
    (kf :idx 2 :label "Milk Pull 2" :rule "Hands alternate gently downward" :tip [22 2 32] :knuckle [44 18 22] :wrist [68 42 10] :shape :fist :palm :side :hold 165 :base-mode :override :base-override (base-override :shape :fist :palm-ori :side :shift-x -22 :shift-y 18 :shift-z 4) :nmf (nmf :brows "neutral" :mouth "milk"))
  )

  (sign :id "cake" :word "CAKE" :cat "conversation" :gloss "CAKE"
    :label "Cake"
    :desc "Dominant curved hand outlines a tall round cake rising off the open base palm." :aliases ("CAKES") :makaton-stage 3
    (kf :idx 1 :label "Cake Base" :rule "Dominant curved hand rests on open base palm" :tip [-14 18 28] :knuckle [14 30 20] :wrist [50 52 8] :shape :claw :palm :down :hold 90 :base-mode :vowel-board :nmf (nmf :brows "raised" :mouth "cake"))
    (kf :idx 2 :label "Cake Rise" :rule "Dominant curved hand lifts neatly outlining cake height" :tip [-12 -6 30] :knuckle [16 10 22] :wrist [52 38 10] :shape :claw :palm :down :hold 170 :base-mode :vowel-board :nmf (nmf :brows "raised" :mouth "cake"))
  )

  (sign :id "biscuit" :word "BISCUIT" :cat "conversation" :gloss "BISCUIT"
    :label "Biscuit / Cookie"
    :desc "Dominant pinched fingertips tap twice cleanly against the non-dominant elbow." :aliases ("COOKIE" "BISCUITS") :makaton-stage 1
    (kf :idx 1 :label "Poise Near Elbow" :rule "Dominant pinch poised near base forearm" :tip [-28 24 26] :knuckle [2 36 18] :wrist [42 58 8] :shape :pinch :palm :in :hold 90 :base-mode :vowel-board :nmf (nmf :brows "neutral" :mouth "biscuit"))
    (kf :idx 2 :label "Tap Twice" :rule "Dominant pinch taps cleanly against base arm" :tip [-36 32 22] :knuckle [-6 44 14] :wrist [36 64 6] :shape :pinch :palm :in :hold 170 :base-mode :vowel-board :nmf (nmf :brows "neutral" :mouth "biscuit"))
  )

  (sign :id "chair" :word "CHAIR" :cat "conversation" :gloss "CHAIR"
    :label "Chair"
    :desc "Both flat hands held parallel press cleanly downward twice indicating a seat." :aliases ("CHAIRS") :makaton-stage 2
    (kf :idx 1 :label "Seat Level High" :rule "Both flat hands held level palm-down" :tip [22 10 34] :knuckle [44 24 24] :wrist [68 46 10] :shape :flat-closed :palm :down :hold 85 :base-mode :mirror :nmf (nmf :brows "neutral" :mouth "chair"))
    (kf :idx 2 :label "Pat Seat Down" :rule "Both flat hands press downward twice" :tip [22 26 34] :knuckle [44 38 24] :wrist [68 58 10] :shape :flat-closed :palm :down :hold 170 :base-mode :mirror :nmf (nmf :brows "neutral" :mouth "chair"))
  )

  (sign :id "coat" :word "COAT" :cat "conversation" :gloss "COAT"
    :label "Coat / Jacket"
    :desc "Both thumbs trace smoothly down from shoulders along coat lapels." :aliases ("COATS" "JACKET") :makaton-stage 2
    (kf :idx 1 :label "Shoulders Top" :rule "Both thumb-up fists touch near shoulders" :tip [24 -10 22] :knuckle [44 10 16] :wrist [66 36 6] :shape :thumb-up :palm :in :hold 90 :base-mode :mirror :nmf (nmf :brows "neutral" :mouth "coat"))
    (kf :idx 2 :label "Trace Lapels Down" :rule "Both hands glide neatly down front of chest" :tip [20 26 24] :knuckle [42 38 16] :wrist [66 58 6] :shape :thumb-up :palm :in :hold 170 :base-mode :mirror :nmf (nmf :brows "neutral" :mouth "coat"))
  )

  (sign :id "shoe" :word "SHOE" :cat "conversation" :gloss "SHOE"
    :label "Shoe / Shoes"
    :desc "Both fists held side-by-side tap cleanly together twice like heels clicking." :aliases ("SHOES" "BOOTS") :makaton-stage 2
    (kf :idx 1 :label "Fists Apart" :rule "Both fists held palm-down slightly apart" :tip [24 16 34] :knuckle [44 28 24] :wrist [68 50 10] :shape :fist :palm :down :hold 85 :base-mode :mirror :nmf (nmf :brows "neutral" :mouth "shoe"))
    (kf :idx 2 :label "Tap Together" :rule "Both fists tap neatly together at midline" :tip [4 16 34] :knuckle [28 28 24] :wrist [56 50 10] :shape :fist :palm :down :hold 170 :base-mode :mirror :nmf (nmf :brows "neutral" :mouth "shoe"))
  )

  (sign :id "hat" :word "HAT" :cat "conversation" :gloss "HAT"
    :label "Hat / Cap"
    :desc "Open flat palm pats gently twice atop the crown of the head." :aliases ("HATS" "CAP") :makaton-stage 2
    (kf :idx 1 :label "Above Crown" :rule "Flat palm hovers just above head" :tip [8 -100 24] :knuckle [32 -74 18] :wrist [58 -40 8] :shape :flat-closed :palm :down :hold 90 :base-mode :rest :nmf (nmf :brows "neutral" :mouth "hat"))
    (kf :idx 2 :label "Pat Crown" :rule "Flat palm taps gently onto top of head" :tip [6.6 -76.7 22] :knuckle [30.6 -52.7 16] :wrist [56.5 -18 6] :shape :flat-closed :palm :down :hold 170 :base-mode :rest :nmf (nmf :brows "neutral" :mouth "hat") :anchor :forehead)
  )

  (sign :id "car" :word "CAR" :cat "conversation" :gloss "CAR"
    :label "Car"
    :desc "Both fists hold and steer a steering wheel cleanly side to side." :aliases ("CARS" "DRIVE" "VEHICLE") :makaton-stage 2
    (kf :idx 1 :label "Steer Left" :rule "Both fists turn steering wheel left" :tip [22 18 34] :knuckle [44 30 24] :wrist [68 52 10] :shape :fist :palm :in :hold 95 :base-mode :override :base-override (base-override :shape :fist :palm-ori :in :shift-x -22 :shift-y 2 :shift-z 6) :nmf (nmf :brows "neutral" :mouth "car"))
    (kf :idx 2 :label "Steer Right" :rule "Both fists turn steering wheel smoothly right" :tip [22 2 34] :knuckle [44 18 24] :wrist [68 42 10] :shape :fist :palm :in :hold 165 :base-mode :override :base-override (base-override :shape :fist :palm-ori :in :shift-x -22 :shift-y 18 :shift-z 6) :nmf (nmf :brows "neutral" :mouth "car"))
  )

  (sign :id "bus" :word "BUS" :cat "conversation" :gloss "BUS"
    :label "Bus"
    :desc "Both fists grip a wide bus steering wheel and rotate widely side to side." :aliases ("BUSES" "COACH") :makaton-stage 3
    (kf :idx 1 :label "Wide Wheel Left" :rule "Both fists grip wide horizontal wheel tilted left" :tip [34 20 38] :knuckle [54 32 26] :wrist [74 52 12] :shape :fist :palm :down :hold 95 :base-mode :override :base-override (base-override :shape :fist :palm-ori :down :shift-x -34 :shift-y 4 :shift-z 8) :nmf (nmf :brows "neutral" :mouth "bus"))
    (kf :idx 2 :label "Wide Wheel Right" :rule "Both fists sweep wide steering wheel right" :tip [34 4 38] :knuckle [54 18 26] :wrist [74 42 12] :shape :fist :palm :down :hold 165 :base-mode :override :base-override (base-override :shape :fist :palm-ori :down :shift-x -34 :shift-y 20 :shift-z 8) :nmf (nmf :brows "neutral" :mouth "bus"))
  )

  (sign :id "tree" :word "TREE" :cat "stem" :gloss "TREE"
    :label "Tree"
    :desc "Dominant forearm rises like a tree trunk from base hand as spread fingers branch out." :aliases ("TREES" "FOREST" "WOODS") :makaton-stage 6
    (kf :idx 1 :label "Trunk Upright" :rule "Spread hand rises vertically above base hand" :tip [12 -42 32] :knuckle [30 -14 24] :wrist [48 20 12] :shape :spread :palm :out :hold 95 :base-mode :vowel-board :nmf (nmf :brows "neutral" :mouth "tree"))
    (kf :idx 2 :label "Branches Sway" :rule "Spread fingers rotate gently like leafy branches" :tip [22 -42 34] :knuckle [34 -14 24] :wrist [48 20 12] :shape :spread :palm :in :hold 170 :base-mode :vowel-board :nmf (nmf :brows "neutral" :mouth "tree"))
  )

  (sign :id "flower" :word "FLOWER" :cat "stem" :gloss "FLOWER"
    :label "Flower"
    :desc "Pinched fingertips touch gently near nose then open like smelling a blooming flower." :aliases ("FLOWERS" "BLOSSOM") :makaton-stage 6
    (kf :idx 1 :label "Smell Bud" :rule "Pinched hand held gently beneath nose" :tip [1.4 -54.5 26] :knuckle [23.4 -32.5 20] :wrist [52.1 2.8 8] :shape :pinch :palm :up :hold 95 :base-mode :rest :nmf (nmf :brows "raised" :mouth "smile") :anchor :nose)
    (kf :idx 2 :label "Petal Bloom" :rule "Hand moves lightly outward opening softly into petals" :tip [18 -40 36] :knuckle [38 -18 26] :wrist [62 16 10] :shape :spread :palm :up :hold 170 :base-mode :rest :nmf (nmf :brows "raised" :mouth "smile"))
  )

  (sign :id "toy" :word "TOY" :cat "conversation" :gloss "TOY"
    :label "Toy / Toys"
    :desc "Both pinched hands bounce playfully outward in neutral signing space." :aliases ("TOYS" "DOLL") :makaton-stage 3
    (kf :idx 1 :label "Pinch Bounce 1" :rule "Both pinched hands poised cheerfully at chest" :tip [20 8 32] :knuckle [42 22 22] :wrist [66 44 10] :shape :pinch :palm :out :hold 90 :base-mode :mirror :nmf (nmf :brows "raised" :mouth "smile"))
    (kf :idx 2 :label "Pinch Bounce 2" :rule "Both pinched hands bounce lightly forward" :tip [32 2 42] :knuckle [52 18 28] :wrist [72 42 12] :shape :pinch :palm :out :hold 170 :base-mode :mirror :nmf (nmf :brows "raised" :mouth "smile"))
  )

  (sign :id "come" :word "COME" :cat "conversation" :gloss "COME"
    :label "Come"
    :desc "Index finger beckons clearly inward toward the signer." :aliases ("COMES" "COMING" "CAME" "ARRIVE") :makaton-stage 4
    (kf :idx 1 :label "Extend Out" :rule "Index finger extends forward palm-in" :tip [22 4 50] :knuckle [42 18 34] :wrist [66 42 14] :shape :point :palm :in :hold 85 :base-mode :rest :nmf (nmf :brows "neutral" :mouth "come"))
    (kf :idx 2 :label "Beckon In" :rule "Index arcs smoothly inward toward chest" :tip [12 6 22] :knuckle [34 20 16] :wrist [60 44 8] :shape :point :palm :in :hold 170 :base-mode :rest :nmf (nmf :brows "neutral" :mouth "come" :tilt "nod"))
  )

  (sign :id "run" :word "RUN" :cat "conversation" :gloss "RUN"
    :label "Run"
    :desc "Both closed fists pump briskly at sides like a runner's arms." :aliases ("RUNNING" "RAN" "JOG") :makaton-stage 4
    (kf :idx 1 :label "Pump Right Forward" :rule "Dominant fist drives forward as base fist pulls back" :tip [28 4 42] :knuckle [48 20 28] :wrist [70 44 12] :shape :fist :palm :side :hold 85 :base-mode :override :base-override (base-override :shape :fist :palm-ori :side :shift-x -28 :shift-y 18 :shift-z -8) :nmf (nmf :brows "raised" :mouth "run"))
    (kf :idx 2 :label "Pump Left Forward" :rule "Arms alternate driving swiftly forward" :tip [28 18 22] :knuckle [48 32 14] :wrist [70 52 6] :shape :fist :palm :side :hold 160 :base-mode :override :base-override (base-override :shape :fist :palm-ori :side :shift-x -28 :shift-y 4 :shift-z 16) :nmf (nmf :brows "raised" :mouth "run"))
  )

  (sign :id "jump" :word "JUMP" :cat "conversation" :gloss "JUMP"
    :label "Jump / Hop"
    :desc "Dominant inverted V-legs spring cleanly upward off the open non-dominant palm and land again." :aliases ("JUMPING" "JUMPED" "HOP") :makaton-stage 4
    (kf :idx 1 :label "Stand on Palm" :rule "V-fingertips stand on open base palm" :tip [-14 18 28] :knuckle [14 30 20] :wrist [50 52 8] :shape :v :palm :down :hold 80 :base-mode :vowel-board :nmf (nmf :brows "neutral" :mouth "jump"))
    (kf :idx 2 :label "Leap High" :rule "V-fingers spring crisply upward into air" :tip [-10 -22 34] :knuckle [18 -4 24] :wrist [52 28 10] :shape :v :palm :down :hold 95 :base-mode :vowel-board :nmf (nmf :brows "raised" :mouth "jump"))
    (kf :idx 3 :label "Land Safely" :rule "V-fingertips land neatly back on base palm" :tip [-14 18 28] :knuckle [14 30 20] :wrist [50 52 8] :shape :v :palm :down :hold 135 :base-mode :vowel-board :nmf (nmf :brows "neutral" :mouth "jump" :tilt "nod"))
  )

  (sign :id "open" :word "OPEN" :cat "conversation" :gloss "OPEN"
    :label "Open"
    :desc "Both flat palms start touching at midline and swing smoothly wide open." :aliases ("OPENS" "OPENING" "OPENED") :makaton-stage 4
    (kf :idx 1 :label "Palms Closed" :rule "Both flat hands touch together at center" :tip [4 8 34] :knuckle [30 22 24] :wrist [58 44 10] :shape :flat-closed :palm :down :hold 85 :base-mode :mirror :nmf (nmf :brows "neutral" :mouth "open"))
    (kf :idx 2 :label "Swing Wide Open" :rule "Both flat palms swing briskly wide apart" :tip [44 6 38] :knuckle [62 22 26] :wrist [78 44 10] :shape :flat-closed :palm :out :hold 170 :base-mode :mirror :nmf (nmf :brows "raised" :mouth "open"))
  )

  (sign :id "close" :word "CLOSE" :cat "conversation" :gloss "CLOSE"
    :label "Close / Shut"
    :desc "Both flat palms held apart swing cleanly shut meeting at midline." :aliases ("CLOSES" "CLOSED" "SHUT") :makaton-stage 4
    (kf :idx 1 :label "Palms Apart" :rule "Both flat palms held wide apart" :tip [44 6 38] :knuckle [62 22 26] :wrist [78 44 10] :shape :flat-closed :palm :out :hold 85 :base-mode :mirror :nmf (nmf :brows "neutral" :mouth "close"))
    (kf :idx 2 :label "Swing Shut" :rule "Both flat palms swing smoothly shut at center" :tip [4 8 34] :knuckle [30 22 24] :wrist [58 44 10] :shape :flat-closed :palm :down :hold 170 :base-mode :mirror :nmf (nmf :brows "neutral" :mouth "close"))
  )

  (sign :id "take" :word "TAKE" :cat "conversation" :gloss "TAKE"
    :label "Take / Grab"
    :desc "Open spread hand reaches forward then closes into a fist drawing smoothly inward." :aliases ("TAKES" "TOOK" "TAKING" "GRAB") :makaton-stage 4
    (kf :idx 1 :label "Reach Forward" :rule "Open spread hand extends forward" :tip [22 6 52] :knuckle [44 20 36] :wrist [68 42 16] :shape :spread :palm :down :hold 85 :base-mode :rest :nmf (nmf :brows "neutral" :mouth "take"))
    (kf :idx 2 :label "Grasp Inward" :rule "Hand closes firmly into fist drawing back toward chest" :tip [12 10 24] :knuckle [34 24 16] :wrist [60 46 8] :shape :fist :palm :in :hold 170 :base-mode :rest :nmf (nmf :brows "neutral" :mouth "take"))
  )

  (sign :id "share" :word "SHARE" :cat "conversation" :gloss "SHARE"
    :label "Share"
    :desc "Dominant flat blade glides back and forth across open non-dominant palm dividing equally." :aliases ("SHARES" "SHARING" "SHARED" "DIVIDE") :makaton-stage 5
    (kf :idx 1 :label "Divide Left" :rule "Dominant flat edge rests near base thumb" :tip [-20 14 26] :knuckle [10 26 18] :wrist [46 48 8] :shape :flat-closed :palm :side :hold 90 :base-mode :vowel-board :nmf (nmf :brows "raised" :mouth "share"))
    (kf :idx 2 :label "Divide Right" :rule "Dominant flat edge slides cleanly across base palm" :tip [8 16 32] :knuckle [32 28 22] :wrist [60 50 10] :shape :flat-closed :palm :side :hold 170 :base-mode :vowel-board :nmf (nmf :brows "raised" :mouth "share" :tilt "nod"))
  )

  (sign :id "turn" :word "TURN" :cat "conversation" :gloss "TURN"
    :label "Turn / My Turn"
    :desc "Flat hand arcs cleanly in a 180-degree rotation showing taking turns." :aliases ("TURNS" "TURNING" "SPIN") :makaton-stage 4
    (kf :idx 1 :label "Palm Out" :rule "Flat palm held forward-out" :tip [20 4 40] :knuckle [42 18 28] :wrist [66 42 12] :shape :flat-closed :palm :out :hold 90 :base-mode :rest :nmf (nmf :brows "neutral" :mouth "turn"))
    (kf :idx 2 :label "Rotate Inward" :rule "Flat palm pivots cleanly inward toward signer" :tip [14 6 24] :knuckle [36 20 16] :wrist [62 44 8] :shape :flat-closed :palm :in :hold 170 :base-mode :rest :nmf (nmf :brows "neutral" :mouth "turn"))
  )

  (sign :id "cold" :word "COLD" :cat "stem" :gloss "COLD"
    :label "Cold / Freezing"
    :desc "Both clenched fists held close at chest shiver briskly inward." :aliases ("CHILLY" "FREEZING" "WINTER") :makaton-stage 6
    (kf :idx 1 :label "Shiver Out" :rule "Both fists tense near chest" :tip [28 12 24] :knuckle [48 26 16] :wrist [70 48 6] :shape :fist :palm :side :hold 85 :base-mode :mirror :nmf (nmf :brows "furrowed" :mouth "tight-lips"))
    (kf :idx 2 :label "Shiver In" :rule "Both fists tremble tightly inward" :tip [14 12 24] :knuckle [36 26 16] :wrist [62 48 6] :shape :fist :palm :side :hold 170 :base-mode :mirror :nmf (nmf :brows "furrowed" :mouth "tight-lips"))
  )

  (sign :id "wind" :word "WIND" :cat "stem" :gloss "WIND"
    :label "Wind / Windy"
    :desc "Both open spread hands sweep smoothly across signing space like blowing wind." :aliases ("WINDY" "BREEZE") :makaton-stage 6
    (kf :idx 1 :label "Gust Left" :rule "Both spread hands poised to the left" :tip [-12 -8 34] :knuckle [18 10 24] :wrist [50 38 10] :shape :spread :palm :side :hold 90 :base-mode :mirror :nmf (nmf :brows "neutral" :mouth "puffed-cheeks"))
    (kf :idx 2 :label "Gust Sweep Right" :rule "Both spread hands glide swiftly across to right" :tip [44 -8 38] :knuckle [60 10 26] :wrist [78 38 12] :shape :spread :palm :side :hold 175 :base-mode :mirror :nmf (nmf :brows "neutral" :mouth "puffed-cheeks"))
  )

  (sign :id "snow" :word "SNOW" :cat "stem" :gloss "SNOW"
    :label "Snow / Snowy"
    :desc "Both spread hands flutter softly downward like drifting snowflakes." :aliases ("SNOWING" "SNOWY" "SNOWFLAKE") :makaton-stage 6
    (kf :idx 1 :label "Flakes High" :rule "Both open spread hands raised high palm-down" :tip [24 -52 34] :knuckle [46 -26 24] :wrist [68 8 10] :shape :spread :palm :down :hold 95 :base-mode :mirror :nmf (nmf :brows "raised" :mouth "snow"))
    (kf :idx 2 :label "Drift Softly Down" :rule "Both spread hands float gently down side-to-side" :tip [32 10 38] :knuckle [52 24 26] :wrist [72 46 12] :shape :spread :palm :down :hold 180 :base-mode :mirror :nmf (nmf :brows "raised" :mouth "snow"))
  )

  (sign :id "cloud" :word "CLOUD" :cat "stem" :gloss "CLOUD"
    :label "Cloud / Cloudy"
    :desc "Both curved clawed hands outline fluffy rolling clouds high across the sky." :aliases ("CLOUDS" "CLOUDY") :makaton-stage 6
    (kf :idx 1 :label "Cloud Center" :rule "Both curved hands meet overhead" :tip [8 -62 32] :knuckle [32 -36 22] :wrist [58 -2 10] :shape :claw :palm :in :hold 95 :base-mode :mirror :nmf (nmf :brows "neutral" :mouth "cloud"))
    (kf :idx 2 :label "Billow Wide" :rule "Both curved hands arc outward outlining billowing clouds" :tip [44 -58 34] :knuckle [60 -32 24] :wrist [78 2 10] :shape :claw :palm :in :hold 175 :base-mode :mirror :nmf (nmf :brows "neutral" :mouth "cloud"))
  )
)
`),G={};for(let[e,t]of Object.entries(W))G[e.toUpperCase()]=e,G[t.word.toUpperCase()]=e;for(let[e,t]of Object.entries(W))if(t.aliases)for(let n of t.aliases){let t=n.toUpperCase();G[t]||(G[t]=e)}for(let[e,t]of Object.entries(O)){let n=e.toUpperCase(),r=t.toUpperCase();if(W[n])continue;let i=W[r]?r:G[r];i&&W[i]&&(G[n]=i)}function K(e){let t=new Map;for(let n of Object.values(e))n&&n.word&&t.set(n.word.toUpperCase(),n);let n=0;for(let[e,r]of t.entries()){if(W[e]=r,G[e]=e,r.id){let t=r.id.toUpperCase();W[t]&&t!==e||(G[t]=e)}n++}for(let[e,n]of t.entries())if(n.aliases)for(let t of n.aliases){let n=t.toUpperCase();W[n]||(G[n]=e)}return n}function q(e){if(!e||typeof e!=`string`)return null;let t=e.trim().toUpperCase().replace(/[^A-Z\s-]/g,``);if(!t)return null;let n=G[t];if(n&&W[n])return W[n];if(t.length>3&&t.endsWith(`S`)){let e=t.endsWith(`ES`)?t.slice(0,-2):t.slice(0,-1);if(e.length>=3){let t=G[e];if(t&&W[t])return W[t]}}if(t.length>4&&t.endsWith(`ING`)){let e=t.slice(0,-3);if(e.length>=3){let t=G[e];if(t&&W[t])return W[t];if(e.length>3&&e[e.length-1]===e[e.length-2]){let t=G[e.slice(0,-1)];if(t&&W[t])return W[t]}}}if(t.length>3&&t.endsWith(`ED`)){let e=t.slice(0,-2);if(e.length>=3){let t=G[e];if(t&&W[t])return W[t]}}return null}function J(e,t,n,r){let i=t.baseHandMode||`rest`;return t.baseHandMode||(i=t.buoy||e.buoy?`base-hold`:t.baseHandOverride?`override`:`PRAY.CHURCH.FORCE.LOVE.PEACE.BIBLE.BOOK.EARTH.SCIENCE.EQUAL.HEAT.FAST.WHAT.WHERE.HOW.WELCOME.WAIT.FINISH.BIG.ALL.HOLY.TEACHER.GIVE.EXPLAIN.TODAY.NOW.DISAGREE.WANT.CAN.FAMILY.HOME.PLAY.BED.PRESSURE.VOLTAGE.TABERNACLE.CONSECRATE.RESULT.COMPARE`.split(`.`).includes(e.word)?`mirror`:`SCHOOL.HELP.LEARN.READ.WRITE.MATHS.NUMBER.GOOD.FRIEND.PLANET.ORBIT.GRAVITY.TIME.JESUS.CROSS.START.STOP.SIT.STAND.CORRECT.HAPPY.MORE.AGAIN.SLOW.SHOW.MORNING.AFTERNOON.AGREE.REMEMBER.CANNOT.PUPIL.DAD.WASH.CURRENT.RESISTANCE.ATOM.FRACTION.SLOPE.PENDULUM.CHALICE.EUCHARIST.GENUFLECT.PROVE`.split(`.`).includes(e.word)?`vowel-board`:`rest`),{letter:`${e.word} [${n+1}/${r}]`,label:`${e.englishLabel} • ${t.label}`,rule:t.rule,isVowel:t.activeVowelIndex!==void 0,activeVowelIndex:t.activeVowelIndex,targetTip:t.targetTip,targetKnuckle:t.targetKnuckle,targetWrist:t.targetWrist,nmf:t.nmf,shape:t.shape,palm:t.palm,hold:t.hold,ease:t.ease,isWholeWordSign:!0,baseHandMode:i,baseHandOverride:t.baseHandOverride,classifier:t.classifier||e.classifier,aspect:t.aspect||e.aspect,buoy:t.buoy||e.buoy,anchor:t.anchor}}var re=new Set(`THE.A.AN.IS.ARE.AM.WAS.WERE.BE.BEEN.BEING.OF.TO.IN.ON.AT.IT.ITS.THAT.THIS.THESE.THOSE.WITH.AS.FOR.BY.FROM.AND.BUT.OR.NOR.SO.YET.INTO.OVER.UNDER.ABOUT.THROUGH.DURING.BEFORE.AFTER.WILL.WOULD.SHALL.SHOULD.CAN.COULD.MAY.MIGHT.MUST.HAVE.HAS.HAD.DO.DOES.DID.THERE.HERE.THEIR.THEIRS.THEM.THEY.WE.US.OUR.OURS.YOU.YOUR.YOURS.HE.HIM.HIS.SHE.HER.HERS.MY.MINE.ME.I`.split(`.`));function ie(e,t){if(!e||typeof e!=`string`)return[];let n=e.trim().split(/\s+/).filter(Boolean),r=[],i=t?.mode===`fingerspell`;for(let e=0;e<n.length;e++){let t=n[e].toUpperCase().replace(/[^A-Z-]/g,``);if(!t)continue;if(i){for(let e of t)C[e]&&r.push(C[e]);e<n.length-1&&r.push({letter:` `,label:`Word Boundary`,rule:`Neutral transition between words`,isVowel:!1,targetTip:b,targetKnuckle:x,targetWrist:S});continue}if(e<n.length-1){let i=q(`${t} ${n[e+1].toUpperCase().replace(/[^A-Z-]/g,``)}`);if(i&&i.keyframes.length>0){let t=i.keyframes.length;i.keyframes.forEach((e,n)=>{r.push(J(i,e,n,t))}),e++;continue}}let a=q(t);if(a&&a.keyframes.length>0){let e=a.keyframes.length;a.keyframes.forEach((t,n)=>{r.push(J(a,t,n,e))})}else if(re.has(t))continue;else if(n.length===1||t.length<=6)for(let e of t)C[e]&&r.push(C[e]);if(e<n.length-1&&r.length>0){let e=r[r.length-1];e&&e.letter!==` `&&r.push({letter:` `,label:`Word Boundary`,rule:`Neutral transition between signs`,isVowel:!1,targetTip:b,targetKnuckle:x,targetWrist:S})}}return r}var ae={1:{stage:1,name:`Immediate Needs & Greetings`,category:`Essential Communication`,description:`Basic daily survival, greetings, requests, comfort, and self-advocacy.`,coreWords:[`HELLO`,`GOODBYE`,`PLEASE`,`THANK YOU`,`YES`,`NO`,`EAT`,`DRINK`,`MORE`,`AGAIN`,`BED`,`TOILET`,`HELP`,`SORRY`,`WANT`,`NEED`,`MILK`,`BISCUIT`,`HUNGRY`,`HURT`,`SICK`]},2:{stage:2,name:`People, Home, Clothes & Animals`,category:`Family, Pets & Everyday Life`,description:`Key family members, home environment, familiar animals, clothes, and transport.`,coreWords:[`MUM`,`DAD`,`FAMILY`,`HOME`,`HOUSE`,`BABY`,`BOY`,`GIRL`,`DOG`,`CAT`,`BIRD`,`FISH`,`DUCK`,`CHAIR`,`TABLE`,`COAT`,`SHOE`,`HAT`,`CAR`]},3:{stage:3,name:`Food, Colours, Body & Play`,category:`Daily Living & Sensory`,description:`Nourishment, colours, body parts, farm animals, toys, and size concepts.`,coreWords:`BOOK.PLAY.WATER.FOOD.BREAD.APPLE.CAKE.MUSIC.BALL.TOY.BIG.SMALL.WHERE.RED.BLUE.GREEN.YELLOW.ORANGE.BLACK.WHITE.PINK.PURPLE.BROWN.HEAD.EYE.EAR.NOSE.MOUTH.HAND.FOOT.FROG.HORSE.COW.SHEEP.PIG.BUS`.split(`.`)},4:{stage:4,name:`Actions, Questions & Daily Routines`,category:`Core Verbs & Directives`,description:`Classroom instructions, core interrogatives, movement, hygiene, and turn-taking.`,coreWords:`LOOK.LISTEN.WAIT.STOP.START.GO.COME.WASH.WALK.RUN.JUMP.LIKE.STAND.SIT.OPEN.CLOSE.GIVE.TAKE.TURN.MAKE.UP.OUT.INTO.WHAT.WHO.FAST.SLOW.QUIET.LOUD.PURE.DIRTY`.split(`.`)},5:{stage:5,name:`School, Feelings & Community`,category:`Education & Social-Emotional`,description:`School learning, educators, peers, classroom completion, sharing, and emotional states.`,coreWords:[`SCHOOL`,`TEACHER`,`PUPIL`,`FRIEND`,`HAPPY`,`SAD`,`ANGRY`,`SCARED`,`TIRED`,`EXCITED`,`GOOD`,`HEART`,`SHARE`,`WRITE`,`READ`,`LEARN`,`FINISH`,`TODAY`,`TOMORROW`,`QUESTION`,`CORRECT`,`WRONG`]},6:{stage:6,name:`Time, Weather & Natural World`,category:`Environment`,description:`Daily rhythms, seasons, weather, plants, time concepts, and the physical cosmos.`,coreWords:[`SUN`,`MOON`,`EARTH`,`DAY`,`NIGHT`,`RAIN`,`STAR`,`TIME`,`NOW`,`YESTERDAY`,`WHEN`,`HOW`,`MORNING`,`AFTERNOON`,`LIGHT`,`HEAT`,`COLD`,`WIND`,`SNOW`,`CLOUD`,`TREE`,`FLOWER`,`PLANT`,`LEAF`]},7:{stage:7,name:`Faith, Prayer & Community Life`,category:`Spiritual & Catholic Life`,description:`Sacred life, worship, and reverence in Catholic education.`,coreWords:[`JESUS`,`GOD`,`PRAY`,`CHURCH`,`BIBLE`,`CROSS`,`HOLY`,`LOVE`,`PEACE`,`CHALICE`,`TABERNACLE`,`EUCHARIST`,`CONSECRATE`,`INCENSE`,`GENUFLECT`]},8:{stage:8,name:`Expanding Concepts & STEM`,category:`STEM & Reasoning`,description:`Higher curriculum concepts, quantification, and spatial logic.`,coreWords:[`MATHS`,`NUMBER`,`EQUAL`,`ALL`,`SCIENCE`,`ENERGY`,`FORCE`,`GRAVITY`,`PLANET`,`ORBIT`,`PRESSURE`,`CURRENT`,`VOLTAGE`,`RESISTANCE`,`ATOM`,`VELOCITY`,`ACCELERATION`,`FRACTION`,`SLOPE`,`PENDULUM`]}};function oe(e){let t=Object.values(W);if(e===void 0)return t.filter(e=>e.makatonStage!==void 0||Object.values(ae).some(t=>t.coreWords.includes(e.word)));let n=ae[e],r=n?new Set(n.coreWords):new Set;return t.filter(t=>t.makatonStage===e||r.has(t.word))}function se(e){if(!e)return!1;let t=e.trim().toUpperCase().replace(/[^A-Z\s-]/g,``),n=q(t);return n?n.makatonStage!==void 0||Object.values(ae).some(e=>e.coreWords.includes(n.word)||e.coreWords.includes(t)):!1}function ce(e){let t=q(e);if(!t)return null;if(t.makatonStage!==void 0)return{sign:t,stage:t.makatonStage};let n=e.trim().toUpperCase().replace(/[^A-Z\s-]/g,``);for(let[e,r]of Object.entries(ae))if(r.coreWords.includes(t.word)||r.coreWords.includes(n))return{sign:t,stage:Number(e)};return null}var le={x:46,y:42,z:22},ue={x:38,y:12,z:28},de={x:34,y:-16,z:32};function Y(e,t,n,r,i){return{letter:e,label:`ASL • ${e}`,rule:r,isVowel:[`A`,`E`,`I`,`O`,`U`].includes(e),targetTip:i?.tip?{...i.tip}:{...de},targetKnuckle:i?.knuckle?{...i.knuckle}:{...ue},targetWrist:i?.wrist?{...i.wrist}:{...le},shape:t,palm:n,baseHandMode:`rest`,hold:i?.hold??160,ease:`smooth`,nmf:{eyebrows:`neutral`,mouth:e.toLowerCase(),headTilt:`neutral`}}}var et={A:Y(`A`,`thumb-up`,`out`,`Closed fist with thumb resting upright against the index side`),B:Y(`B`,`flat-closed`,`out`,`Four fingers upright and closed together, thumb tucked across palm`),C:Y(`C`,`c-shape`,`side`,`All fingers and thumb curved into an open C arc facing sideways`),D:Y(`D`,`point`,`out`,`Index finger points straight up while thumb touches curled middle fingertips`),E:Y(`E`,`claw`,`out`,`Fingertips curled downward resting neatly above the tucked thumb`),F:Y(`F`,`asl-f`,`out`,`Index and thumb form a crisp circle while middle, ring, and pinky spread upright`),G:Y(`G`,`point`,`in`,`Index finger and thumb point horizontally sideways toward centre`,{tip:{x:6,y:4,z:32},knuckle:{x:32,y:10,z:28},wrist:{x:56,y:24,z:20}}),H:Y(`H`,`v`,`in`,`Index and middle fingers held together horizontally pointing sideways`,{tip:{x:6,y:6,z:32},knuckle:{x:32,y:12,z:28},wrist:{x:56,y:26,z:20}}),I:Y(`I`,`asl-i`,`out`,`Pinky finger extended straight up from a closed fist`),J:Y(`J`,`asl-i`,`in`,`Pinky finger scoops downward and arcs inward tracing the letter J`,{tip:{x:20,y:4,z:34},knuckle:{x:34,y:20,z:26},wrist:{x:50,y:46,z:18}}),K:Y(`K`,`asl-k`,`out`,`Index upright, middle angled forward, thumb tucked between index and middle`),L:Y(`L`,`point-l`,`out`,`Index straight up and thumb extended out forming a right-angle L`),M:Y(`M`,`asl-m`,`out`,`Three fingers draped neatly over the thumb tucked beneath the ring knuckle`),N:Y(`N`,`asl-n`,`out`,`Index and middle fingers draped over the thumb tucked beneath the middle knuckle`),O:Y(`O`,`pinch`,`side`,`All fingertips curved together to meet the thumb forming an O ring`),P:Y(`P`,`asl-k`,`down`,`K-hand rotated downward pointing index and middle forward-down`,{tip:{x:30,y:34,z:40},knuckle:{x:38,y:16,z:28},wrist:{x:50,y:34,z:14}}),Q:Y(`Q`,`point-l`,`down`,`G-hand angled downward with index and thumb pointing down`,{tip:{x:28,y:36,z:38},knuckle:{x:38,y:18,z:28},wrist:{x:50,y:34,z:14}}),R:Y(`R`,`asl-r`,`out`,`Index and middle fingers extended upright and crossed cleanly over each other`),S:Y(`S`,`fist`,`out`,`Tight fist with thumb folded across the front of the curled fingers`),T:Y(`T`,`asl-t`,`out`,`Fist with thumb peeking cleanly between the curled index and middle fingers`),U:Y(`U`,`v`,`out`,`Index and middle fingers upright and held neatly together`),V:Y(`V`,`v`,`out`,`Index and middle fingers extended upright and spread apart in a V`),W:Y(`W`,`asl-w`,`out`,`Index, middle, and ring fingers extended and splayed into a three-finger W`),X:Y(`X`,`asl-x`,`side`,`Index finger bent sharply into a hook while other fingers stay curled`),Y:Y(`Y`,`asl-y`,`out`,`Thumb and pinky extended wide while middle three fingers remain curled`),Z:Y(`Z`,`point`,`out`,`Index finger traces a crisp Z zig-zag in neutral space`)};function tt(e){let t=(e||``).trim().toUpperCase(),n=et[t];return n?t===`J`?[Y(`J`,`asl-i`,`out`,`J start: pinky raised upright in neutral signing space`,{tip:{x:38,y:-16,z:30},knuckle:{x:42,y:12,z:26},wrist:{x:50,y:42,z:20},hold:90}),Y(`J`,`asl-i`,`in`,`J scoop: pinky arcs downward and twists inward to complete J`,{tip:{x:16,y:8,z:36},knuckle:{x:32,y:22,z:26},wrist:{x:48,y:46,z:18},hold:150})]:t===`Z`?[Y(`Z`,`point`,`out`,`Z top bar: index sweeps right across top`,{tip:{x:18,y:-22,z:34},knuckle:{x:30,y:4,z:28},wrist:{x:46,y:36,z:20},hold:70}),Y(`Z`,`point`,`out`,`Z diagonal: index cuts down-left across neutral space`,{tip:{x:44,y:-20,z:34},knuckle:{x:46,y:6,z:28},wrist:{x:54,y:38,z:20},hold:70}),Y(`Z`,`point`,`out`,`Z bottom bar: index finishes sweeping right at base`,{tip:{x:42,y:8,z:36},knuckle:{x:48,y:24,z:28},wrist:{x:56,y:48,z:20},hold:130})]:[{...n}]:[]}var nt=null,rt=null;function it(e){let t=new Map;for(let n of Object.values(e)){let e=n.word.trim().toUpperCase();if(t.set(e,n),t.set(e.replace(/\s+/g,`-`),n),t.set(n.id.trim().toUpperCase(),n),n.aliases)for(let e of n.aliases){let r=e.trim().toUpperCase();r&&!t.has(r)&&t.set(r,n)}}return t}function at(e){let t=V(e);return nt=it(t),t}function ot(){return nt!==null&&nt.size>0}async function st(){return ot()?!0:rt||=(async()=>{try{if(typeof window<`u`&&typeof fetch==`function`){let e=`${p().replace(/\/+$/,``)}/lexicons/asl-signs.ast`,t=await fetch(e);if(!t.ok)throw Error(`HTTP ${t.status} loading ${e}`);return at(await t.text()),ot()}let e=await import(`node:fs`),t=await import(`node:path`),n=await import(`node:url`),r=t.dirname(n.fileURLToPath(import.meta.url)),i=t.resolve(r,`../../static/lexicons/asl-signs.ast`);return e.existsSync(i)?(at(e.readFileSync(i,`utf8`)),ot()):!1}catch(e){return console.warn(`[ASL Lexicon] Lazy load failed:`,e),!1}finally{rt=null}})()}function ct(e){if(!e||!nt)return null;let t=e.trim().toUpperCase().replace(/[^A-Z0-9\s-]/g,``);if(!t)return null;let n=nt.get(t)||nt.get(t.replace(/\s+/g,`-`));if(n)return n;if(t.length>3&&t.endsWith(`S`)){let e=t.slice(0,-1),n=nt.get(e);if(n)return n}if(t.length>4&&t.endsWith(`ING`)){let e=t.slice(0,-3),n=nt.get(e)||nt.get(`${e}E`);if(n)return n}if(t.length>4&&t.endsWith(`ED`)){let e=t.slice(0,-2),n=nt.get(e)||nt.get(`${e}E`);if(n)return n}return null}var lt=new Set(`PRAY.CHURCH.FORCE.LOVE.PEACE.BIBLE.BOOK.EARTH.SCIENCE.EQUAL.HEAT.FAST.WHAT.WHERE.HOW.WELCOME.WAIT.FINISH.BIG.ALL.HOLY.TEACHER.GIVE.EXPLAIN.TODAY.NOW.DISAGREE.WANT.CAN.FAMILY.HOME.PLAY.BED.PRESSURE.VOLTAGE.TABERNACLE.CONSECRATE.RESULT.COMPARE`.split(`.`)),ut=new Set(`SCHOOL.HELP.LEARN.READ.WRITE.MATHS.NUMBER.GOOD.FRIEND.PLANET.ORBIT.GRAVITY.TIME.JESUS.CROSS.START.STOP.SIT.STAND.CORRECT.HAPPY.MORE.AGAIN.SLOW.SHOW.MORNING.AFTERNOON.AGREE.REMEMBER.CANNOT.PUPIL.DAD.WASH.CURRENT.RESISTANCE.ATOM.FRACTION.SLOPE.PENDULUM.CHALICE.EUCHARIST.GENUFLECT.PROVE`.split(`.`));function dt(e,t,n){let r={...t.nmf||{}};n?.mouth!==void 0&&(r.mouth=n.mouth),n?.eyebrows!==void 0&&(r.eyebrows=n.eyebrows),n?.headTilt!==void 0&&(r.headTilt=n.headTilt);let i=n?.holdCap===void 0?t.hold:Math.min(t.hold??.35,n.holdCap);return{...t,label:n?.labelPrefix?`${n.labelPrefix}: ${t.label}`:t.label,targetTip:{...t.targetTip},targetKnuckle:{...t.targetKnuckle},targetWrist:{...t.targetWrist},shape:t.shape||`flat`,palm:t.palm||`in`,hold:i,baseHandMode:function(e,t){return t.baseHandMode?t.baseHandMode:t.buoy||e.buoy?`base-hold`:t.baseHandOverride?`override`:lt.has(e.word)?`mirror`:ut.has(e.word)?`vowel-board`:`rest`}(e,t),baseHandOverride:t.baseHandOverride?{...t.baseHandOverride}:void 0,nmf:Object.keys(r).length>0?r:void 0}}var en={SAYS:`TELL`,SAID:`TELL`,SPEAK:`TELL`,SPEAKS:`TELL`,SPEAKING:`TELL`,SPOKE:`TELL`,SPOKEN:`TELL`,GIVEN:`GIVE`,TAKE:`HOLD`,TAKES:`HOLD`,TAKING:`HOLD`,TOOK:`HOLD`,TAKEN:`HOLD`,FALLEN:`FALL`,GREW:`PLANT`,GROWN:`PLANT`,HEARD:`LISTEN`,SAW:`LOOK`,SEEN:`LOOK`,BUILT:`MAKE`,FORM:`MAKE`,FORMS:`MAKE`,FORMED:`MAKE`,FORMING:`MAKE`,TAUGHT:`TEACHER`,WROTE:`WRITE`,WRITTEN:`WRITE`,BEGAN:`START`,BEGUN:`START`,STOOD:`STAND`,SAT:`SIT`,RAN:`FAST`,RUN:`FAST`,RUNS:`FAST`,RUNNING:`FAST`,HAPPEN:`ACT`,HAPPENS:`ACT`,HAPPENED:`ACT`,HAPPENING:`ACT`,OCCUR:`ACT`,OCCURS:`ACT`,OCCURRED:`ACT`,MODE:`ACT`,MODES:`ACT`,METHOD:`ACT`,PROCESS:`ACT`,FUNCTION:`ACT`,USE:`ACT`,USES:`ACT`,USED:`ACT`,USING:`ACT`,ELECTRICAL:`CURRENT`,ELECTRIC:`CURRENT`,ELECTRICITY:`CURRENT`,CONDUCT:`CURRENT`,CONDUCTOR:`CURRENT`,RESISTOR:`RESISTANCE`,RESISTORS:`RESISTANCE`,RESISTIVE:`RESISTANCE`,VOLT:`VOLTAGE`,EQUIVALENCE:`EQUAL`,IDENTICAL:`EQUAL`,RADIANCE:`LIGHT`,RADIANT:`LIGHT`,BRIGHTNESS:`LIGHT`,SHINING:`LIGHT`,ELEVATION:`UP`,ELEVATED:`UP`,ASCENT:`UP`,RAISE:`UP`,RAISED:`UP`,RAISES:`UP`,INCREASE:`MORE`,INCREASES:`MORE`,INCREASED:`MORE`,INCREASING:`MORE`,DECREASE:`SMALL`,DECREASES:`SMALL`,DECREASED:`SMALL`,DECREASING:`SMALL`,LOWER:`UNDER`,MOLECULES:`ATOM`,ELECTRONS:`ATOM`,PROTON:`ATOM`,PROTONS:`ATOM`,NEUTRON:`ATOM`,NEUTRONS:`ATOM`,PARTICLE:`ATOM`,PARTICLES:`ATOM`,NUCLEI:`ATOM`,CANDLES:`LAMP`,BULB:`LAMP`,BULBS:`LAMP`,TORCH:`LAMP`,ROUND:`CIRCLE`,ROUNDED:`CIRCLE`,LOOP:`CIRCLE`,LOOPS:`CIRCLE`,RING:`CIRCLE`,DIRECTLY:`LINE`,DIRECT:`LINE`,STRAIGHT:`LINE`,PATH:`LINE`,PATHS:`LINE`,REPRESENT:`SHOW`,REPRESENTS:`SHOW`,REPRESENTED:`SHOW`,DISPLAYS:`SHOW`,UNIT:`ONE`,UNITS:`ONE`,ITEM:`ONE`,ITEMS:`ONE`,SINGLE:`ONE`,SECONDS:`SECOND`,HOURS:`TIME`,MINUTE:`TIME`,MINUTES:`TIME`,MOMENT:`TIME`,YEAR:`TIME`,YEARS:`TIME`,MONTH:`TIME`,MONTHS:`TIME`,WEEK:`TIME`,WEEKS:`TIME`,ESSENTIAL:`NEED`,CRITICAL:`NEED`,IMPORTANT:`NEED`,NECESSARY:`NEED`,GOAL:`RESULT`,GOALS:`RESULT`,AIM:`RESULT`,TARGET:`RESULT`,OUTCOME:`RESULT`,EUCHARISTIC:`EUCHARIST`,BOW:`GENUFLECT`,BOWS:`GENUFLECT`,BOWING:`GENUFLECT`,KNEELS:`GENUFLECT`,KNEELING:`GENUFLECT`,CHILD:`PUPIL`,CHILDREN:`PUPIL`,STUDENTS:`PUPIL`,LEARNERS:`PUPIL`,HUMAN:`FRIEND`,HUMANS:`FRIEND`,PERSON:`FRIEND`,PEOPLE:`FRIEND`,CHURCHES:`CHURCH`,SCRIPTURES:`BIBLE`,GOSPELS:`BIBLE`,PRAYERS:`PRAY`,LESSONS:`LEARN`,LESSON:`LEARN`,PAGES:`BOOK`,CHAPTER:`BOOK`,CHAPTERS:`BOOK`,STORY:`BOOK`,STORIES:`BOOK`,SENTENCE:`WORD`,SENTENCES:`WORD`,PHRASE:`WORD`,PHRASES:`WORD`,VOICE:`SOUND`,TONE:`SOUND`,TONES:`SOUND`,PITCH:`SOUND`,NOTE:`MUSIC`,NOTES:`MUSIC`,HYMNS:`MUSIC`,SONGS:`MUSIC`},tn={TEMPERATURE:[`HEAT`,`BALANCE`],CIRCUIT:[`CURRENT`,`CIRCLE`],CIRCUITS:[`CURRENT`,`CIRCLE`],BATTERY:[`ENERGY`,`HOLD`],BATTERIES:[`ENERGY`,`HOLD`],SWITCH:[`START`,`STOP`],SWITCHES:[`START`,`STOP`],BUTTON:[`HAND`,`START`],BUTTONS:[`HAND`,`START`],MAGNET:[`FORCE`,`HOLD`],MAGNETS:[`FORCE`,`HOLD`],MAGNETIC:[`FORCE`,`HOLD`],COLLISION:[`FORCE`,`STOP`],COLLISIONS:[`FORCE`,`STOP`],KINETIC:[`FAST`,`ENERGY`],FREQUENCY:[`FAST`,`AGAIN`],RATE:[`FAST`,`TIME`],RATES:[`FAST`,`TIME`],PHASE:[`TIME`,`CIRCLE`],PHASES:[`TIME`,`CIRCLE`],FLOW:[`WATER`,`CURRENT`],FLOWS:[`WATER`,`CURRENT`],FLOWING:[`WATER`,`CURRENT`],GLOW:[`LIGHT`,`GOLDEN`],GLOWS:[`LIGHT`,`GOLDEN`],GLOWING:[`LIGHT`,`GOLDEN`],SPEAKER:[`SOUND`,`OUT`],SPEAKERS:[`SOUND`,`OUT`],SIGNAL:[`SOUND`,`LIGHT`],SIGNALS:[`SOUND`,`LIGHT`],WAVE:[`CURVE`,`AGAIN`],WAVES:[`CURVE`,`AGAIN`],PULSE:[`FAST`,`LIGHT`],PULSES:[`FAST`,`LIGHT`],CHARGE:[`ENERGY`,`CURRENT`],CHARGED:[`ENERGY`,`CURRENT`],LIGHTNING:[`CURRENT`,`LIGHT`],PHOTON:[`LIGHT`,`ATOM`],SPECTRUM:[`LIGHT`,`ALL`],MIRROR:[`LOOK`,`EQUAL`],SHADOW:[`LIGHT`,`NO`],SATELLITE:[`ORBIT`,`EARTH`],UNIVERSE:[`ALL`,`EARTH`],GALAXY:[`ALL`,`STAR`],PHOTOSYNTHESIS:[`LIGHT`,`PLANT`],RESPIRATION:[`OXYGEN`,`LIFE`],OSMOSIS:[`WATER`,`THROUGH`],DIFFUSION:[`GAS`,`OUT`],MEMBRANE:[`CELL`,`LINE`],ENZYME:[`CELL`,`FAST`],ENZYMES:[`CELL`,`FAST`],HEARTBEAT:[`LIFE`,`FAST`],ACID:[`WATER`,`CHEMISTRY`],ACIDS:[`WATER`,`CHEMISTRY`],ALKALI:[`BASE`,`CHEMISTRY`],TITRATION:[`WATER`,`BALANCE`],CATALYST:[`FAST`,`CHEMISTRY`],BOND:[`FRIEND`,`HOLD`],BONDS:[`FRIEND`,`HOLD`],MELT:[`SOLID`,`WATER`],MELTING:[`SOLID`,`WATER`],BOIL:[`WATER`,`HEAT`],BOILING:[`WATER`,`HEAT`],EVAPORATE:[`WATER`,`GAS`],EVAPORATION:[`WATER`,`GAS`],CONDENSE:[`GAS`,`WATER`],CONDENSATION:[`GAS`,`WATER`],WATERFALL:[`WATER`,`FALL`],CLOUD:[`WATER`,`UP`],CLOUDS:[`WATER`,`UP`],WIND:[`GAS`,`FAST`],RAINBOW:[`RAIN`,`LIGHT`],SUNRISE:[`SUN`,`UP`],SUNSET:[`SUN`,`FALL`],GROUND:[`EARTH`,`BASE`],SPACE:[`EARTH`,`UP`],SHELL:[`CIRCLE`,`OUT`],SHELLS:[`CIRCLE`,`OUT`],WARM:[`HEAT`,`GOOD`],COLD:[`HEAT`,`NO`],VOLUME:[`BIG`,`AREA`],HEIGHT:[`UP`,`LINE`],PEAK:[`UP`,`TRIANGLE`],HIGH:[`UP`,`BIG`],LOW:[`UNDER`,`BASE`],MAXIMUM:[`BIG`,`UP`],MINIMUM:[`SMALL`,`UNDER`],TOTAL:[`ALL`,`ADD`],COMPLETE:[`ALL`,`FINISH`],COMPLETES:[`ALL`,`FINISH`],SYSTEM:[`ALL`,`BASE`],SYSTEMS:[`ALL`,`BASE`],GROUP:[`ALL`,`CIRCLE`],GROUPS:[`ALL`,`CIRCLE`],TOGETHER:[`ALL`,`FRIEND`],FACTOR:[`TIMES`,`NUMBER`],FACTORS:[`TIMES`,`NUMBER`],VALUE:[`NUMBER`,`EQUAL`],VALUES:[`NUMBER`,`EQUAL`],SCALE:[`BALANCE`,`NUMBER`],BINARY:[`TWO`,`NUMBER`],GRID:[`SQUARE`,`LINE`],SERIES:[`LINE`,`AGAIN`],PERCENT:[`FRACTION`,`NUMBER`],PERCENTAGE:[`FRACTION`,`NUMBER`],AVERAGE:[`CENTER`,`NUMBER`],POSITIVE:[`ADD`,`GOOD`],LOGIC:[`THINK`,`REAL`],INPUT:[`INTO`,`START`],OUTPUT:[`OUT`,`RESULT`],PART:[`FRACTION`,`SMALL`],PARTS:[`FRACTION`,`SMALL`],SIZE:[`BIG`,`SMALL`],STATE:[`SOLID`,`GAS`],STATES:[`SOLID`,`GAS`],POSITION:[`STATION`,`CENTER`],POINT:[`CENTER`,`ONE`],POINTS:[`CENTER`,`ONE`],SIDE:[`LINE`,`OUT`],SIDES:[`LINE`,`OUT`],OUTER:[`OUT`,`AREA`],INNER:[`INTO`,`CENTER`],LEFT:[`HAND`,`LINE`],PRIMARY:[`FIRST`,`BASE`],EVERY:[`ALL`,`ONE`],MANY:[`MORE`,`ALL`],FULL:[`ALL`,`UP`],NONE:[`NO`,`ONE`],PAGE:[`BOOK`,`ONE`],LETTER:[`WORD`,`WRITE`],LETTERS:[`WORD`,`WRITE`],PHONEME:[`SOUND`,`WORD`],PHONEMES:[`SOUND`,`WORD`],SPEECH:[`WORD`,`SOUND`],ANSWER:[`TELL`,`CORRECT`],ANSWERS:[`TELL`,`CORRECT`],CHALLENGE:[`QUESTION`,`FORCE`],TEST:[`QUESTION`,`PROVE`],TESTS:[`QUESTION`,`PROVE`],TESTING:[`QUESTION`,`PROVE`],CHANGE:[`ACT`,`AGAIN`],CHANGES:[`ACT`,`AGAIN`],CHANGED:[`ACT`,`AGAIN`],CHANGING:[`ACT`,`AGAIN`],MOVE:[`ACT`,`FAST`],MOVES:[`ACT`,`FAST`],MOVING:[`ACT`,`FAST`],MOVEMENT:[`ACT`,`FAST`],ACTIVE:[`ENERGY`,`ACT`],CARRY:[`HOLD`,`GO`],CARRIES:[`HOLD`,`GO`],CARRYING:[`HOLD`,`GO`],CLOSED:[`STOP`,`HOLD`],CLOSE:[`STOP`,`HOLD`],OPEN:[`START`,`OUT`],OPENED:[`START`,`OUT`],SELECT:[`LOOK`,`GOOD`],SELECTED:[`LOOK`,`GOOD`],FIXED:[`SOLID`,`HOLD`],FIX:[`SOLID`,`HOLD`],RESET:[`START`,`AGAIN`],SAFE:[`GOOD`,`HOLD`],WITHOUT:[`NO`,`HOLD`],OFF:[`STOP`,`NO`],ON:[`START`,`YES`],DURING:[`TIME`,`THROUGH`],UNTIL:[`TIME`,`STOP`],BETWEEN:[`CENTER`,`TWO`],TIMETABLE:[`TIME`,`TABLE`],TIMELINE:[`TIME`,`LINE`],HOMEWORK:[`HOME`,`WRITE`],STORYBOOK:[`BOOK`,`TELL`],HEADTEACHER:[`FIRST`,`TEACHER`],SCHOOLBOOK:[`SCHOOL`,`BOOK`],PLAYGROUND:[`PLAY`,`AREA`],WHITEBOARD:[`WHITE`,`WRITE`],BLACKBOARD:[`WHITE`,`WRITE`],SMARTBOARD:[`LIGHT`,`WRITE`],BIRTHDAY:[`BABY`,`DAY`],DAYLIGHT:[`DAY`,`LIGHT`],MOONLIGHT:[`MOON`,`LIGHT`],NIGHTTIME:[`NIGHT`,`TIME`],MIDNIGHT:[`CENTER`,`NIGHT`],UNDERWATER:[`UNDER`,`WATER`],FOOTBALL:[`WALK`,`BALL`],LITURGICAL:[`CHURCH`,`PRAY`],CHRISTIAN:[`JESUS`,`FAITH`],CHRISTIANS:[`JESUS`,`FAITH`],CREED:[`FAITH`,`WORD`],LATIN:[`CHURCH`,`WORD`],PARABLE:[`BIBLE`,`TELL`],DISCIPLE:[`JESUS`,`FRIEND`],DISCIPLES:[`JESUS`,`FRIEND`],APOSTLE:[`JESUS`,`FRIEND`],APOSTLES:[`JESUS`,`FRIEND`],HEAVEN:[`GOD`,`UP`],ANGEL:[`GOD`,`LIGHT`],ANGELS:[`GOD`,`LIGHT`],FORGIVENESS:[`SORRY`,`LOVE`],MERCY:[`LOVE`,`HELP`],GRACE:[`GOD`,`GIVE`],HOPE:[`THINK`,`GOOD`],JUSTICE:[`EQUAL`,`GOOD`],WISDOM:[`KNOW`,`GOOD`],COURAGE:[`FORCE`,`GOOD`],VIRTUE:[`GOOD`,`ACT`],VIRTUES:[`GOOD`,`ACT`],ROSARY:[`PRAY`,`CIRCLE`],TRINITY:[`THREE`,`GOD`],ADVENT:[`WAIT`,`JESUS`],LENT:[`WAIT`,`EASTER`],PENTECOST:[`SPIRIT`,`LIGHT`],VESPERS:[`NIGHT`,`PRAY`],LAUDS:[`MORNING`,`PRAY`]},nn={ZERO:{root:`CIRCLE`},FOUR:{root:`NUMBER`},FIVE:{root:`NUMBER`},SIX:{root:`NUMBER`},SEVEN:{root:`NUMBER`},EIGHT:{root:`NUMBER`},NINE:{root:`NUMBER`},TEN:{root:`NUMBER`},TWICE:{root:`TWO`,secondRoot:`AGAIN`},HALF:{root:`FRACTION`,secondRoot:`TWO`},QUARTER:{root:`FRACTION`,secondRoot:`NUMBER`}},rn=[{suffix:`IES`,replace:`Y`,rule:`inflection`},{suffix:`IED`,replace:`Y`,rule:`inflection`},{suffix:`ES`,rule:`inflection`},{suffix:`S`,rule:`inflection`},{suffix:`ED`,rule:`inflection`},{suffix:`ING`,rule:`inflection`},{suffix:`ATION`,rule:`derivation`},{suffix:`ITION`,rule:`derivation`},{suffix:`TION`,rule:`derivation`},{suffix:`SION`,rule:`derivation`},{suffix:`ION`,rule:`derivation`},{suffix:`ICAL`,rule:`derivation`},{suffix:`IC`,rule:`derivation`},{suffix:`AL`,rule:`derivation`},{suffix:`IVE`,rule:`derivation`},{suffix:`NESS`,rule:`derivation`},{suffix:`MENT`,rule:`derivation`},{suffix:`ABLE`,rule:`derivation`},{suffix:`IBLE`,rule:`derivation`},{suffix:`FUL`,rule:`derivation`},{suffix:`ITY`,rule:`derivation`},{suffix:`IST`,rule:`derivation`},{suffix:`ISM`,rule:`derivation`},{suffix:`LY`,rule:`derivation`},{suffix:`ER`,rule:`derivation`},{suffix:`OR`,rule:`derivation`},{suffix:`EN`,rule:`derivation`},{suffix:`Y`,rule:`derivation`}],an=[`UN`,`DIS`,`NON`,`IN`,`IM`,`ANTI`],on=[{prefix:`RE`,root:`AGAIN`,position:`after`,minBaseLen:3},{prefix:`OVER`,root:`MORE`,position:`before`,minBaseLen:3},{prefix:`UNDER`,root:`UNDER`,position:`before`,minBaseLen:3},{prefix:`SUB`,root:`UNDER`,position:`before`,minBaseLen:4},{prefix:`SUPER`,root:`BIG`,position:`before`,minBaseLen:3},{prefix:`HYPER`,root:`BIG`,position:`before`,minBaseLen:3},{prefix:`MEGA`,root:`BIG`,position:`before`,minBaseLen:3},{prefix:`MACRO`,root:`BIG`,position:`before`,minBaseLen:3},{prefix:`MICRO`,root:`SMALL`,position:`before`,minBaseLen:3},{prefix:`MINI`,root:`SMALL`,position:`before`,minBaseLen:3},{prefix:`NANO`,root:`SMALL`,position:`before`,minBaseLen:3},{prefix:`MULTI`,root:`ALL`,position:`before`,minBaseLen:3},{prefix:`POLY`,root:`ALL`,position:`before`,minBaseLen:4},{prefix:`OMNI`,root:`ALL`,position:`before`,minBaseLen:4},{prefix:`SEMI`,root:`FRACTION`,position:`before`,minBaseLen:4},{prefix:`HALF`,root:`FRACTION`,position:`before`,minBaseLen:3},{prefix:`HEMI`,root:`FRACTION`,position:`before`,minBaseLen:4},{prefix:`PRE`,root:`PAST`,position:`before`,minBaseLen:4},{prefix:`FORE`,root:`PAST`,position:`before`,minBaseLen:4},{prefix:`POST`,root:`FUTURE`,position:`before`,minBaseLen:4},{prefix:`OUT`,root:`OUT`,position:`after`,minBaseLen:3},{prefix:`UP`,root:`UP`,position:`after`,minBaseLen:4},{prefix:`BI`,root:`TWO`,position:`before`,minBaseLen:5},{prefix:`TRI`,root:`THREE`,position:`before`,minBaseLen:4},{prefix:`ELECTRO`,root:`CURRENT`,position:`before`,minBaseLen:4},{prefix:`THERMO`,root:`HEAT`,position:`before`,minBaseLen:4},{prefix:`PHOTO`,root:`LIGHT`,position:`before`,minBaseLen:4},{prefix:`HYDRO`,root:`WATER`,position:`before`,minBaseLen:4},{prefix:`ASTRO`,root:`STAR`,position:`before`,minBaseLen:4},{prefix:`CHRONO`,root:`TIME`,position:`before`,minBaseLen:4},{prefix:`PHONO`,root:`SOUND`,position:`before`,minBaseLen:4},{prefix:`HELIO`,root:`SUN`,position:`before`,minBaseLen:4},{prefix:`AERO`,root:`GAS`,position:`before`,minBaseLen:4},{prefix:`BIO`,root:`BIOLOGY`,position:`before`,minBaseLen:4},{prefix:`GEO`,root:`EARTH`,position:`before`,minBaseLen:4}],sn=new Set([`FAST`,`SLOW`,`BIG`,`SMALL`,`HEAT`,`LIGHT`,`GOOD`,`HAPPY`,`SAD`,`PURE`,`RED`,`GREEN`,`WHITE`,`SOLID`,`UP`,`UNDER`,`REAL`,`WARM`,`COLD`,`HIGH`,`LOW`,`SAFE`,`FULL`,`NIGHT`]),cn=[{suffix:`ROOMS`,root:`AREA`},{suffix:`ROOM`,root:`AREA`},{suffix:`HOUSES`,root:`HOME`},{suffix:`HOUSE`,root:`HOME`},{suffix:`YARDS`,root:`AREA`},{suffix:`YARD`,root:`AREA`},{suffix:`FIELDS`,root:`AREA`},{suffix:`FIELD`,root:`AREA`},{suffix:`GROUNDS`,root:`AREA`},{suffix:`GROUND`,root:`AREA`},{suffix:`LANDS`,root:`AREA`},{suffix:`LAND`,root:`AREA`},{suffix:`PLACES`,root:`AREA`},{suffix:`PLACE`,root:`AREA`},{suffix:`ZONES`,root:`AREA`},{suffix:`ZONE`,root:`AREA`},{suffix:`LABS`,root:`SCIENCE`},{suffix:`LAB`,root:`SCIENCE`},{suffix:`HALLS`,root:`AREA`},{suffix:`HALL`,root:`AREA`},{suffix:`BOOKS`,root:`BOOK`},{suffix:`BOOK`,root:`BOOK`},{suffix:`BOXES`,root:`SQUARE`},{suffix:`BOX`,root:`SQUARE`},{suffix:`METERS`,root:`BALANCE`},{suffix:`METRES`,root:`BALANCE`},{suffix:`METER`,root:`BALANCE`},{suffix:`METRE`,root:`BALANCE`},{suffix:`SCOPES`,root:`LOOK`},{suffix:`SCOPE`,root:`LOOK`},{suffix:`GRAPHS`,root:`GRAPH`},{suffix:`GRAPH`,root:`GRAPH`},{suffix:`GRAMS`,root:`GRAPH`},{suffix:`GRAM`,root:`GRAPH`},{suffix:`WORKS`,root:`MAKE`},{suffix:`WORK`,root:`MAKE`},{suffix:`WAYS`,root:`LINE`},{suffix:`WAY`,root:`LINE`},{suffix:`PATHS`,root:`LINE`},{suffix:`PATH`,root:`LINE`},{suffix:`TIMES`,root:`TIME`},{suffix:`TIME`,root:`TIME`}],ln={THERMO:`HEAT`,PHOTO:`LIGHT`,ELECTRO:`CURRENT`,HYDRO:`WATER`,BIO:`BIOLOGY`,GEO:`EARTH`,ASTRO:`STAR`,TELE:`STAR`,MICRO:`SMALL`,MACRO:`BIG`,PHONO:`SOUND`,CHRONO:`TIME`,OSCILLO:`CURVE`,SPEEDO:`FAST`,CHEMO:`CHEMISTRY`,AERO:`GAS`,HELIO:`SUN`,VOLT:`VOLTAGE`,AMP:`CURRENT`,BARO:`PRESSURE`,CALORI:`HEAT`,SEISMO:`EARTH`,STETHO:`SOUND`},un={0:{root:`CIRCLE`,mouth:`zero`},ZERO:{root:`CIRCLE`,mouth:`zero`},1:{root:`ONE`,mouth:`one`},ONE:{root:`ONE`,mouth:`one`},2:{root:`TWO`,mouth:`two`},TWO:{root:`TWO`,mouth:`two`},3:{root:`THREE`,mouth:`three`},THREE:{root:`THREE`,mouth:`three`},4:{root:`NUMBER`,mouth:`four`},FOUR:{root:`NUMBER`,mouth:`four`},5:{root:`NUMBER`,mouth:`five`},FIVE:{root:`NUMBER`,mouth:`five`},6:{root:`NUMBER`,mouth:`six`},SIX:{root:`NUMBER`,mouth:`six`},7:{root:`NUMBER`,mouth:`seven`},SEVEN:{root:`NUMBER`,mouth:`seven`},8:{root:`NUMBER`,mouth:`eight`},EIGHT:{root:`NUMBER`,mouth:`eight`},9:{root:`NUMBER`,mouth:`nine`},NINE:{root:`NUMBER`,mouth:`nine`},10:{root:`NUMBER`,mouth:`ten`},TEN:{root:`NUMBER`,mouth:`ten`}},dn={DAY:{root:`DAY`},DAYS:{root:`DAY`},HOUR:{root:`TIME`},HOURS:{root:`TIME`},MINUTE:{root:`TIME`},MINUTES:{root:`TIME`},SECOND:{root:`SECOND`},SECONDS:{root:`SECOND`},WEEK:{root:`TIME`},WEEKS:{root:`TIME`},MONTH:{root:`TIME`},MONTHS:{root:`TIME`},YEAR:{root:`TIME`},YEARS:{root:`TIME`},NIGHT:{root:`NIGHT`},NIGHTS:{root:`NIGHT`},TIME:{root:`AGAIN`,isFrequency:!0},TIMES:{root:`AGAIN`,isFrequency:!0}};function er(e,t,n=`compound-curated`){if(e.length<2)return null;let r=[];for(let t of e){let e=q(t);if(!e||!e.keyframes||e.keyframes.length===0)return null;r.push(e)}let i=t.trim().toUpperCase(),a=i.toLowerCase(),o=[];r.forEach((e,t)=>{let n=t===r.length-1;e.keyframes.forEach((t,r)=>{let i=r===e.keyframes.length-1,s=!n&&i?.2:void 0;o.push(dt(e,t,{mouth:n?a:t.nmf?.mouth||e.word.toLowerCase(),holdCap:s,labelPrefix:e.gloss||e.word}))})});let s=r.map(e=>e.gloss||e.word).join(`+`),c=i.charAt(0)+i.slice(1).toLowerCase();return{id:`morph-${n}-${a}`,word:i,category:r[0].category,englishLabel:`${c} (${s})`,gloss:s,description:`UK BSL productive compound (${s}) synthesized from verified root signs with "${a}" mouthing.`,keyframes:o}}function tr(e,t,n){let r=t.trim().toUpperCase(),i=r.toLowerCase(),a=r.charAt(0)+r.slice(1).toLowerCase();return{id:`morph-${n}-${i}`,word:r,category:e.category,englishLabel:`${a} (${e.englishLabel})`,gloss:e.gloss||e.word,description:`UK BSL ${n} from root ${e.word} with "${i}" mouthing disambiguation.`,keyframes:e.keyframes.map(t=>dt(e,t,{mouth:i})),isDirectional:e.isDirectional,directionalType:e.directionalType,defaultLoci:e.defaultLoci,classifier:e.classifier,aspect:e.aspect,buoy:e.buoy}}function nr(e,t){let n=t.trim().toUpperCase(),r=n.toLowerCase(),i=n.charAt(0)+n.slice(1).toLowerCase(),a=q(`NO`),o=e.keyframes.map((t,n)=>dt(e,t,{mouth:r,eyebrows:`furrowed`,headTilt:`shake`,holdCap:n===e.keyframes.length-1?.22:void 0,labelPrefix:e.gloss||e.word}));if(a&&a.keyframes.length>0){let e=a.keyframes[a.keyframes.length-1];o.push(dt(a,e,{mouth:r,eyebrows:`furrowed`,headTilt:`shake`,holdCap:.35,labelPrefix:`NEG`}))}else{let e=o[o.length-1];o.push({...e,label:`NEG: Outward Negative Twist`,rule:`BSL Negative Incorporation: outward lateral twist with simultaneous head-shake and furrowed brows`,targetTip:{x:e.targetTip.x+28,y:e.targetTip.y,z:e.targetTip.z+10},targetKnuckle:{x:e.targetKnuckle.x+24,y:e.targetKnuckle.y,z:e.targetKnuckle.z+8},targetWrist:{x:e.targetWrist.x+20,y:e.targetWrist.y,z:e.targetWrist.z+6},shape:`flat`,palm:`out`,hold:.35,ease:`ease-out`,nmf:{eyebrows:`furrowed`,headTilt:`shake`,mouth:r}})}let s=e.gloss||e.word;return{id:`morph-neg-${r}`,word:n,category:e.category,englishLabel:`${i} (NEG ${e.englishLabel})`,gloss:`NEG(${s})`,description:`UK BSL negative incorporation on ${s} with furrowed brows, head-shake, and "${r}" mouthing.`,keyframes:o}}function rr(e){if(!e||e.length<2)return null;let t=q(e);if(t)return{sign:t,rootWord:t.word};let n=en[e];if(n){let e=q(n);if(e)return{sign:e,rootWord:e.word}}return null}function ir(e){let t=en[e];if(t){let n=q(t);if(n){let t=tr(n,e,`derivation`);return{sign:t,rule:`derivation`,roots:[n.word],gloss:t.gloss,nmfOverride:{mouth:e.toLowerCase()}}}}for(let{suffix:t,replace:n,rule:r}of rn){if(!e.endsWith(t))continue;let i=e.slice(0,e.length-t.length)+(n||``);if(i.length<3)continue;let a=[i];i.endsWith(`E`)||a.push(`${i}E`),i.length>=4&&i[i.length-1]===i[i.length-2]&&a.push(i.slice(0,-1));for(let t of a){let n=q(t);if(n){let t=tr(n,e,r);return{sign:t,rule:r,roots:[n.word],gloss:t.gloss,nmfOverride:{mouth:e.toLowerCase()}}}}}return null}function ar(e){if(e.length>=7&&e.endsWith(`LESS`)){let t=e.slice(0,-4),n=rr(t)||(t.length>=4?(()=>{let e=tn[t];if(!e)return null;let n=er(e,t,`compound-curated`);return n?{sign:n,rootWord:n.gloss}:null})():null);if(n){let t=nr(n.sign,e);return{sign:t,rule:`negative-incorporation`,roots:[n.rootWord,`NO`],gloss:t.gloss,nmfOverride:{eyebrows:`furrowed`,headTilt:`shake`,mouth:e.toLowerCase()}}}}for(let t of an){if(!e.startsWith(t)||e.length<t.length+3)continue;let n=e.slice(t.length),r=rr(n);if(!r){let e=tn[n];if(e){let t=er(e,n,`compound-curated`);t&&(r={sign:t,rootWord:t.gloss})}}if(!r){let e=ir(n);e&&(r={sign:e.sign,rootWord:e.roots[0]})}if(r){let t=nr(r.sign,e);return{sign:t,rule:`negative-incorporation`,roots:[r.rootWord,`NO`],gloss:t.gloss,nmfOverride:{eyebrows:`furrowed`,headTilt:`shake`,mouth:e.toLowerCase()}}}}return null}function or(e){if(e.length<6)return null;if(e.includes(`-`)){let t=e.split(`-`).filter(Boolean);if(t.length===2&&t[0].length>=2&&t[1].length>=2){let n=q(t[0]),r=q(t[1]);if(n&&r){let t=er([n.word,r.word],e,`compound-split`);if(t)return{sign:t,rule:`compound-split`,roots:[n.word,r.word],gloss:t.gloss,nmfOverride:{mouth:e.toLowerCase()}}}}}let t=e.replace(/[^A-Z]/g,``);if(t.length<6)return null;for(let e=3;e<=t.length-3;e++){let n=t.slice(0,e),r=t.slice(e),i=q(n);if(!i)continue;let a=q(r);if(!a||i.word===a.word)continue;let o=er([i.word,a.word],t,`compound-split`);if(o)return{sign:o,rule:`compound-split`,roots:[i.word,a.word],gloss:o.gloss,nmfOverride:{mouth:t.toLowerCase()}}}return null}function sr(e){let t=nn[e];if(!t)return null;if(t.secondRoot){let n=er([t.root,t.secondRoot],e,`number-incorporation`);if(n)return{sign:n,rule:`number-incorporation`,roots:[t.root,t.secondRoot],gloss:n.gloss,nmfOverride:{mouth:e.toLowerCase()}}}else{let n=q(t.root);if(n){let t=tr(n,e,`number-incorporation`);return{sign:t,rule:`number-incorporation`,roots:[n.word],gloss:t.gloss,nmfOverride:{mouth:e.toLowerCase()}}}}return null}function cr(){let e=q(`BODY`);return!e||e.keyframes.length===0?null:{...e,id:`morph-agent-person`,word:`PERSON`,gloss:`PERSON`,englishLabel:`Person (Agent Marker)`,keyframes:e.keyframes.map(t=>dt(e,t,{labelPrefix:`PERSON`})).map(e=>({...e,palm:`side`,shape:`flat`,baseHandMode:`mirror`}))}}function lr(e){if(!e||e.length<3)return null;let t=ln[e];if(t){let e=q(t);if(e)return e}let n=q(e);if(n)return n;let r=en[e];if(r){let e=q(r);if(e)return e}if(!e.endsWith(`E`)){let t=q(`${e}E`);if(t)return t}if(e.length>=4&&e[e.length-1]===e[e.length-2]){let t=e.slice(0,-1),n=q(t)||(en[t]?q(en[t]):null);if(n)return n}if(e.endsWith(`I`)&&e.length>=4){let t=q(`${e.slice(0,-1)}Y`);if(t)return t}return e===`SCIENT`?q(`SCIENCE`):e===`MATHEMATIC`?q(`MATHS`):e===`ELECTRIC`?q(`CURRENT`):e===`HISTOR`?q(`PAST`):e===`BAPT`?q(`BAPTISM`):null}function ur(e,t,n,r,i,a){let o=n.trim().toUpperCase(),s=o.toLowerCase(),c=[];[e,t].forEach((e,t)=>{let n=t===1;e.keyframes.forEach((t,r)=>{let a=r===e.keyframes.length-1,o=!n&&a?.2:void 0;c.push(dt(e,t,{mouth:n?s:t.nmf?.mouth||e.word.toLowerCase(),eyebrows:i?.eyebrows,headTilt:i?.headTilt,holdCap:o,labelPrefix:e.gloss||e.word}))})});let l=`${e.gloss||e.word}+${t.gloss||t.word}`,u=o.charAt(0)+o.slice(1).toLowerCase();return{sign:{id:`morph-${r}-${s}`,word:o,category:e.category,englishLabel:`${u} (${l})`,gloss:l,description:`UK BSL generative compound (${l}) synthesized via ${r} with "${s}" mouthing.`,keyframes:c,aspect:a},rule:r,roots:[e.word,t.word],gloss:l,nmfOverride:{mouth:s,...i||{}},aspect:a}}function dr(e){if(e.length>=6&&e.endsWith(`EST`)){let t=lr(e.slice(0,-3));if(t&&sn.has(t.word)){let n=q(`UP`);if(n)return ur(t,n,e,`compound-degree`,{eyebrows:`raised`},`intensive`)}}if(e.length>=5&&e.endsWith(`ER`)){let t=lr(e.slice(0,-2));if(t&&sn.has(t.word)){let n=q(`MORE`);if(n)return ur(t,n,e,`compound-degree`)}}return null}function ei(e){let t=e.length>=6&&e.endsWith(`S`)?e.slice(0,-1):e;for(let n of[`IAN`,`IST`,`ER`,`OR`]){if(!t.endsWith(n)||t.length<n.length+3)continue;let r=lr(t.slice(0,t.length-n.length));if(!r||n===`ER`&&sn.has(r.word)||[`TEACHER`,`PUPIL`,`FRIEND`,`PRIEST`,`BISHOP`,`KING`,`BABY`,`BOY`,`GIRL`,`MUM`,`DAD`].includes(r.word))continue;let i=cr();if(i)return ur(r,i,e,`compound-agent`)}return null}function ti(e){if(e.length<6)return null;let t=e.replace(/-/g,``);for(let{suffix:n,root:r}of cn){if(!t.endsWith(n))continue;let i=t.slice(0,t.length-n.length);if(i.length<3)continue;let a=lr(i);if(!a&&tn[i]&&(a=q(tn[i][0])),!a)continue;let o=q(r);if(o&&a.word!==o.word)return ur(a,o,e,`compound-place-instrument`)}return null}function ni(e){if(e.length<5)return null;let t=e.replace(/-/g,``);for(let{prefix:n,root:r,position:i,minBaseLen:a}of on){if(!t.startsWith(n))continue;let o=t.slice(n.length);if(o.length<a)continue;let s=lr(o);if(!s&&tn[o]&&(s=q(tn[o][0])),!s){let e=ir(o);e&&(s=q(e.roots[0])||e.sign)}if(!s)continue;let c=q(r);if(c&&c.word!==s.word)return i===`before`?ur(c,s,e,`compound-prefix`):ur(s,c,e,`compound-prefix`)}return null}function ri(e,t){if(!e||!t)return null;let n=e.trim().toUpperCase().replace(/[^A-Z0-9-]/g,``),r=t.trim().toUpperCase().replace(/[^A-Z-]/g,``);if(!n||!r)return null;let i=dn[r];if(!i)return null;let a=null,o=n.toLowerCase();if(un[n]?(a=un[n].root,o=un[n].mouth):/^\d{1,3}$/.test(n)&&(a=`NUMBER`,o=n),!a)return null;let s=q(a),c=q(i.root);if(!s||!c)return null;let l=`${o} ${r.toLowerCase()}`,u=ur(s,c,`${n}_${r}`,`number-time-incorporation`,{mouth:l},i.isFrequency?`habitual`:void 0);return u.sign.word=`${n} ${r}`,u.sign.englishLabel=`${e} ${t} (${u.gloss})`,u}function ii(e){if(!e||typeof e!=`string`)return null;let t=e.trim().toUpperCase().replace(/[^A-Z-]/g,``);if(t.length<2)return null;let n=sr(t);if(n)return n;let r=tn[t];if(r){let e=er(r,t,`compound-curated`);if(e)return{sign:e,rule:`compound-curated`,roots:[...r],gloss:e.gloss,nmfOverride:{mouth:t.toLowerCase()}}}let i=en[t];if(i){let e=q(i);if(e){let n=tr(e,t,`derivation`);return{sign:n,rule:`derivation`,roots:[e.word],gloss:n.gloss,nmfOverride:{mouth:t.toLowerCase()}}}}return dr(t)||ei(t)||ti(t)||ni(t)||ir(t)||ar(t)||or(t)||null}var ai={ME:{id:`ME`,label:`1st Person (Signer)`,coords:{x:20,y:30,z:15},elevation:`mid`},YOU:{id:`YOU`,label:`2nd Person (Addressee)`,coords:{x:0,y:-20,z:65},elevation:`mid`},LOCUS_A:{id:`LOCUS_A`,label:`3rd Person (Locus A - Far Left)`,coords:{x:-60,y:-10,z:35},elevation:`mid`},LOCUS_B:{id:`LOCUS_B`,label:`3rd Person (Locus B - Far Right)`,coords:{x:60,y:-10,z:35},elevation:`mid`},LOCUS_C:{id:`LOCUS_C`,label:`3rd Person (Locus C - Mid Left)`,coords:{x:-35,y:-15,z:45},elevation:`mid`},LOCUS_D:{id:`LOCUS_D`,label:`3rd Person (Locus D - Mid Right)`,coords:{x:35,y:-15,z:45},elevation:`mid`},LOCUS_E:{id:`LOCUS_E`,label:`3rd Person (Locus E - Near Left)`,coords:{x:-50,y:15,z:25},elevation:`low`},LOCUS_F:{id:`LOCUS_F`,label:`3rd Person (Locus F - Near Right)`,coords:{x:50,y:15,z:25},elevation:`low`},LOCUS_HIGH:{id:`LOCUS_HIGH`,label:`Hierarchical Superior (Divine / Authority / High)`,coords:{x:0,y:-45,z:50},elevation:`high`},LOCUS_LOW:{id:`LOCUS_LOW`,label:`Hierarchical Subordinate (Earthly / Low)`,coords:{x:0,y:35,z:20},elevation:`low`}},oi=new Set([`YESTERDAY`,`TODAY`,`TOMORROW`,`NOW`,`MORNING`,`AFTERNOON`,`NIGHT`,`PAST`,`FUTURE`,`BEFORE`,`AFTER`,`ALWAYS`,`NEVER`,`LAST-WEEK`,`NEXT-WEEK`,`SOON`,`LATER`,`DAILY`,`EARLY`]),si=new Set([`WHAT`,`WHERE`,`WHO`,`WHY`,`WHEN`,`HOW`,`WHICH`]),ci=new Set([`DO`,`DOES`,`DID`,`ARE`,`IS`,`AM`,`CAN`,`COULD`,`WILL`,`WOULD`,`HAVE`,`HAS`,`HAD`,`SHOULD`,`MAY`,`MIGHT`]),li=new Set([`NOT`,`NO`,`DON'T`,`DOESN'T`,`DIDN'T`,`NEVER`,`CANNOT`,`CAN'T`,`WON'T`,`NONE`,`NOTHING`,`NOWHERE`,`ISN'T`,`AREN'T`,`WASN'T`,`WEREN'T`]),ui={GIVE:`give`,GIVES:`give`,GIVING:`give`,GAVE:`give`,TEACH:`teach`,TEACHES:`teach`,TEACHING:`teach`,TAUGHT:`teach`,BLESS:`bless`,BLESSES:`bless`,BLESSING:`bless`,BLESSED:`bless`,SHOW:`show`,SHOWS:`show`,SHOWING:`show`,SHOWED:`show`,HELP:`help`,HELPS:`help`,HELPING:`help`,HELPED:`help`,SEND:`send`,SENDS:`send`,SENDING:`send`,SENT:`send`,INVITE:`invite`,INVITES:`invite`,INVITING:`invite`,INVITED:`invite`},di=new Set(`GIVE.GIVES.GIVING.GAVE.TEACH.TEACHES.TEACHING.TAUGHT.BLESS.BLESSES.BLESSING.BLESSED.ASK.ASKS.ASKING.ASKED.TELL.TELLS.TELLING.TOLD.SHOW.SHOWS.SHOWING.SHOWED.HELP.HELPS.HELPING.HELPED.EXPLAIN.EXPLAINS.EXPLAINING.EXPLAINED.LOOK.LOOKS.LOOKING.LOOKED.SEND.SENDS.SENDING.SENT.PAY.PAYS.PAYING.PAID.INVITE.INVITES.INVITING.INVITED`.split(`.`)),ea=new Set(`THE.A.AN.IS.ARE.AM.WAS.WERE.BE.BEEN.BEING.OF.TO.IN.ON.AT.IT.ITS.THAT.THIS.THESE.THOSE.WITH.AS.FOR.BY.FROM.AND.BUT.OR.NOR.SO.YET.DO.DOES.DID.WILL.WOULD.SHALL.SHOULD.HAVE.HAS.HAD`.split(`.`)),ta=new Set([`I`,`ME`,`MY`,`MINE`,`MYSELF`]),na=new Set([`YOU`,`YOUR`,`YOURS`,`YOURSELF`]),ra=new Set([`HE`,`HIM`,`HIS`,`SHE`,`HER`,`HERS`,`THEY`,`THEM`,`THEIR`]),ia=new Set([`GOD`,`JESUS`,`CHRIST`,`LORD`,`HEAVEN`,`SPIRIT`,`CREATOR`,`ALMIGHTY`]),aa=new Set([`EARTH`,`GROUND`,`HELL`]),oa={EASILY:`mm`,SMOOTHLY:`mm`,NORMALLY:`mm`,CALMLY:`mm`,STEADILY:`mm`,CONTINUOUSLY:`mm`,CARELESSLY:`th`,CLUMSILY:`th`,ACCIDENTALLY:`th`,RANDOMLY:`th`,CAREFULLY:`pursed`,PRECISELY:`pursed`,EXACTLY:`pursed`,STRICTLY:`pursed`,DELIBERATELY:`pursed`,MASSIVELY:`puffed-cheeks`,ENORMOUSLY:`puffed-cheeks`,HEAVILY:`puffed-cheeks`,VASTLY:`puffed-cheeks`,STRONG:`tight-lips`,DETERMINED:`tight-lips`,FOCUSED:`f-mouth`,INTENSE:`f-mouth`},sa={WALK:`proform-v`,WALKS:`proform-v`,WALKING:`proform-v`,WALKED:`proform-v`,STRIDE:`proform-v`,STRIDING:`proform-v`,STRIDED:`proform-v`,JUMP:`proform-v`,JUMPING:`proform-v`,JUMPED:`proform-v`,LIMP:`proform-v`,LIMPING:`proform-v`,APPROACH:`proform-1`,APPROACHING:`proform-1`,APPROACHED:`proform-1`,DRIVE:`proform-b`,DRIVING:`proform-b`,DROVE:`proform-b`,FLY:`proform-b`,FLYING:`proform-b`,FLEW:`proform-b`,SAIL:`proform-b`,SAILING:`proform-b`,SAILED:`proform-b`,ACCELERATE:`proform-b`,ACCELERATES:`proform-b`,ACCELERATED:`proform-b`,ACCELERATING:`proform-b`,CHALICE:`handling-cup`,VESSEL:`proform-c`,CUP:`proform-c`,ELEVATE:`proform-c`,ELEVATING:`proform-c`,ELEVATED:`proform-c`,READ:`handling-book`,READING:`handling-book`,WRITE:`handling-pen`,WRITING:`handling-pen`},ca={STEADILY:`durative`,CONTINUOUSLY:`durative`,SLOWLY:`durative`,HOURS:`durative`,ENDLESSLY:`durative`,OFTEN:`habitual`,REGULARLY:`habitual`,DAILY:`habitual`,REPEATEDLY:`habitual`,SUDDENLY:`intensive`,SHARPLY:`intensive`,FAST:`intensive`,QUICKLY:`intensive`,INTENSELY:`intensive`,FORCEFULLY:`intensive`,STARTING:`inceptive`,BEGINNING:`inceptive`};function la(e,t={}){let n=t.fromLocus||`LOCUS_A`,r=t.toLocus||`LOCUS_B`,i=t.aspect||`neutral`,a=ai[n]?.coords||{x:-45,y:15,z:25},o=ai[r]?.coords||{x:45,y:15,z:25},s=`CL:${e.toUpperCase()}[${n}→${r}${i===`neutral`?``:`:${i.toUpperCase()}`}]`,c=[];switch(e){case`proform-v`:if(s=`CL:V[${n}→${r}${i===`neutral`?``:`:${i.toUpperCase()}`}]`,i===`durative`){c.push({label:`CL:V • Prep & Initial Step`,rule:`Inverted V hand lifts at origin locus`,targetTip:{x:a.x,y:a.y-10,z:a.z},targetKnuckle:{x:a.x+20,y:a.y+15,z:a.z-10},targetWrist:{x:a.x+50,y:a.y+50,z:a.z-25},shape:`v`,palm:`down`,hold:80,ease:`ease-out`,nmf:{eyebrows:`neutral`,mouth:`mm`}});let e=a.x+(o.x-a.x)*.33,t=a.x+(o.x-a.x)*.66;c.push({label:`CL:V • Mid Stride Step 1`,rule:`First leg extends forward along trajectory`,targetTip:{x:e,y:a.y+5,z:a.z+5},targetKnuckle:{x:e+20,y:a.y+30,z:a.z-5},targetWrist:{x:e+50,y:a.y+65,z:a.z-20},shape:`v`,palm:`down`,ease:`linear`,nmf:{eyebrows:`neutral`,mouth:`mm`}}),c.push({label:`CL:V • Mid Stride Step 2`,rule:`Second leg follows through with steady cadence`,targetTip:{x:t,y:a.y-5,z:a.z+8},targetKnuckle:{x:t+20,y:a.y+20,z:a.z-2},targetWrist:{x:t+50,y:a.y+55,z:a.z-18},shape:`v`,palm:`down`,ease:`linear`,nmf:{eyebrows:`neutral`,mouth:`mm`}}),c.push({label:`CL:V • Settle at Destination`,rule:`Both legs plant at target destination locus`,targetTip:{x:o.x,y:o.y,z:o.z},targetKnuckle:{x:o.x+20,y:o.y+25,z:o.z-10},targetWrist:{x:o.x+50,y:o.y+60,z:o.z-25},shape:`v`,palm:`down`,hold:150,ease:`snap`,nmf:{eyebrows:`neutral`,mouth:`mm`}})}else i===`intensive`?(c.push({label:`CL:V • Tense Gather at Origin`,rule:`Legs coiled at origin locus with tension`,targetTip:{x:a.x,y:a.y-15,z:a.z-5},targetKnuckle:{x:a.x+20,y:a.y+10,z:a.z-15},targetWrist:{x:a.x+50,y:a.y+45,z:a.z-30},shape:`v`,palm:`down`,hold:250,ease:`ease-out`,nmf:{eyebrows:`furrowed`,mouth:`tight-lips`}}),c.push({label:`CL:V • Explosive Leap / Sprint`,rule:`Sudden burst across spatial plane`,targetTip:{x:a.x+(o.x-a.x)*.7,y:a.y-25,z:a.z+15},targetKnuckle:{x:a.x+(o.x-a.x)*.7+20,y:a.y,z:a.z+5},targetWrist:{x:a.x+(o.x-a.x)*.7+50,y:a.y+35,z:a.z-10},shape:`v`,palm:`down`,ease:`snap`,nmf:{eyebrows:`furrowed`,mouth:`tight-lips`}}),c.push({label:`CL:V • Rigid Sudden Stop`,rule:`Instant snap halt at destination`,targetTip:{x:o.x,y:o.y,z:o.z},targetKnuckle:{x:o.x+20,y:o.y+25,z:o.z-10},targetWrist:{x:o.x+50,y:o.y+60,z:o.z-25},shape:`v`,palm:`down`,hold:200,ease:`snap`,nmf:{eyebrows:`neutral`,mouth:`tight-lips`,headTilt:`nod`}})):(c.push({label:`CL:V • Depart Locus`,rule:`Inverted V departs origin locus`,targetTip:{x:a.x,y:a.y,z:a.z},targetKnuckle:{x:a.x+20,y:a.y+25,z:a.z-10},targetWrist:{x:a.x+50,y:a.y+60,z:a.z-25},shape:`v`,palm:`down`,ease:`ease-out`}),c.push({label:`CL:V • Arrive Locus`,rule:`Inverted V lands at destination locus`,targetTip:{x:o.x,y:o.y,z:o.z},targetKnuckle:{x:o.x+20,y:o.y+25,z:o.z-10},targetWrist:{x:o.x+50,y:o.y+60,z:o.z-25},shape:`v`,palm:`down`,hold:120,ease:`snap`}));break;case`proform-b`:s=`CL:B[${n}→${r}${i===`neutral`?``:`:${i.toUpperCase()}`}]`,i===`intensive`?(c.push({label:`CL:B • Vehicle Static Hold`,rule:`Flat hand held primed at start locus`,targetTip:{x:a.x,y:a.y,z:a.z},targetKnuckle:{x:a.x+25,y:a.y+15,z:a.z-5},targetWrist:{x:a.x+65,y:a.y+40,z:a.z-15},shape:`flat`,palm:`down`,hold:200,ease:`ease-out`,nmf:{eyebrows:`furrowed`,mouth:`tight-lips`}}),c.push({label:`CL:B • Sudden Acceleration & Halt`,rule:`Rapid forward zoom terminating with sharp stop`,targetTip:{x:o.x,y:o.y,z:o.z},targetKnuckle:{x:o.x+25,y:o.y+15,z:o.z-5},targetWrist:{x:o.x+65,y:o.y+40,z:o.z-15},shape:`flat`,palm:`down`,hold:250,ease:`snap`,nmf:{eyebrows:`neutral`,mouth:`puffed-cheeks`,headTilt:`nod`}})):(c.push({label:`CL:B • Depart Origin`,rule:`Flat hand glides forward representing vehicle motion`,targetTip:{x:a.x,y:a.y,z:a.z},targetKnuckle:{x:a.x+25,y:a.y+15,z:a.z-5},targetWrist:{x:a.x+65,y:a.y+40,z:a.z-15},shape:`flat`,palm:`down`,ease:`linear`,nmf:{mouth:i===`durative`?`mm`:`neutral`}}),c.push({label:`CL:B • Arrive Destination`,rule:`Vehicle comes to rest at target locus`,targetTip:{x:o.x,y:o.y,z:o.z},targetKnuckle:{x:o.x+25,y:o.y+15,z:o.z-5},targetWrist:{x:o.x+65,y:o.y+40,z:o.z-15},shape:`flat`,palm:`down`,hold:120,ease:`snap`,nmf:{mouth:i===`durative`?`mm`:`neutral`}}));break;case`proform-c`:{s=`CL:C[${n||`LOCUS_HIGH`}]`;let e=ai.LOCUS_HIGH.coords.y;c.push({label:`CL:C • Frame Cylindrical Vessel`,rule:`C-handshape grasps perimeter of vessel at chest height`,targetTip:{x:0,y:-10,z:35},targetKnuckle:{x:25,y:15,z:25},targetWrist:{x:60,y:55,z:10},shape:`c-shape`,palm:`side`,ease:`ease-out`,nmf:{mouth:`pursed`}}),c.push({label:`CL:C • Elevate to High Register`,rule:`Vessel is elevated upward to divine plane`,targetTip:{x:0,y:e,z:45},targetKnuckle:{x:25,y:e+25,z:35},targetWrist:{x:60,y:e+65,z:20},shape:`c-shape`,palm:`side`,hold:250,ease:`snap`,nmf:{eyebrows:`raised`,mouth:`pursed`}});break}case`handling-cup`:{s=`CL:HANDLING[CHALICE]`;let e=ai.LOCUS_HIGH.coords.y;c.push({label:`Handling Chalice • Two-Handed Grip at Altar`,rule:`Both hands clasp chalice stem and base reverently`,targetTip:{x:0,y:10,z:35},targetKnuckle:{x:25,y:35,z:25},targetWrist:{x:55,y:70,z:10},shape:`c-shape`,baseHandMode:`override`,baseHandOverride:{shiftX:-30,shiftY:0,shiftZ:0},ease:`ease-out`,nmf:{mouth:`pursed`}}),c.push({label:`Handling Chalice • Reverent Elevation`,rule:`Both hands elevate the sacred chalice toward heaven`,targetTip:{x:0,y:e,z:45},targetKnuckle:{x:25,y:e+25,z:35},targetWrist:{x:55,y:e+60,z:20},shape:`c-shape`,baseHandMode:`override`,baseHandOverride:{shiftX:-30,shiftY:0,shiftZ:0},hold:300,ease:`snap`,nmf:{eyebrows:`raised`,mouth:`pursed`}});break}case`handling-book`:s=`CL:HANDLING[BOOK]`,c.push({label:`Handling Book • Open Scripture`,rule:`Both open flat hands side-by-side simulate open book pages`,targetTip:{x:15,y:0,z:30},targetKnuckle:{x:45,y:20,z:20},targetWrist:{x:80,y:55,z:5},shape:`flat`,palm:`up`,baseHandMode:`mirror`,hold:200,ease:`ease-out`,nmf:{mouth:`book`}});break;case`proform-claw`:s=`CL:CLAW[${n||`LOCUS_C`}]`,c.push({label:`CL:Claw • Grasp Spherical Entity`,rule:`Curved claw handshape encloses spherical particle/cell`,targetTip:{x:a.x,y:a.y,z:a.z+10},targetKnuckle:{x:a.x+25,y:a.y+20,z:a.z},targetWrist:{x:a.x+60,y:a.y+50,z:a.z-15},shape:`claw`,palm:`down`,hold:160,ease:`ease-out`,nmf:{mouth:`mm`}});break;default:s=`CL:1[${n}→${r}]`,c.push({label:`CL:1 • Upright Person Path Departure`,rule:`Single index finger represents person standing/departing`,targetTip:{x:a.x,y:a.y-20,z:a.z},targetKnuckle:{x:a.x+15,y:a.y+10,z:a.z-10},targetWrist:{x:a.x+45,y:a.y+45,z:a.z-20},shape:`point`,palm:`in`,ease:`ease-out`}),c.push({label:`CL:1 • Upright Person Path Arrival`,rule:`Person path arrives at target locus`,targetTip:{x:o.x,y:o.y-20,z:o.z},targetKnuckle:{x:o.x+15,y:o.y+10,z:o.z-10},targetWrist:{x:o.x+45,y:o.y+45,z:o.z-20},shape:`point`,palm:`in`,hold:120,ease:`snap`})}return{id:`cl-${e}-${i}`,word:`CL:${e.toUpperCase()}`,category:`classifier`,englishLabel:`Classifier Predicate (${e})`,gloss:s,description:`Level 6 Classifier Predicate with ${i} temporal aspect modulation`,keyframes:c,classifier:{type:e,aspect:i,fromLocus:n,toLocus:r,manner:t.manner,entityLabel:t.entityLabel},aspect:i}}function ua(e){let t=e.toLowerCase().trim();return/(layer|membrane|wall|surface|barrier|plate|stratum|boundary|sheet|horizon|car|vehicle|glide|flow)/i.test(t)?{type:`proform-b`,options:{aspect:`durative`}}:/(cylinder|tube|vessel|beaker|pipe|chamber|piston|conduit|column|container)/i.test(t)?{type:`proform-c`}:/(chalice|cup|goblet|ciborium|paten)/i.test(t)?{type:`handling-cup`}:/(book|bible|gospel|scripture|text|scroll|pages)/i.test(t)?{type:`handling-book`}:/(walk|step|stride|run|person|child|disciple|travel|approach|depart)/i.test(t)?{type:`proform-v`,options:{aspect:`durative`}}:/(ray|beam|trajectory|vector|line|axis|pointer|path)/i.test(t)?{type:`proform-1`}:/(particle|molecule|atom|cell|nucleus|sphere|globule|vesicle|core|body|planet)/i.test(t)?{type:`proform-claw`}:null}function da(e,t,n){let r=e.keyframes;if(!r||r.length===0)return[];let i=n.x-t.x,a=n.y-t.y,o=n.z-t.z;return r.map((e,n)=>{let s=n/Math.max(1,r.length-1),c={x:t.x+i*s,y:t.y+a*s,z:t.z+o*s},l=e.targetTip,u=e.targetKnuckle,d=e.targetWrist,f={x:u.x-l.x,y:u.y-l.y,z:u.z-l.z},p={x:d.x-l.x,y:d.y-l.y,z:d.z-l.z};return{...e,targetTip:{x:c.x,y:c.y,z:c.z},targetKnuckle:{x:c.x+f.x,y:c.y+f.y,z:c.z+f.z},targetWrist:{x:c.x+p.x,y:c.y+p.y,z:c.z+p.z}}})}function eo(e,t={}){let n=t.fromLocus||(e===`bless`?`LOCUS_HIGH`:`ME`),r=t.toLocus||(e===`invite`?`ME`:`YOU`),i=t.aspect||`neutral`,a=ai[n]?.coords||{x:20,y:30,z:15},o=ai[r]?.coords||{x:0,y:-20,z:65},s=o.x-a.x,c=o.y-a.y,l=o.z-a.z,u={x:a.x+s*.5,y:a.y+c*.5-10,z:a.z+l*.5},d=`${e.toUpperCase()}[${n}→${r}${i===`neutral`?``:`:${i.toUpperCase()}`}]`,f=[];switch(e){case`give`:f.push({label:`GIVE • Origin [${n}]`,rule:`Open cupped/flat hand gathers at origin locus`,targetTip:{x:a.x,y:a.y,z:a.z},targetKnuckle:{x:a.x+20,y:a.y+15,z:a.z-10},targetWrist:{x:a.x+50,y:a.y+45,z:a.z-25},shape:`flat`,palm:`up`,hold:i===`intensive`?200:100,ease:`ease-out`,nmf:{eyebrows:`neutral`,mouth:`give`}}),i===`durative`&&f.push({label:`GIVE • Mid Extension`,rule:`Continuous smooth glide across discourse space`,targetTip:{x:u.x,y:u.y,z:u.z},targetKnuckle:{x:u.x+20,y:u.y+15,z:u.z-10},targetWrist:{x:u.x+50,y:u.y+45,z:u.z-25},shape:`flat`,palm:`up`,hold:80,ease:`smooth`,nmf:{eyebrows:`neutral`,mouth:`mm`}}),f.push({label:`GIVE • Deliver to [${r}]`,rule:`Hand extends forward offering to destination locus`,targetTip:{x:o.x,y:o.y,z:o.z},targetKnuckle:{x:o.x+20,y:o.y+15,z:o.z-10},targetWrist:{x:o.x+50,y:o.y+45,z:o.z-25},shape:`flat`,palm:`up`,hold:160,ease:i===`intensive`?`snap`:`ease-out`,nmf:{eyebrows:`neutral`,mouth:`give`,headTilt:`nod`}});break;case`teach`:f.push({label:`TEACH • Gather Wisdom at [${n}]`,rule:`Clawed / pinched hand gathers wisdom from mind or origin locus`,targetTip:{x:a.x,y:a.y-25,z:a.z},targetKnuckle:{x:a.x+25,y:a.y-5,z:a.z-10},targetWrist:{x:a.x+55,y:a.y+25,z:a.z-20},shape:`claw`,palm:`out`,hold:120,ease:`ease-out`,nmf:{eyebrows:`raised`,mouth:`teach`}}),f.push({label:`TEACH • Impart Wisdom to [${r}]`,rule:`Hand opens and projects knowledge outward toward learner locus`,targetTip:{x:o.x,y:o.y,z:o.z},targetKnuckle:{x:o.x+25,y:o.y+20,z:o.z-10},targetWrist:{x:o.x+55,y:o.y+45,z:o.z-25},shape:`spread`,palm:`out`,hold:180,ease:`snap`,nmf:{eyebrows:`raised`,mouth:`teach`,headTilt:`nod`}});break;case`bless`:f.push({label:`BLESS • Divine Origin [${n}]`,rule:`Open hand hovers at hierarchical high locus in sacred poise`,targetTip:{x:a.x,y:a.y,z:a.z},targetKnuckle:{x:a.x+20,y:a.y+20,z:a.z-10},targetWrist:{x:a.x+45,y:a.y+50,z:a.z-25},shape:`flat`,palm:`down`,hold:180,ease:`ease-out`,baseHandMode:`base-hold`,baseHandOverride:{palm:{x:-20,y:10,z:20}},nmf:{eyebrows:`raised`,mouth:`bless`}}),f.push({label:`BLESS • Sanctifying Arc`,rule:`Hand descends gracefully in sacred arc spreading divine blessing`,targetTip:{x:u.x,y:u.y+5,z:u.z},targetKnuckle:{x:u.x+20,y:u.y+25,z:u.z-10},targetWrist:{x:u.x+45,y:u.y+55,z:u.z-25},shape:`spread`,palm:`down`,hold:100,ease:`smooth`,baseHandMode:`base-hold`,nmf:{eyebrows:`raised`,mouth:`bless`}}),f.push({label:`BLESS • Bestow Grace on [${r}]`,rule:`Hand settles over recipient locus with profound peace and reverent nod`,targetTip:{x:o.x,y:o.y+10,z:o.z},targetKnuckle:{x:o.x+20,y:o.y+30,z:o.z-10},targetWrist:{x:o.x+50,y:o.y+60,z:o.z-25},shape:`flat`,palm:`down`,hold:240,ease:`smooth`,baseHandMode:`base-hold`,nmf:{eyebrows:`raised`,mouth:`bless`,headTilt:`nod`}});break;case`show`:f.push({label:`SHOW • Present onto Palette [${n}]`,rule:`Dominant index indicates onto non-dominant base-hold palette`,targetTip:{x:a.x,y:a.y,z:a.z},targetKnuckle:{x:a.x+20,y:a.y+15,z:a.z-10},targetWrist:{x:a.x+50,y:a.y+45,z:a.z-25},shape:`point`,palm:`out`,baseHandMode:`base-hold`,baseHandOverride:{palm:{x:a.x-15,y:a.y+10,z:a.z}},hold:120,ease:`ease-out`,nmf:{eyebrows:`raised`,mouth:`show`}}),f.push({label:`SHOW • Display Forward to [${r}]`,rule:`Both hands present display object forward to destination locus`,targetTip:{x:o.x,y:o.y,z:o.z},targetKnuckle:{x:o.x+20,y:o.y+15,z:o.z-10},targetWrist:{x:o.x+50,y:o.y+45,z:o.z-25},shape:`point`,palm:`out`,hold:160,ease:`snap`,baseHandMode:`base-hold`,nmf:{eyebrows:`raised`,mouth:`show`,headTilt:`nod`}});break;case`help`:f.push({label:`HELP • Support at Origin [${n}]`,rule:`Non-dominant flat hand supports dominant fist under base`,targetTip:{x:a.x,y:a.y,z:a.z},targetKnuckle:{x:a.x+20,y:a.y+15,z:a.z-10},targetWrist:{x:a.x+50,y:a.y+45,z:a.z-25},shape:`fist`,palm:`in`,baseHandMode:`base-hold`,baseHandOverride:{palm:{x:a.x,y:a.y+15,z:a.z}},hold:130,ease:`ease-out`,nmf:{eyebrows:`neutral`,mouth:`help`}}),f.push({label:`HELP • Uplift Forward to [${r}]`,rule:`Hands lift together pushing assistance towards recipient locus`,targetTip:{x:o.x,y:o.y,z:o.z},targetKnuckle:{x:o.x+20,y:o.y+15,z:o.z-10},targetWrist:{x:o.x+50,y:o.y+45,z:o.z-25},shape:`fist`,palm:`in`,hold:180,ease:`ease-out`,baseHandMode:`base-hold`,nmf:{eyebrows:`neutral`,mouth:`help`,headTilt:`nod`}});break;case`send`:f.push({label:`SEND • Prepared at [${n}]`,rule:`Flat hand held palm inward close to origin locus`,targetTip:{x:a.x,y:a.y,z:a.z},targetKnuckle:{x:a.x+20,y:a.y+15,z:a.z-10},targetWrist:{x:a.x+50,y:a.y+45,z:a.z-25},shape:`flat`,palm:`in`,hold:110,ease:`ease-in`,nmf:{eyebrows:`neutral`,mouth:`send`}}),f.push({label:`SEND • Dispatch to [${r}]`,rule:`Hand thrusts decisively toward target locus releasing transmission`,targetTip:{x:o.x,y:o.y,z:o.z},targetKnuckle:{x:o.x+20,y:o.y+15,z:o.z-10},targetWrist:{x:o.x+50,y:o.y+45,z:o.z-25},shape:`flat`,palm:`out`,hold:170,ease:`snap`,nmf:{eyebrows:`raised`,mouth:`send`,headTilt:`nod`}});break;case`invite`:f.push({label:`INVITE • Extended to [${n}]`,rule:`Open hand extends invitingly toward foreign locus`,targetTip:{x:a.x,y:a.y,z:a.z},targetKnuckle:{x:a.x+20,y:a.y+15,z:a.z-10},targetWrist:{x:a.x+50,y:a.y+45,z:a.z-25},shape:`flat`,palm:`up`,hold:130,ease:`ease-out`,nmf:{eyebrows:`raised`,mouth:`invite`}}),f.push({label:`INVITE • Welcome Inward to [${r}]`,rule:`Hand draws inward in warm inviting curve toward self/host`,targetTip:{x:o.x,y:o.y,z:o.z},targetKnuckle:{x:o.x+20,y:o.y+15,z:o.z-10},targetWrist:{x:o.x+50,y:o.y+45,z:o.z-25},shape:`flat`,palm:`up`,hold:200,ease:`smooth`,nmf:{eyebrows:`raised`,mouth:`invite`,headTilt:`nod`}})}return{id:`dir-${e}-${n.toLowerCase()}-${r.toLowerCase()}`,word:e.toUpperCase(),category:e===`bless`?`faith`:`grammar`,englishLabel:`${e.toUpperCase()} (${n} → ${r})`,gloss:d,description:`Level 6 Directional Agreement Verb ${e.toUpperCase()} computed from ${n} to ${r}`,keyframes:f,isDirectional:!0,defaultLoci:{from:n,to:r},aspect:i}}function to(e){return[`PRAYING`,`PRAYS`,`PRAYED`].includes(e)?`PRAY`:[`CHURCHES`,`CHAPEL`,`SANCTUARY`].includes(e)?`CHURCH`:[`STUDENTS`,`PUPILS`,`CHILDREN`].includes(e)?`PUPIL`:[`TEACHERS`,`TEACHING`].includes(e)?`TEACHER`:[`BOOKS`,`READING`,`READS`].includes(e)?`BOOK`:[`GIVING`,`GIVES`,`GAVE`].includes(e)?`GIVE`:[`HELPING`,`HELPS`,`HELPED`].includes(e)?`HELP`:[`SHOWING`,`SHOWS`,`SHOWED`].includes(e)?`SHOW`:[`TELLING`,`TELLS`,`TOLD`].includes(e)?`TELL`:[`ASKING`,`ASKS`,`ASKED`].includes(e)?`ASK`:[`EXPLAINING`,`EXPLAINS`,`EXPLAINED`].includes(e)?`EXPLAIN`:[`LOOKING`,`LOOKS`,`LOOKED`].includes(e)?`LOOK`:[`UNDERSTANDING`,`UNDERSTOOD`].includes(e)?`UNDERSTAND`:[`LOVES`,`LOVING`,`LOVED`].includes(e)?`LOVE`:[`STARTING`,`STARTS`,`STARTED`].includes(e)?`START`:[`STOPPING`,`STOPS`,`STOPPED`].includes(e)?`STOP`:[`FINISHING`,`FINISHES`,`FINISHED`].includes(e)?`FINISH`:[`QUESTIONS`].includes(e)?`WHAT`:e}function no(e,t){let n=typeof t==`string`?t:t?.mode||`bsl-natural`,r=(e||``).trim(),i={ME:{...ai.ME},YOU:{...ai.YOU},LOCUS_A:{...ai.LOCUS_A},LOCUS_B:{...ai.LOCUS_B},LOCUS_C:{...ai.LOCUS_C},LOCUS_D:{...ai.LOCUS_D},LOCUS_E:{...ai.LOCUS_E},LOCUS_F:{...ai.LOCUS_F},LOCUS_HIGH:{...ai.LOCUS_HIGH},LOCUS_LOW:{...ai.LOCUS_LOW}};if(!r)return{originalText:``,mode:n,sentenceType:`statement`,tokens:[],glossSequence:``,activeLoci:i,nmfSummary:{eyebrows:`neutral`,headTilt:`neutral`,mouthCue:``},stream:[]};let a=r.split(/\s+/).filter(Boolean),o=r.endsWith(`?`),s=a.map(e=>e.toUpperCase().replace(/[^A-Z-]/g,``)),c=s.length>0&&(s[0]===`IF`||s[0]===`SUPPOSE`),l=s.some(e=>si.has(e)),u=s.length>0&&ci.has(s[0]),d=s.some(e=>li.has(e)),f=`statement`;if(c?f=`conditional`:l?f=`wh-question`:o||u?f=`polar-question`:d&&(f=`negation`),n===`fingerspell`||n===`asl-fingerspell`){let e=n===`asl-fingerspell`,t=[],o=[];return a.forEach((n,r)=>{let i=n.toUpperCase().replace(/[^A-Z-]/g,``);if(i){t.push({originalWord:n,cleanWord:i,gloss:i.split(``).join(`-`),role:`fingerspell`,isFingerspelled:!0});for(let t of i)if(e){let e=tt(t);e.length>0&&e.forEach(e=>o.push({...e,baseHandMode:`rest`}))}else C[t]&&o.push(C[t]);r<a.length-1&&o.push({letter:` `,label:`Word Boundary`,rule:`Neutral transition between words`,isVowel:!1,targetTip:b,targetKnuckle:x,targetWrist:S,baseHandMode:`rest`})}}),{originalText:r,mode:n,sentenceType:f,tokens:t,glossSequence:t.map(e=>e.gloss).join(` `),activeLoci:i,nmfSummary:{eyebrows:`neutral`,headTilt:`neutral`,mouthCue:``},stream:o}}if(n===`sse`){let e=[],t=[];for(let n=0;n<a.length;n++){let r=a[n];if(n<a.length-1){let i=ri(r,a[n+1]);if(i){e.push({originalWord:`${r} ${a[n+1]}`,cleanWord:i.sign.word,gloss:i.gloss,role:i.aspect===`habitual`?`modifier`:`time`,sign:i.sign,nmf:i.nmfOverride,aspect:i.aspect});let o=i.sign.keyframes.length;i.sign.keyframes.forEach((e,n)=>{let r=J(i.sign,e,n,o);i.aspect&&(r.aspect=i.aspect),i.nmfOverride&&(r.nmf={...r.nmf,...i.nmfOverride}),t.push(r)}),n++;continue}}let i=r.toUpperCase().replace(/[^A-Z-]/g,``);if(!i)continue;if(ea.has(i)){e.push({originalWord:r,cleanWord:i,gloss:`(${i})`,role:`particle`});continue}let o=q(to(i))||q(i),s=o?null:ii(i),c=o||s?.sign||null;if(c){let n=s?.nmfOverride;e.push({originalWord:r,cleanWord:i,gloss:s?.gloss||c.gloss||c.word,role:`verb`,sign:c,nmf:n});let a=c.keyframes.length;c.keyframes.forEach((e,r)=>{let i=J(c,e,r,a);n&&(i.nmf={...i.nmf,...n}),t.push(i)})}else{e.push({originalWord:r,cleanWord:i,gloss:i.split(``).join(`-`),role:`fingerspell`,isFingerspelled:!0});for(let e of i)C[e]&&t.push(C[e])}n<a.length-1&&t.length>0&&t.push({letter:` `,label:`Word Boundary`,rule:`Neutral transition`,isVowel:!1,targetTip:b,targetKnuckle:x,targetWrist:S})}return{originalText:r,mode:n,sentenceType:f,tokens:e,glossSequence:e.map(e=>e.gloss).join(` `),activeLoci:i,nmfSummary:{eyebrows:f===`wh-question`?`furrowed`:f===`polar-question`?`raised`:`neutral`,headTilt:f===`negation`?`shake`:`neutral`,mouthCue:``},stream:t}}if(n===`makaton`){let e=[],t=[];for(let n=0;n<a.length;n++){let r=a[n],i=r.toUpperCase().replace(/[^A-Z-]/g,``);if(!i)continue;if(ea.has(i)){e.push({originalWord:r,cleanWord:i,gloss:`(${i.toLowerCase()})`,role:`particle`});continue}if(n<a.length-1){let o=`${i} ${a[n+1].toUpperCase().replace(/[^A-Z-]/g,``)}`,s=ce(o);if(s&&s.sign.keyframes.length>0){let{sign:i,stage:c}=s;e.push({originalWord:`${r} ${a[n+1]}`,cleanWord:o,gloss:`[S${c}] ${i.gloss||i.word}`,role:`topic`,sign:i,makatonStage:c});let l=i.keyframes.length,u=`${r} ${a[n+1]}`.toLowerCase();i.keyframes.forEach((e,n)=>{let r=J(i,e,n,l);t.push({...r,letter:i.word,label:`Makaton S${c} • ${i.englishLabel||u}`,classifier:void 0,aspect:void 0,buoy:void 0,ease:`smooth`,nmf:{eyebrows:`raised`,mouth:u,headTilt:`nod`}})}),++n<a.length-1&&t.length>0&&t.push({letter:` `,label:`Makaton Keyword Pause`,rule:`Gentle pause between core concepts`,isVowel:!1,targetTip:{...b},targetKnuckle:{...x},targetWrist:{...S},baseHandMode:`rest`,shape:`flat-closed`,palm:`in`,ease:`spring`});continue}}let o=ce(to(i))||ce(i);if(o&&o.sign.keyframes.length>0){let{sign:n,stage:a}=o;e.push({originalWord:r,cleanWord:i,gloss:`[S${a}] ${n.gloss||n.word}`,role:`topic`,sign:n,makatonStage:a});let s=n.keyframes.length;n.keyframes.forEach((e,i)=>{let o=J(n,e,i,s);t.push({...o,letter:n.word,label:`Makaton S${a} • ${n.englishLabel||r.toLowerCase()}`,classifier:void 0,aspect:void 0,buoy:void 0,ease:`smooth`,nmf:{eyebrows:`raised`,mouth:r.toLowerCase(),headTilt:`nod`}})})}else e.push({originalWord:r,cleanWord:i,gloss:`~${i.toLowerCase()}~`,role:`particle`});if(n<a.length-1&&t.length>0){let e=t[t.length-1];e&&e.letter!==` `&&t.push({letter:` `,label:`Makaton Keyword Pause`,rule:`Gentle pause between core concepts`,isVowel:!1,targetTip:{...b},targetKnuckle:{...x},targetWrist:{...S},baseHandMode:`rest`,shape:`flat-closed`,palm:`in`,ease:`spring`})}}return{originalText:r,mode:n,sentenceType:f,tokens:e,glossSequence:e.map(e=>e.gloss).join(` `),activeLoci:i,nmfSummary:{eyebrows:`raised`,headTilt:`nod`,mouthCue:r},stream:t}}let p=n===`asl-natural`,m=p?ct:q,h=[],g=[],_=[],v=[],y;for(let e=0;e<a.length;e++){let t=a[e];if(!p&&e<a.length-1){let n=ri(t,a[e+1]);if(n){n.aspect===`habitual`?v.push({raw:`${t} ${a[e+1]}`,clean:n.sign.word,lemma:n.sign.word,sign:n.sign,role:`modifier`,gloss:n.gloss,aspect:n.aspect,nmfOverride:n.nmfOverride}):h.push({originalWord:`${t} ${a[e+1]}`,cleanWord:n.sign.word,gloss:n.gloss,role:`time`,sign:n.sign,nmf:{eyebrows:`neutral`,...n.nmfOverride||{}}}),e++;continue}}let n=t.toUpperCase().replace(/[^A-Z-]/g,``);if(!n)continue;if(e<a.length-1){let r=`${n} ${a[e+1].toUpperCase().replace(/[^A-Z-]/g,``)}`,i=m(r);if(i){v.push({raw:`${t} ${a[e+1]}`,clean:r,lemma:r,sign:i,role:`topic`}),e++;continue}}if(oi.has(n)){let e=m(n)||m(to(n));h.push({originalWord:t,cleanWord:n,gloss:e?.gloss||n,role:`time`,sign:e??void 0,nmf:{eyebrows:`neutral`,mouth:n.toLowerCase()}});continue}if(si.has(n)){let e=m(n);g.push({originalWord:t,cleanWord:n,gloss:e?.gloss||n,role:`question`,sign:e??void 0,nmf:{eyebrows:`furrowed`,mouth:n.toLowerCase(),headTilt:`neutral`}});continue}if(li.has(n)){let e=m(`NOT`)||m(`NO`);_.push({originalWord:t,cleanWord:n,gloss:`NOT`,role:`negation`,sign:e??void 0,nmf:{eyebrows:`neutral`,mouth:`no`,headTilt:`shake`}});continue}if(n===`BECAUSE`||n===`SINCE`){let e=m(`WHY-RHQ`)||m(`WHY`);v.push({raw:t,clean:`WHY-RHQ`,lemma:`WHY-RHQ`,sign:e||void 0,role:`rhq`,gloss:`WHY[RHQ]`});continue}if(n===`IF`||n===`SUPPOSE`){let e=m(`SUPPOSE`)||m(`IF`);v.push({raw:t,clean:`SUPPOSE`,lemma:`SUPPOSE`,sign:e||void 0,role:`conditional`,gloss:`SUPPOSE`});continue}if(n===`THEREFORE`||n===`THUS`){let e=m(`RESULT`);v.push({raw:t,clean:`RESULT`,lemma:`RESULT`,sign:e||void 0,role:`topic`,gloss:`RESULT`});continue}if(ea.has(n)||oa[n]||ca[n])continue;let r=to(n),i=m(r)||m(n),o=`topic`,s=ta.has(n),c=na.has(n),l=ra.has(n),u=sa[n]||sa[r],d=di.has(n)||di.has(r),f=!p&&!i&&!u&&!d?ii(n):null,y=i||f?.sign||null;u?o=`classifier-predicate`:d?o=`directional-verb`:s||c||l?o=`subject`:(y?.category===`faith`||y?.category===`stem`||y?.category===`school`)&&(o=`topic`),v.push({raw:t,clean:n,lemma:r,sign:y??void 0,role:o,gloss:f?.gloss,nmfOverride:f?.nmfOverride,isPronoun1P:s,isPronoun2P:c,isPronoun3P:l})}for(let e of s)if(ca[e]){y=ca[e];break}let w;for(let e of s)if(oa[e]){w=oa[e];break}let T,E,D,O;for(let e of v)e.role===`classifier-predicate`?O=e:e.role===`directional-verb`&&(D=e);if(D||O)for(let e of v)e!==D&&e!==O&&(T?E||=e:T=e);else if(v.length===1)T=v[0];else if(v.length===2)T=v[0],E=v[1];else if(v.length>=3){let e=v[v.length-1],t=v[1];aa.has(e.clean)||ia.has(e.clean)||!t.sign?(T=v[0],t.role=`verb`,E=e):(T=v[0],E=v[1])}let k=`ME`,A=`YOU`;if(T&&(T.isPronoun1P?k=`ME`:T.isPronoun2P?k=`YOU`:ia.has(T.clean)?(k=`LOCUS_HIGH`,i.LOCUS_HIGH.assignedEntity=T.clean):aa.has(T.clean)?(k=`LOCUS_LOW`,i.LOCUS_LOW.assignedEntity=T.clean):(k=`LOCUS_A`,i.LOCUS_A.assignedEntity=T.clean)),E){if(E.isPronoun1P)A=`ME`;else if(E.isPronoun2P)A=`YOU`;else if(ia.has(E.clean))A=`LOCUS_HIGH`,i.LOCUS_HIGH.assignedEntity=E.clean;else if(aa.has(E.clean))A=`LOCUS_LOW`,i.LOCUS_LOW.assignedEntity=E.clean;else{let e=k;A=e===`LOCUS_A`?`LOCUS_B`:e===`LOCUS_B`?`LOCUS_C`:`LOCUS_A`,i[A].assignedEntity=E.clean}}if(O){let e=la(sa[O.clean]||sa[O.lemma]||`proform-v`,{fromLocus:k,toLocus:A,aspect:y||`neutral`,entityLabel:T?.clean});O.sign=e,O.classifier=e.classifier,O.aspect=y||`neutral`,O.gloss=e.gloss}if(D){let e=ui[D.clean]||ui[D.lemma];if(e){let t=eo(e,{fromLocus:k,toLocus:A,aspect:y||`neutral`});D.sign=t,D.gloss=t.gloss}}let ee=[`SAID`,`ASKED`,`TOLD`,`EXPLAINED`,`REPLIED`,`SPOKE`,`COMMANDED`,`PRAYED`].some(e=>s.includes(e)),j;if(ee&&T){let e=k,t=e===`LOCUS_A`||e===`LOCUS_C`||e===`LOCUS_E`?-20:e===`LOCUS_B`||e===`LOCUS_D`||e===`LOCUS_F`?20:-15;j={agent:T.clean,yaw:t,elevation:i[k]?.elevation||`mid`}}let M=[],N=v.findIndex(e=>e.role===`rhq`);if(N!==-1){h.forEach(e=>M.push(e)),v.slice(0,N).forEach(e=>{M.push({originalWord:e.raw,cleanWord:e.clean,gloss:e.gloss||e.sign?.gloss||e.clean,role:`topic`,sign:e.sign,nmf:{eyebrows:`neutral`,mouth:e.clean.toLowerCase(),...e.nmfOverride||{}}})});let e=v[N];M.push({originalWord:e.raw,cleanWord:`WHY-RHQ`,gloss:`WHY[RHQ]`,role:`rhq`,sign:e.sign||m(`WHY-RHQ`)||m(`WHY`)||void 0,nmf:{eyebrows:`raised`,headTilt:`tilt-right`,mouth:`why`}}),v.slice(N+1).forEach(e=>{M.push({originalWord:e.raw,cleanWord:e.clean,gloss:e.gloss||e.sign?.gloss||e.clean,role:`cause`,sign:e.sign,nmf:{eyebrows:`neutral`,headTilt:`nod`,mouth:e.clean.toLowerCase(),...e.nmfOverride||{}}})}),_.forEach(e=>M.push(e)),g.forEach(e=>M.push(e))}else if(f===`conditional`){h.forEach(e=>M.push(e));let e=v.find(e=>e.role===`conditional`);M.push({originalWord:e?.raw||`if`,cleanWord:`SUPPOSE`,gloss:`SUPPOSE`,role:`conditional`,sign:e?.sign||m(`SUPPOSE`)||m(`IF`)||void 0,nmf:{eyebrows:`raised`,headTilt:`tilt-left`,mouth:`suppose`}});let t=v.filter(e=>e.role!==`conditional`),n=Math.max(1,Math.floor(t.length/2)),r=t.slice(0,n),i=t.slice(n);r.forEach(e=>{M.push({originalWord:e.raw,cleanWord:e.clean,gloss:e.gloss||e.sign?.gloss||e.clean,role:`topic`,sign:e.sign,nmf:{eyebrows:`raised`,headTilt:`tilt-left`,mouth:e.clean.toLowerCase(),...e.nmfOverride||{}}})}),i.forEach(e=>{M.push({originalWord:e.raw,cleanWord:e.clean,gloss:e.gloss||e.sign?.gloss||e.clean,role:`topic`,sign:e.sign,nmf:{eyebrows:`neutral`,headTilt:`nod`,mouth:e.clean.toLowerCase(),...e.nmfOverride||{}}})}),_.forEach(e=>M.push(e))}else h.forEach(e=>{M.push(e)}),E&&M.push({originalWord:E.raw,cleanWord:E.clean,gloss:E.gloss||E.sign?.gloss||E.clean,role:`topic`,locus:A,sign:E.sign,nmf:{eyebrows:`neutral`,mouth:w||E.clean.toLowerCase(),...E.nmfOverride||{}}}),T&&M.push({originalWord:T.raw,cleanWord:T.clean,gloss:T.gloss||T.sign?.gloss||T.clean,role:`subject`,locus:k,sign:T.sign,nmf:{eyebrows:`neutral`,mouth:E?T.clean.toLowerCase():w||T.clean.toLowerCase(),roleShift:j,...T.nmfOverride||{}}}),v.forEach(e=>{if(e===T||e===E||e===D||e===O)return;let t=ia.has(e.clean)?`LOCUS_HIGH`:aa.has(e.clean)?`LOCUS_LOW`:void 0;t&&(i[t].assignedEntity=e.clean),M.push({originalWord:e.raw,cleanWord:e.clean,gloss:e.gloss||e.sign?.gloss||e.clean,role:e.role,locus:t,sign:e.sign,nmf:{eyebrows:`neutral`,mouth:w||e.clean.toLowerCase(),roleShift:j,...e.nmfOverride||{}}})}),O?M.push({originalWord:O.raw,cleanWord:O.clean,gloss:O.gloss??O.clean,role:`classifier-predicate`,directionalFrom:k,directionalTo:A,classifier:O.classifier,aspect:O.aspect,sign:O.sign,nmf:{eyebrows:`neutral`,mouth:w||O.sign?.keyframes[0]?.nmf?.mouth||O.clean.toLowerCase(),roleShift:j}}):D&&M.push({originalWord:D.raw,cleanWord:D.clean,gloss:D.gloss||`${D.sign?.gloss||D.clean}[${k}→${A}]`,role:`directional-verb`,directionalFrom:k,directionalTo:A,sign:D.sign,nmf:{eyebrows:f===`wh-question`?`furrowed`:`neutral`,mouth:w||D.clean.toLowerCase(),roleShift:j}}),_.forEach(e=>{M.push(e)});g.forEach(e=>{M.push(e)}),f===`polar-question`&&M.length>0?M.forEach((e,t)=>{e.nmf={...e.nmf,eyebrows:`raised`,...t===M.length-1?{headTilt:`nod`}:{}}}):f===`wh-question`&&M.length>0?M.forEach(e=>{(e.role===`question`||e.role===`verb`||e.role===`directional-verb`||e.role===`classifier-predicate`)&&(e.nmf={...e.nmf,eyebrows:`furrowed`})}):f===`negation`&&M.length>0&&M.forEach((e,t)=>{(e.role===`negation`||e.role===`verb`||e.role===`directional-verb`||e.role===`classifier-predicate`||t>=M.length-2)&&(e.nmf={...e.nmf,eyebrows:e.nmf?.eyebrows&&e.nmf.eyebrows!==`neutral`?e.nmf.eyebrows:`furrowed`,headTilt:`shake`})});let P=new Set([`open`,`puffed-cheeks`,`pursed`,`round`,`tight-lips`,`mm`,`th`,`f-mouth`,`smile`]),F=(e,t)=>{if(!e&&!t)return;if(!t)return e;if(!e)return t;let n=t.eyebrows&&t.eyebrows!==`neutral`?t.eyebrows:e.eyebrows??t.eyebrows,r=!!(t.mouth&&P.has(t.mouth)),i=!!(e.mouth&&P.has(e.mouth)),a=r?t.mouth:i?e.mouth:t.mouth||e.mouth,o=t.headTilt&&t.headTilt!==`neutral`?t.headTilt:e.headTilt??t.headTilt;return{...e,...t,eyebrows:n,mouth:a,headTilt:o,gaze:t.gaze??e.gaze,roleShift:t.roleShift??e.roleShift}},I=[];for(let e=0;e<M.length;e++){let t=M[e];if(t.role===`directional-verb`&&t.sign&&t.directionalFrom&&t.directionalTo){let e=i[t.directionalFrom].coords,n=i[t.directionalTo].coords,r=t.sign.id.startsWith(`dir-`)?t.sign.keyframes:da(t.sign,e,n),a=r.length;r.forEach((e,n)=>{let r=J(t.sign,e,n,a);r.nmf=F(r.nmf,t.nmf),I.push(r)})}else if(t.sign){let e=t.sign.keyframes.length;t.sign.keyframes.forEach((n,r)=>{let i=J(t.sign,n,r,e);t.classifier&&(i.classifier=t.classifier),t.aspect&&(i.aspect=t.aspect),t.buoy&&(i.buoy=t.buoy),i.nmf=F(i.nmf,t.nmf),I.push(i)})}else{let e=ua(t.cleanWord);if(e){let n=la(e.type,{entityLabel:t.cleanWord,...e.options});t.classifier=n.classifier||{type:e.type,entityLabel:t.cleanWord},t.sign=n,t.isFingerspelled=!1;let r=n.keyframes.length;n.keyframes.forEach((e,i)=>{let a=J(n,e,i,r);t.classifier&&(a.classifier=t.classifier),t.aspect&&(a.aspect=t.aspect),t.buoy&&(a.buoy=t.buoy),a.nmf=F(a.nmf,t.nmf),I.push(a)})}else{t.isFingerspelled=!0;for(let e of t.cleanWord)if(p){let n=tt(e);for(let e of n){let n={...e,baseHandMode:`rest`};t.nmf&&(n.nmf=t.nmf),t.buoy&&(n.buoy=t.buoy),I.push(n)}}else if(C[e]){let n={...C[e]};t.nmf&&(n.nmf=t.nmf),t.buoy&&(n.buoy=t.buoy),I.push(n)}}}if(e<M.length-1&&I.length>0){let t=M[e+1],n=I[I.length-1]?.nmf,r=n?.eyebrows&&n.eyebrows!==`neutral`&&n.eyebrows===t?.nmf?.eyebrows?n.eyebrows:`neutral`,i=n?.headTilt===`shake`&&t?.nmf?.headTilt===`shake`?`shake`:`neutral`,a=n?.roleShift&&t?.nmf?.roleShift?n.roleShift:void 0;I.push({letter:` `,label:`Boundary`,rule:`Neutral transition between signs`,isVowel:!1,targetTip:{...b},targetKnuckle:{...x},targetWrist:{...S},baseHandMode:`rest`,shape:`flat-closed`,palm:`in`,ease:`spring`,nmf:{eyebrows:r,mouth:`closed`,headTilt:i,...a?{roleShift:a}:{}}})}}let L=M.map(e=>{let t=`[${e.role.toUpperCase()}]`;return e.role===`time`&&(t=`[TIME]`),e.role===`topic`&&(t=`[TOPIC]`),e.role===`subject`&&(t=`[SUBJ(${e.locus||``})]`),e.role===`directional-verb`&&(t=`[DIR-VERB(${e.directionalFrom}→${e.directionalTo})]`),e.role===`question`&&(t=`[WH-?]`),e.role===`negation`&&(t=`[NEG]`),e.role===`rhq`&&(t=`[RHQ]`),e.role===`cause`&&(t=`[CAUSE]`),e.role===`conditional`&&(t=`[COND]`),e.role===`buoy`&&(t=`[BUOY]`),`${t} ${e.gloss}`}).join(`  ➔  `);return{originalText:r,mode:n,sentenceType:f,tokens:M,glossSequence:L,activeLoci:i,nmfSummary:{eyebrows:f===`wh-question`?`furrowed`:f===`polar-question`||f===`conditional`?`raised`:`neutral`,headTilt:f===`negation`?`shake`:f===`polar-question`||f===`conditional`?`nod`:`neutral`,mouthCue:r.slice(0,15)},stream:I}}function ro(e){let t=e===`makaton`,n=e===`asl-natural`,r=e===`asl-fingerspell`,i=n||r,a=e===`fingerspell`;return{isMakaton:t,isAsl:n,isAslSpell:r,isAnyAsl:i,isSpell:a,headerBadgeCompact:t?`🤝 MAKATON`:n?`🇺🇸 ASL`:r?`🇺🇸 A–Z`:a?`🔤 A–Z`:`🇬🇧 BSL L6`,headerBadgeFull:t?`🤝 MAKATON (KEY WORD)`:n?`🇺🇸 ASL (AMERICAN OSV)`:r?`🇺🇸 ASL FINGERSPELL`:a?`🔤 FINGERSPELLING`:`🇬🇧 BSL LEVEL 6 (OSV)`,modeBadge:t?`MAKATON`:n?`ASL`:r?`ASL A–Z`:a?`SPELLING`:`BSL L6`,accentColor:t?`#34d399`:i?`#818cf8`:a?`#fbbf24`:`#38bdf8`,accentBorder:t?`rgba(52,211,153,0.45)`:i?`rgba(129,140,248,0.5)`:a?`rgba(251,191,36,0.45)`:`rgba(56,189,248,0.45)`,glossBg:t?`rgba(5,150,105,0.9)`:i?`rgba(79,70,229,0.9)`:`rgba(2,132,199,0.85)`,classifierColor:t?`#34d399`:i?`#818cf8`:`#a855f7`,standbyGloss:t?`KEY WORD: READY`:i?`ASL GLOSS: READY`:`GLOSS: READY`,standbyNmf:t?`Speech + Sign + Symbol (SVO)`:i?`ASL Topic-Comment • 1-Hand A–Z`:`NMF: Neutral`,standbyClassifier:t?`SEN SVO`:i?`ASL OSV`:`CL: NONE`}}function io(e){let{isMakaton:t,isAnyAsl:n,accentColor:r}=ro(e);return(t?[`EAT`,`DRINK`,`HELP`,`PLEASE`,`THANK YOU`,`MORE`]:n?[`HELLO`,`THANK YOU`,`PLEASE`,`SCIENCE`,`FRIEND`,`LOVE`]:[`PRAY`,`CHURCH`,`SCIENCE`,`WHAT`,`EQUAL`]).map(e=>`<button type="button" class="bsl-pill-btn" data-word="${e}" style="background:#1e293b; border:1px solid #334155; color:${r}; font-size:0.6rem; min-height:24px; padding:2px 7px; border-radius:4px; cursor:pointer; white-space:nowrap; touch-action:manipulation;">${e}</button>`).join(``)}function ao(e,t){let n=ro(t),r=n.accentColor,i=n.accentBorder,a=n.glossBg,o=n.headerBadgeCompact,s=n.modeBadge,c=n.standbyClassifier;return`
      <div id="bsl-floating-card" class="bsl-interpreter-dock" data-dock-corner="bottom-right" style="position:fixed; bottom:12px; right:12px; width:248px; background:#020617; border:1.5px solid #1e293b; border-radius:12px; box-shadow:0 20px 40px -8px rgba(0,0,0,0.7); z-index:9995; overflow:hidden; font-family:system-ui, -apple-system, sans-serif; display:flex; flex-direction:column; user-select:none; pointer-events:auto;">
        
        <!-- Header Bar / Drag Handle -->
        <div id="bsl-header-bar" style="background:#0f172a; padding:6px 8px; border-bottom:1px solid #1e293b; display:flex; align-items:center; justify-content:space-between; gap:4px; cursor:grab; touch-action:none;">
          <div style="display:flex; align-items:center; gap:4px; min-width:0;">
            <button type="button" id="bsl-header-title" style="background:rgba(15,23,42,0.9); border:1px solid ${i}; border-radius:4px; min-height:24px; padding:2px 6px; font-size:0.66rem; font-weight:800; color:${r}; letter-spacing:0.35px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; cursor:pointer;" title="Click to switch between BSL Level 6, Makaton Key Word Signing, and ASL (American Sign Language)" aria-label="Switch sign language mode">${o}</button>
          </div>
          <div style="display:flex; align-items:center; gap:3px; flex-shrink:0;">
            <button type="button" id="bsl-btn-redock" style="display:none; align-items:center; justify-content:center; min-width:24px; min-height:24px; background:#0369a1; border:1px solid #38bdf8; color:#ffffff; border-radius:4px; font-size:0.68rem; font-weight:700; padding:0 4px; cursor:pointer;" title="Return to docked corner" aria-label="Return interpreter to docked corner">
              ⚓
            </button>
            <button type="button" id="bsl-btn-speed" style="min-width:24px; min-height:24px; display:inline-flex; align-items:center; justify-content:center; background:#1e293b; border:1px solid #334155; color:#fde047; border-radius:4px; font-size:0.62rem; font-weight:800; padding:0 4px; cursor:pointer;" title="Sign Review Speed (1.0x / 0.75x / 0.5x slow-motion)" aria-label="Cycle sign review playback speed">
              1×
            </button>
            <button type="button" id="bsl-btn-pov" style="min-width:24px; min-height:24px; display:inline-flex; align-items:center; justify-content:center; background:#1e293b; border:1px solid #334155; color:#cbd5e1; border-radius:4px; font-size:0.65rem; font-weight:700; padding:0 5px; cursor:pointer;" title="Toggle Camera POV (Receiver Front / Signer 1P)" aria-label="Toggle camera perspective">
              POV
            </button>
            <button type="button" id="bsl-btn-voice" style="min-width:24px; min-height:24px; display:inline-flex; align-items:center; justify-content:center; background:${e?`#0284c7`:`#1e293b`}; border:1px solid ${e?`#38bdf8`:`#334155`}; color:#f8fafc; border-radius:4px; font-size:0.68rem; font-weight:700; padding:0 4px; cursor:pointer;" title="Speech Narration Audio Toggle" aria-label="Toggle interpreter speech narration">
              ${e?`🔊`:`🔇`}
            </button>
            <button type="button" id="bsl-btn-compact" style="min-width:24px; min-height:24px; display:inline-flex; align-items:center; justify-content:center; background:#1e293b; border:1px solid #334155; color:#cbd5e1; border-radius:4px; font-size:0.74rem; font-weight:700; padding:0 4px; cursor:pointer;" title="Expand signing deck" aria-label="Expand signing deck">
              ⊞
            </button>
            <button type="button" id="bsl-btn-corner-cycle" style="min-width:24px; min-height:24px; display:inline-flex; align-items:center; justify-content:center; background:#1e293b; border:1px solid #334155; color:#38bdf8; border-radius:4px; font-size:0.74rem; font-weight:700; padding:0 4px; cursor:pointer;" title="Move interpreter to next screen corner" aria-label="Move interpreter to next screen corner">
              ◰
            </button>
            <button type="button" id="bsl-btn-pip" style="min-width:24px; min-height:24px; display:inline-flex; align-items:center; justify-content:center; background:#1e293b; border:1px solid #334155; color:#38bdf8; border-radius:4px; font-size:0.74rem; font-weight:700; padding:0 4px; cursor:pointer;" title="Pop-out Window (Document Picture-in-Picture)" aria-label="Pop out interpreter window">
              ⧉
            </button>
            <button type="button" id="bsl-btn-close" style="min-width:24px; min-height:24px; display:inline-flex; align-items:center; justify-content:center; background:#1e293b; border:1px solid #334155; color:#94a3b8; border-radius:4px; font-size:0.74rem; font-weight:700; padding:0 4px; cursor:pointer;" title="Close Sign Interpreter" aria-label="Close sign interpreter">
              ✕
            </button>
          </div>
        </div>

        <!-- Compact Pop-out Notice When Avatar is Undocked in Document PiP -->
        <div id="bsl-pip-docked-notice" style="display:none; padding:8px 10px; background:#090d16; align-items:center; justify-content:space-between; gap:8px; font-size:0.7rem; color:#94a3b8;">
          <span>Popped out in window</span>
          <button type="button" id="bsl-pip-notice-return" style="background:#0284c7; border:none; color:#ffffff; border-radius:4px; font-size:0.68rem; font-weight:700; padding:2px 7px; cursor:pointer;">⚓ Return</button>
        </div>

        <!-- Stage Container Hosting Live Avatar Wrapper -->
        <div id="bsl-stage-container" style="background:#020617; position:relative; width:100%; height:248px; display:flex; flex-direction:column; overflow:hidden;">
          
          <div id="bsl-avatar-wrapper" style="width:100%; height:100%; display:flex; flex-direction:column; position:relative;">
            
            <!-- SVG Avatar 60 FPS Viewport (100% unobstructed face & signing box) -->
            <div style="flex:1; min-height:0; width:100%; position:relative; overflow:hidden; background:radial-gradient(circle at 50% 42%, #0f172a 0%, #020617 100%);">
              <svg id="bsl-avatar-svg" viewBox="0 -8 240 248" preserveAspectRatio="xMidYMid meet" style="width:100%; height:100%; display:block; shape-rendering:auto; text-rendering:optimizeSpeed; touch-action:none;">
                <defs>
                  <linearGradient id="bsl-skin-base" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stop-color="#fee2cd" />
                    <stop offset="60%" stop-color="#f8be93" />
                    <stop offset="100%" stop-color="#e99e6c" />
                  </linearGradient>
                  <linearGradient id="bsl-skin-shadow" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stop-color="#e99e6c" />
                    <stop offset="100%" stop-color="#cb7c49" />
                  </linearGradient>
                  <linearGradient id="bsl-hair-grad" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stop-color="#2a2523" />
                    <stop offset="50%" stop-color="#1f1a18" />
                    <stop offset="100%" stop-color="#141110" />
                  </linearGradient>
                  <linearGradient id="bsl-shirt-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stop-color="#273549" />
                    <stop offset="50%" stop-color="#1e293b" />
                    <stop offset="100%" stop-color="#0f172a" />
                  </linearGradient>
                  <linearGradient id="bsl-sleeve-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stop-color="#1d2a3d" />
                    <stop offset="100%" stop-color="#0f172a" />
                  </linearGradient>
                  <linearGradient id="bsl-lip-grad" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stop-color="#e27c73" />
                    <stop offset="100%" stop-color="#c9564c" />
                  </linearGradient>
                  <radialGradient id="bsl-iris-grad" cx="40%" cy="40%" r="60%">
                    <stop offset="0%" stop-color="#38bdf8" />
                    <stop offset="45%" stop-color="#0284c7" />
                    <stop offset="100%" stop-color="#0c4a6e" />
                  </radialGradient>
                  <linearGradient id="bsl-hand-dominant" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stop-color="#ffedd5" />
                    <stop offset="60%" stop-color="#fed7aa" />
                    <stop offset="100%" stop-color="#fba66c" />
                  </linearGradient>
                  <linearGradient id="bsl-hand-base" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stop-color="#ffedd5" />
                    <stop offset="60%" stop-color="#fed7aa" />
                    <stop offset="100%" stop-color="#fba66c" />
                  </linearGradient>
                  <linearGradient id="bsl-hand-palm" x1="15%" y1="0%" x2="85%" y2="100%">
                    <stop offset="0%" stop-color="#fff5eb" />
                    <stop offset="52%" stop-color="#fedcc0" />
                    <stop offset="100%" stop-color="#efa774" />
                  </linearGradient>
                  <linearGradient id="bsl-hand-back" x1="10%" y1="0%" x2="90%" y2="100%">
                    <stop offset="0%" stop-color="#fce0c5" />
                    <stop offset="55%" stop-color="#f2b587" />
                    <stop offset="100%" stop-color="#d6854f" />
                  </linearGradient>
                  <filter id="bsl-glow" x="-14%" y="-14%" width="128%" height="128%" color-interpolation-filters="sRGB">
                    <feGaussianBlur stdDeviation="1.4" result="blur" />
                    <feComposite in="SourceGraphic" in2="blur" operator="over" />
                  </filter>
                  <filter id="bsl-shadow" x="-10%" y="-10%" width="120%" height="120%" color-interpolation-filters="sRGB">
                    <feDropShadow dx="0" dy="1.8" stdDeviation="1.3" flood-color="#000000" flood-opacity="0.34" />
                  </filter>
                  <filter id="bsl-hand-depth-shadow" x="-12%" y="-12%" width="124%" height="124%" color-interpolation-filters="sRGB">
                    <feDropShadow dx="0" dy="1.5" stdDeviation="1.5" flood-color="#020617" flood-opacity="0.46" />
                  </filter>
                  <!-- Shared Pure-SVG Optical Contrast & Accessibility Filters (DeafBlind / Low-Vision / Colour-Blind) -->
                  <filter id="bsl-fx-high-contrast" color-interpolation-filters="sRGB">
                    <feColorMatrix type="matrix" values="1.45 0 0 0 -0.18  0 1.45 0 0 -0.18  0 0 1.45 0 -0.18  0 0 0 1 0" />
                  </filter>
                  <filter id="bsl-fx-deuteranopia" color-interpolation-filters="sRGB">
                    <feColorMatrix type="matrix" values="0.625 0.375 0 0 0  0.70 0.30 0 0 0  0 0.30 0.70 0 0  0 0 0 1 0" />
                  </filter>
                  <filter id="bsl-fx-invert" color-interpolation-filters="sRGB">
                    <feColorMatrix type="matrix" values="-1 0 0 0 1  0 -1 0 0 1  0 0 -1 0 1  0 0 0 1 0" />
                  </filter>
                  <filter id="bsl-fx-hand-glow" x="-26%" y="-26%" width="152%" height="152%" color-interpolation-filters="sRGB">
                    <feDropShadow dx="0" dy="0" stdDeviation="2.4" flood-color="#38bdf8" flood-opacity="0.95" />
                    <feDropShadow dx="0" dy="0" stdDeviation="0.9" flood-color="#f8fafc" flood-opacity="0.9" />
                  </filter>
                </defs>

                <!-- Unified Pure-SVG Affine Focus Zoom & Optical Filter Viewport Stage -->
                <g id="bsl-viewport-stage">
                  <!-- 1. Background Spatial Loci Register Grid -->
                  <g id="bsl-layer-loci" opacity="0.25"></g>

                  <!-- 2. Torso, Shoulders & Neck -->
                  <g id="bsl-layer-body"></g>

                  <!-- 3. Head & Facial NMF Rig (Eyebrows, Eyes, Mouth morphemes) -->
                  <g id="bsl-layer-head"></g>

                  <!-- 4. Non-Dominant Base Hand (Left) -->
                  <g id="bsl-layer-base-hand"></g>

                  <!-- 5. Dominant Hand (Right) -->
                  <g id="bsl-layer-dominant-hand"></g>
                </g>
              </svg>

              <!-- Makaton High-Contrast Pictographic Concept Symbol Card (Active Exclusively in Makaton Mode) -->
              <div id="bsl-makaton-symbol-card" style="display:none; position:absolute; bottom:6px; left:6px; width:56px; background:#ffffff; border:2px solid #059669; border-radius:7px; box-shadow:0 6px 14px rgba(0,0,0,0.45); padding:3px 3px 2px; flex-direction:column; align-items:center; justify-content:center; pointer-events:none;">
                <div id="bsl-makaton-symbol-svg" style="width:34px; height:34px; display:flex; align-items:center; justify-content:center;"></div>
                <span id="bsl-makaton-symbol-word" style="font-size:0.58rem; font-weight:800; color:#0f172a; line-height:1.1; text-align:center; text-transform:lowercase; max-width:50px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;"></span>
              </div>
            </div>

            <!-- Dedicated Non-Overlapping Gloss, NMF & Accessibility Strip (keeps face & eyebrows 100% clear) -->
            <div id="bsl-telemetry-strip" style="flex-shrink:0; background:#090d16; border-top:1px solid #1e293b; padding:4px 7px; display:flex; flex-direction:column; gap:2px; contain:layout style; text-rendering:optimizeSpeed;">
              <div style="display:flex; align-items:center; justify-content:space-between; gap:4px; min-width:0;">
                <span id="bsl-hud-gloss" style="flex:1; min-width:0; background:${a}; color:#ffffff; font-size:0.61rem; font-weight:800; padding:1px 5px; border-radius:3px; letter-spacing:0.35px; text-transform:uppercase; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
                  ${n.standbyGloss}
                </span>
                <span id="bsl-hud-mode" style="flex-shrink:0; background:rgba(15,23,42,0.9); border:1px solid #1e293b; color:${r}; font-size:0.55rem; font-weight:800; padding:1px 4px; border-radius:3px;">
                  ${s}
                </span>
                <span id="bsl-hud-cl" style="flex-shrink:0; background:rgba(15,23,42,0.9); border:1px solid #334155; color:${n.classifierColor}; font-size:0.54rem; font-weight:700; padding:1px 4px; border-radius:3px;">
                  ${c}
                </span>
              </div>
              <div style="display:flex; align-items:center; justify-content:space-between; gap:4px; min-width:0;">
                <span id="bsl-hud-nmf" style="flex:1; min-width:0; color:#94a3b8; font-size:0.55rem; line-height:1.25; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
                  ${n.standbyNmf}
                </span>
                <span id="bsl-hud-regional" style="display:none; flex-shrink:0; background:rgba(180,83,9,0.28); border:1px solid rgba(251,191,36,0.55); color:#fde68a; font-size:0.52rem; font-weight:800; padding:0px 4px; border-radius:3px; white-space:nowrap;" title="UK BSL varies across regions (e.g. London, Scotland, Manchester, Northern England). Check local sign preference with your Deaf tutor.">
                  UK Regional Variant
                </span>
                <div style="display:flex; align-items:center; gap:4px; flex-shrink:0;">
                  <button type="button" id="bsl-btn-focus" class="bsl-touch-chip" style="pointer-events:auto; min-height:24px; background:#1e293b; border:1px solid #334155; color:#cbd5e1; border-radius:4px; font-size:0.55rem; font-weight:800; padding:0 6px; cursor:pointer; white-space:nowrap; touch-action:manipulation;" title="Cycle Avatar Focus Zoom (Full / Face NMF / Hands)" aria-label="Cycle avatar focus zoom">
                    🔍 Full
                  </button>
                  <button type="button" id="bsl-btn-contrast" class="bsl-touch-chip" style="pointer-events:auto; min-height:24px; background:#1e293b; border:1px solid #334155; color:#cbd5e1; border-radius:4px; font-size:0.55rem; font-weight:800; padding:0 6px; cursor:pointer; white-space:nowrap; touch-action:manipulation;" title="Cycle Optical Contrast Filter (Standard / High Contrast / Hand Glow / Colour-Blind Safe / Invert)" aria-label="Cycle optical contrast filter">
                    ◐ Std
                  </button>
                </div>
              </div>
            </div>

            <!-- Bottom Interactive Deck -->
            <div id="bsl-interactive-deck" style="background:#090d16; border-top:1px solid #1e293b; padding:8px 10px; display:flex; flex-direction:column; gap:6px;">
              <!-- Mode selector & Quick Pills -->
              <div style="display:flex; align-items:center; justify-content:space-between; gap:6px;">
                <select id="bsl-select-mode" style="background:#1e293b; border:1px solid #334155; color:#f8fafc; font-size:0.68rem; padding:3px 6px; border-radius:4px; cursor:pointer;">
                  <option value="bsl-natural" ${t===`bsl-natural`?`selected`:``}>BSL L6 (UK OSV)</option>
                  <option value="makaton" ${t===`makaton`?`selected`:``}>Makaton (Key Word)</option>
                  <option value="fingerspell" ${t===`fingerspell`?`selected`:``}>BSL Fingerspelling (2-Hand)</option>
                  <option value="asl-natural" ${t===`asl-natural`?`selected`:``}>ASL (American OSV)</option>
                  <option value="asl-fingerspell" ${t===`asl-fingerspell`?`selected`:``}>ASL Fingerspelling (1-Hand)</option>
                </select>

                <div id="bsl-quick-pills" style="display:flex; gap:3px; overflow-x:auto; padding-bottom:2px; max-width:180px;">
                  ${io(t)}
                </div>
              </div>

              <!-- Live Text Input -->
              <form id="bsl-text-form" style="display:flex; gap:4px; margin:0;">
                <input type="text" id="bsl-text-input" placeholder="Type words or sign sentence..." style="flex:1; background:#1e293b; border:1px solid #334155; color:#f8fafc; font-size:0.75rem; padding:4px 8px; border-radius:4px; outline:none;" />
                <button type="submit" style="background:#0284c7; border:none; color:#ffffff; font-size:0.72rem; font-weight:700; padding:4px 10px; border-radius:4px; cursor:pointer;">
                  Sign
                </button>
              </form>

              <!-- Slow-Motion Sign Review Speed & Accessible 4-Corner Dock Presets -->
              <div style="display:flex; align-items:center; justify-content:space-between; gap:6px; flex-wrap:wrap;">
                <div id="bsl-speed-group" role="group" aria-label="Sign review playback speed" style="display:flex; align-items:center; gap:4px;">
                  <span style="font-size:0.6rem; color:#94a3b8; font-weight:700;">Speed:</span>
                  <button type="button" class="bsl-speed-btn" data-speed="0.5" title="0.5x Slow-Motion Sign Review" aria-label="0.5x slow motion" style="min-width:26px; min-height:24px; padding:0 5px; border:1px solid #334155; border-radius:4px; cursor:pointer; background:#1e293b; color:#cbd5e1; font-size:0.58rem; font-weight:800; touch-action:manipulation;">0.5×</button>
                  <button type="button" class="bsl-speed-btn" data-speed="0.75" title="0.75x Learning Pace" aria-label="0.75x learning pace" style="min-width:26px; min-height:24px; padding:0 5px; border:1px solid #334155; border-radius:4px; cursor:pointer; background:#1e293b; color:#cbd5e1; font-size:0.58rem; font-weight:800; touch-action:manipulation;">0.75×</button>
                  <button type="button" class="bsl-speed-btn" data-speed="1" title="1.0x Normal Signing Pace" aria-label="1.0x normal pace" style="min-width:26px; min-height:24px; padding:0 5px; border:1px solid #facc15; border-radius:4px; cursor:pointer; background:#854d0e; color:#fef9c3; font-size:0.58rem; font-weight:800; touch-action:manipulation;">1×</button>
                </div>
                <div id="bsl-corner-grid" role="group" aria-label="Dock corner presets" style="display:flex; align-items:center; gap:4px;">
                  <span style="font-size:0.6rem; color:#94a3b8; font-weight:700;">Dock:</span>
                  <button type="button" class="bsl-corner-btn" data-corner="top-left" title="Dock Top-Left" aria-label="Dock Top-Left" style="min-width:24px; min-height:24px; padding:0 4px; border:1px solid #334155; border-radius:4px; cursor:pointer; background:#1e293b; color:#e2e8f0; font-size:0.6rem; font-weight:700; touch-action:manipulation;">↖</button>
                  <button type="button" class="bsl-corner-btn" data-corner="top-right" title="Dock Top-Right" aria-label="Dock Top-Right" style="min-width:24px; min-height:24px; padding:0 4px; border:1px solid #334155; border-radius:4px; cursor:pointer; background:#1e293b; color:#e2e8f0; font-size:0.6rem; font-weight:700; touch-action:manipulation;">↗</button>
                  <button type="button" class="bsl-corner-btn" data-corner="bottom-left" title="Dock Bottom-Left" aria-label="Dock Bottom-Left" style="min-width:24px; min-height:24px; padding:0 4px; border:1px solid #334155; border-radius:4px; cursor:pointer; background:#1e293b; color:#e2e8f0; font-size:0.6rem; font-weight:700; touch-action:manipulation;">↙</button>
                  <button type="button" class="bsl-corner-btn" data-corner="bottom-right" title="Dock Bottom-Right" aria-label="Dock Bottom-Right" style="min-width:24px; min-height:24px; padding:0 4px; border:1px solid #38bdf8; border-radius:4px; cursor:pointer; background:#0369a1; color:#ffffff; font-size:0.6rem; font-weight:700; touch-action:manipulation;">↘</button>
                </div>
              </div>

              <!-- Focus Zoom (Full / Face NMF / Hands) & Optical Contrast Accessibility Bar -->
              <div style="display:flex; flex-direction:column; gap:4px; padding-top:4px; border-top:1px solid #1e293b;">
                <div id="bsl-focus-group" role="group" aria-label="Avatar focus zoom presets" style="display:flex; align-items:center; gap:4px; flex-wrap:wrap;">
                  <span style="font-size:0.6rem; color:#94a3b8; font-weight:700;">Focus:</span>
                  <button type="button" class="bsl-focus-btn" data-focus="full" aria-pressed="true" title="Full Signing Space" style="min-height:24px; padding:0 7px; border:1px solid #38bdf8; border-radius:4px; cursor:pointer; background:#0369a1; color:#ffffff; font-size:0.58rem; font-weight:800; touch-action:manipulation;">Full</button>
                  <button type="button" class="bsl-focus-btn" data-focus="face" aria-pressed="false" title="Face & Facial NMF Close-Up" style="min-height:24px; padding:0 7px; border:1px solid #334155; border-radius:4px; cursor:pointer; background:#1e293b; color:#cbd5e1; font-size:0.58rem; font-weight:800; touch-action:manipulation;">Face / NMF</button>
                  <button type="button" class="bsl-focus-btn" data-focus="hands" aria-pressed="false" title="Hands & Fingerspelling Focus" style="min-height:24px; padding:0 7px; border:1px solid #334155; border-radius:4px; cursor:pointer; background:#1e293b; color:#cbd5e1; font-size:0.58rem; font-weight:800; touch-action:manipulation;">Hands</button>
                </div>
                <div id="bsl-contrast-group" role="group" aria-label="Optical contrast accessibility filters" style="display:flex; align-items:center; gap:4px; flex-wrap:wrap;">
                  <span style="font-size:0.6rem; color:#94a3b8; font-weight:700;">Clarity:</span>
                  <button type="button" class="bsl-contrast-btn" data-contrast="none" aria-pressed="true" title="Standard stage lighting" style="min-height:24px; padding:0 6px; border:1px solid #38bdf8; border-radius:4px; cursor:pointer; background:#0369a1; color:#ffffff; font-size:0.57rem; font-weight:800; touch-action:manipulation;">Std</button>
                  <button type="button" class="bsl-contrast-btn" data-contrast="high-contrast" aria-pressed="false" title="High-contrast luminance boost" style="min-height:24px; padding:0 6px; border:1px solid #334155; border-radius:4px; cursor:pointer; background:#1e293b; color:#cbd5e1; font-size:0.57rem; font-weight:800; touch-action:manipulation;">Hi-Con</button>
                  <button type="button" class="bsl-contrast-btn" data-contrast="hand-glow" aria-pressed="false" title="Hand edge halo with dimmed torso (DeafBlind / Usher)" style="min-height:24px; padding:0 6px; border:1px solid #334155; border-radius:4px; cursor:pointer; background:#1e293b; color:#cbd5e1; font-size:0.57rem; font-weight:800; touch-action:manipulation;">Hands+</button>
                  <button type="button" class="bsl-contrast-btn" data-contrast="deuteranopia" aria-pressed="false" title="Colour-blind safe palette" style="min-height:24px; padding:0 6px; border:1px solid #334155; border-radius:4px; cursor:pointer; background:#1e293b; color:#cbd5e1; font-size:0.57rem; font-weight:800; touch-action:manipulation;">CB-Safe</button>
                  <button type="button" class="bsl-contrast-btn" data-contrast="invert" aria-pressed="false" title="Inverted high-visibility contrast" style="min-height:24px; padding:0 6px; border:1px solid #334155; border-radius:4px; cursor:pointer; background:#1e293b; color:#cbd5e1; font-size:0.57rem; font-weight:800; touch-action:manipulation;">Invert</button>
                </div>
              </div>

              <p style="margin:0; font-size:0.62rem; color:#94a3b8; line-height:1.35;">
                Educational training &amp; practice aid (with 0.5× slow-motion review) — supports learning and does not replace a qualified human sign language interpreter or Deaf tutor.
              </p>
            </div>

          </div>

        </div>
      </div>
    `}function oo(e){return Number.isFinite(e)?e<=0?0:e>=1?1:e:1}function so(e){let t=oo(e);return t*t*(3-2*t)}function X(e,t,n){return e+(t-e)*n}function co(e,t,n){return{x:e.x+(t.x-e.x)*n,y:e.y+(t.y-e.y)*n,z:e.z+(t.z-e.z)*n}}function lo(e){return e?typeof e==`string`?e.toLowerCase().replace(/^:/,``):Array.isArray(e)?e.join(`,`):`${e.x.toFixed(2)},${e.y.toFixed(2)},${e.z.toFixed(2)}`:`in`}var uo={x:-56,y:-15,z:0},es={x:56,y:-15,z:0};function ts(e){let t=e===`left`?uo:es;return{shoulder:{x:t.x,y:t.y,z:t.z},elbow:{x:e===`left`?-68:68,y:30,z:-18},humerusLength:56,forearmLength:54,clamped:!1}}function ns(e,t,n){let r=n??ts(e),i=e===`left`?-1:1,a=Number.isFinite(t.x)?t.x:48*i,o=Number.isFinite(t.y)?t.y:58,s=Number.isFinite(t.z)?t.z:10,c=56*i,l=o<-15?oo((-15-o)/45):0,u=s>15?oo((s-15)/45):0,d=c-l*2*i,f=-15-l*5,p=u*3.5;r.shoulder.x=d,r.shoulder.y=f,r.shoulder.z=p,r.humerusLength=56,r.forearmLength=54;let m=a-d,h=o-f,g=s-p,_=Math.hypot(m,h,g),v=2.25,y,b,x;if(_>=109.9999){let e=56/110;return r.elbow.x=d+m*e,r.elbow.y=f+h*e,r.elbow.z=p+g*e,r.clamped=!0,r}if(_<1e-4)y=0,b=1,x=0;else{let e=1/_;y=m*e,b=h*e,x=g*e}let S=.44*i,C=.74,w=-.51,T=S*y+C*b+w*x,E=S-T*y,D=C-T*b,O=w-T*x,k=Math.hypot(E,D,O);k<1e-4&&(E=-b*i,D=y*i,O=0,(k=Math.hypot(E,D,O))<1e-4&&(E=i,O=D=0,k=1));let A=1/k;E*=A,D*=A,O*=A;let ee=_<v?v:_;r.clamped=_<v;let j=(3136+ee*ee-2916)/(2*ee),M=3136-j*j,N=M>0?Math.sqrt(M):0;return r.elbow.x=d+y*j+E*N,r.elbow.y=f+b*j+D*N,r.elbow.z=p+x*j+O*N,r}function rs(e){let t=e||`flat-closed`;switch(t){case`asl-f`:return{curl:[0,0,0,0],curve:[1,0,0,0]};case`asl-i`:case`asl-y`:return{curl:[1,1,1,0],curve:[0,0,0,0]};case`asl-k`:case`asl-r`:return{curl:[0,0,1,1],curve:[0,0,0,0]};case`asl-m`:return{curl:[.85,.85,.85,1],curve:[.6,.6,.6,0]};case`asl-n`:return{curl:[.85,.85,1,1],curve:[.6,.6,0,0]};case`asl-t`:return{curl:[1,1,1,1],curve:[0,0,0,0]};case`asl-w`:return{curl:[0,0,0,1],curve:[0,0,0,0]};case`asl-x`:return{curl:[.25,1,1,1],curve:[1,0,0,0]};default:{let e=+(t===`fist`||t===`thumb-up`),n=+(t===`fist`||t===`thumb-up`||t===`point`||t===`point-l`||t===`pinch`),r=n||t===`v`?1:0,i=r,a=+(t===`claw`||t===`c-shape`);return{curl:[e,n,r,i],curve:[a||t===`pinch`?1:0,a,a,a]}}}}function is(e,t,n,r,i,a,o,s){let c=r||i||`flat-closed`,l=i||`flat-closed`,u=a||o||`in`,d=o||`in`,f=so(s);if(f>=.995||c===l&&lo(u)===lo(d)){let r=D(e,t,n,l,d),i=rs(l);return{...r,fingerCurl:i.curl,fingerCurve:i.curve}}if(f<=.005){let r=D(e,t,n,c,u),i=rs(c);return{...r,fingerCurl:i.curl,fingerCurve:i.curve}}let p=D(e,t,n,c,u),m=D(e,t,n,l,d),h=rs(c),g=rs(l),_=p.palmNormal||{x:0,y:0,z:1},v=m.palmNormal||{x:0,y:0,z:1},y=X(_.x,v.x,f),b=X(_.y,v.y,f),x=X(_.z,v.z,f),S=Math.hypot(y,b,x);if(S<.15){let e=Math.sin(f*Math.PI);y+=e*.85,b-=e*.2,S=Math.hypot(y,b,x)||1}let C={x:y/S,y:b/S,z:x/S};return{forearm:co(p.forearm,m.forearm,f),wrist:co(p.wrist,m.wrist,f),palm:co(p.palm,m.palm,f),knuckleIndex:co(p.knuckleIndex,m.knuckleIndex,f),tipIndex:co(p.tipIndex,m.tipIndex,f),kMid:co(p.kMid,m.kMid,f),kRing:co(p.kRing,m.kRing,f),kPinky:co(p.kPinky,m.kPinky,f),tipMid:co(p.tipMid,m.tipMid,f),tipRing:co(p.tipRing,m.tipRing,f),tipPinky:co(p.tipPinky,m.tipPinky,f),thumbBase:co(p.thumbBase,m.thumbBase,f),thumbKnuckle:co(p.thumbKnuckle,m.thumbKnuckle,f),thumbTip:co(p.thumbTip,m.thumbTip,f),palmNormal:C,shape:f<.5?c:l,fingerCurl:[X(h.curl[0],g.curl[0],f),X(h.curl[1],g.curl[1],f),X(h.curl[2],g.curl[2],f),X(h.curl[3],g.curl[3],f)],fingerCurve:[X(h.curve[0],g.curve[0],f),X(h.curve[1],g.curve[1],f),X(h.curve[2],g.curve[2],f),X(h.curve[3],g.curve[3],f)]}}function as(e,t,n){let r=e||`closed`;if(r===`open`)return{tongueHex:`#e07a70`,params:{mouthHalfW:7.5,cornerY:0,upperLipY:-2.2,upperBowDip:-.6,upperStrokeW:1.5,lowerLipY:3.6,lowerLipCurveY:5,lowerLipOpacity:.75,underShadowOpacity:.35,cavityRx:7.5,cavityRy:4.5,cavityOpacity:1,lipFillOpacity:0,teethW:9,teethH:2.5,teethYOffset:-3,teethOpacity:1,tongueRx:4.5,tongueRy:1.8,tongueYOffset:2.5,tongueOpacity:1,cheekPuffR:.1,cheekPuffOpacity:0,dimpleOpacity:0}};if(r===`puffed-cheeks`)return{tongueHex:`#e07a70`,params:{mouthHalfW:7,cornerY:0,upperLipY:-.6,upperBowDip:-.4,upperStrokeW:2.5,lowerLipY:.8,lowerLipCurveY:1.6,lowerLipOpacity:.4,underShadowOpacity:.25,cavityRx:1.2,cavityRy:.4,cavityOpacity:0,lipFillOpacity:0,teethW:.5,teethH:.5,teethYOffset:-1.5,teethOpacity:0,tongueRx:.5,tongueRy:.5,tongueYOffset:1,tongueOpacity:0,cheekPuffR:6.2,cheekPuffOpacity:.62,dimpleOpacity:0}};if(r===`pursed`||r===`round`)return{tongueHex:`#e07a70`,params:{mouthHalfW:4.5,cornerY:0,upperLipY:-1.6,upperBowDip:-.8,upperStrokeW:1.4,lowerLipY:2.2,lowerLipCurveY:4,lowerLipOpacity:.5,underShadowOpacity:.3,cavityRx:2.2,cavityRy:2,cavityOpacity:.95,lipFillOpacity:.95,teethW:.5,teethH:.5,teethYOffset:-1,teethOpacity:0,tongueRx:.5,tongueRy:.5,tongueYOffset:1,tongueOpacity:0,cheekPuffR:.1,cheekPuffOpacity:0,dimpleOpacity:0}};if(r===`tight-lips`||r===`mm`)return{tongueHex:`#e07a70`,params:{mouthHalfW:8,cornerY:0,upperLipY:0,upperBowDip:0,upperStrokeW:2.3,lowerLipY:.4,lowerLipCurveY:1.2,lowerLipOpacity:.25,underShadowOpacity:.85,cavityRx:1,cavityRy:.3,cavityOpacity:0,lipFillOpacity:0,teethW:.5,teethH:.5,teethYOffset:-1,teethOpacity:0,tongueRx:.5,tongueRy:.5,tongueYOffset:1,tongueOpacity:0,cheekPuffR:.1,cheekPuffOpacity:0,dimpleOpacity:0}};if(r===`th`)return{tongueHex:`#f43f5e`,params:{mouthHalfW:6.5,cornerY:0,upperLipY:-1.8,upperBowDip:-.5,upperStrokeW:1.4,lowerLipY:2.4,lowerLipCurveY:3.6,lowerLipOpacity:.7,underShadowOpacity:.35,cavityRx:6.5,cavityRy:3.5,cavityOpacity:1,lipFillOpacity:0,teethW:8,teethH:2.2,teethYOffset:-2.5,teethOpacity:1,tongueRx:4.5,tongueRy:2,tongueYOffset:1,tongueOpacity:1,cheekPuffR:.1,cheekPuffOpacity:0,dimpleOpacity:0}};if(r===`f-mouth`)return{tongueHex:`#e07a70`,params:{mouthHalfW:7,cornerY:-.8,upperLipY:.4,upperBowDip:.5,upperStrokeW:1.6,lowerLipY:1.2,lowerLipCurveY:3.2,lowerLipOpacity:1,underShadowOpacity:.45,cavityRx:4.8,cavityRy:1.2,cavityOpacity:.35,lipFillOpacity:0,teethW:8,teethH:2,teethYOffset:-2,teethOpacity:1,tongueRx:.5,tongueRy:.5,tongueYOffset:1,tongueOpacity:0,cheekPuffR:.1,cheekPuffOpacity:0,dimpleOpacity:0}};if(r===`smile`)return{tongueHex:`#e07a70`,params:{mouthHalfW:8.2,cornerY:-1.4,upperLipY:-.4,upperBowDip:.6,upperStrokeW:1.6,lowerLipY:1.8,lowerLipCurveY:5.8,lowerLipOpacity:1,underShadowOpacity:.5,cavityRx:5.6,cavityRy:2.2,cavityOpacity:.25,lipFillOpacity:.9,teethW:8.2,teethH:1.9,teethYOffset:-.8,teethOpacity:.92,tongueRx:.5,tongueRy:.5,tongueYOffset:1,tongueOpacity:0,cheekPuffR:.1,cheekPuffOpacity:0,dimpleOpacity:.85}};if(!n&&r!==`closed`&&r!==`neutral`){let e=1.4+Math.abs(Math.sin(t*Math.PI*2))*2.2;return{tongueHex:`#e07a70`,params:{mouthHalfW:6.2,cornerY:0,upperLipY:-e*.45,upperBowDip:-.4,upperStrokeW:1.4,lowerLipY:e*.65,lowerLipCurveY:e*1.15,lowerLipOpacity:.75,underShadowOpacity:.4,cavityRx:6.2,cavityRy:e,cavityOpacity:.92,lipFillOpacity:0,teethW:7.2,teethH:1.6,teethYOffset:-e*.55,teethOpacity:.82,tongueRx:2.4,tongueRy:.9,tongueYOffset:e*.35,tongueOpacity:.45,cheekPuffR:.1,cheekPuffOpacity:0,dimpleOpacity:0}}}return{tongueHex:`#e07a70`,params:{mouthHalfW:7,cornerY:0,upperLipY:-.5,upperBowDip:-1.3,upperStrokeW:1.8,lowerLipY:.5,lowerLipCurveY:3.8,lowerLipOpacity:1,underShadowOpacity:.75,cavityRx:1,cavityRy:.3,cavityOpacity:0,lipFillOpacity:0,teethW:.5,teethH:.5,teethYOffset:-1,teethOpacity:0,tongueRx:.5,tongueRy:.5,tongueYOffset:1,tongueOpacity:0,cheekPuffR:.1,cheekPuffOpacity:0,dimpleOpacity:0}}}function os(e,t,n){var r=e?.eyebrows;let i=r===`raised`?{browDeltaY:-6.5,browAngle:-2,raisedCreaseOpacity:.38,furrowCreaseOpacity:0}:r===`furrowed`?{browDeltaY:3.5,browAngle:5,raisedCreaseOpacity:0,furrowCreaseOpacity:.48}:{browDeltaY:0,browAngle:0,raisedCreaseOpacity:0,furrowCreaseOpacity:0},a=as(e?.mouth,t,n);return{brow:i,mouth:a.params,tongueHex:a.tongueHex}}function ss(e,t,n){let r=so(n);return r>=.995?t:r<=.005?e:{tongueHex:r<.5?e.tongueHex:t.tongueHex,brow:{browDeltaY:X(e.brow.browDeltaY,t.brow.browDeltaY,r),browAngle:X(e.brow.browAngle,t.brow.browAngle,r),raisedCreaseOpacity:X(e.brow.raisedCreaseOpacity,t.brow.raisedCreaseOpacity,r),furrowCreaseOpacity:X(e.brow.furrowCreaseOpacity,t.brow.furrowCreaseOpacity,r)},mouth:{mouthHalfW:X(e.mouth.mouthHalfW,t.mouth.mouthHalfW,r),cornerY:X(e.mouth.cornerY,t.mouth.cornerY,r),upperLipY:X(e.mouth.upperLipY,t.mouth.upperLipY,r),upperBowDip:X(e.mouth.upperBowDip,t.mouth.upperBowDip,r),upperStrokeW:X(e.mouth.upperStrokeW,t.mouth.upperStrokeW,r),lowerLipY:X(e.mouth.lowerLipY,t.mouth.lowerLipY,r),lowerLipCurveY:X(e.mouth.lowerLipCurveY,t.mouth.lowerLipCurveY,r),lowerLipOpacity:X(e.mouth.lowerLipOpacity,t.mouth.lowerLipOpacity,r),underShadowOpacity:X(e.mouth.underShadowOpacity,t.mouth.underShadowOpacity,r),cavityRx:X(e.mouth.cavityRx,t.mouth.cavityRx,r),cavityRy:X(e.mouth.cavityRy,t.mouth.cavityRy,r),cavityOpacity:X(e.mouth.cavityOpacity,t.mouth.cavityOpacity,r),lipFillOpacity:X(e.mouth.lipFillOpacity,t.mouth.lipFillOpacity,r),teethW:X(e.mouth.teethW,t.mouth.teethW,r),teethH:X(e.mouth.teethH,t.mouth.teethH,r),teethYOffset:X(e.mouth.teethYOffset,t.mouth.teethYOffset,r),teethOpacity:X(e.mouth.teethOpacity,t.mouth.teethOpacity,r),tongueRx:X(e.mouth.tongueRx,t.mouth.tongueRx,r),tongueRy:X(e.mouth.tongueRy,t.mouth.tongueRy,r),tongueYOffset:X(e.mouth.tongueYOffset,t.mouth.tongueYOffset,r),tongueOpacity:X(e.mouth.tongueOpacity,t.mouth.tongueOpacity,r),cheekPuffR:X(e.mouth.cheekPuffR,t.mouth.cheekPuffR,r),cheekPuffOpacity:X(e.mouth.cheekPuffOpacity,t.mouth.cheekPuffOpacity,r),dimpleOpacity:X(e.mouth.dimpleOpacity,t.mouth.dimpleOpacity,r)}}}var cs=`http://www.w3.org/2000/svg`;function Z(e){return(Number.isFinite(e)?e:0).toFixed(1)}function Q(e){return(Number.isFinite(e)?e:0).toFixed(2)}function ls(e){return Math.max(.68,Math.min(1.38,Number.isFinite(e)?e:1))}function $(e,t,n){return{x:e.x+(t.x-e.x)*n,y:e.y+(t.y-e.y)*n,z:e.z+(t.z-e.z)*n}}function us(e,t){return{x:e.x+t.x,y:e.y+t.y,z:e.z+t.z}}function ds(e,t){return{x:e.x-t.x,y:e.y-t.y,z:e.z-t.z}}function ec(e,t,n,r,i,a){let o=r-e,s=i-t,c=Math.hypot(o,s);if(c<=Math.abs(n-a)+.65){let o=c<.01?r:(e+r)*.5,s=c<.01?i:(t+i)*.5,l=Math.max(.5,Math.max(n,a));return`M ${Z(o-l)} ${Z(s)} A ${Z(l)} ${Z(l)} 0 1 0 ${Z(o+l)} ${Z(s)} A ${Z(l)} ${Z(l)} 0 1 0 ${Z(o-l)} ${Z(s)} Z`}let l=o/c,u=-(s/c),d=l,f=e+u*n,p=t+d*n,m=e-u*n,h=t-d*n,g=r+u*a,_=i+d*a,v=r-u*a,y=i-d*a;return`M ${Z(f)} ${Z(p)} L ${Z(g)} ${Z(_)} A ${Z(a)} ${Z(a)} 0 0 0 ${Z(v)} ${Z(y)} L ${Z(m)} ${Z(h)} A ${Z(n)} ${Z(n)} 0 0 0 ${Z(f)} ${Z(p)} Z`}var tc=class{svg=null;attrCache=new WeakMap;styleCache=new WeakMap;stats={mountCount:0,nodeAllocCount:0,frameCount:0,lociSkipped:0,bodySkipped:0,headSkipped:0,domHandSkipped:0,baseHandSkipped:0,attrWrites:0,styleWrites:0,zOrderSwaps:0};stageGroup=null;lociLayer=null;bodyLayer=null;headLayer=null;baseHandLayer=null;domHandLayer=null;handFilterUrl=`url(#bsl-hand-depth-shadow)`;lociCircles=[];bodyNodes=null;headNodes=null;baseHandPool=null;domHandPool=null;lastLociKey=``;lastBodyKey=``;lastHeadKey=``;lastDomHandKey=``;lastDomHandDepth=0;lastBaseHandKey=``;lastBaseHandResult=null;dominantInFront=!0;getStats(){return{...this.stats}}isMountedOn(e){return!!(e&&this.svg===e)}setHandFilter(e){this.handFilterUrl=e||`url(#bsl-hand-depth-shadow)`,this.baseHandLayer&&this.setAttr(this.baseHandLayer,`filter`,this.handFilterUrl),this.domHandLayer&&this.setAttr(this.domHandLayer,`filter`,this.handFilterUrl)}createEl(e,t,n){let r=e.createElementNS(cs,t);if(this.stats.nodeAllocCount++,n)for(let[e,t]of Object.entries(n))this.setAttr(r,e,t);return r}setAttr(e,t,n){let r=this.attrCache.get(e);r||(r=new Map,this.attrCache.set(e,r)),r.get(t)!==n&&(r.set(t,n),e.setAttribute(t,n),this.stats.attrWrites++)}setStyle(e,t,n){if(!e)return;let r=e.style;if(!r)return;let i=this.styleCache.get(e);i||(i=Object.create(null),this.styleCache.set(e,i)),i[t]!==n&&(i[t]=n,r[t]=n,this.stats.styleWrites++)}clearGroup(e){for(;e.firstChild;)e.removeChild(e.firstChild)}createHandPool(e,t){this.clearGroup(t),this.setAttr(t,`filter`,this.handFilterUrl);let n=this.createEl(e,`path`,{fill:`url(#bsl-skin-base)`,stroke:`#c27a4b`,"stroke-width":`1.05`,"stroke-linejoin":`round`,"shape-rendering":`optimizeSpeed`}),r=this.createEl(e,`line`,{stroke:`#1e293b`,"stroke-linecap":`round`,opacity:`0.65`}),i=this.createEl(e,`g`,{"data-role":`back-digits`}),a=this.createEl(e,`g`,{"data-role":`palm`}),o=this.createEl(e,`path`,{"stroke-width":`1.05`,"stroke-linejoin":`round`,"shape-rendering":`optimizeSpeed`}),s=this.createEl(e,`path`,{fill:`none`,"stroke-width":`0.8`,"stroke-linecap":`round`,"shape-rendering":`optimizeSpeed`,opacity:`0.42`}),c=this.createEl(e,`path`,{fill:`none`,"stroke-width":`0.8`,"stroke-linecap":`round`,"shape-rendering":`optimizeSpeed`,opacity:`0.38`});a.appendChild(o),a.appendChild(s),a.appendChild(c);let l=[],u=[`0.38`,`0.35`,`0.32`,`0.28`];for(let t=0;t<4;t++){let n=this.createEl(e,`circle`,{fill:`#fff3e6`,opacity:u[t],display:`none`});l.push(n),a.appendChild(n)}let d=this.createEl(e,`g`,{"data-role":`front-digits`}),f=[];for(let t=0;t<5;t++){let n=this.createEl(e,`g`,{"data-digit":String(t)}),r=this.createEl(e,`path`,{"stroke-width":`0.85`,"stroke-linejoin":`round`,"shape-rendering":`optimizeSpeed`}),i=this.createEl(e,`path`,{"stroke-width":`0.85`,"stroke-linejoin":`round`,"shape-rendering":`optimizeSpeed`}),a=this.createEl(e,`circle`),o=this.createEl(e,`line`,{"stroke-width":`0.65`,"stroke-linecap":`round`}),s=this.createEl(e,`ellipse`,{fill:`#fff7ed`,"fill-opacity":`0.62`,"stroke-opacity":`0.32`,"stroke-width":`0.45`,display:`none`}),c=this.createEl(e,`circle`,{fill:`#fff7ed`,"fill-opacity":`0.34`,display:`none`}),l=this.createEl(e,`circle`,{stroke:`#ffffff`,"stroke-width":`1`,display:`none`}),u=this.createEl(e,`circle`,{fill:`#ffffff`,display:`none`});n.appendChild(r),n.appendChild(i),n.appendChild(a),n.appendChild(o),n.appendChild(s),n.appendChild(c),n.appendChild(l),n.appendChild(u),d.appendChild(n),f.push({group:n,prox:r,dist:i,joint:a,crease:o,nail:s,pad:c,guideOuter:l,guideInner:u})}return t.appendChild(n),t.appendChild(r),t.appendChild(i),t.appendChild(a),t.appendChild(d),{root:t,forearm:n,cuff:r,backDigits:i,palmGroup:a,palmPath:o,crease1:s,crease2:c,knuckles:l,frontDigits:d,digits:f,lastOrderKey:``}}mount(e){if(this.svg===e)return;let t=e.ownerDocument||document;if(this.svg=e,this.stats.mountCount++,this.lastLociKey=``,this.lastBodyKey=``,this.lastHeadKey=``,this.lastDomHandKey=``,this.lastDomHandDepth=0,this.lastBaseHandKey=``,this.lastBaseHandResult=null,this.dominantInFront=!0,this.stageGroup=e.querySelector(`#bsl-viewport-stage`)||e,this.lociLayer=e.querySelector(`#bsl-layer-loci`),this.bodyLayer=e.querySelector(`#bsl-layer-body`),this.headLayer=e.querySelector(`#bsl-layer-head`),this.baseHandLayer=e.querySelector(`#bsl-layer-base-hand`),this.domHandLayer=e.querySelector(`#bsl-layer-dominant-hand`),this.stageGroup&&this.stageGroup!==e&&(this.setStyle(this.stageGroup,`transformBox`,`view-box`),this.setStyle(this.stageGroup,`transformOrigin`,`0px 0px`)),this.setStyle(this.lociLayer,`isolation`,`isolate`),this.setStyle(this.bodyLayer,`isolation`,`isolate`),this.setStyle(this.headLayer,`isolation`,`isolate`),this.setStyle(this.headLayer,`willChange`,`transform`),this.setStyle(this.baseHandLayer,`isolation`,`isolate`),this.setStyle(this.baseHandLayer,`willChange`,`transform`),this.setStyle(this.domHandLayer,`isolation`,`isolate`),this.setStyle(this.domHandLayer,`willChange`,`transform`),this.lociCircles=[],this.lociLayer){this.clearGroup(this.lociLayer);for(let e=0;e<6;e++){let e=this.createEl(t,`circle`,{r:`2`,fill:`#38bdf8`});this.lociLayer.appendChild(e),this.lociCircles.push(e)}}if(this.bodyLayer){this.clearGroup(this.bodyLayer);let e=this.createEl(t,`path`,{fill:`url(#bsl-sleeve-grad)`,stroke:`#0f172a`,"stroke-width":`1.2`,"shape-rendering":`optimizeSpeed`}),n=this.createEl(t,`path`,{fill:`url(#bsl-sleeve-grad)`,stroke:`#0f172a`,"stroke-width":`1.2`,"shape-rendering":`optimizeSpeed`}),r=this.createEl(t,`path`,{fill:`url(#bsl-shirt-grad)`,stroke:`#334155`,"stroke-width":`1.5`,"shape-rendering":`optimizeSpeed`}),i=this.createEl(t,`path`,{fill:`none`,stroke:`rgba(255,255,255,0.12)`,"stroke-width":`1.4`,"stroke-linecap":`round`}),a=this.createEl(t,`path`,{fill:`none`,stroke:`rgba(255,255,255,0.12)`,"stroke-width":`1.4`,"stroke-linecap":`round`}),o=this.createEl(t,`ellipse`,{rx:`2.5`,ry:`1.5`,fill:`rgba(0,0,0,0.3)`}),s=this.createEl(t,`path`,{fill:`none`,stroke:`#38bdf8`,"stroke-width":`2`,"stroke-linecap":`round`});this.bodyLayer.appendChild(e),this.bodyLayer.appendChild(n),this.bodyLayer.appendChild(r),this.bodyLayer.appendChild(i),this.bodyLayer.appendChild(a),this.bodyLayer.appendChild(o),this.bodyLayer.appendChild(s),this.bodyNodes={leftSleeve:e,rightSleeve:n,torso:r,clavicleL:i,clavicleR:a,notch:o,collar:s}}if(this.headLayer){this.clearGroup(this.headLayer);let e=this.createEl(t,`path`,{fill:`url(#bsl-skin-base)`,stroke:`#d99564`,"stroke-width":`1`}),n=this.createEl(t,`path`,{fill:`url(#bsl-skin-base)`,stroke:`#d99564`,"stroke-width":`1`}),r=this.createEl(t,`path`,{fill:`url(#bsl-skin-base)`,stroke:`#d99564`,"stroke-width":`1`}),i=this.createEl(t,`line`,{stroke:`#d99564`,"stroke-width":`1`,opacity:`0.4`}),a=this.createEl(t,`line`,{stroke:`#d99564`,"stroke-width":`1`,opacity:`0.4`}),o=this.createEl(t,`path`,{fill:`url(#bsl-skin-base)`,stroke:`#d99564`,"stroke-width":`1.4`,filter:`url(#bsl-shadow)`}),s=this.createEl(t,`path`,{fill:`url(#bsl-hair-grad)`,stroke:`#0f172a`,"stroke-width":`1.2`}),c=this.createEl(t,`path`,{stroke:`#cb7c49`,"stroke-width":`1`,fill:`none`,opacity:`0`}),l=this.createEl(t,`line`,{stroke:`#cb7c49`,"stroke-width":`1.2`,opacity:`0`}),u=this.createEl(t,`line`,{stroke:`#cb7c49`,"stroke-width":`1.2`,opacity:`0`}),d=this.createEl(t,`path`,{stroke:`#2a2523`,"stroke-width":`2.6`,"stroke-linecap":`round`,"shape-rendering":`optimizeSpeed`,fill:`none`}),f=this.createEl(t,`path`,{stroke:`#2a2523`,"stroke-width":`2.6`,"stroke-linecap":`round`,"shape-rendering":`optimizeSpeed`,fill:`none`}),p=this.createEl(t,`path`,{fill:`#f8fafc`,stroke:`#1c1917`,"stroke-width":`1`,"shape-rendering":`optimizeSpeed`}),m=this.createEl(t,`circle`,{r:`2.8`,fill:`url(#bsl-iris-grad)`}),h=this.createEl(t,`circle`,{r:`1.4`,fill:`#090d16`}),g=this.createEl(t,`circle`,{r:`0.7`,fill:`#ffffff`}),_=this.createEl(t,`path`,{fill:`#f8fafc`,stroke:`#1c1917`,"stroke-width":`1`,"shape-rendering":`optimizeSpeed`}),v=this.createEl(t,`circle`,{r:`2.8`,fill:`url(#bsl-iris-grad)`}),y=this.createEl(t,`circle`,{r:`1.4`,fill:`#090d16`}),b=this.createEl(t,`circle`,{r:`0.7`,fill:`#ffffff`}),x=this.createEl(t,`path`,{stroke:`#1c1917`,"stroke-width":`1.4`,"shape-rendering":`optimizeSpeed`,fill:`none`}),S=this.createEl(t,`path`,{stroke:`#1c1917`,"stroke-width":`1.4`,"shape-rendering":`optimizeSpeed`,fill:`none`}),C=this.createEl(t,`path`,{fill:`none`,stroke:`#d99564`,"stroke-width":`1.2`,"stroke-linecap":`round`}),w=this.createEl(t,`circle`,{r:`1`,fill:`#cb7c49`}),T=this.createEl(t,`circle`,{r:`1`,fill:`#cb7c49`}),E=this.createEl(t,`circle`,{fill:`#f8be93`,filter:`none`,display:`none`,opacity:`0`}),D=this.createEl(t,`circle`,{fill:`#f8be93`,filter:`none`,display:`none`,opacity:`0`}),O=this.createEl(t,`path`,{fill:`url(#bsl-lip-grad)`,stroke:`#c9564c`,"stroke-width":`1`,"shape-rendering":`optimizeSpeed`,opacity:`0`}),k=this.createEl(t,`ellipse`,{fill:`#140a08`,stroke:`#c9564c`,"stroke-width":`1`,opacity:`0`}),A=this.createEl(t,`rect`,{fill:`#ffffff`,rx:`0.8`,opacity:`0`}),ee=this.createEl(t,`ellipse`,{fill:`#e07a70`,opacity:`0`}),j=this.createEl(t,`path`,{stroke:`#c9564c`,"stroke-width":`1.8`,"stroke-linecap":`round`,"shape-rendering":`optimizeSpeed`,fill:`none`}),M=this.createEl(t,`path`,{stroke:`#e27c73`,"stroke-width":`2`,"stroke-linecap":`round`,"shape-rendering":`optimizeSpeed`,fill:`none`}),N=this.createEl(t,`path`,{stroke:`#d99564`,"stroke-width":`1`,fill:`none`}),P=this.createEl(t,`line`,{stroke:`#d99564`,"stroke-width":`1`,opacity:`0`}),F=this.createEl(t,`line`,{stroke:`#d99564`,"stroke-width":`1`,opacity:`0`}),I=[e,n,r,i,a,o,s,c,l,u,d,f,p,m,h,g,_,v,y,b,x,S,C,w,T,E,D,O,k,A,ee,j,M,N,P,F];for(let e of I)this.headLayer.appendChild(e);this.headNodes={leftEar:e,rightEar:n,neck:r,scmL:i,scmR:a,face:o,hair:s,raisedCrease:c,furrowL:l,furrowR:u,browL:d,browR:f,eyeContourL:p,irisL:m,pupilL:h,catchL:g,eyeContourR:_,irisR:v,pupilR:y,catchR:b,lashL:x,lashR:S,noseBridge:C,nostrilL:w,nostrilR:T,cheekL:E,cheekR:D,lipFill:O,mouthCavity:k,teeth:A,tongue:ee,upperLip:j,lowerLip:M,underLipShadow:N,dimpleL:P,dimpleR:F}}this.baseHandLayer&&(this.baseHandPool=this.createHandPool(t,this.baseHandLayer)),this.domHandLayer&&(this.domHandPool=this.createHandPool(t,this.domHandLayer))}renderFrame(e,t){this.svg!==e&&this.mount(e),this.stats.frameCount++,this.updateLociLayer(t.cam,t.ox,t.oy,t.grammarMode),this.updateBodyLayer(t.cam,t.ox,t.oy,t.leftElbow3D,t.rightElbow3D,t.leftShoulder3D,t.rightShoulder3D),this.updateHeadLayer(t.cam,t.ox,t.oy,t.nmf,t.facialMorph,t.currentAnimProgress,t.eyeBlinkProgress);let n=this.updateBaseHandLayer(t),r=this.updateDominantHandLayer(t),i=r<=n.depth+2.5;if(i!==this.dominantInFront&&this.baseHandLayer&&this.domHandLayer&&this.svg){let e=this.stageGroup||this.domHandLayer.parentNode||this.svg;this.dominantInFront=i,this.stats.zOrderSwaps++,i?e.appendChild(this.domHandLayer):e.appendChild(this.baseHandLayer)}return{liveBaseForearm:n.liveBaseForearm,liveBaseWrist:n.liveBaseWrist,liveBaseKnuckle:n.liveBaseKnuckle,liveBasePalm:n.liveBasePalm,liveBaseTip:n.liveBaseTip,dominantDepth:r,baseDepth:n.depth}}updateLociLayer(e,t,n,r){if(!this.lociLayer||this.lociCircles.length===0)return;let i=`${r}|${Z(e.yaw)}|${Z(e.pitch)}|${e.distance}`;if(i===this.lastLociKey){this.stats.lociSkipped++;return}if(this.lastLociKey=i,r===`makaton`){this.setAttr(this.lociLayer,`display`,`none`);return}this.setAttr(this.lociLayer,`display`,``);let a=[ai.LOCUS_A,ai.LOCUS_B,ai.LOCUS_HIGH,ai.LOCUS_LOW,ai.ME,ai.YOU];for(let r=0;r<a.length;r++){let i=this.lociCircles[r],o=T(a[r].coords,e,t,n);o.scale>0?(this.setAttr(i,`display`,``),this.setAttr(i,`cx`,Z(o.x)),this.setAttr(i,`cy`,Z(o.y))):this.setAttr(i,`display`,`none`)}}updateBodyLayer(e,t,n,r,i,a,o){if(!this.bodyNodes)return;let s=a||uo,c=o||es,l=`${Z(e.yaw)}|${Z(e.pitch)}|${Z(s.x)}|${Z(s.y)}|${Z(s.z)}|${Z(c.x)}|${Z(c.y)}|${Z(c.z)}|${Z(r.x)}|${Z(r.y)}|${Z(r.z)}|${Z(i.x)}|${Z(i.y)}|${Z(i.z)}`;if(l===this.lastBodyKey){this.stats.bodySkipped++;return}this.lastBodyKey=l;let u=T({x:0,y:-24,z:0},e,t,n),d=T(s,e,t,n),f=T(c,e,t,n),p=T({x:-44,y:75,z:-10},e,t,n),m=T({x:44,y:75,z:-10},e,t,n),h=T(r,e,t,n),g=T(i,e,t,n),_=ls(d.scale),v=ls(f.scale),y=ls(h.scale),b=ls(g.scale),x=`M ${Z(d.x)} ${Z(d.y)} Q ${Z(u.x)} ${Z(u.y+4)} ${Z(f.x)} ${Z(f.y)} L ${Z(f.x-2)} ${Z(f.y+28)} L ${Z(m.x)} ${Z(m.y)} L ${Z(p.x)} ${Z(p.y)} L ${Z(d.x+2)} ${Z(d.y+28)} Z`,S=`M ${Z(u.x-14)} ${Z(u.y-7)} Q ${Z(u.x)} ${Z(u.y+9)} ${Z(u.x+14)} ${Z(u.y-7)}`,C=`M ${Z(u.x-3)} ${Z(u.y+11)} Q ${Z(d.x+26)} ${Z(d.y+4)} ${Z(d.x+10)} ${Z(d.y+6)}`,w=`M ${Z(u.x+3)} ${Z(u.y+11)} Q ${Z(f.x-26)} ${Z(f.y+4)} ${Z(f.x-10)} ${Z(f.y+6)}`,E=ec(d.x+2.5*_,d.y+7.5*_,9.6*_,h.x,h.y,6.6*y),D=ec(f.x-2.5*v,f.y+7.5*v,9.6*v,g.x,g.y,6.6*b);this.setAttr(this.bodyNodes.leftSleeve,`d`,E),this.setAttr(this.bodyNodes.rightSleeve,`d`,D),this.setAttr(this.bodyNodes.torso,`d`,x),this.setAttr(this.bodyNodes.clavicleL,`d`,C),this.setAttr(this.bodyNodes.clavicleR,`d`,w),this.setAttr(this.bodyNodes.notch,`cx`,Z(u.x)),this.setAttr(this.bodyNodes.notch,`cy`,Z(u.y+11)),this.setAttr(this.bodyNodes.collar,`d`,S)}updateHeadLayer(e,t,n,r,i,a,o){let s=this.headNodes;if(!s)return;let{x:c,y:l}=ee(r,a),u=0,d=0;if(r.gaze){if(typeof r.gaze==`string`){let e=r.gaze.toLowerCase();e.includes(`left`)?u=-1.6:e.includes(`right`)&&(u=1.6),e.includes(`up`)||e.includes(`high`)?d=-1:(e.includes(`down`)||e.includes(`low`))&&(d=1)}else u=Math.max(-1.8,Math.min(1.8,(r.gaze.x||0)*.03)),d=Math.max(-1.1,Math.min(1.1,(r.gaze.y||0)*.02))}else r.roleShift&&(u=Math.max(-1.6,Math.min(1.6,-(r.roleShift.yaw||0)*.07)),d=r.roleShift.elevation===`high`?-.9:r.roleShift.elevation===`low`?.9:0);let f=`${Z(e.yaw)}|${Z(e.pitch)}|${Z(c)}|${Z(l)}|${Q(o)}|${Q(u)}|${Q(d)}|${Q(i.brow.browDeltaY)}|${Q(i.brow.browAngle)}|${Q(i.mouth.mouthHalfW)}|${Q(i.mouth.cornerY)}|${Q(i.mouth.cavityRy)}|${Q(i.mouth.lowerLipCurveY)}|${Q(i.mouth.cheekPuffOpacity)}|${Q(i.mouth.teethOpacity)}|${Q(i.mouth.tongueOpacity)}|${Q(i.mouth.lipFillOpacity)}|${Q(i.mouth.dimpleOpacity)}`;if(f===this.lastHeadKey){this.stats.headSkipped++;return}this.lastHeadKey=f;let p=T({x:c,y:-72+l,z:0},e,t,n),m=T({x:c*.5,y:-36+l*.5,z:0},e,t,n),h=T({x:c,y:-46+l,z:0},e,t,n),g=p.scale,_=21*g,v=p.y+2,y=5.5*g,b=11*g;this.setAttr(s.leftEar,`d`,`M ${Z(p.x-_+1)} ${Z(v-b*.5)} C ${Z(p.x-_-y)} ${Z(v-b*.4)} ${Z(p.x-_-y)} ${Z(v+b*.4)} ${Z(p.x-_+2)} ${Z(v+b*.5)} Z`),this.setAttr(s.rightEar,`d`,`M ${Z(p.x+_-1)} ${Z(v-b*.5)} C ${Z(p.x+_+y)} ${Z(v-b*.4)} ${Z(p.x+_+y)} ${Z(v+b*.4)} ${Z(p.x+_-2)} ${Z(v+b*.5)} Z`);let x=11*g,S=14*g;this.setAttr(s.neck,`d`,`M ${Z(m.x-x)} ${Z(p.y+10)} L ${Z(m.x-S)} ${Z(m.y+13)} L ${Z(m.x+S)} ${Z(m.y+13)} L ${Z(m.x+x)} ${Z(p.y+10)} Z`),this.setAttr(s.scmL,`x1`,Z(m.x-6)),this.setAttr(s.scmL,`y1`,Z(p.y+11)),this.setAttr(s.scmL,`x2`,Z(m.x-2)),this.setAttr(s.scmL,`y2`,Z(m.y+12)),this.setAttr(s.scmR,`x1`,Z(m.x+6)),this.setAttr(s.scmR,`y1`,Z(p.y+11)),this.setAttr(s.scmR,`x2`,Z(m.x+2)),this.setAttr(s.scmR,`y2`,Z(m.y+12));let C=p.y-_*1.05,w=p.y+4,E=p.y+17,D=h.y;this.setAttr(s.face,`d`,`M ${Z(p.x)} ${Z(C)} C ${Z(p.x+_*1.05)} ${Z(C)} ${Z(p.x+_*1.02)} ${Z(w)} ${Z(p.x+_*.88)} ${Z(E)} C ${Z(p.x+_*.65)} ${Z(E+7)} ${Z(p.x+6)} ${Z(D)} ${Z(p.x)} ${Z(D)} C ${Z(p.x-6)} ${Z(D)} ${Z(p.x-_*.65)} ${Z(E+7)} ${Z(p.x-_*.88)} ${Z(E)} C ${Z(p.x-_*1.02)} ${Z(w)} ${Z(p.x-_*1.05)} ${Z(C)} ${Z(p.x)} ${Z(C)} Z`),this.setAttr(s.hair,`d`,`M ${Z(p.x-_*1.08)} ${Z(w)} C ${Z(p.x-_*1.15)} ${Z(C-5)} ${Z(p.x+_*1.15)} ${Z(C-5)} ${Z(p.x+_*1.08)} ${Z(w)} C ${Z(p.x+_*.95)} ${Z(p.y-4)} ${Z(p.x+_*.4)} ${Z(p.y-12)} ${Z(p.x-2)} ${Z(p.y-11)} C ${Z(p.x-_*.5)} ${Z(p.y-10)} ${Z(p.x-_*.9)} ${Z(p.y-2)} ${Z(p.x-_*1.08)} ${Z(w)} Z`);let O=p.y-5.5+i.brow.browDeltaY,k=i.brow.browAngle,A=Math.max(0,k/5),j=Math.max(0,-k/2),M=3.2-A*.8,N=O+A*2.8-j*.6,P=O-1.2-j*2.2+A*.5,F=O+.8-A*1.4-j*.2;this.setAttr(s.raisedCrease,`opacity`,Q(Math.min(.65,i.brow.raisedCreaseOpacity*1.45))),i.brow.raisedCreaseOpacity>.01&&this.setAttr(s.raisedCrease,`d`,`M ${Z(p.x-11.5)} ${Z(O-4.8)} Q ${Z(p.x)} ${Z(O-7.4)} ${Z(p.x+11.5)} ${Z(O-4.8)}`);let I=Math.min(.75,i.brow.furrowCreaseOpacity*1.45);this.setAttr(s.furrowL,`opacity`,Q(I)),this.setAttr(s.furrowR,`opacity`,Q(I)),i.brow.furrowCreaseOpacity>.01&&(this.setAttr(s.furrowL,`x1`,Z(p.x-1.8)),this.setAttr(s.furrowL,`y1`,Z(O-2.6)),this.setAttr(s.furrowL,`x2`,Z(p.x-1.4)),this.setAttr(s.furrowL,`y2`,Z(O+3.8)),this.setAttr(s.furrowR,`x1`,Z(p.x+1.8)),this.setAttr(s.furrowR,`y1`,Z(O-2.6)),this.setAttr(s.furrowR,`x2`,Z(p.x+1.4)),this.setAttr(s.furrowR,`y2`,Z(O+3.8))),this.setAttr(s.browL,`d`,`M ${Z(p.x-14.5)} ${Z(F)} Q ${Z(p.x-9)} ${Z(P)} ${Z(p.x-M)} ${Z(N)}`),this.setAttr(s.browR,`d`,`M ${Z(p.x+M)} ${Z(N)} Q ${Z(p.x+9)} ${Z(P)} ${Z(p.x+14.5)} ${Z(F)}`);let L=1+j*.24-A*.24,R=1+j*.12-A*.14-i.mouth.dimpleOpacity*.22,te=3.4*(1-o),z=Math.max(.35,te*L),B=Math.max(.35,te*R),ne=p.x-8.5*g,V=p.x+8.5*g,H=p.y+2;this.setAttr(s.eyeContourL,`d`,`M ${Z(ne-6)} ${Z(H)} Q ${Z(ne)} ${Z(H-z*1.1)} ${Z(ne+6)} ${Z(H)} Q ${Z(ne)} ${Z(H+B*1.1)} ${Z(ne-6)} ${Z(H)} Z`),this.setAttr(s.eyeContourR,`d`,`M ${Z(V-6)} ${Z(H)} Q ${Z(V)} ${Z(H-z*1.1)} ${Z(V+6)} ${Z(H)} Q ${Z(V)} ${Z(H+B*1.1)} ${Z(V-6)} ${Z(H)} Z`);let U=o>.72?`0`:`1`;this.setAttr(s.irisL,`cx`,Z(ne+u)),this.setAttr(s.irisL,`cy`,Z(H+d)),this.setAttr(s.irisL,`opacity`,U),this.setAttr(s.pupilL,`cx`,Z(ne+u)),this.setAttr(s.pupilL,`cy`,Z(H+d)),this.setAttr(s.pupilL,`opacity`,U),this.setAttr(s.catchL,`cx`,Z(ne+u-.9)),this.setAttr(s.catchL,`cy`,Z(H+d-.9)),this.setAttr(s.catchL,`opacity`,U),this.setAttr(s.irisR,`cx`,Z(V+u)),this.setAttr(s.irisR,`cy`,Z(H+d)),this.setAttr(s.irisR,`opacity`,U),this.setAttr(s.pupilR,`cx`,Z(V+u)),this.setAttr(s.pupilR,`cy`,Z(H+d)),this.setAttr(s.pupilR,`opacity`,U),this.setAttr(s.catchR,`cx`,Z(V+u-.9)),this.setAttr(s.catchR,`cy`,Z(H+d-.9)),this.setAttr(s.catchR,`opacity`,U),this.setAttr(s.lashL,`d`,`M ${Z(ne-6.5)} ${Z(H)} Q ${Z(ne)} ${Z(H-z*1.3)} ${Z(ne+6.5)} ${Z(H)}`),this.setAttr(s.lashR,`d`,`M ${Z(V-6.5)} ${Z(H)} Q ${Z(V)} ${Z(H-z*1.3)} ${Z(V+6.5)} ${Z(H)}`);let W=p.y-1,G=p.y+9;this.setAttr(s.noseBridge,`d`,`M ${Z(p.x-1.5)} ${Z(W)} L ${Z(p.x-1.8)} ${Z(G-2)} Q ${Z(p.x-4)} ${Z(G)} ${Z(p.x)} ${Z(G+1)} Q ${Z(p.x+4)} ${Z(G)} ${Z(p.x+1.8)} ${Z(G-2)}`),this.setAttr(s.nostrilL,`cx`,Z(p.x-3)),this.setAttr(s.nostrilL,`cy`,Z(G)),this.setAttr(s.nostrilR,`cx`,Z(p.x+3)),this.setAttr(s.nostrilR,`cy`,Z(G));let K=i.mouth,q=p.y+17;if(K.cheekPuffOpacity>.01?(this.setAttr(s.cheekL,`display`,``),this.setAttr(s.cheekR,`display`,``),this.setAttr(s.cheekL,`filter`,`url(#bsl-glow)`),this.setAttr(s.cheekR,`filter`,`url(#bsl-glow)`),this.setAttr(s.cheekL,`opacity`,Q(K.cheekPuffOpacity)),this.setAttr(s.cheekR,`opacity`,Q(K.cheekPuffOpacity)),this.setAttr(s.cheekL,`cx`,Z(p.x-14)),this.setAttr(s.cheekL,`cy`,Z(q-2)),this.setAttr(s.cheekL,`r`,Z(K.cheekPuffR)),this.setAttr(s.cheekR,`cx`,Z(p.x+14)),this.setAttr(s.cheekR,`cy`,Z(q-2)),this.setAttr(s.cheekR,`r`,Z(K.cheekPuffR))):(this.setAttr(s.cheekL,`display`,`none`),this.setAttr(s.cheekR,`display`,`none`),this.setAttr(s.cheekL,`filter`,`none`),this.setAttr(s.cheekR,`filter`,`none`),this.setAttr(s.cheekL,`opacity`,`0`),this.setAttr(s.cheekR,`opacity`,`0`)),this.setAttr(s.lipFill,`opacity`,Q(K.lipFillOpacity)),K.lipFillOpacity>.01&&this.setAttr(s.lipFill,`d`,`M ${Z(p.x-K.mouthHalfW)} ${Z(q+K.cornerY)} Q ${Z(p.x)} ${Z(q+K.upperLipY-1.6)} ${Z(p.x+K.mouthHalfW)} ${Z(q+K.cornerY)} Q ${Z(p.x)} ${Z(q+K.lowerLipCurveY)} ${Z(p.x-K.mouthHalfW)} ${Z(q+K.cornerY)} Z`),this.setAttr(s.mouthCavity,`opacity`,Q(K.cavityOpacity)),K.cavityOpacity>.01&&(this.setAttr(s.mouthCavity,`cx`,Z(p.x)),this.setAttr(s.mouthCavity,`cy`,Z(q)),this.setAttr(s.mouthCavity,`rx`,Z(Math.max(.5,K.cavityRx))),this.setAttr(s.mouthCavity,`ry`,Z(Math.max(.3,K.cavityRy)))),this.setAttr(s.teeth,`opacity`,Q(K.teethOpacity)),K.teethOpacity>.01&&(this.setAttr(s.teeth,`x`,Z(p.x-K.teethW*.5)),this.setAttr(s.teeth,`y`,Z(q+K.teethYOffset)),this.setAttr(s.teeth,`width`,Z(Math.max(.5,K.teethW))),this.setAttr(s.teeth,`height`,Z(Math.max(.4,K.teethH)))),this.setAttr(s.tongue,`opacity`,Q(K.tongueOpacity)),K.tongueOpacity>.01&&(this.setAttr(s.tongue,`cx`,Z(p.x)),this.setAttr(s.tongue,`cy`,Z(q+K.tongueYOffset)),this.setAttr(s.tongue,`rx`,Z(Math.max(.4,K.tongueRx))),this.setAttr(s.tongue,`ry`,Z(Math.max(.3,K.tongueRy))),this.setAttr(s.tongue,`fill`,i.tongueHex)),this.setAttr(s.upperLip,`stroke-width`,Z(K.upperStrokeW)),this.setAttr(s.upperLip,`d`,`M ${Z(p.x-K.mouthHalfW)} ${Z(q+K.cornerY)} Q ${Z(p.x-K.mouthHalfW*.5)} ${Z(q+K.upperLipY+K.upperBowDip)} ${Z(p.x)} ${Z(q+K.upperLipY)} Q ${Z(p.x+K.mouthHalfW*.5)} ${Z(q+K.upperLipY+K.upperBowDip)} ${Z(p.x+K.mouthHalfW)} ${Z(q+K.cornerY)}`),this.setAttr(s.lowerLip,`opacity`,Q(K.lowerLipOpacity)),K.lowerLipOpacity>.01){let e=K.mouthHalfW*.76;this.setAttr(s.lowerLip,`d`,`M ${Z(p.x-e)} ${Z(q+K.lowerLipY)} Q ${Z(p.x)} ${Z(q+K.lowerLipCurveY)} ${Z(p.x+e)} ${Z(q+K.lowerLipY)}`)}this.setAttr(s.underLipShadow,`opacity`,Q(K.underShadowOpacity)),K.underShadowOpacity>.01&&this.setAttr(s.underLipShadow,`d`,`M ${Z(p.x-3.6)} ${Z(q+5.2)} Q ${Z(p.x)} ${Z(q+6)} ${Z(p.x+3.6)} ${Z(q+5.2)}`),this.setAttr(s.dimpleL,`opacity`,Q(K.dimpleOpacity)),this.setAttr(s.dimpleR,`opacity`,Q(K.dimpleOpacity)),K.dimpleOpacity>.01&&(this.setAttr(s.dimpleL,`x1`,Z(p.x-9)),this.setAttr(s.dimpleL,`y1`,Z(q-2)),this.setAttr(s.dimpleL,`x2`,Z(p.x-8)),this.setAttr(s.dimpleL,`y2`,Z(q)),this.setAttr(s.dimpleR,`x1`,Z(p.x+9)),this.setAttr(s.dimpleR,`y1`,Z(q-2)),this.setAttr(s.dimpleR,`x2`,Z(p.x+8)),this.setAttr(s.dimpleR,`y2`,Z(q)))}updateForearm(e,t,n,r){let i=6.1*r,a=4.4*r,o=n.x-t.x,s=n.y-t.y,c=Math.hypot(o,s)||1,l=-s/c,u=o/c,d=t.x+o/c*(3.2*r),f=t.y+s/c*(3.2*r);this.setAttr(e.forearm,`d`,ec(t.x,t.y,i,n.x,n.y,a)),this.setAttr(e.cuff,`x1`,Z(d+l*i*.92)),this.setAttr(e.cuff,`y1`,Z(f+u*i*.92)),this.setAttr(e.cuff,`x2`,Z(d-l*i*.92)),this.setAttr(e.cuff,`y2`,Z(f-u*i*.92)),this.setAttr(e.cuff,`stroke-width`,Z(2.2*r))}updatePalm(e,t,n,r,i,a,o,s,c,l,u,d){let f=(r.x+a.x)*.5,p=(r.y+a.y)*.5,m=f-t.x,h=p-t.y,g=Math.hypot(m,h)||1,_=-h/g,v=m/g;(o.x-r.x)*_+(o.y-r.y)*v<0&&(_=-_,v=-v);let y=4.3*c,b=t.x-_*y,x=t.y-v*y,S=t.x+_*y,C=t.y+v*y,w=(b+n.x)*.5-2.3*c*_,T=(x+n.y)*.5-2.3*c*v,E=S+(o.x-S)*.45+2.6*c*_,D=C+(o.y-C)*.45+2.6*c*v,O=n.x+(r.x-n.x)*.55-.9*c*_,k=n.y+(r.y-n.y)*.55-.9*c*v,A=`M ${Z(b)} ${Z(x)} Q ${Z(w)} ${Z(T)} ${Z(n.x)} ${Z(n.y)} Q ${Z(O)} ${Z(k)} ${Z(r.x)} ${Z(r.y)} L ${Z(i.x)} ${Z(i.y)} L ${Z(a.x)} ${Z(a.y)} L ${Z(o.x)} ${Z(o.y)} Q ${Z(E)} ${Z(D)} ${Z(S)} ${Z(C)} Z`;if(this.setAttr(e.palmPath,`d`,A),this.setAttr(e.palmPath,`fill`,`url(#${u})`),this.setAttr(e.palmPath,`stroke`,d),l){let i=r.x+(s.x-r.x)*.48,a=r.y+(s.y-r.y)*.48,l=o.x+(S-o.x)*.36,u=o.y+(C-o.y)*.36,m=(i+l)*.5+(s.x-f)*.16,h=(a+u)*.5+(s.y-p)*.16,g=t.x+(s.x-t.x)*.35,y=t.y+(s.y-t.y)*.35,b=s.x-1.2*c*_,x=s.y-1.2*c*v;this.setAttr(e.crease1,`display`,``),this.setAttr(e.crease1,`stroke`,d),this.setAttr(e.crease1,`d`,`M ${Z(i)} ${Z(a)} Q ${Z(m)} ${Z(h)} ${Z(l)} ${Z(u)}`),this.setAttr(e.crease2,`display`,``),this.setAttr(e.crease2,`stroke`,d),this.setAttr(e.crease2,`d`,`M ${Z(n.x+(s.x-n.x)*.32)} ${Z(n.y+(s.y-n.y)*.32)} Q ${Z(b)} ${Z(x)} ${Z(g)} ${Z(y)}`);for(let t=0;t<4;t++)this.setAttr(e.knuckles[t],`display`,`none`)}else{this.setAttr(e.crease1,`display`,`none`),this.setAttr(e.crease2,`display`,`none`);let t=1.65*c,n=[r,i,a,o],s=[1,1,.9,.8];for(let r=0;r<4;r++)this.setAttr(e.knuckles[r],`display`,``),this.setAttr(e.knuckles[r],`cx`,Z(n[r].x)),this.setAttr(e.knuckles[r],`cy`,Z(n[r].y)),this.setAttr(e.knuckles[r],`r`,Z(t*s[r]))}}updateDigit(e,t,n,r,i,a,o,s,c,l,u,d){this.setAttr(e.group,`display`,``);let f=`url(#${s})`;this.setAttr(e.prox,`d`,ec(t.x,t.y,i,n.x,n.y,a)),this.setAttr(e.prox,`fill`,f),this.setAttr(e.prox,`stroke`,c),this.setAttr(e.dist,`d`,ec(n.x,n.y,a,r.x,r.y,o)),this.setAttr(e.dist,`fill`,f),this.setAttr(e.dist,`stroke`,c),this.setAttr(e.joint,`cx`,Z(n.x)),this.setAttr(e.joint,`cy`,Z(n.y)),this.setAttr(e.joint,`r`,Z(a*.86)),this.setAttr(e.joint,`fill`,f);let p=r.x-t.x,m=r.y-t.y,h=Math.hypot(p,m)||1,g=-m/h,_=p/h,v=a*.62;this.setAttr(e.crease,`x1`,Z(n.x-g*v)),this.setAttr(e.crease,`y1`,Z(n.y-_*v)),this.setAttr(e.crease,`x2`,Z(n.x+g*v)),this.setAttr(e.crease,`y2`,Z(n.y+_*v)),this.setAttr(e.crease,`stroke`,c),this.setAttr(e.crease,`opacity`,l?`0.45`:`0.32`);let y=u>=.65;if(!y&&!l&&h>4){let t=p/h,n=m/h,i=r.x-o*.25*t,a=r.y-o*.25*n,s=Math.atan2(n,t)*180/Math.PI;this.setAttr(e.nail,`display`,``),this.setAttr(e.nail,`cx`,Z(i)),this.setAttr(e.nail,`cy`,Z(a)),this.setAttr(e.nail,`rx`,Z(o*.68)),this.setAttr(e.nail,`ry`,Z(o*.48)),this.setAttr(e.nail,`stroke`,c),typeof SVGElement<`u`&&e.nail instanceof SVGElement&&e.nail.style?(this.setStyle(e.nail,`transformBox`,`fill-box`),this.setStyle(e.nail,`transformOrigin`,`center`),this.setStyle(e.nail,`willChange`,`transform`),this.setStyle(e.nail,`transform`,`rotate(${Z(s)}deg)`)):this.setAttr(e.nail,`transform`,`rotate(${Z(s)} ${Z(i)} ${Z(a)})`),this.setAttr(e.pad,`display`,`none`)}else!y&&l?(this.setAttr(e.nail,`display`,`none`),this.setAttr(e.pad,`display`,``),this.setAttr(e.pad,`cx`,Z(r.x)),this.setAttr(e.pad,`cy`,Z(r.y)),this.setAttr(e.pad,`r`,Z(o*.52))):(this.setAttr(e.nail,`display`,`none`),this.setAttr(e.pad,`display`,`none`));d?(this.setAttr(e.guideOuter,`display`,``),this.setAttr(e.guideOuter,`cx`,Z(r.x)),this.setAttr(e.guideOuter,`cy`,Z(r.y)),this.setAttr(e.guideOuter,`r`,Z(d.outerR)),this.setAttr(e.guideOuter,`fill`,d.color),this.setAttr(e.guideOuter,`fill-opacity`,d.opacity),this.setAttr(e.guideOuter,`filter`,d.glow?`url(#bsl-glow)`:`none`),d.innerR>0?(this.setAttr(e.guideInner,`display`,``),this.setAttr(e.guideInner,`cx`,Z(r.x)),this.setAttr(e.guideInner,`cy`,Z(r.y)),this.setAttr(e.guideInner,`r`,Z(d.innerR))):this.setAttr(e.guideInner,`display`,`none`)):(this.setAttr(e.guideOuter,`display`,`none`),this.setAttr(e.guideInner,`display`,`none`))}reorderHandDigits(e,t,n){let r=`${t.join(`,`)}|${n.join(`,`)}`;if(r!==e.lastOrderKey){e.lastOrderKey=r;for(let n of t)e.backDigits.appendChild(e.digits[n].group);for(let t of n)e.frontDigits.appendChild(e.digits[t].group)}}renderBlendedHandIntoPool(e,t,n,r,i,a,o){let s=e=>r?{x:-e.x,y:e.y,z:e.z}:e,c=s(t.wrist),l=s(t.knuckleIndex),u=s(t.tipIndex),d=s(t.kMid),f=s(t.kRing),p=s(t.kPinky),m=s(t.thumbBase),h=s(t.thumbKnuckle),g=s(t.thumbTip),_=.58,v=$(l,d,_),y=$(l,f,_),b=$(l,p,_),x=$(c,$(l,y,.52),.52),S=$(c,m,.74),C=$(S,h,.86),[w,E,D,O]=t.fingerCurl,[k,A,ee,j]=t.fingerCurve,M=s(t.tipMid),N=s(t.tipRing),P=s(t.tipPinky),F=(e,t,n,r)=>{let i=us(e,ds(t,n));if(r<=.005)return i;let a=$(x,e,.72);return r>=.995?a:$(i,a,r)},I=F(M,v,d,E),L=F(N,y,f,D),R=F(P,b,p,O),te=s(t.palmNormal||{x:0,y:0,z:1}),z=T(x,i,a,o),B=T({x:x.x+te.x*10,y:x.y+te.y*10,z:x.z+te.z*10},i,a,o).depth<z.depth,ne=(e,t,n,r)=>{let i=$(e,t,.54-.06*n-.04*r),a=1.5+2.9*n+5.7*r*(1-.5*n);return{x:i.x-te.x*a,y:i.y-te.y*a,z:i.z-te.z*a}},V=ne(l,u,w,k),H=ne(v,I,E,A),U=ne(y,L,D,ee),W=ne(b,R,O,j),G=T(n,i,a,o),K=T(c,i,a,o),q=T(S,i,a,o),J=T(C,i,a,o),re=T(g,i,a,o),ie=T(l,i,a,o),ae=T(v,i,a,o),oe=T(y,i,a,o),se=T(b,i,a,o),ce=T(V,i,a,o),le=T(H,i,a,o),ue=T(U,i,a,o),de=T(W,i,a,o),Y=T(u,i,a,o),et=T(I,i,a,o),tt=T(L,i,a,o),nt=T(R,i,a,o),rt=ls(z.scale),it=B?`bsl-hand-palm`:`bsl-hand-back`,at=B?`#c98050`:`#b86d3f`;this.updateForearm(e,G,K,rt),this.updatePalm(e,K,q,ie,ae,oe,se,z,rt,B,it,at);let ot=[{idx:0,base:ie,mid:ce,tip:Y,rB:2.35*rt,rM:2.05*rt,rT:1.75*rt,curl:w},{idx:1,base:ae,mid:le,tip:et,rB:2.35*rt,rM:2.05*rt,rT:1.75*rt,curl:E},{idx:2,base:oe,mid:ue,tip:tt,rB:2.15*rt,rM:1.9*rt,rT:1.6*rt,curl:D},{idx:3,base:se,mid:de,tip:nt,rB:1.85*rt,rM:1.65*rt,rT:1.4*rt,curl:O}],st=[],ct=[];for(let t of ot){this.updateDigit(e.digits[t.idx],t.base,t.mid,t.tip,t.rB,t.rM,t.rT,it,at,B,t.curl,null);let n=(t.mid.depth+t.tip.depth)*.5;t.curl>=.5?B?ct.push({idx:t.idx,depth:n}):st.push({idx:t.idx,depth:n}):n>z.depth+2?st.push({idx:t.idx,depth:n}):ct.push({idx:t.idx,depth:n})}this.updateDigit(e.digits[4],q,J,re,2.7*rt,2.3*rt,1.95*rt,it,at,B,0,null);let lt=(J.depth+re.depth)*.5;return B||lt<=z.depth+2?ct.push({idx:4,depth:lt-1}):st.push({idx:4,depth:lt}),st.sort((e,t)=>t.depth-e.depth),ct.sort((e,t)=>t.depth-e.depth),this.reorderHandDigits(e,st.map(e=>e.idx),ct.map(e=>e.idx)),z.depth}updateDominantHandLayer(e){if(!this.domHandPool)return 0;let{cam:t,rightElbow3D:n,wrist:r,knuckle:i,tip:a,prevShape:o,activeShape:s,prevPalm:c,activePalm:l,easeT:u}=e,d=`${Z(t.yaw)}|${Z(t.pitch)}|${t.distance}|${Z(n.x)}|${Z(n.y)}|${Z(n.z)}|${Z(r.x)}|${Z(r.y)}|${Z(r.z)}|${Z(i.x)}|${Z(i.y)}|${Z(i.z)}|${Z(a.x)}|${Z(a.y)}|${Z(a.z)}|${o||``}|${s}|${c||``}|${l}|${Q(u)}`;if(d===this.lastDomHandKey)return this.stats.domHandSkipped++,this.lastDomHandDepth;this.lastDomHandKey=d;let f=is(r,i,a,o,s,c,l,u),p=this.renderBlendedHandIntoPool(this.domHandPool,f,n,!1,t,e.ox,e.oy);return this.lastDomHandDepth=p,p}updateBaseHandLayer(e){let{cam:t,baseMode:n,leftElbow3D:r,prevBaseWrist:i,prevBaseKnuckle:a,prevBasePalm:o,prevBaseTip:s,easeT:c,idleBreathY:l,prevShape:u,activeShape:d,prevPalm:f,activePalm:p,targetPose:m}=e,h=m.baseHandOverride,g=h?`${h.shape||``}|${h.palmOri||``}|${Z(h.shiftX||0)}|${Z(h.shiftY||0)}|${Z(h.shiftZ||0)}|${h.palm?`${Z(h.palm.x)},${Z(h.palm.y)},${Z(h.palm.z)}`:``}`:``,_=`${Z(t.yaw)}|${Z(t.pitch)}|${t.distance}|${n}|${Z(r.x)}|${Z(r.y)}|${Z(r.z)}|${Z(i.x)}|${Z(i.y)}|${Z(i.z)}|${Z(a.x)}|${Z(a.y)}|${Z(a.z)}|${Z(o.x)}|${Z(o.y)}|${Z(o.z)}|${Z(s.x)}|${Z(s.y)}|${Z(s.z)}|${Q(c)}|${Z(l)}|${u||``}|${d}|${f||``}|${p}|${Z(m.targetWrist.x)}|${Z(m.targetWrist.y)}|${Z(m.targetTip.x)}|${Z(m.targetTip.y)}|${+!!m.isVowel}|${m.activeVowelIndex??-1}|${+!!m.isWholeWordSign}|${m.buoy?.count??0}|${g}`;if(_===this.lastBaseHandKey&&this.lastBaseHandResult)return this.stats.baseHandSkipped++,this.lastBaseHandResult;let v=this.computeBaseHandLayer(e);return this.lastBaseHandKey=_,this.lastBaseHandResult=v,v}computeBaseHandLayer(e){let t=this.baseHandPool,{cam:n,ox:r,oy:i,baseMode:a,prevShape:o,activeShape:s,prevPalm:c,activePalm:l,easeT:u,leftElbow3D:d,idleBreathY:f,targetPose:p,prevBaseWrist:m,prevBaseKnuckle:h,prevBasePalm:g,prevBaseTip:_}=e;if(a===`mirror`){let e={x:-p.targetWrist.x,y:p.targetWrist.y+f,z:p.targetWrist.z},a={x:-p.targetKnuckle.x,y:p.targetKnuckle.y+f,z:p.targetKnuckle.z},g={x:-p.targetTip.x,y:p.targetTip.y+f,z:p.targetTip.z},v=$(m,e,u),y=$(h,a,u),b=$(_,g,u),x=is({x:-v.x,y:v.y,z:v.z},{x:-y.x,y:y.y,z:y.z},{x:-b.x,y:b.y,z:b.z},o,s,c,l,u),S=t?this.renderBlendedHandIntoPool(t,x,d,!0,n,r,i):0;return{liveBaseForearm:{...d},liveBaseWrist:v,liveBaseKnuckle:{x:-x.knuckleIndex.x,y:x.knuckleIndex.y,z:x.knuckleIndex.z},liveBasePalm:{x:-x.palm.x,y:x.palm.y,z:x.palm.z},liveBaseTip:{x:-x.tipIndex.x,y:x.tipIndex.y,z:x.tipIndex.z},depth:S}}if(a===`vowel-board`){let e=$(m,v.wrist,u),a=$(g,v.palm,u),o=a.x-v.palm.x,s=a.y-v.palm.y,c=a.z-v.palm.z,l=T(d,n,r,i),f=T(e,n,r,i),h=T(a,n,r,i),_=ls(h.scale),y=v.fingertips.map(e=>({x:e.x+o,y:e.y+s,z:e.z+c})),b=[$(e,y[0],.42),$(a,y[1],.34),$(a,y[2],.32),$(a,y[3],.34),$(a,y[4],.38)].map(e=>T(e,n,r,i)),x=y.map(e=>T(e,n,r,i)),S=[[2.8*_,2.35*_,2*_],[2.45*_,2.1*_,1.8*_],[2.45*_,2.1*_,1.8*_],[2.25*_,1.95*_,1.65*_],[1.95*_,1.7*_,1.45*_]];if(t){this.updateForearm(t,l,f,_),this.updatePalm(t,f,b[0],b[1],b[2],b[3],b[4],h,_,!0,`bsl-hand-palm`,`#c98050`);for(let e=0;e<5;e++){let n=b[e],r=x[e],i={x:(n.x+r.x)*.5,y:(n.y+r.y)*.5,scale:r.scale,depth:(n.depth+r.depth)*.5},[a,o,s]=S[e],c=!!(p.isVowel&&p.activeVowelIndex===e),l=p.isWholeWordSign?null:{outerR:c?4.6*_:2.9*_,innerR:c?1.6*_:+_,color:c?`#f59e0b`:`#38bdf8`,opacity:c?`0.92`:`0.78`,glow:c};this.updateDigit(t.digits[e],n,i,r,a,o,s,`bsl-hand-palm`,`#c98050`,!0,0,l)}this.reorderHandDigits(t,[],[0,1,2,3,4])}return{liveBaseForearm:{...d},liveBaseWrist:e,liveBaseKnuckle:{x:a.x,y:a.y-12,z:a.z+2},liveBasePalm:a,liveBaseTip:{x:v.fingertips[2].x+o,y:v.fingertips[2].y+s,z:v.fingertips[2].z+c},depth:h.depth}}if(a===`base-hold`){let e={x:-58,y:52,z:10},a={x:-42,y:36,z:15},o={x:-22,y:33,z:16},s=$(m,e,u),c=$(g,a,u),l=$(_,o,u),f=is({x:-s.x,y:s.y,z:s.z},{x:-c.x,y:c.y,z:c.z},{x:-l.x,y:l.y,z:l.z},`flat-closed`,`flat-closed`,`up`,`up`,1),p=t?this.renderBlendedHandIntoPool(t,f,d,!0,n,r,i):0;return{liveBaseForearm:{...d},liveBaseWrist:s,liveBaseKnuckle:c,liveBasePalm:c,liveBaseTip:l,depth:p}}if(a===`override`&&!p.buoy){let e=p.baseHandOverride,a=e?.palm||{x:v.palm.x+(e?.shiftX||0),y:v.palm.y+(e?.shiftY||0),z:v.palm.z+(e?.shiftZ||10)},f=e?.wrist||{x:a.x-20,y:a.y+30,z:a.z-10},g=e?.knuckle||a,y=e?.tip||{x:g.x+18,y:g.y-22,z:g.z+8},b=$(m,f,u),x=$(h,g,u),S=$(_,y,u),C=[`c-shape`,`claw`,`fist`,`flat`,`flat-closed`,`spread`],w=e?.shape||(C.includes(s)?s:`flat-closed`),T=e?.palmOri||(e?.shape||C.includes(s)?l:`up`),E=is({x:-b.x,y:b.y,z:b.z},{x:-x.x,y:x.y,z:x.z},{x:-S.x,y:S.y,z:S.z},o,w,c,T,u),D=t?this.renderBlendedHandIntoPool(t,E,d,!0,n,r,i):0;return{liveBaseForearm:{...d},liveBaseWrist:b,liveBaseKnuckle:{x:-E.knuckleIndex.x,y:E.knuckleIndex.y,z:E.knuckleIndex.z},liveBasePalm:{x:-E.palm.x,y:E.palm.y,z:E.palm.z},liveBaseTip:{x:-E.tipIndex.x,y:E.tipIndex.y,z:E.tipIndex.z},depth:D}}if(a===`override`||a===`buoy-list`||a===`buoy-pointer`){let e=p.baseHandOverride,o=e?.palm||{x:v.palm.x+(e?.shiftX||0),y:v.palm.y+(e?.shiftY||0),z:v.palm.z+(e?.shiftZ||10)},s=$(m,e?.wrist||{x:o.x-16,y:o.y+28,z:o.z-8},u),c=$(g,o,u),l=T(d,n,r,i),f=T(s,n,r,i),h=T(c,n,r,i),_=ls(h.scale),y=[{x:c.x-11,y:c.y-6,z:c.z+3},{x:c.x-4,y:c.y-9,z:c.z+4},{x:c.x+3,y:c.y-8,z:c.z+4},{x:c.x+10,y:c.y-5,z:c.z+3}],b=T({x:c.x-13,y:c.y+5,z:c.z+2},n,r,i),x=y.map(e=>T(e,n,r,i)),S=a===`buoy-pointer`?1:Math.min(4,p.buoy?.count||3);if(t){this.updateForearm(t,l,f,_),this.updatePalm(t,f,b,x[0],x[1],x[2],x[3],h,_,!0,`bsl-hand-palm`,`#c98050`);for(let e=0;e<4;e++){let a=e<S,o=a?{x:y[e].x+(e-1.5)*2.5,y:y[e].y-20,z:y[e].z+3}:{x:y[e].x,y:c.y+3,z:c.z+5},s=T($(y[e],o,.52),n,r,i),l=T(o,n,r,i);this.updateDigit(t.digits[e],x[e],s,l,(2.3-e*.12)*_,(2-e*.1)*_,(1.65-e*.08)*_,`bsl-hand-palm`,`#c98050`,!0,+!a,a?{outerR:2.2*_,innerR:0,color:`#38bdf8`,opacity:`0.92`,glow:!1}:null)}this.setAttr(t.digits[4].group,`display`,`none`),this.reorderHandDigits(t,[],[0,1,2,3,4])}return{liveBaseForearm:{...d},liveBaseWrist:s,liveBaseKnuckle:c,liveBasePalm:c,liveBaseTip:{x:c.x,y:c.y-26,z:c.z+6},depth:h.depth}}let y={x:-S.x,y:S.y+f,z:S.z},C={x:-x.x,y:x.y+f,z:x.z},w={x:-b.x,y:b.y+f,z:b.z},E=$(m,y,u),D=$(h,C,u),O=$(_,w,u),k=is({x:-E.x,y:E.y,z:E.z},{x:-D.x,y:D.y,z:D.z},{x:-O.x,y:O.y,z:O.z},`flat-closed`,`flat-closed`,`in`,`in`,1),A=t?this.renderBlendedHandIntoPool(t,k,d,!0,n,r,i):0;return{liveBaseForearm:{...d},liveBaseWrist:E,liveBaseKnuckle:D,liveBasePalm:{x:-k.palm.x,y:k.palm.y,z:k.palm.z},liveBaseTip:O,depth:A}}},nc=[`none`,`high-contrast`,`hand-glow`,`deuteranopia`,`invert`],rc={none:{id:`none`,label:`Standard`,shortLabel:`Std`,description:`Standard stage lighting and skin shading`,stageFilter:``,handFilter:`url(#bsl-hand-depth-shadow)`,bodyOpacity:`1`},"high-contrast":{id:`high-contrast`,label:`High Contrast`,shortLabel:`Hi-Con`,description:`High-contrast luminance boost for low-vision clarity`,stageFilter:`url(#bsl-fx-high-contrast)`,handFilter:`url(#bsl-hand-depth-shadow)`,bodyOpacity:`1`},"hand-glow":{id:`hand-glow`,label:`Hand Glow`,shortLabel:`Hands+`,description:`Crisp hand edge halo with dimmed torso for DeafBlind / Usher clarity`,stageFilter:``,handFilter:`url(#bsl-fx-hand-glow)`,bodyOpacity:`0.46`},deuteranopia:{id:`deuteranopia`,label:`Colour-Blind Safe`,shortLabel:`CB-Safe`,description:`Daltonized red-green colour-blind safe palette`,stageFilter:`url(#bsl-fx-deuteranopia)`,handFilter:`url(#bsl-hand-depth-shadow)`,bodyOpacity:`1`},invert:{id:`invert`,label:`Invert / X-Ray`,shortLabel:`Invert`,description:`Inverted high-visibility light-stage contrast`,stageFilter:`url(#bsl-fx-invert)`,handFilter:`url(#bsl-hand-depth-shadow)`,bodyOpacity:`1`}},ic=[`full`,`face`,`hands`],ac={full:{id:`full`,label:`Full Signing Space`,shortLabel:`Full`,zoom:1,cx:120,cy:116},face:{id:`face`,label:`Face / NMF Close-Up`,shortLabel:`Face`,zoom:1.9,cx:120,cy:52},hands:{id:`hands`,label:`Hands / Fingerspelling Focus`,shortLabel:`Hands`,zoom:1.55,cx:120,cy:152}};function oc(e){return typeof e==`string`&&e in rc}function sc(e){return typeof e==`string`&&e in ac}function cc(e){return nc[(nc.indexOf(e)+1)%nc.length]}function lc(e){return ic[(ic.indexOf(e)+1)%ic.length]}function uc(e,t,n){let r=ac[t]||ac.full,i=r.zoom-e.zoom,a=r.cx-e.cx,o=r.cy-e.cy;if(Math.abs(i)<.002&&Math.abs(a)<.08&&Math.abs(o)<.08){let t=e.zoom!==r.zoom||e.cx!==r.cx||e.cy!==r.cy;return e.zoom=r.zoom,e.cx=r.cx,e.cy=r.cy,t}let s=1-Math.exp(-Math.max(4,Math.min(64,n))*.014);return e.zoom+=i*s,e.cx+=a*s,e.cy+=o*s,!0}function dc(e){return Math.abs(e.zoom-1)<.001&&Math.abs(e.cx-120)<.05&&Math.abs(e.cy-116)<.05?``:`translate(120 116) scale(${e.zoom.toFixed(3)}) translate(${(-e.cx).toFixed(2)} ${(-e.cy).toFixed(2)})`}function el(e){return Math.abs(e.zoom-1)<.001&&Math.abs(e.cx-120)<.05&&Math.abs(e.cy-116)<.05?``:`translate3d(120px,116px,0px) scale(${e.zoom.toFixed(3)}) translate3d(${(-e.cx).toFixed(2)}px,${(-e.cy).toFixed(2)}px,0px)`}var tl=`stj_bsl_pip_layout`,nl=class{bridge;pipWindow=null;isFloatingPopout=!1;layoutState={mode:`docked`,corner:`bottom-right`,compact:!0};pipWatchdogId=null;isPointerDownHeader=!1;isDraggingCard=!1;activeDragPointerId=null;dragStartX=0;dragStartY=0;dragInitialLeft=0;dragInitialTop=0;boundPointerMove;boundPointerUp;boundWindowResize;constructor(e){this.bridge=e}isPoppedOut(){return!(!this.pipWindow||this.pipWindow.closed)}loadSavedLayout(){let e=t(tl);if(!e||typeof e!=`object`)return;e.corner&&[`bottom-right`,`bottom-left`,`top-right`,`top-left`].includes(e.corner)&&(this.layoutState.corner=e.corner),typeof e.compact==`boolean`&&(this.layoutState.compact=e.compact);let n={};(e.reviewSpeed===.5||e.reviewSpeed===.75||e.reviewSpeed===1)&&(this.layoutState.reviewSpeed=e.reviewSpeed,n.reviewSpeed=e.reviewSpeed),oc(e.contrastMode)&&(this.layoutState.contrastMode=e.contrastMode,n.contrastMode=e.contrastMode),sc(e.focusMode)&&(this.layoutState.focusMode=e.focusMode,n.focusMode=e.focusMode),e.mode===`floating`&&typeof e.left==`number`&&Number.isFinite(e.left)&&typeof e.top==`number`&&Number.isFinite(e.top)?(this.layoutState.mode=`floating`,this.layoutState.left=e.left,this.layoutState.top=e.top):this.layoutState.mode=`docked`,this.bridge.onLayoutRestored(n)}saveLayout(){i(tl,this.layoutState)}getHeaderClearancePx(){if(typeof document>`u`)return 108;let e=document.getElementById(`persistent-header-group`);if(e){let t=e.getBoundingClientRect();if(t&&Number.isFinite(t.bottom)&&t.bottom>40)return Math.max(88,Math.ceil(t.bottom)+8)}return 108}computeClampedFloatingCoords(e,t){let n=this.layoutState.compact,r=this.bridge.host.querySelector(`#bsl-floating-card`),i=this.getHeaderClearancePx(),a=n?248:300,o=n?286:454,s=r&&r.offsetHeight>40?r.offsetHeight:o,c=typeof window<`u`?window.innerWidth:1280,l=typeof window<`u`?window.innerHeight:720,u=Math.max(8,c-a-8),d=Math.max(i,l-Math.min(s,l-i-12)-12);return{left:Math.max(8,Math.min(u,e)),top:Math.max(i,Math.min(d,t))}}applyPipLayout(){let e=this.getHeaderClearancePx(),t=this.bridge.host,n=t.querySelector(`#bsl-floating-card`),r=t.querySelector(`#bsl-stage-container`),i=t.querySelector(`#bsl-pip-docked-notice`),a=this.bridge.queryAvatarElement(`#bsl-interactive-deck`),o=t.querySelector(`#bsl-header-title`),s=t.querySelector(`#bsl-btn-pov`),c=t.querySelector(`#bsl-btn-voice`),l=t.querySelector(`#bsl-btn-compact`),u=t.querySelector(`#bsl-btn-redock`),d=this.layoutState.compact,f=this.isPoppedOut(),p=typeof window<`u`?window.innerHeight:720,m=d?248:300,h=Math.max(185,p-(d?110:140)),g=Math.min(d?248:396,h);if(n){if(n.style.width=`${m}px`,n.setAttribute(`data-dock-corner`,this.layoutState.mode===`floating`?`floating`:this.layoutState.corner),this.layoutState.mode===`floating`&&typeof this.layoutState.left==`number`&&typeof this.layoutState.top==`number`){let e=this.computeClampedFloatingCoords(this.layoutState.left,this.layoutState.top);this.layoutState.left=e.left,this.layoutState.top=e.top,n.style.left=`${e.left}px`,n.style.top=`${e.top}px`,n.style.right=`auto`,n.style.bottom=`auto`}else{let t=this.layoutState.corner;t===`top-left`?(n.style.top=`${e}px`,n.style.left=`12px`,n.style.right=`auto`,n.style.bottom=`auto`):t===`top-right`?(n.style.top=`${e}px`,n.style.right=`12px`,n.style.left=`auto`,n.style.bottom=`auto`):t===`bottom-left`?(n.style.bottom=`12px`,n.style.left=`12px`,n.style.top=`auto`,n.style.right=`auto`):(n.style.bottom=`12px`,n.style.right=`12px`,n.style.top=`auto`,n.style.left=`auto`)}}if(r&&(r.style.display=f?`none`:`flex`,r.style.height=`${g}px`),i&&(i.style.display=f?`flex`:`none`),a&&(a.style.display=d&&!f?`none`:`flex`),o){let e=ro(this.bridge.getGrammarMode());o.textContent=d?e.headerBadgeCompact:e.headerBadgeFull,o.style.color=e.accentColor,o.style.borderColor=e.accentBorder}s&&(s.textContent=this.bridge.getCameraMode()===`receiver`?d?`POV`:`POV: Front`:d?`1P`:`POV: Signer`),c&&(c.textContent=this.bridge.getVoiceEnabled()?d?`🔊`:`🔊 Audio`:d?`🔇`:`🔇 Mute`),l&&(l.textContent=d?`⊞`:`⊟`,l.title=d?`Expand signing deck`:`Compact In-Vision mode`,l.setAttribute(`aria-label`,l.title)),u&&(u.style.display=this.layoutState.mode===`floating`?`inline-flex`:`none`);let _=t.querySelector(`#bsl-btn-pip`);if(_){let e=f||this.isFloatingPopout&&this.layoutState.mode===`floating`;_.style.background=e?`#0284c7`:`#1e293b`,_.style.color=e?`#ffffff`:`#38bdf8`,_.title=e?`Dock BSL Avatar Back to Corner`:`Pop-out / Undock BSL Window`}t.querySelectorAll(`.bsl-corner-btn`).forEach(e=>{let t=e.getAttribute(`data-corner`),n=this.layoutState.mode===`docked`&&t===this.layoutState.corner;e.style.background=n?`#0369a1`:`#1e293b`,e.style.borderColor=n?`#38bdf8`:`#334155`,e.style.color=n?`#ffffff`:`#cbd5e1`,e.setAttribute(`aria-pressed`,n?`true`:`false`)}),this.bridge.onSyncAfterLayout()}setDockCorner(e){this.isFloatingPopout=!1,this.layoutState.mode=`docked`,this.layoutState.corner=e,delete this.layoutState.left,delete this.layoutState.top,this.applyPipLayout(),this.saveLayout()}toggleCompactMode(){this.layoutState.compact=!this.layoutState.compact,this.applyPipLayout(),this.saveLayout()}bindCardDragEvents(){let e=this.bridge.host,t=e.querySelector(`#bsl-floating-card`),n=e.querySelector(`#bsl-header-bar`);if(!t||!n)return;n.addEventListener(`dblclick`,e=>{e.target.closest(`button`)||this.layoutState.mode===`floating`&&this.setDockCorner(this.layoutState.corner||`bottom-right`)}),n.addEventListener(`pointerdown`,e=>{if(e.target.closest(`button`))return;this.isPointerDownHeader=!0,this.isDraggingCard=!1,this.activeDragPointerId=e.pointerId,this.dragStartX=e.clientX,this.dragStartY=e.clientY;let n=t.getBoundingClientRect(),r=this.computeClampedFloatingCoords(n.left,n.top);this.dragInitialLeft=r.left,this.dragInitialTop=r.top}),this.boundPointerMove=r=>{if(!this.isPointerDownHeader||this.activeDragPointerId!==null&&r.pointerId!==this.activeDragPointerId)return;let i=r.clientX-this.dragStartX,a=r.clientY-this.dragStartY;if(!this.isDraggingCard){if(Math.hypot(i,a)<5)return;this.isDraggingCard=!0,this.layoutState.mode=`floating`,t.setAttribute(`data-dock-corner`,`floating`),t.style.bottom=`auto`,t.style.right=`auto`,n.style.cursor=`grabbing`;try{n.setPointerCapture?.(r.pointerId)}catch{}let o=e.querySelector(`#bsl-btn-redock`);o&&(o.style.display=`inline-flex`),e.querySelectorAll(`.bsl-corner-btn`).forEach(e=>{e.style.background=`#1e293b`,e.style.borderColor=`#334155`,e.style.color=`#cbd5e1`,e.setAttribute(`aria-pressed`,`false`)})}let o=this.computeClampedFloatingCoords(this.dragInitialLeft+i,this.dragInitialTop+a);this.layoutState.left=o.left,this.layoutState.top=o.top,t.style.left=`${o.left}px`,t.style.top=`${o.top}px`};let r=e=>{if(!this.isPointerDownHeader&&!this.isDraggingCard||e&&this.activeDragPointerId!==null&&e.pointerId!==this.activeDragPointerId)return;let r=this.isDraggingCard,i=this.activeDragPointerId;if(this.isPointerDownHeader=!1,this.isDraggingCard=!1,this.activeDragPointerId=null,n.style.cursor=`grab`,i!==null)try{n.hasPointerCapture?.(i)&&n.releasePointerCapture(i)}catch{}if(r){let e=window.innerWidth,n=window.innerHeight,r=t.getBoundingClientRect();if(!this.isFloatingPopout){if(r.left<=36&&n-r.bottom<=56){this.setDockCorner(`bottom-left`);return}if(e-r.right<=36&&n-r.bottom<=56){this.setDockCorner(`bottom-right`);return}if(r.left<=36&&r.top<=110){this.setDockCorner(`top-left`);return}if(e-r.right<=36&&r.top<=110){this.setDockCorner(`top-right`);return}}this.saveLayout()}};this.boundPointerUp=r,n.addEventListener(`lostpointercapture`,()=>r()),this.boundWindowResize=()=>{this.layoutState.mode===`floating`&&this.applyPipLayout()},window.addEventListener(`pointermove`,this.boundPointerMove),window.addEventListener(`pointerup`,this.boundPointerUp),window.addEventListener(`pointercancel`,this.boundPointerUp),window.addEventListener(`resize`,this.boundWindowResize)}syncPipHeaderControls(){if(!this.pipWindow||this.pipWindow.closed||!this.pipWindow.document)return;let e=this.pipWindow.document.querySelector(`#pip-header-title`);if(e){let t=ro(this.bridge.getGrammarMode());e.textContent=t.headerBadgeCompact,e.style.color=t.accentColor,e.style.borderColor=t.accentBorder}let t=this.pipWindow.document.querySelector(`#pip-btn-pov`);t&&(t.textContent=this.bridge.getCameraMode()===`receiver`?`POV`:`1P`);let n=this.pipWindow.document.querySelector(`#pip-btn-voice`);if(n){let e=this.bridge.getVoiceEnabled();n.textContent=e?`🔊`:`🔇`,n.style.background=e?`#0284c7`:`#1e293b`,n.style.borderColor=e?`#38bdf8`:`#334155`}}pulseConnectionIndicator(){if(!this.pipWindow||this.pipWindow.closed||!this.pipWindow.document)return;let e=this.pipWindow.document.querySelector(`#pip-live-badge`);e&&(e.textContent=`● SYNCED`,e.style.color=`#4ade80`)}stopPipWatchdog(){this.pipWatchdogId!==null&&(window.clearInterval(this.pipWatchdogId),this.pipWatchdogId=null)}startPipWatchdog(){this.stopPipWatchdog(),this.pipWatchdogId=window.setInterval(()=>{this.pipWindow&&this.pipWindow.closed&&this.dockBackFromPiP(!1)},800)}dockBackFromPiP(e=!1){let t=this.pipWindow;this.stopPipWatchdog(),this.bridge.onStopAnimationLoop(),this.pipWindow=null;let n=this.bridge.getAvatarWrapper(),r=this.bridge.getStageHostContainer();if(n&&r&&n.parentElement!==r){n.style.flex=``,n.style.minHeight=``,n.style.height=`100%`;try{document.adoptNode(n)}catch{}r.appendChild(n)}if(e&&t&&!t.closed)try{t.close()}catch{}let i=this.bridge.host.querySelector(`#bsl-btn-pip`);if(i&&(i.style.background=`#1e293b`,i.style.color=`#38bdf8`,i.title=`Pop-out / Undock BSL Window`),this.applyPipLayout(),this.bridge.host.isConnected){try{this.bridge.onRenderImmediateFrame()}catch{}this.bridge.onStartAnimationLoop()}}toggleInPageFloatingPopout(){if(this.isFloatingPopout&&this.layoutState.mode===`floating`){this.isFloatingPopout=!1,this.layoutState.compact=!0,this.setDockCorner(this.layoutState.corner||`bottom-right`);return}this.isFloatingPopout=!0,this.layoutState.compact=!1,this.layoutState.mode=`floating`;let e=typeof window<`u`?window.innerWidth:1280,t=this.computeClampedFloatingCoords(e-324,84);this.layoutState.left=t.left,this.layoutState.top=t.top,this.applyPipLayout(),this.saveLayout();let n=this.bridge.queryAvatarElement(`#bsl-hud-nmf`);n&&this.bridge.isIdle()&&(n.textContent=`Undocked • Connected to Player`)}async toggleDocumentPiP(){if(this.pipWindow&&!this.pipWindow.closed){this.dockBackFromPiP(!0);return}let e=!1;try{e=window.self!==window.top}catch{e=!0}if(e||!(`documentPictureInPicture`in window))this.toggleInPageFloatingPopout();else try{let e=await window.documentPictureInPicture.requestWindow({width:340,height:490,disallowReturnToOpener:!1}),t=this.bridge.getAvatarWrapper(),n=this.bridge.getStageHostContainer();if(!e||!t||!n)return;this.pipWindow=e,this.isFloatingPopout=!1,[...document.styleSheets].forEach(t=>{try{let n=[...t.cssRules].map(e=>e.cssText).join(``);if(n){let t=e.document.createElement(`style`);t.textContent=n,e.document.head.appendChild(t)}}catch{let n=t.href;if(n){let r=e.document.createElement(`link`);r.rel=`stylesheet`,r.type=t.type||`text/css`,r.href=n,e.document.head.appendChild(r)}}}),e.document.title=`BSL In-Vision Interpreter (Live)`,e.document.body.style.cssText=`margin:0; padding:0; width:100vw; height:100vh; display:flex; flex-direction:column; background:#020617; color:#f8fafc; font-family:system-ui, -apple-system, sans-serif; overflow:hidden;`;let r=this.bridge.getVoiceEnabled(),i=e.document.createElement(`div`);i.style.cssText=`background:#0f172a; padding:6px 10px; border-bottom:1px solid #1e293b; display:flex; align-items:center; justify-content:space-between; gap:6px; user-select:none; flex-shrink:0;`,i.innerHTML=`
        <div style="display:flex; align-items:center; gap:6px; min-width:0;">
          <button type="button" id="pip-header-title" style="background:rgba(15,23,42,0.9); border:1px solid rgba(56,189,248,0.45); border-radius:4px; padding:2px 6px; font-size:0.68rem; font-weight:800; color:#38bdf8; cursor:pointer; white-space:nowrap;" title="Switch BSL / Makaton">🇬🇧 BSL L6</button>
          <span id="pip-live-badge" style="font-size:0.62rem; font-weight:800; color:#4ade80; letter-spacing:0.3px; white-space:nowrap;">● LIVE</span>
        </div>
        <div style="display:flex; align-items:center; gap:4px; flex-shrink:0;">
          <button type="button" id="pip-btn-pov" style="background:#1e293b; border:1px solid #334155; color:#cbd5e1; border-radius:4px; font-size:0.66rem; font-weight:700; padding:2px 6px; cursor:pointer;" title="Toggle Front / Signer POV">POV</button>
          <button type="button" id="pip-btn-voice" style="background:${r?`#0284c7`:`#1e293b`}; border:1px solid ${r?`#38bdf8`:`#334155`}; color:#f8fafc; border-radius:4px; font-size:0.66rem; font-weight:700; padding:2px 6px; cursor:pointer;" title="Toggle Voice Narration">${r?`🔊`:`🔇`}</button>
          <button type="button" id="pip-btn-redock" style="background:#0284c7; border:none; color:#ffffff; border-radius:4px; font-size:0.68rem; font-weight:700; padding:2px 8px; cursor:pointer;" title="Dock back to webpage">⚓ Dock</button>
        </div>
      `,e.document.body.appendChild(i),i.querySelector(`#pip-header-title`)?.addEventListener(`click`,()=>{this.bridge.onCyclePrimarySignMode()}),i.querySelector(`#pip-btn-pov`)?.addEventListener(`click`,()=>{this.bridge.onToggleCameraPov()}),i.querySelector(`#pip-btn-voice`)?.addEventListener(`click`,()=>{this.bridge.onToggleVoice()}),i.querySelector(`#pip-btn-redock`)?.addEventListener(`click`,()=>{this.dockBackFromPiP(!0)});let a=t.querySelector(`#bsl-interactive-deck`);a&&(a.style.display=`flex`),t.style.flex=`1`,t.style.minHeight=`0`,t.style.height=`auto`;try{e.document.adoptNode(t)}catch{}e.document.body.appendChild(t),this.applyPipLayout(),this.syncPipHeaderControls(),this.startPipWatchdog();try{this.bridge.onRenderImmediateFrame()}catch{}this.bridge.onStartAnimationLoop();let o=()=>{this.pipWindow===e&&this.dockBackFromPiP(!1)};e.addEventListener(`pagehide`,o),e.addEventListener(`unload`,o)}catch(e){console.warn(`[BSL Interpreter] Native Document PiP unavailable, falling back to floating pop-out:`,e),this.dockBackFromPiP(!1),this.toggleInPageFloatingPopout()}}dispose(){this.stopPipWatchdog(),this.boundPointerMove&&=(window.removeEventListener(`pointermove`,this.boundPointerMove),void 0),this.boundPointerUp&&=(window.removeEventListener(`pointerup`,this.boundPointerUp),window.removeEventListener(`pointercancel`,this.boundPointerUp),void 0),this.boundWindowResize&&=(window.removeEventListener(`resize`,this.boundWindowResize),void 0),this.pipWindow&&this.dockBackFromPiP(!0)}},rl=e({NativeBslInterpreter:()=>ol,NativeBslInterpreterElement:()=>al,default:()=>al}),il=new Set(`RED.BLUE.GREEN.YELLOW.ORANGE.PURPLE.PINK.BROWN.BLACK.WHITE.GREY.ONE.TWO.THREE.FOUR.FIVE.SIX.SEVEN.EIGHT.NINE.TEN.MONDAY.TUESDAY.WEDNESDAY.THURSDAY.FRIDAY.SATURDAY.SUNDAY.MUM.MOTHER.DAD.FATHER.BROTHER.SISTER.FRIEND.SCHOOL.HOME.WATER.MILK.BREAD.APPLE.CAKE.DOG.CAT.BIRD.MORNING.NIGHT.TOMORROW.YESTERDAY`.split(`.`)),al=class e extends HTMLElement{stageHostContainer=null;avatarWrapper=null;pip;makatonSymbolsMod=null;makatonSymbolsPromise=null;nanoEnhancerMod=null;nanoEnhancerPromise=null;lastSpokenSubtitle=``;cameraMode=`receiver`;isOrbitingAvatar=!1;orbitYawOffset=0;orbitPitchOffset=0;orbitYawVel=0;orbitPitchVel=0;cameraConfigs={receiver:{yaw:180,pitch:-8,distance:360,fov:60},signer:{yaw:0,pitch:26,distance:360,fov:60}};grammarMode=`bsl-natural`;reviewSpeed=1;contrastMode=`none`;focusMode=`full`;liveViewportCam={zoom:1,cx:120,cy:116};lastViewportTransformAttr=``;lastHudGlossText=``;lastHudGlossBg=``;lastHudNmfText=``;lastHudClText=``;lastHudClColor=``;lastRegionalBadgeKey=``;static QUEUED_SPEECH_TTL_MS=12e3;voiceEnabled=!0;lastUtteranceText=``;pendingSpokenUtterance=null;pendingSpokenAt=0;utteranceSeqId=0;pendingNanoRaceTimer=null;animationFrameId=null;animationFrameWindow=null;lastFrameTimestamp=0;currentPose;targetPose;poseQueue=[];currentPoseStartTime=0;currentPoseDuration=380;currentAnimProgress=1;holdRemaining=0;isIdle=!0;hasResetIdleHud=!0;liveTip={...b};liveKnuckle={...x};liveWrist={...S};liveBaseForearm={x:-66,y:36,z:-5};liveBaseWrist={x:-S.x,y:S.y,z:S.z};liveBaseKnuckle={x:-x.x,y:x.y,z:x.z};liveBasePalm={x:-38,y:54,z:14};liveBaseTip={x:-b.x,y:b.y,z:b.z};prevBaseForearm={x:-66,y:36,z:-5};prevBaseWrist={x:-S.x,y:S.y,z:S.z};prevBaseKnuckle={x:-x.x,y:x.y,z:x.z};prevBasePalm={x:-38,y:54,z:14};prevBaseTip={x:-b.x,y:b.y,z:b.z};liveRoleYaw=0;liveRolePitch=0;prevRoleYaw=0;prevRolePitch=0;rightArmIkOut=ts(`right`);leftArmIkOut=ts(`left`);svgRig=new tc;prevFacialMorph=os(void 0,1,!0);liveFacialMorph=os(void 0,1,!0);currentGloss=`READY`;currentSentenceType=`STANDBY`;currentNmfText=`Eyebrows: neutral | Mouth: neutral`;activeClassifierText=`CL: NONE`;unsubscribeSpeech;unsubscribeVoice;unsubscribeSignLang;boundSpeechUnlock;boundRouteChange;eyeBlinkProgress=0;nextBlinkTime=0;lastBroadcastSigning=!1;constructor(){super(),this.currentPose=this.createRestPose(),this.targetPose=this.createRestPose(),this.pip=new nl({host:this,getStageHostContainer:()=>this.stageHostContainer,getAvatarWrapper:()=>this.avatarWrapper,queryAvatarElement:e=>this.queryAvatarElement(e),getGrammarMode:()=>this.grammarMode,getCameraMode:()=>this.cameraMode,getVoiceEnabled:()=>this.voiceEnabled,isIdle:()=>this.isIdle,onLayoutRestored:e=>{if(e.reviewSpeed!==void 0&&(this.reviewSpeed=e.reviewSpeed),e.contrastMode!==void 0&&(this.contrastMode=e.contrastMode),e.focusMode!==void 0){this.focusMode=e.focusMode;let t=ac[e.focusMode];this.liveViewportCam.zoom=t.zoom,this.liveViewportCam.cx=t.cx,this.liveViewportCam.cy=t.cy}},onSyncAfterLayout:()=>{this.syncSpeedControlsUI(),this.syncAccessibilityControlsUI(),this.applyContrastFilterToStage(),this.applyViewportTransformToStage(!0)},onStopAnimationLoop:()=>this.stopAnimationLoop(),onStartAnimationLoop:()=>this.startAnimationLoop(),onRenderImmediateFrame:()=>this.updateAvatar(performance.now()),onCyclePrimarySignMode:()=>this.cyclePrimarySignMode(),onToggleCameraPov:()=>this.toggleCameraPov(),onToggleVoice:()=>{s()}})}emitSigningState(e){let t=!!e;t!==this.lastBroadcastSigning&&(this.lastBroadcastSigning=t,f(t))}ensureMakatonSymbolsLoaded(){return this.makatonSymbolsMod?Promise.resolve(this.makatonSymbolsMod):(this.makatonSymbolsPromise||=h(()=>import(`./bslMakatonSymbols-CVIaZ4qV.js`).then(e=>(this.makatonSymbolsMod=e,e)),[]).catch(e=>{throw this.makatonSymbolsPromise=null,e}),this.makatonSymbolsPromise)}ensureNanoEnhancerLoaded(){return this.nanoEnhancerMod?Promise.resolve(this.nanoEnhancerMod):(this.nanoEnhancerPromise||=h(()=>import(`./nanoBslEnhancer-BkxikNrF.js`).then(e=>(this.nanoEnhancerMod=e,e)),__vite__mapDeps([0,1])).catch(e=>{throw this.nanoEnhancerPromise=null,e}),this.nanoEnhancerPromise)}connectedCallback(){if(this.dataset.reparenting===`1`){delete this.dataset.reparenting,this.pip.applyPipLayout(),this.animationFrameId===null&&this.startAnimationLoop();return}this.voiceEnabled=u();let e=_();this.grammarMode=e===`MAKATON`?`makaton`:e===`ASL`?`asl-natural`:`bsl-natural`,this.grammarMode===`asl-natural`&&!ot()?st():this.grammarMode===`makaton`&&this.ensureMakatonSymbolsLoaded().catch(()=>{}),this.pip.loadSavedLayout(),this.render(),this.pip.applyPipLayout(),this.bindDomEvents(),this.subscribeStores(),this.boundRouteChange=()=>{this.clearPendingSpeech()},window.addEventListener(`spa:route-rendered`,this.boundRouteChange),window.addEventListener(`popstate`,this.boundRouteChange),this.startAnimationLoop();let t=d(12e3);t?.subtitle&&!t.stopSigning&&(this.lastSpokenSubtitle=t.subtitle,this.processUtterance(t.subtitle,!1))}disconnectedCallback(){this.dataset.reparenting!==`1`&&(this.emitSigningState(!1),this.stopAnimationLoop(),this.unsubscribeSpeech?.(),this.unsubscribeVoice?.(),this.unsubscribeSignLang?.(),this.boundRouteChange&&=(window.removeEventListener(`spa:route-rendered`,this.boundRouteChange),window.removeEventListener(`popstate`,this.boundRouteChange),void 0),this.clearPendingSpeech(),this.pendingNanoRaceTimer!==null&&(window.clearTimeout(this.pendingNanoRaceTimer),this.pendingNanoRaceTimer=null),this.poseQueue=[],this.holdRemaining=0,this.utteranceSeqId++,this.pip.dispose())}createRestPose(){return{letter:`REST`,label:`Neutral Resting Hand`,rule:`Hands rest relaxed in ready signing posture`,isVowel:!1,targetTip:{...b},targetKnuckle:{...x},targetWrist:{...S},baseHandMode:`rest`,shape:`flat-closed`,palm:`in`,ease:`spring`,nmf:{eyebrows:`neutral`,mouth:`closed`,headTilt:`neutral`}}}lerpRaw3D(e,t,n){return{x:e.x+(t.x-e.x)*n,y:e.y+(t.y-e.y)*n,z:e.z+(t.z-e.z)*n}}setReviewSpeed(e){this.reviewSpeed=e,this.pip.layoutState.reviewSpeed=e,this.syncSpeedControlsUI(),this.pip.saveLayout()}cycleReviewSpeed(){let e=this.reviewSpeed===1?.75:this.reviewSpeed===.75?.5:1;this.setReviewSpeed(e)}syncSpeedControlsUI(){let e=this.reviewSpeed===1?`1×`:`${this.reviewSpeed}×`,t=this.querySelector(`#bsl-btn-speed`);t&&(t.textContent=e,t.style.background=this.reviewSpeed<1?`#854d0e`:`#1e293b`,t.style.borderColor=this.reviewSpeed<1?`#facc15`:`#334155`,t.style.color=this.reviewSpeed<1?`#fef9c3`:`#fde047`),this.querySelectorAll(`.bsl-speed-btn`).forEach(e=>{let t=Number(e.getAttribute(`data-speed`))===this.reviewSpeed;e.style.background=t?`#854d0e`:`#1e293b`,e.style.borderColor=t?`#facc15`:`#334155`,e.style.color=t?`#fef9c3`:`#cbd5e1`,e.setAttribute(`aria-pressed`,t?`true`:`false`)})}setContrastMode(e){oc(e)&&(this.contrastMode=e,this.pip.layoutState.contrastMode=e,this.applyContrastFilterToStage(),this.syncAccessibilityControlsUI(),this.pip.saveLayout())}cycleContrastMode(){this.setContrastMode(cc(this.contrastMode))}setFocusMode(e){sc(e)&&(this.focusMode=e,this.pip.layoutState.focusMode=e,this.syncAccessibilityControlsUI(),this.pip.saveLayout())}cycleFocusMode(){this.setFocusMode(lc(this.focusMode))}applyContrastFilterToStage(){let e=rc[this.contrastMode]||rc.none,t=this.queryAvatarElement(`#bsl-viewport-stage`);t&&(e.stageFilter?t.setAttribute(`filter`,e.stageFilter):t.removeAttribute(`filter`));let n=this.queryAvatarElement(`#bsl-layer-body`);n&&(e.bodyOpacity&&e.bodyOpacity!==`1`?n.setAttribute(`opacity`,e.bodyOpacity):n.removeAttribute(`opacity`)),this.svgRig.setHandFilter(e.handFilter)}applyViewportTransformToStage(e=!1){let t=dc(this.liveViewportCam);if(!e&&t===this.lastViewportTransformAttr)return;let n=this.queryAvatarElement(`#bsl-viewport-stage`);if(n){if(this.lastViewportTransformAttr=t,typeof SVGElement<`u`&&n instanceof SVGElement&&n.style){let e=el(this.liveViewportCam);n.hasAttribute(`transform`)&&n.removeAttribute(`transform`),e?(n.style.transformBox=`view-box`,n.style.transformOrigin=`0px 0px`,n.style.willChange=`transform`,n.style.transform=e):(n.style.transform=``,n.style.willChange=``)}else t?n.setAttribute(`transform`,t):n.removeAttribute(`transform`)}}writeHudGloss(e,t){let n=this.queryAvatarElement(`#bsl-hud-gloss`);n&&(t!==void 0&&t!==this.lastHudGlossBg&&(this.lastHudGlossBg=t,n.style.background=t),e!==this.lastHudGlossText&&(this.lastHudGlossText=e,n.textContent=e))}writeHudNmf(e){if(e===this.lastHudNmfText)return;let t=this.queryAvatarElement(`#bsl-hud-nmf`);t&&(this.lastHudNmfText=e,t.textContent=e)}writeHudCl(e,t){let n=this.queryAvatarElement(`#bsl-hud-cl`);n&&(t!==void 0&&t!==this.lastHudClColor&&(this.lastHudClColor=t,n.style.color=t),e!==this.lastHudClText&&(this.lastHudClText=e,n.textContent=e))}syncAccessibilityControlsUI(){let e=ac[this.focusMode]||ac.full,t=rc[this.contrastMode]||rc.none,n=this.queryAvatarElement(`#bsl-btn-focus`);if(n){let t=this.focusMode!==`full`;n.textContent=`🔍 ${e.shortLabel}`,n.title=`Focus Zoom: ${e.label} (click to cycle Full / Face / Hands)`,n.style.background=t?`#0369a1`:`#1e293b`,n.style.borderColor=t?`#38bdf8`:`#334155`,n.style.color=t?`#ffffff`:`#cbd5e1`,n.setAttribute(`aria-pressed`,t?`true`:`false`)}let r=this.queryAvatarElement(`#bsl-btn-contrast`);if(r){let e=this.contrastMode!==`none`;r.textContent=`◐ ${t.shortLabel}`,r.title=`Optical Clarity: ${t.label} — ${t.description}`,r.style.background=e?`#065f46`:`#1e293b`,r.style.borderColor=e?`#34d399`:`#334155`,r.style.color=e?`#ecfdf5`:`#cbd5e1`,r.setAttribute(`aria-pressed`,e?`true`:`false`)}let i=this.queryAvatarElement(`#bsl-interactive-deck`)||this;i.querySelectorAll(`.bsl-focus-btn`).forEach(e=>{let t=e.getAttribute(`data-focus`)===this.focusMode;e.style.background=t?`#0369a1`:`#1e293b`,e.style.borderColor=t?`#38bdf8`:`#334155`,e.style.color=t?`#ffffff`:`#cbd5e1`,e.setAttribute(`aria-pressed`,t?`true`:`false`)}),i.querySelectorAll(`.bsl-contrast-btn`).forEach(e=>{let t=e.getAttribute(`data-contrast`)===this.contrastMode;e.style.background=t?`#065f46`:`#1e293b`,e.style.borderColor=t?`#34d399`:`#334155`,e.style.color=t?`#ecfdf5`:`#cbd5e1`,e.setAttribute(`aria-pressed`,t?`true`:`false`)})}updateRegionalVariantBadge(e){let t=this.grammarMode===`bsl-natural`,n=(e||``).toUpperCase().replace(/[^A-Z]/g,``),r=t&&n.length>0&&il.has(n),i=r?`1:${n}`:`0`;if(i===this.lastRegionalBadgeKey)return;let a=this.queryAvatarElement(`#bsl-hud-regional`);a&&(this.lastRegionalBadgeKey=i,a.style.display=r?`inline-block`:`none`,r&&(a.textContent=`UK Regional: ${n}`))}setDockCorner(e){this.pip.setDockCorner(e)}toggleCompactMode(){this.pip.toggleCompactMode()}async toggleDocumentPiP(){return this.pip.toggleDocumentPiP()}render(){this.innerHTML=ao(this.voiceEnabled,this.grammarMode),this.stageHostContainer=this.querySelector(`#bsl-stage-container`),this.avatarWrapper=this.querySelector(`#bsl-avatar-wrapper`),this.lastHudGlossText=``,this.lastHudGlossBg=``,this.lastHudNmfText=``,this.lastHudClText=``,this.lastHudClColor=``,this.lastRegionalBadgeKey=``}bindQuickPillListeners(){let e=this.queryAvatarElement(`#bsl-quick-pills`);(e?e.querySelectorAll(`.bsl-pill-btn`):this.querySelectorAll(`.bsl-pill-btn`)).forEach(e=>{e.addEventListener(`click`,()=>{let t=e.getAttribute(`data-word`);t&&this.processUtterance(t,!0)})})}hasSpeechUserActivation(){let e=typeof navigator<`u`?navigator.userActivation:void 0;return!e||!!(e.hasBeenActive||e.isActive)}speakTextNow(e){if(e&&this.voiceEnabled&&c()&&typeof window<`u`&&`speechSynthesis`in window)try{window.speechSynthesis.cancel();let t=new SpeechSynthesisUtterance(e);t.rate=this.grammarMode===`makaton`?.9:1,t.pitch=1,window.speechSynthesis.speak(t)}catch(e){console.warn(`[BSL Interpreter] Speech synthesis error:`,e)}}unbindSpeechUnlockListener(){this.boundSpeechUnlock&&typeof window<`u`&&(window.removeEventListener(`pointerdown`,this.boundSpeechUnlock,!0),window.removeEventListener(`keydown`,this.boundSpeechUnlock,!0),this.boundSpeechUnlock=void 0)}clearPendingSpeech(){this.pendingSpokenUtterance=null,this.pendingSpokenAt=0,this.unbindSpeechUnlockListener()}ensureSpeechUnlockListener(){this.boundSpeechUnlock||typeof window>`u`||(this.boundSpeechUnlock=()=>{let t=this.pendingSpokenUtterance,n=this.pendingSpokenAt;this.clearPendingSpeech();let r=n>0&&Date.now()-n<=e.QUEUED_SPEECH_TTL_MS;t&&r&&this.isConnected&&this.voiceEnabled&&c()&&this.speakTextNow(t)},window.addEventListener(`pointerdown`,this.boundSpeechUnlock,{capture:!0,passive:!0}),window.addEventListener(`keydown`,this.boundSpeechUnlock,{capture:!0,passive:!0}))}cancelActiveSpeechSynthesis(){if(this.clearPendingSpeech(),typeof window<`u`&&`speechSynthesis`in window)try{(window.speechSynthesis.speaking||window.speechSynthesis.pending)&&window.speechSynthesis.cancel()}catch{}}applyModeUI(e,t=!1){let n=this.grammarMode!==e;this.grammarMode=e;let r=ro(e);(n||!t)&&(this.cancelActiveSpeechSynthesis(),this.lastSpokenSubtitle=``,this.returnToRest(),this.resetHudToStandby()),r.isAsl&&!ot()?st():r.isMakaton&&this.ensureMakatonSymbolsLoaded().catch(()=>{});let i=this.pip.layoutState.compact&&!this.pip.isPoppedOut(),a=this.querySelector(`#bsl-header-title`);a&&(a.textContent=i?r.headerBadgeCompact:r.headerBadgeFull,a.style.color=r.accentColor,a.style.borderColor=r.accentBorder),this.pip.syncPipHeaderControls();let o=this.queryAvatarElement(`#bsl-hud-mode`);o&&(o.textContent=r.modeBadge,o.style.color=r.accentColor);let s=this.queryAvatarElement(`#bsl-select-mode`);s&&s.value!==e&&(s.value=e);let c=this.queryAvatarElement(`#bsl-quick-pills`);c&&(c.innerHTML=io(this.grammarMode),this.bindQuickPillListeners()),t&&this.lastUtteranceText&&this.processUtterance(this.lastUtteranceText,!1)}cyclePrimarySignMode(){let e=this.grammarMode===`bsl-natural`||this.grammarMode===`fingerspell`||this.grammarMode===`sse`?`makaton`:this.grammarMode===`makaton`?`asl-natural`:`bsl-natural`;this.applyModeUI(e,!0),g(e===`makaton`?`MAKATON`:e===`asl-natural`?`ASL`:`BSL`)}bindDomEvents(){this.querySelector(`#bsl-header-title`)?.addEventListener(`click`,e=>{e.stopPropagation(),this.cyclePrimarySignMode()}),this.querySelector(`#bsl-btn-speed`)?.addEventListener(`click`,e=>{e.stopPropagation(),this.cycleReviewSpeed()}),this.querySelectorAll(`.bsl-speed-btn`).forEach(e=>{e.addEventListener(`click`,()=>{let t=Number(e.getAttribute(`data-speed`));(t===.5||t===.75||t===1)&&this.setReviewSpeed(t)})}),this.querySelector(`#bsl-btn-pov`)?.addEventListener(`click`,()=>this.toggleCameraPov()),this.querySelector(`#bsl-btn-compact`)?.addEventListener(`click`,()=>this.toggleCompactMode());let e=[`bottom-right`,`bottom-left`,`top-left`,`top-right`];this.querySelector(`#bsl-btn-corner-cycle`)?.addEventListener(`click`,t=>{t.stopPropagation();let n=e.indexOf(this.pip.layoutState.corner||`bottom-right`);this.setDockCorner(e[(n+1)%e.length])}),this.querySelectorAll(`.bsl-corner-btn`).forEach(e=>{e.addEventListener(`click`,()=>{let t=e.getAttribute(`data-corner`);t&&this.setDockCorner(t)})});let t=this.querySelector(`#bsl-avatar-svg`);if(t){let e=null,n=0,r=0,i=0,a=0;t.style.cursor=`grab`,t.addEventListener(`pointerdown`,o=>{this.isOrbitingAvatar=!0,e=o.pointerId,this.orbitYawVel=0,this.orbitPitchVel=0,n=o.clientX,r=o.clientY,i=this.orbitYawOffset,a=this.orbitPitchOffset,t.style.cursor=`grabbing`;try{t.setPointerCapture?.(o.pointerId)}catch{}}),t.addEventListener(`pointermove`,t=>{this.isOrbitingAvatar&&(e===null||t.pointerId===e)&&(this.orbitYawOffset=Math.max(-150,Math.min(150,i+(t.clientX-n)*.65)),this.orbitPitchOffset=Math.max(-45,Math.min(45,a+(t.clientY-r)*.45)))});let o=()=>{if(this.isOrbitingAvatar&&(this.isOrbitingAvatar=!1,t.style.cursor=`grab`,e!==null)){try{t.hasPointerCapture?.(e)&&t.releasePointerCapture(e)}catch{}e=null}};t.addEventListener(`pointerup`,o),t.addEventListener(`pointercancel`,o),t.addEventListener(`lostpointercapture`,o),t.addEventListener(`dblclick`,()=>{this.isOrbitingAvatar=!1,this.orbitYawOffset=0,this.orbitPitchOffset=0,this.orbitYawVel=0,this.orbitPitchVel=0,this.focusMode!==`full`&&this.setFocusMode(`full`)})}this.querySelector(`#bsl-btn-focus`)?.addEventListener(`click`,e=>{e.stopPropagation(),this.cycleFocusMode()}),this.querySelector(`#bsl-btn-contrast`)?.addEventListener(`click`,e=>{e.stopPropagation(),this.cycleContrastMode()}),this.querySelectorAll(`.bsl-focus-btn`).forEach(e=>{e.addEventListener(`click`,()=>{let t=e.getAttribute(`data-focus`);sc(t)&&this.setFocusMode(t)})}),this.querySelectorAll(`.bsl-contrast-btn`).forEach(e=>{e.addEventListener(`click`,()=>{let t=e.getAttribute(`data-contrast`);oc(t)&&this.setContrastMode(t)})}),this.querySelector(`#bsl-btn-voice`)?.addEventListener(`click`,()=>{s()}),this.querySelector(`#bsl-btn-pip`)?.addEventListener(`click`,()=>this.toggleDocumentPiP()),this.querySelector(`#bsl-btn-close`)?.addEventListener(`click`,()=>{o(!1)}),this.querySelector(`#bsl-select-mode`)?.addEventListener(`change`,e=>{let t=e.target.value;this.applyModeUI(t,!0),t===`makaton`?g(`MAKATON`):t===`asl-natural`||t===`asl-fingerspell`?g(`ASL`):(t===`bsl-natural`||t===`fingerspell`)&&g(`BSL`)}),this.bindQuickPillListeners();let n=this.querySelector(`#bsl-text-form`),r=this.querySelector(`#bsl-text-input`);n?.addEventListener(`submit`,e=>{e.preventDefault();let t=r?.value.trim();t&&(this.processUtterance(t,!0),r&&(r.value=``))}),this.querySelector(`#bsl-btn-redock`)?.addEventListener(`click`,()=>{this.setDockCorner(this.pip.layoutState.corner||`bottom-right`)}),this.querySelector(`#bsl-pip-notice-return`)?.addEventListener(`click`,()=>{this.pip.dockBackFromPiP(!0)}),this.pip.bindCardDragEvents()}subscribeStores(){this.unsubscribeVoice=a(e=>{this.voiceEnabled=e,e||this.clearPendingSpeech();let t=this.querySelector(`#bsl-btn-voice`);t&&(t.textContent=e?this.pip.layoutState.compact?`🔊`:`🔊 Audio`:this.pip.layoutState.compact?`🔇`:`🔇 Mute`,t.style.background=e?`#0284c7`:`#1e293b`,t.style.borderColor=e?`#38bdf8`:`#334155`),this.pip.syncPipHeaderControls()}),this.unsubscribeSignLang=m(e=>{e===`OFF`?(this.cancelActiveSpeechSynthesis(),this.lastSpokenSubtitle=``,this.returnToRest(),this.resetHudToStandby()):e===`MAKATON`&&this.grammarMode!==`makaton`?this.applyModeUI(`makaton`,!0):e===`ASL`&&this.grammarMode!==`asl-natural`&&this.grammarMode!==`asl-fingerspell`?this.applyModeUI(`asl-natural`,!0):e===`BSL`&&(this.grammarMode===`makaton`||this.grammarMode===`asl-natural`||this.grammarMode===`asl-fingerspell`)&&this.applyModeUI(`bsl-natural`,!0)}),this.unsubscribeSpeech=l(e=>{if(this.pip.pulseConnectionIndicator(),e.stopSigning)this.lastSpokenSubtitle=``,this.returnToRest();else{if(e.subtitle)(e.subtitle!==this.lastSpokenSubtitle||this.isIdle)&&(this.lastSpokenSubtitle=e.subtitle,this.processUtterance(e.subtitle,!1));else if(e.word){let t=this.queryAvatarElement(`#bsl-hud-gloss`);t&&!this.isIdle&&(t.textContent=`WORD: ${e.word.toUpperCase()}`),!this.lastSpokenSubtitle&&this.isIdle&&this.processUtterance(e.word,!1)}e.isSpeaking===!1&&(this.lastSpokenSubtitle=``,this.isIdle&&this.currentAnimProgress>=1&&this.resetHudToStandby())}})}toggleCameraPov(){this.cameraMode=this.cameraMode===`receiver`?`signer`:`receiver`,this.orbitYawOffset=0,this.orbitPitchOffset=0;let e=this.querySelector(`#bsl-btn-pov`);e&&(e.textContent=this.cameraMode===`receiver`?this.pip.layoutState.compact?`POV`:`POV: Front`:this.pip.layoutState.compact?`1P`:`POV: Signer`),this.pip.syncPipHeaderControls()}queryAvatarElement(e){if(this.avatarWrapper){let t=this.avatarWrapper.querySelector(e);if(t)return t}if(this.pip.pipWindow&&this.pip.pipWindow.document){let t=this.pip.pipWindow.document.querySelector(e);if(t)return t}return this.querySelector(e)}updateMakatonSymbolCard(e){let t=this.queryAvatarElement(`#bsl-makaton-symbol-card`);if(!t)return;if(this.grammarMode!==`makaton`||!e||!e.letter||e.letter===` `||e.letter===`REST`){t.style.display=`none`;return}let n=this.queryAvatarElement(`#bsl-makaton-symbol-svg`),r=this.queryAvatarElement(`#bsl-makaton-symbol-word`),i=(e.letter||``).trim().toUpperCase(),a=((e.label||``).split(`•`)[1]||i).trim().toLowerCase();r&&(r.textContent=a),t.style.display=`flex`,n&&(this.makatonSymbolsMod?n.innerHTML=this.makatonSymbolsMod.getMakatonSymbolPictogram(i):(n.textContent=``,this.ensureMakatonSymbolsLoaded().then(t=>{if(!this.isConnected||this.grammarMode!==`makaton`||this.targetPose!==e)return;let n=this.queryAvatarElement(`#bsl-makaton-symbol-svg`);n&&(n.innerHTML=t.getMakatonSymbolPictogram(i))}).catch(()=>{})))}processUtterance(e,t=!1){if(!e||typeof e!=`string`)return;let r=e.trim();if(!r)return;this.lastUtteranceText=r,this.emitSigningState(!0),this.clearPendingSpeech(),t&&this.voiceEnabled&&c()&&`speechSynthesis`in window&&(this.hasSpeechUserActivation()?this.speakTextNow(r):(this.pendingSpokenUtterance=r,this.pendingSpokenAt=Date.now(),this.ensureSpeechUnlockListener()));let i=++this.utteranceSeqId;this.pendingNanoRaceTimer!==null&&(window.clearTimeout(this.pendingNanoRaceTimer),this.pendingNanoRaceTimer=null);let a=this.grammarMode;if(a===`asl-natural`&&!ot()){let e=this.queryAvatarElement(`#bsl-hud-gloss`);e&&(e.textContent=`ASL: LOADING LEXICON...`),st().then(()=>{if(i!==this.utteranceSeqId||this.grammarMode!==`asl-natural`)return;let e=no(r,`asl-natural`);this.applyGrammarAnalysis(r,e,!1)});return}let o=no(r,a);if(n(`ai_model_download_consent`)===`granted`){let e=e=>{if(i!==this.utteranceSeqId||this.grammarMode!==a)return;if(!e.isNanoBslEnhancementReady()||!e.shouldEnhanceBslWithNano(r,a,o)){this.applyGrammarAnalysis(r,o,!1);return}let t=e.getCachedNanoBslAnalysis(r,a);if(t){this.applyGrammarAnalysis(r,t,!0);return}let n=!1;this.pendingNanoRaceTimer=window.setTimeout(()=>{this.pendingNanoRaceTimer=null,!n&&i===this.utteranceSeqId&&this.grammarMode===a&&(n=!0,this.applyGrammarAnalysis(r,o,!1))},450),e.enhanceBslWithNano(r,a,o,1800).then(e=>{this.pendingNanoRaceTimer!==null&&i===this.utteranceSeqId&&(window.clearTimeout(this.pendingNanoRaceTimer),this.pendingNanoRaceTimer=null),n||i!==this.utteranceSeqId||this.grammarMode!==a||(n=!0,this.applyGrammarAnalysis(r,e||o,!!e))})};if(this.nanoEnhancerMod){e(this.nanoEnhancerMod);return}this.ensureNanoEnhancerLoaded().catch(()=>{})}this.applyGrammarAnalysis(r,o,!1)}applyGrammarAnalysis(e,t,n=!1){let r=ro(this.grammarMode),i=n?`✨ `:``;this.currentGloss=t.glossSequence||e.toUpperCase(),this.currentSentenceType=t.sentenceType.toUpperCase(),this.currentNmfText=r.isMakaton?`SVO Key Words • Lip-read: "${e.slice(0,18)}"`:`Eyebrows: ${t.nmfSummary.eyebrows} | Mouth: ${t.nmfSummary.mouthCue||`natural`} | Head: ${t.nmfSummary.headTilt}`;let a=r.isMakaton?`${i}KEY WORDS: ${this.currentGloss.slice(0,22)}`:r.isAnyAsl?`ASL: ${this.currentGloss.slice(0,24)}`:`${i}GLOSS: ${this.currentGloss.slice(0,24)}`;if(this.writeHudGloss(a,r.glossBg),this.writeHudNmf(this.currentNmfText),r.isMakaton){let e=Array.from(new Set(t.tokens.filter(e=>e.makatonStage!==void 0).map(e=>`S${e.makatonStage}`)));this.activeClassifierText=e.length>0?`STAGE ${e.join(`,`)}`:`SPEECH ONLY`}else{let e=t.tokens.find(e=>e.role===`classifier-predicate`||e.classifier);this.activeClassifierText=e&&e.classifier?`CL: ${e.classifier.type} (${e.aspect||`normal`})`:r.isAnyAsl?`ASL OSV`:n?`NANO BSL-6`:`CL: NONE`}this.writeHudCl(this.activeClassifierText,r.classifierColor),t.stream&&t.stream.length>0?(this.poseQueue=[...t.stream],this.isIdle=!1,this.hasResetIdleHud=!1,this.advanceToNextPose()):r.isMakaton?(this.updateMakatonSymbolCard(null),this.returnToRest()):this.emitSigningState(!1)}snapshotLivePose(){this.currentPose={...this.targetPose,targetTip:{...this.liveTip},targetKnuckle:{...this.liveKnuckle},targetWrist:{...this.liveWrist}},this.prevBaseForearm={...this.liveBaseForearm},this.prevBaseWrist={...this.liveBaseWrist},this.prevBaseKnuckle={...this.liveBaseKnuckle},this.prevBasePalm={...this.liveBasePalm},this.prevBaseTip={...this.liveBaseTip},this.prevRoleYaw=this.liveRoleYaw,this.prevRolePitch=this.liveRolePitch,this.prevFacialMorph=this.liveFacialMorph}resetHudToStandby(){let e=ro(this.grammarMode);this.currentGloss=`READY`,this.currentSentenceType=`STANDBY`,this.currentNmfText=e.standbyNmf,this.activeClassifierText=e.standbyClassifier,this.writeHudGloss(e.standbyGloss,e.glossBg),this.writeHudNmf(this.currentNmfText),this.writeHudCl(this.activeClassifierText,e.classifierColor),this.updateMakatonSymbolCard(null),this.updateRegionalVariantBadge(null),this.hasResetIdleHud=!0}returnToRest(){this.utteranceSeqId++,this.clearPendingSpeech(),this.pendingNanoRaceTimer!==null&&(window.clearTimeout(this.pendingNanoRaceTimer),this.pendingNanoRaceTimer=null),this.poseQueue=[],this.emitSigningState(!1),this.updateMakatonSymbolCard(null),this.updateRegionalVariantBadge(null),this.isIdle&&this.targetPose.letter===`REST`?this.currentAnimProgress>=1&&this.resetHudToStandby():(this.snapshotLivePose(),this.targetPose=this.createRestPose(),this.currentPoseDuration=320,this.currentPoseStartTime=performance.now(),this.currentAnimProgress=0,this.holdRemaining=0,this.isIdle=!0,this.hasResetIdleHud=!1)}advanceToNextPose(){if(this.snapshotLivePose(),this.poseQueue.length===0){this.emitSigningState(!1),this.updateMakatonSymbolCard(null),this.updateRegionalVariantBadge(null),this.targetPose=this.createRestPose(),this.currentPoseDuration=340,this.currentPoseStartTime=performance.now(),this.currentAnimProgress=0,this.holdRemaining=0,this.isIdle=!0,this.hasResetIdleHud=!1;return}this.targetPose=this.poseQueue.shift();let e=ro(this.grammarMode),t=this.targetPose.letter===` `,n=1/(this.reviewSpeed||1);if(e.isMakaton?(this.currentPoseDuration=Math.round((t?260:this.targetPose.hold?Math.max(480,this.targetPose.hold+280):540)*n),this.holdRemaining=Math.round((t?140:Math.max(240,(this.targetPose.hold||120)+120))*n)):(this.currentPoseDuration=Math.round((t?190:this.targetPose.hold?Math.max(240,this.targetPose.hold+150):360)*n),this.holdRemaining=Math.round((t?30:this.targetPose.hold||60)*n)),this.currentPoseStartTime=performance.now(),this.currentAnimProgress=0,this.isIdle=!1,this.hasResetIdleHud=!1,this.updateMakatonSymbolCard(t?null:this.targetPose),this.updateRegionalVariantBadge(t?null:this.targetPose.letter||this.targetPose.nmf?.mouth),t||this.writeHudGloss(e.isMakaton?`KEY WORD: ${this.targetPose.label||this.targetPose.letter}`:e.isAnyAsl?`ASL: ${this.targetPose.label||this.targetPose.letter}`:`SIGN: ${this.targetPose.label||this.targetPose.letter}`),!t&&!e.isMakaton&&this.targetPose.nmf){let e=this.targetPose.nmf.eyebrows||`neutral`,t=this.targetPose.nmf.mouth||`natural`,n=this.targetPose.nmf.headTilt||`neutral`;this.currentNmfText=`Brows: ${e} | Mouth: ${t} | Head: ${n}`,this.writeHudNmf(this.currentNmfText)}}stopAnimationLoop(){if(this.animationFrameId!==null){let e=this.animationFrameWindow||window;try{typeof e.cancelAnimationFrame==`function`?e.cancelAnimationFrame(this.animationFrameId):window.cancelAnimationFrame(this.animationFrameId)}catch{try{window.cancelAnimationFrame(this.animationFrameId)}catch{}}this.animationFrameId=null,this.animationFrameWindow=null}}startAnimationLoop(){this.stopAnimationLoop(),this.lastFrameTimestamp=performance.now();let e=e=>{if(this.pip.pipWindow&&this.pip.pipWindow.closed){this.pip.dockBackFromPiP(!1);return}let t=this.pip.pipWindow&&!this.pip.pipWindow.closed&&typeof this.pip.pipWindow.requestAnimationFrame==`function`?this.pip.pipWindow:window;this.animationFrameWindow=t;try{this.animationFrameId=t.requestAnimationFrame(e)}catch{this.animationFrameWindow=window,this.animationFrameId=window.requestAnimationFrame(e)}},t=()=>{try{let e=performance.now(),t=this.pip.isPoppedOut();(typeof document>`u`||!document.hidden||t)&&(!(this.isIdle&&this.currentAnimProgress>=1&&this.hasResetIdleHud&&!this.isOrbitingAvatar&&this.orbitYawOffset===0&&this.orbitPitchOffset===0&&this.orbitYawVel===0&&this.orbitPitchVel===0&&this.eyeBlinkProgress===0&&e<this.nextBlinkTime)||e-this.lastFrameTimestamp>=80)&&this.updateAvatar(e)}catch(e){console.warn(`[BSL Interpreter] Frame update recovered:`,e)}e(t)};e(t)}updateAvatar(e){let t=this.lastFrameTimestamp>0?Math.min(84,Math.max(4,e-this.lastFrameTimestamp)):16.6;this.lastFrameTimestamp=e;let n=this.queryAvatarElement(`#bsl-avatar-svg`);if(!n)return;this.isOrbitingAvatar||this.orbitYawOffset===0&&this.orbitPitchOffset===0&&this.orbitYawVel===0&&this.orbitPitchVel===0||(this.orbitYawVel=(this.orbitYawVel-this.orbitYawOffset*.16)*.74,this.orbitPitchVel=(this.orbitPitchVel-this.orbitPitchOffset*.16)*.74,this.orbitYawOffset+=this.orbitYawVel,this.orbitPitchOffset+=this.orbitPitchVel,Math.abs(this.orbitYawOffset)<.08&&Math.abs(this.orbitYawVel)<.08&&(this.orbitYawOffset=0,this.orbitYawVel=0),Math.abs(this.orbitPitchOffset)<.08&&Math.abs(this.orbitPitchVel)<.08&&(this.orbitPitchOffset=0,this.orbitPitchVel=0)),uc(this.liveViewportCam,this.focusMode,t)&&this.applyViewportTransformToStage(!1);let r=1;if(this.currentPoseDuration>0&&this.currentPoseStartTime>0){let t=Math.max(0,e-this.currentPoseStartTime);r=Math.min(1,t/this.currentPoseDuration)}r>=1&&!this.isIdle&&(this.holdRemaining>0?this.holdRemaining-=t:(this.advanceToNextPose(),r=0)),this.currentAnimProgress=r,this.isIdle&&r>=1&&!this.hasResetIdleHud&&this.resetHudToStandby();let i=E(this.targetPose.ease||(this.isIdle?`spring`:`smooth`),r),a=this.isIdle&&r>=1?Math.sin(e*.0026)*1.4:0,o=this.targetPose.shape||`flat-closed`,s=this.targetPose.palm||`in`,c=this.targetPose.nmf||{eyebrows:`neutral`,mouth:`closed`,headTilt:`neutral`},l=!!(this.targetPose.anchor&&A.has(this.targetPose.anchor)),u=!!(this.currentPose.anchor&&A.has(this.currentPose.anchor)),d=l&&u?1:l?i:u?1-i:0,f=d>.001?ee(c,this.currentAnimProgress):{x:0,y:0},p=f.x*d,m=f.y*d,h=this.lerpRaw3D(this.currentPose.targetTip,this.targetPose.targetTip,i),g=this.lerpRaw3D(this.currentPose.targetKnuckle,this.targetPose.targetKnuckle,i),_=this.lerpRaw3D(this.currentPose.targetWrist,this.targetPose.targetWrist,i),v={x:h.x+p,y:h.y+a+m,z:h.z},y={x:g.x+p,y:g.y+a+m,z:g.z},b={x:_.x+p*.75,y:_.y+a+m*.75,z:_.z};this.liveTip=v,this.liveKnuckle=y,this.liveWrist=b;let x=this.targetPose.baseHandMode||`rest`;if(!this.targetPose.baseHandMode){let e=this.targetPose.letter;if(this.grammarMode!==`asl-natural`&&this.grammarMode!==`asl-fingerspell`&&(this.targetPose.isVowel||e&&e.length===1&&e>=`A`&&e<=`Z`))x=e===`B`||e===`W`?`mirror`:e===`G`?`base-hold`:`vowel-board`;else if(this.isIdle)x=`rest`;else{let e=(this.targetPose.label||``).toUpperCase();x=e.includes(`PRAY`)||e.includes(`CHURCH`)||e.includes(`EQUAL`)||e.includes(`WHAT`)||e.includes(`SCIENCE`)||e.includes(`BIBLE`)||e.includes(`FORCE`)||e.includes(`PEACE`)||e.includes(`LOVE`)?`mirror`:`rest`}}let S=this.cameraConfigs[this.cameraMode];e>this.nextBlinkTime&&(this.eyeBlinkProgress=1,this.nextBlinkTime=e+2500+Math.random()*3e3),this.eyeBlinkProgress>0&&(this.eyeBlinkProgress=Math.max(0,this.eyeBlinkProgress-.12));let C=c.roleShift?.yaw||0,w=c.roleShift?.elevation===`high`?-4:c.roleShift?.elevation===`low`?4:0,T=this.prevRoleYaw+(C-this.prevRoleYaw)*i,D=this.prevRolePitch+(w-this.prevRolePitch)*i;this.liveRoleYaw=T,this.liveRolePitch=D;let O={yaw:S.yaw+(this.cameraMode===`receiver`?-T:T)+this.orbitYawOffset,pitch:S.pitch+D+this.orbitPitchOffset,distance:S.distance,fov:S.fov},k=ns(`right`,b,this.rightArmIkOut),j=ns(`left`,this.liveBaseWrist,this.leftArmIkOut),M=os(c,this.currentAnimProgress,this.isIdle),N=ss(this.prevFacialMorph,M,i);this.liveFacialMorph=N;let P=this.svgRig.renderFrame(n,{cam:O,ox:120,oy:120,grammarMode:this.grammarMode,leftElbow3D:j.elbow,rightElbow3D:k.elbow,leftShoulder3D:j.shoulder,rightShoulder3D:k.shoulder,nmf:c,facialMorph:N,currentAnimProgress:this.currentAnimProgress,eyeBlinkProgress:this.eyeBlinkProgress,isIdle:this.isIdle,wrist:b,knuckle:y,tip:v,prevShape:this.currentPose.shape,activeShape:o,prevPalm:this.currentPose.palm,activePalm:s,baseMode:x,easeT:i,idleBreathY:a,targetPose:this.targetPose,prevBaseWrist:this.prevBaseWrist,prevBaseKnuckle:this.prevBaseKnuckle,prevBasePalm:this.prevBasePalm,prevBaseTip:this.prevBaseTip});this.liveBaseForearm=P.liveBaseForearm,this.liveBaseWrist=P.liveBaseWrist,this.liveBaseKnuckle=P.liveBaseKnuckle,this.liveBasePalm=P.liveBasePalm,this.liveBaseTip=P.liveBaseTip}};customElements.get(`native-bsl-interpreter`)||customElements.define(`native-bsl-interpreter`,al);var ol=al;export{w as C,E as S,v as _,da as a,b,U as c,ce as d,K as f,C as g,z as h,ua as i,oe as l,H as m,la as n,ai as o,J as p,eo as r,W as s,rl as t,q as u,y as v,D as w,S as x,x as y};