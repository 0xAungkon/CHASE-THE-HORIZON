// Canvas renderer. Independent of React, simulation, and control devices.
export function createRenderer(canvas) {
 const ctx=canvas.getContext('2d');
 let W=innerWidth,H=innerHeight,DPR=1,F,HZ,CX,camX=0,travel=0,playerX=-1.65,steerVisual=0,traffic=[],flash=0,boosting=false,mode='menu',speed=0;
const random=n=>{let x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x)}, clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), lerp=(a,b,t)=>a+(b-a)*t;
const P=(x,y,z)=>[CX+(x-camX)*F/Math.max(z,0.01),HZ+(5.6-y)*F/Math.max(z,0.01)];
function poly(pts,color,stroke=null,width=1){ctx.beginPath();pts.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.closePath();ctx.fillStyle=color;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke()}}
function wp(vertices,color){poly(vertices.map(v=>P(...v)),color)}
function shade(hex,f){const n=parseInt(hex.slice(1),16);return '#'+[n>>16,(n>>8)&255,n&255].map(x=>Math.round(clamp(x*f,0,255)).toString(16).padStart(2,'0')).join('')}
function resize(){DPR=Math.min(devicePixelRatio||1,2);W=canvas.clientWidth;H=canvas.clientHeight;canvas.width=Math.round(W*DPR);canvas.height=Math.round(H*DPR);ctx.setTransform(DPR,0,0,DPR,0,0);F=H*.9;HZ=H*.34;CX=W*.5}
window.addEventListener('resize',resize);resize();
function sky(){const g=ctx.createLinearGradient(0,0,0,HZ+80);g.addColorStop(0,'#437fa9');g.addColorStop(.65,'#94c6d1');g.addColorStop(1,'#f5d5ad');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);const sun=ctx.createRadialGradient(W*.79,HZ*.24,3,W*.79,HZ*.24,H*.38);sun.addColorStop(0,'#fff7dacc');sun.addColorStop(.1,'#ffeecb99');sun.addColorStop(1,'#fff4c000');ctx.fillStyle=sun;ctx.fillRect(0,0,W,HZ+60);
for(let i=0;i<9;i++){let x=(i*.147-.08)*W-travel*.012%40,y=(.12+random(i+6)*.37)*HZ,w=(.075+random(i+2)*.10)*W;ctx.save();ctx.globalAlpha=.4+random(i+50)*.28;ctx.fillStyle='#fff5dd';for(let j=0;j<6;j++){ctx.beginPath();ctx.ellipse(x+w*j*.16,y+Math.cos(j*1.6)*w*.052,w*(.13+random(i*j+43)*.1),w*(.045+random(i*j+16)*.027),0,0,Math.PI*2);ctx.fill()}ctx.restore()}
for(let layer=0;layer<3;layer++){let pts=[[0,HZ+8]],n=23;for(let i=0;i<=n;i++){let x=i/n*W;let valley=Math.pow(Math.abs(i/n-.5)*2,1.15);let y=HZ+20-valley*HZ*(.35+layer*.17)-random(i*3+layer*57)*HZ*(.10+layer*.07);pts.push([x,y])}pts.push([W,HZ+48],[0,HZ+48]);poly(pts,['#9ca3a0','#ad9d87','#b68b6a'][layer])}}
function terrain(){let near=5.7,far=270;const ground=ctx.createLinearGradient(0,HZ,0,H);ground.addColorStop(0,'#b8a17e');ground.addColorStop(.5,'#a47e51');ground.addColorStop(1,'#7d694c');ctx.fillStyle=ground;ctx.fillRect(0,HZ,W,H-HZ);
wp([[-7.9,0,far],[7.9,0,far],[7.9,0,near],[-7.9,0,near]],'#82776a');
let road=ctx.createLinearGradient(0,HZ,0,H);road.addColorStop(0,'#687b80');road.addColorStop(.6,'#344b53');road.addColorStop(1,'#263d46');wp([[-6.8,0,far],[6.8,0,far],[6.8,0,near],[-6.8,0,near]],road);
for(let side of [-1,1]){let x=side*6.6;wp([[x-.045,.014,near],[x+.045,.014,near],[x+.045,.014,far],[x-.045,.014,far]],'#f3dcb3')}
let step=10,offset=travel%step;for(let z=far-(far+offset)%step;z>=near-step;z-=step){let a=Math.max(z,near),b=Math.min(z+5.3,far);if(b<=a)continue;for(let x of [-3.4,0,3.4])wp([[x-.05,.016,a],[x+.05,.016,a],[x+.05,.016,b],[x-.05,.016,b]],'#dbe1d7')}
for(let z=far-(far+travel)%18;z>=near;z-=18){const end=Math.min(z+2,far);for(let s of [-1,1])wp([[s*6.97,0,z],[s*7.65,0,z],[s*7.65,0,end],[s*6.97,0,end]],'#c6b699')}
}
function scenery(){let spacing=17, near=6, far=240, base=Math.floor(travel/spacing), shift=travel%spacing;
for(let j=15;j>=0;j--){let z=j*spacing-shift;if(z<near)continue;let idx=base+j;
for(const s of [-1,1]){let n=idx*9+s*16;let x=s*(11+random(n)*6);let width=4+random(n+11)*8;let h=5+random(n+24)*14;let z2=z+spacing+2;let topx=x+s*(2+random(n+18)*4), backx=x+s*width;
wp([[x,0,z],[x,0,z2],[topx,h,z2],[topx,h*(.72+random(n+9)*.27),z]],shade('#ab7956',.85+random(n)*.35));
wp([[x,0,z],[topx,h*(.72+random(n+9)*.27),z],[backx,h*.87,z+3],[backx,0,z+3]],shade('#c38c5e',.83+random(n+7)*.33));
for(let k=1;k<4;k++){let t=k/4;let y1=h*(.72+random(n+9)*.27)*t,y2=h*t, a=lerp(x,topx,t);wp([[a,y1,z],[a,y1+.20,z],[a,y2+.23,z2],[a,y2,z2]],shade('#dec095',.85+random(n+k)*.15));}
let shrubX=s*(8.1+random(n+21)*2.5), shrubZ=z+random(n+72)*10,sh=.3+random(n+91)*.55;const p=P(shrubX,0,shrubZ),sz=F/shrubZ;ctx.fillStyle='#3b5045';ctx.beginPath();ctx.ellipse(p[0],p[1]-sh*sz*.38,sh*sz*.8,sh*sz*.45,0,0,Math.PI*2);ctx.fill();ctx.fillStyle='#667454';ctx.beginPath();ctx.ellipse(p[0]+sh*sz*.2,p[1]-sh*sz*.74,sh*sz*.48,sh*sz*.36,0,0,Math.PI*2);ctx.fill();
}}
// Guardrails in long perspective bands, with regularly spaced posts.
for(let s of [-1,1]){let x=s*7.65;wp([[x,.32,near],[x,.56,near],[x,.56,250],[x,.32,250]],'#c1c6bf');wp([[x,.28,near],[x,.34,near],[x,.34,250],[x,.28,250]],'#4c5e5a');for(let z=250-(250+travel)%8;z>near;z-=8)wp([[x-.06,0,z],[x+.06,0,z],[x+.06,.50,z],[x-.06,.50,z]],'#5b6861')}
// roadside route markers
for(let z=190-(190+travel)%75;z>12;z-=75){let x=8.5;wp([[x-.035,0,z],[x+.035,0,z],[x+.035,3.2,z],[x-.035,3.2,z]],'#52645b');wp([[x-.8,2.15,z],[x+.8,2.15,z],[x+.8,3.15,z],[x-.8,3.15,z]],'#275c53');let p=P(x,2.65,z);let size=F/z;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#e8f3da';ctx.font='bold '+Math.max(3,size*.26)+'px system-ui';ctx.fillText('CANYON',p[0],p[1]-size*.1);ctx.font='bold '+Math.max(2,size*.20)+'px system-ui';ctx.fillText('R O U T E  7',p[0],p[1]+size*.18)}
}
function drawCar(x,z,color,type='sport',player=false){if(z<5.9)return;let w=type==='truck'?2.6:type==='van'?2.25:2.35, l=type==='truck'?6.3:4.4,h=type==='truck'?2.55:type==='van'?1.9:1.44;
let offset=player?steerVisual*.26:0;const Q=(a,b,c)=>P(x+a*w/2+offset*(c/l),b,z+c);
const face=(v,col,stroke=null)=>poly(v.map(a=>Q(...a)),col,stroke,stroke?Math.max(.4,F/z*.008):1);
let sh=P(x,0,z+1.9),sz=F/z;ctx.fillStyle='#1023226d';ctx.beginPath();ctx.ellipse(sh[0],sh[1],w*sz*.69,l*sz*.17,0,0,Math.PI*2);ctx.fill();
for(let side of [-1,1])for(let zz of [.1,l-1.05]){face([[side*.88,.025,zz],[side*1.09,.025,zz],[side*1.09,.68,zz],[side*.88,.68,zz]],'#171f22');face([[side*1.09,.025,zz],[side*1.09,.68,zz],[side*1.09,.68,zz+.74],[side*1.09,.025,zz+.74]],'#101b20')}
let baseY=.34,shoulder=type==='truck'?2.3:type==='van'?1.18:.94;
for(let side of [-1,1])face([[side*.95,baseY,0],[side*.98,baseY,l],[side,shoulder,l],[side,shoulder,0]],shade(color,side===1?.66:.84));
face([[-1,shoulder,0],[-1,shoulder,l],[1,shoulder,l],[1,shoulder,0]],shade(color,1.12));
if(type==='truck'){for(let side of [-1,1])face([[side,shoulder,0],[side,shoulder,l],[side,h,l],[side,h,0]],shade(color,.76));face([[-1,h,0],[-1,h,l],[1,h,l],[1,h,0]],shade(color,1.24));face([[-1,baseY,0],[1,baseY,0],[1,h,0],[-1,h,0]],color);face([[-.89,.47,-.02],[.89,.47,-.02],[.89,h-.12,-.02],[-.89,h-.12,-.02]],shade(color,.8));for(let t of [-.92,0,.92])face([[t-.025,.52,-.03],[t+.025,.52,-.03],[t+.025,h-.18,-.03],[t-.025,h-.18,-.03]],'#bbc5be');}
else{
let roofBack=type==='van'?.62:1.3,roofFront=l-1.0;let roofW=type==='van'?.86:.67;
for(let side of [-1,1]){face([[side,shoulder,.25],[side*roofW,h,roofBack],[side*roofW,h,roofFront],[side,shoulder,l-.18]],shade(color,.9));face([[side*.96,shoulder+.05,.53],[side*roofW,h-.05,roofBack+.1],[side*roofW,h-.05,roofFront-.12],[side*.95,shoulder+.05,l-.5]],'#38505a')}
face([[-roofW,h,roofBack],[-roofW,h,roofFront],[roofW,h,roofFront],[roofW,h,roofBack]],shade(color,1.24));
face([[-.88,shoulder,.18],[.88,shoulder,.18],[roofW,h,roofBack],[-roofW,h,roofBack]],shade(color,.83));
face([[-.73,shoulder+.055,.31],[.73,shoulder+.055,.31],[roofW*.88,h-.08,roofBack-.05],[-roofW*.88,h-.08,roofBack-.05]],'#263d45');
face([[-.64,shoulder+.09,.41],[.64,shoulder+.09,.41],[roofW*.72,h-.12,roofBack-.10],[-roofW*.72,h-.12,roofBack-.10]],'#53717c');
face([[-.92,shoulder,0],[.92,shoulder,0],[.93,baseY,0],[-.93,baseY,0]],shade(color,.91));
face([[-.87,.76,-.02],[.87,.76,-.02],[.88,.48,-.02],[-.88,.48,-.02]],shade(color,.68));
}
face([[-.94,.39,-.03],[.94,.39,-.03],[.83,.23,-.03],[-.83,.23,-.03]],'#1e2930');
for(let s of [-1,1]){face([[s*.49,.78,-.045],[s*.94,.78,-.045],[s*.93,.59,-.045],[s*.49,.59,-.045]],player&&speed>100?'#ee3b32':'#c93b2b');face([[s*.51,.77,-.05],[s*.91,.77,-.05],[s*.91,.715,-.05],[s*.51,.715,-.05]],'#ff9581');face([[s*.55,.31,-.04],[s*.77,.31,-.04],[s*.77,.24,-.04],[s*.55,.24,-.04]],'#bac3be')}
face([[-.25,.48,-.055],[.25,.48,-.055],[.25,.33,-.055],[-.25,.33,-.055]],'#e0e1ce');let p=Q(0,.406,-.06);ctx.fillStyle='#23332d';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='900 '+Math.max(2,sz*.085)+'px system-ui';ctx.fillText(player?'GD • 07':'CR',p[0],p[1]);
if(player&&boosting&&mode==='play'){for(let s of [-1,1]){let a=Q(s*.67,.24,-.04);let flame=ctx.createLinearGradient(a[0],a[1],a[0],a[1]+sz*.9);flame.addColorStop(0,'#fff6c7');flame.addColorStop(.3,'#f4db69');flame.addColorStop(.7,'#ff842b99');flame.addColorStop(1,'#ff712500');poly([[a[0]-sz*.08,a[1]],[a[0]+sz*.08,a[1]],[a[0]+sz*.04,a[1]+sz*(.35+Math.random()*.5)],[a[0]-sz*.08,a[1]+sz*.3]],flame)}}
}
function draw(state){ ({cameraX:camX,travel,playerX,steerVisual,traffic,flash,boosting,mode,speed}=state);sky();terrain();scenery();let cars=traffic.slice().sort((a,b)=>b.z-a.z);for(let c of cars)if(c.z>=13)drawCar(c.x,c.z,c.color,c.type);drawCar(playerX,9.2,'#e7a924','sport',true);for(let c of cars)if(c.z<13)drawCar(c.x,c.z,c.color,c.type);if(flash>0){ctx.fillStyle='rgba(238,78,43,'+flash*.22+')';ctx.fillRect(0,0,W,H)}}

 return {draw,dispose(){window.removeEventListener('resize',resize)}};
}
