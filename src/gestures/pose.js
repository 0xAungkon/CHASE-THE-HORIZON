// Roll steers left/right; pitch controls acceleration/braking.
// Facial landmarks are geometry only; no identity recognition.
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const degrees=r=>r*180/Math.PI;
const median=values=>{const a=values.slice().sort((a,b)=>a-b);return a[Math.floor(a.length/2)]};
export function matrixPitch(matrix){
 const d=matrix?.data;
 if(!d||d.length!==16||!Array.from(d).every(Number.isFinite))return null;
 // The face transform maps a canonical face to the camera's right-handed
 // metric space (+Y up, +Z toward the camera). A forward nod rotates the
 // canonical nose normal toward -Y. Accommodate either matrix storage order.
 const rowTranslation=Math.hypot(d[3],d[7],d[11]);
 const colTranslation=Math.hypot(d[12],d[13],d[14]);
 const rowMajor=rowTranslation>colTranslation;
 const [nx,ny,nz]=rowMajor?[d[2],d[6],d[10]]:[d[8],d[9],d[10]];
 if(Math.hypot(nx,ny,nz)<.001)return null;
 return degrees(Math.atan2(-ny,Math.hypot(nx,nz)))
}
export function extractSample(result,aspect=4/3){
 const l=result.faceLandmarks?.[0];
 if(!l||!l[33]||!l[263])return null;
 const [a,b]=[l[33],l[263]].sort((p,q)=>p.x-q.x);
 const dx=(b.x-a.x)*aspect,dy=b.y-a.y,len=Math.hypot(dx,dy);
 if(len<.07)return null;
 const roll=-degrees(Math.atan2(dy,dx));
 let pitch=matrixPitch(result.facialTransformationMatrixes?.[0]),pitchSource='matrix';
 // Fallback when transformation output is unavailable: estimate the nose
 // bridge-to-tip vector in the face's de-rolled coordinate system. Calibrate
 // this angle to the user's neutral position instead of assuming a fixed face.
 if(pitch===null){
  const bridge=l[168],tip=l[1];pitchSource='landmarks';
  if(bridge&&tip&&Number.isFinite(bridge.z)&&Number.isFinite(tip.z)){
   const vx=(tip.x-bridge.x)*aspect,vy=tip.y-bridge.y;
   const down=(-dy*vx+dx*vy)/len;
   pitch=degrees(Math.atan2(down,(bridge.z-tip.z)*aspect))
  }else{pitch=0;pitchSource='none'}
 }
 const blend=Object.fromEntries((result.faceBlendshapes?.[0]?.categories||[]).map(c=>[c.categoryName,c.score]));
 return {roll,pitch,pitchSource,left:blend.eyeBlinkLeft||0,right:blend.eyeBlinkRight||0,mouth:blend.jawOpen||0,landmarks:l};
}
export const defaultSettings={autoCruise:false,tiltSensitivity:3,pitchSensitivity:3,invert:false,invertPitch:false,optionalGestures:false,gestureSensitivity:3,sound:true};
const strength=(value,sensitivity,baseDead=7,baseFull=29)=>{
 const dead=baseDead-sensitivity,full=baseFull-sensitivity*3;
 return clamp((Math.abs(value)-dead)/(full-dead),0,1)
};
export class PoseController {
 constructor(){this.reset()}
 reset(){this.neutral=null;this.samples=[];this.calibrationSince=null;this.smoothed=null;this.smoothedPitch=null;this.accelUntil=0;this.winkSince=null;this.brakeSince=null;this.lastValid=null;this.lastUpdate=null;return this}
 lose(){this.winkSince=null;this.brakeSince=null;this.accelUntil=0;this.lastValid=null;this.smoothed=null;this.smoothedPitch=null;this.lastUpdate=null}
 update(sample,now,settings=defaultSettings){
  if(!sample){if(this.lastValid!==null&&now-this.lastValid>300)this.lose();if(!this.neutral){this.samples=[];this.calibrationSince=null}return {ready:false,calibrated:!!this.neutral,progress:0,tilt:0,pitch:0,steer:0,throttle:0,brakePressure:0,accelerate:false,brake:false,gesture:'Face not found'}}
  this.lastValid=now;
  const measuredPitch=sample.pitch||0;
  if(!this.neutral){
   if(this.calibrationSince===null)this.calibrationSince=now;
   this.samples.push({...sample,pitch:measuredPitch});
   // Neutral calibration is stable in both axes.
   const recent=this.samples.slice(-15),rolls=recent.map(x=>x.roll),pitches=recent.map(x=>x.pitch);
   if(rolls.length>=8&&(Math.max(...rolls)-Math.min(...rolls)>6||Math.max(...pitches)-Math.min(...pitches)>7)){this.calibrationSince=now;this.samples=[{...sample,pitch:measuredPitch}]}
   const progress=Math.min(1,(now-this.calibrationSince)/1200);
   if(progress>=1&&this.samples.length>=9){
    this.neutral={roll:median(this.samples.map(x=>x.roll)),pitch:median(this.samples.map(x=>x.pitch)),pitchSource:sample.pitchSource,left:median(this.samples.map(x=>x.left)),right:median(this.samples.map(x=>x.right)),mouth:median(this.samples.map(x=>x.mouth))};
    this.smoothed=0;this.smoothedPitch=0;this.lastUpdate=now;
   }
   return {ready:!!this.neutral,calibrated:!!this.neutral,progress,tilt:0,pitch:0,steer:0,throttle:0,brakePressure:0,accelerate:false,brake:false,gesture:this.neutral?'Neutral calibrated':'Hold your head comfortably upright',rawRoll:sample.roll,left:sample.left,right:sample.right,mouth:sample.mouth}
  }
  let delta=sample.roll-this.neutral.roll;
  if(settings.invert)delta=-delta;
  let pitchDelta=measuredPitch-this.neutral.pitch;
  if(settings.invertPitch)pitchDelta=-pitchDelta;
  const pitchAvailable=sample.pitchSource!=='none'&&sample.pitchSource===this.neutral.pitchSource;
  const dt=this.lastUpdate===null?100:clamp(now-this.lastUpdate,20,200);this.lastUpdate=now;const alpha=1-Math.exp(-dt/125);
  this.smoothed=this.smoothed===null?delta:this.smoothed+(delta-this.smoothed)*alpha;
  this.smoothedPitch=!pitchAvailable?0:this.smoothedPitch===null?pitchDelta:this.smoothedPitch+(pitchDelta-this.smoothedPitch)*alpha;
  const sensitivity=settings.tiltSensitivity||3,magnitude=strength(this.smoothed,sensitivity);
  const steer=magnitude===0?0:Math.sign(this.smoothed)*magnitude;
  const pitchStrength=strength(this.smoothedPitch,settings.pitchSensitivity||3,8,28);
  let throttle=pitchAvailable&&this.smoothedPitch>0?pitchStrength:0,brakePressure=pitchAvailable&&this.smoothedPitch<0?pitchStrength:0;
  if(settings.optionalGestures){
   const sens=settings.gestureSensitivity||3,threshold=.62-(sens-3)*.065;
   const left=sample.left-this.neutral.left,right=sample.right-this.neutral.right;
   const wink=(left>Math.max(.26,threshold-this.neutral.left)&&left-right>.16)||(right>Math.max(.26,threshold-this.neutral.right)&&right-left>.16);
   if(wink){this.winkSince??=now;if(now-this.winkSince>=105)this.accelUntil=now+850}else this.winkSince=null;
   const mouth=sample.mouth-this.neutral.mouth;
   if(mouth>.36-(sens-3)*.045){this.brakeSince??=now;if(now-this.brakeSince>=130)brakePressure=1}else this.brakeSince=null;
   if(now<this.accelUntil)throttle=1
  }else{this.winkSince=null;this.brakeSince=null;this.accelUntil=0}
  // Braking always overrides acceleration, including optional gestures.
  if(brakePressure>0)throttle=0;
  const accelerate=throttle>0,brake=brakePressure>0,steering=steer>.07?'Steering right':steer<-.07?'Steering left':'';
  const speedGesture=brake?'Braking':accelerate?'Accelerating':'';
  return {ready:true,calibrated:true,progress:1,tilt:this.smoothed,pitch:this.smoothedPitch,steer,throttle,brakePressure,accelerate,brake,gesture:[speedGesture,steering].filter(Boolean).join(' · ')||'Neutral',rawRoll:sample.roll,left:sample.left,right:sample.right,mouth:sample.mouth}
 }
}
