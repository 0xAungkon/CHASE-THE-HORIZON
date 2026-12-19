import test from 'node:test';
import assert from 'node:assert/strict';
import {PoseController,defaultSettings,extractSample} from '../src/gestures/pose.js';
const sample=(roll,left=0,right=0,mouth=0)=>({roll,left,right,mouth});
function calibrated(neutral=0){const p=new PoseController();for(let i=0;i<=13;i++)p.update(sample(neutral),i*100,defaultSettings);assert.ok(p.neutral);return p}
test('Head tilt is reflected correctly for an unmirrored camera',()=>{
 const landmarks=Array.from({length:468},()=>({x:.5,y:.5}));landmarks[33]={x:.35,y:.45};landmarks[263]={x:.65,y:.35};let a=extractSample({faceLandmarks:[landmarks]},4/3);assert.ok(a.roll>10);
 landmarks[33].y=.35;landmarks[263].y=.45;a=extractSample({faceLandmarks:[landmarks]},4/3);assert.ok(a.roll< -10)
});
test('Neutral calibration compensates for camera or natural head angle',()=>{const p=calibrated(9);const r=p.update(sample(9),1450,defaultSettings);assert.equal(r.steer,0);assert.equal(r.ready,true)});
test('Tilt right and left steer in their respective directions',()=>{const p=calibrated(4);let r;for(let i=14;i<20;i++)r=p.update(sample(24),i*100,defaultSettings);assert.ok(r.steer>.75);for(let i=20;i<27;i++)r=p.update(sample(-16),i*100,defaultSettings);assert.ok(r.steer<-.75);for(let i=27;i<34;i++)r=p.update(sample(4),i*100,defaultSettings);assert.equal(r.steer,0)});
test('Inversion and deadzone are configurable',()=>{const p=calibrated();let r;for(let i=14;i<20;i++)r=p.update(sample(2),i*100,{...defaultSettings,invert:true});assert.equal(r.steer,0);for(let i=20;i<28;i++)r=p.update(sample(22),i*100,{...defaultSettings,invert:true});assert.ok(r.steer<-.8)});
test('Face loss immediately clears control output',()=>{const p=calibrated(),r=p.update(null,1800,defaultSettings);assert.equal(r.ready,false);assert.equal(r.steer,0);assert.equal(r.accelerate,false)});
test('Expressions do nothing by default, even if a player winks or opens mouth',()=>{const p=calibrated(),r=p.update(sample(0,.9,0,.9),1500,defaultSettings);assert.equal(r.accelerate,false);assert.equal(r.brake,false)});
test('Optional wink and brake require stable gestures',()=>{const p=calibrated(),s={...defaultSettings,optionalGestures:true};assert.equal(p.update(sample(0,.9,0),1400,s).accelerate,false);assert.equal(p.update(sample(0,.9,0),1520,s).accelerate,true);p.update(sample(0,0,0,.9),1650,s);const r=p.update(sample(0,0,0,.9),1800,s);assert.equal(r.brake,true);assert.equal(r.accelerate,false)});
const pitchSample=(roll,pitch)=>({...sample(roll),pitch,pitchSource:'matrix'});
function calibratedPitch(neutralPitch=0){const p=new PoseController();for(let i=0;i<=13;i++)p.update(pitchSample(0,neutralPitch),i*100,defaultSettings);assert.ok(p.neutral);return p}
function hold(p,roll,pitch,start,settings=defaultSettings){let r;for(let i=0;i<10;i++)r=p.update(pitchSample(roll,pitch),start+i*100,settings);return r}
test('Forward nod accelerates, backward nod brakes, neutral coasts',()=>{
 const p=calibratedPitch(8);
 let r=hold(p,0,26,1400);assert.ok(r.throttle>.7);assert.equal(r.brakePressure,0);
 r=hold(p,0,-12,2400);assert.ok(r.brakePressure>.8);assert.equal(r.throttle,0);
 r=hold(p,0,8,3400);assert.equal(r.throttle,0);assert.equal(r.brakePressure,0)
});
test('Head tilt and nod operate at the same time',()=>{const p=calibratedPitch();let r=hold(p,19,18,1400);assert.ok(r.steer>.7);assert.ok(r.throttle>.7);r=hold(p,-19,-18,2400);assert.ok(r.steer<-.7);assert.ok(r.brakePressure>.7)});
test('Pitch inversion works, invalid or lost input releases speed controls',()=>{let p=calibratedPitch();let r=hold(p,0,18,1400,{...defaultSettings,invertPitch:true});assert.ok(r.brake);r=p.update({...pitchSample(0,18),pitchSource:'landmarks'},2500,defaultSettings);assert.equal(r.throttle,0);assert.equal(r.brakePressure,0);r=p.update(null,2600,defaultSettings);assert.equal(r.throttle,0);assert.equal(r.brakePressure,0)});
test('3D pose matrix resolves forward/backward rotation in both storage orders',()=>{
 const landmarks=Array.from({length:468},()=>({x:.5,y:.5,z:0}));landmarks[33]={x:.35,y:.4,z:0};landmarks[263]={x:.65,y:.4,z:0};
 for(const angle of [20,-20]){const r=angle*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
  for(const data of [[1,0,0,0,0,c,-s,0,0,s,c,-50,0,0,0,1],[1,0,0,0,0,c,s,0,0,-s,c,0,0,0,-50,1]]){
   const out=extractSample({faceLandmarks:[landmarks],facialTransformationMatrixes:[{rows:4,columns:4,data}]});assert.ok(Math.abs(out.pitch-angle)<.01)
  }
 }
});
