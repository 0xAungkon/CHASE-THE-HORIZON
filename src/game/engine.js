// Device-independent simulation. Time is supplied by the caller for deterministic tests.
export const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const lerp=(a,b,t)=>a+(b-a)*t;
const lanes=[-5.1,-1.7,1.7,5.1];
const colors=['#18a6a1','#e6e9e5','#b5d0ea','#c95142','#5c80c6','#e5ac50','#654f72'];
const initialTraffic=()=>[
 {x:-5.1,z:27,color:'#d6e1e2',type:'van',speed:75},
 {x:1.7,z:22,color:'#17998f',type:'sport',speed:88},
 {x:5.1,z:49,color:'#ac4c42',type:'truck',speed:65},
 {x:-1.7,z:75,color:'#5b87bd',type:'sport',speed:90},
 {x:-5.1,z:105,color:'#dab16c',type:'van',speed:70}];
export class GameEngine {
 constructor(random=Math.random){this.random=random;this.best=0;this.menu()}
 menu(){Object.assign(this,{mode:'menu',speed:0,playerX:-1.7,cameraX:-1.36,steerVisual:0,travel:0,score:0,distance:0,passes:0,hp:3,traffic:initialTraffic(),spawnClock:0,flash:0,strikeUntil:0,boosting:false,braking:false,trackingLost:false,clock:0});return this}
 start(){this.menu();this.mode='play';this.speed=52;return this}
 togglePause(){if(this.mode==='play')this.mode='pause';else if(this.mode==='pause')this.mode='play'}
 tick(dt,controls={},gesture={},settings={}){
  if(this.mode!=='play')return [];
  dt=clamp(dt,0,.08);this.clock+=dt;
  const events=[],tracked=!!gesture.ready;
  this.trackingLost=!!gesture.enabled&&!tracked;
  let dir=(controls.right?1:0)-(controls.left?1:0);
  if(!dir&&tracked)dir=clamp(gesture.steer||0,-1,1);
  const gas=controls.gas?1:tracked?clamp(gesture.throttle??(gesture.accelerate?1:0),0,1):0;
  const brake=controls.brake?1:tracked?clamp(gesture.brakePressure??(gesture.brake?1:0),0,1):0;
  this.boosting=gas>0&&brake===0;this.braking=brake>0;
  if(brake)this.speed=Math.max(0,this.speed-85*brake*dt);
  else if(gas)this.speed=Math.min(200,this.speed+62*gas*dt);
  else if(gesture.enabled&&tracked&&settings.autoCruise)this.speed=lerp(this.speed,105,Math.min(1,dt*.6));
  else this.speed=Math.max(0,this.speed-(this.trackingLost?65:9)*dt);
  if(this.speed>1)this.playerX=clamp(this.playerX+dir*(3.6+this.speed*.035)*dt,-5.67,5.67);
  this.cameraX=lerp(this.cameraX,this.playerX*.8,1-Math.exp(-dt*6));
  this.steerVisual=lerp(this.steerVisual,dir,1-Math.exp(-dt*7));
  const ds=this.speed/3.6*dt;this.travel+=ds;this.distance+=ds/1000;
  this.spawnClock-=dt;
  if(this.speed>5&&this.spawnClock<=0){
   this.spawnClock=Math.max(.8,2.4-this.speed/110)+this.random()*1.7;
   const lane=lanes[Math.floor(this.random()*lanes.length)];
   if(!this.traffic.some(c=>Math.abs(c.x-lane)<1&&c.z>105)){
    const type=this.random()<.2?'truck':this.random()<.25?'van':'sport';
    this.traffic.push({x:lane,z:132+this.random()*30,speed:55+this.random()*52,type,color:colors[Math.floor(this.random()*colors.length)]});
   }
  }
  for(const c of this.traffic){
   const old=c.z;c.z+=(c.speed-this.speed)/3.6*dt;
   if(c.z<14&&c.z>5.2&&Math.abs(c.x-this.playerX)<1.97&&this.clock>this.strikeUntil&&!c.hit){
    c.hit=true;this.hp--;this.strikeUntil=this.clock+1.4;this.flash=1;this.speed*=.37;events.push('collision');
    if(this.hp<=0){this.mode='over';events.push('over');break}
   }
   if(!c.passed&&old>=6&&c.z<6){c.passed=true;if(!c.hit){this.passes++;events.push('pass')}}
  }
  this.traffic=this.traffic.filter(c=>c.z>4&&c.z<290);
  this.score=Math.floor(this.distance*900)+this.passes*120;
  this.best=Math.max(this.best,this.score);this.flash=Math.max(0,this.flash-dt*2.6);
  return events
 }
 snapshot(){const {mode,speed,score,distance,passes,hp,best,boosting,braking,trackingLost}=this;return {mode,speed,score,distance,passes,hp,best,boosting,braking,trackingLost}}
}
