import test from 'node:test';import assert from 'node:assert/strict';
import {GameEngine} from '../src/game/engine.js';
const controls={enabled:true,ready:true,steer:1};
test('Tilt input steers and auto-cruise accelerates without expression input',()=>{const e=new GameEngine(()=>.5);e.start();e.traffic=[];let x=e.playerX;for(let i=0;i<20;i++)e.tick(.05,{},controls,{autoCruise:true});assert.ok(e.playerX>x);assert.ok(e.speed>52)});
test('Lost tracking decelerates and no stale steer',()=>{const e=new GameEngine();e.start();e.traffic=[];const x=e.playerX;for(let i=0;i<10;i++)e.tick(.05,{}, {enabled:true,ready:false,steer:1},{autoCruise:true});assert.ok(e.speed<30);assert.equal(e.playerX,x)});
test('Keyboard keeps working without camera',()=>{const e=new GameEngine();e.start();e.traffic=[];e.tick(.08,{gas:true,left:true});assert.ok(e.speed>52);assert.ok(e.playerX<-1.7);e.togglePause();const speed=e.speed;e.tick(.08,{gas:true});assert.equal(e.speed,speed)});
test('Head pitch throttle is proportional and braking overrides throttle',()=>{
 const e=new GameEngine();e.start();e.traffic=[];
 e.tick(.05,{}, {enabled:true,ready:true,throttle:.5},{autoCruise:false});assert.ok(Math.abs(e.speed-53.55)<.00001);
 e.tick(.05,{}, {enabled:true,ready:true,throttle:1,brakePressure:.5},{autoCruise:false});assert.ok(Math.abs(e.speed-51.425)<.00001);
 e.tick(.05,{}, {enabled:true,ready:true,throttle:0,brakePressure:0},{autoCruise:false});assert.ok(e.speed<51.425)
});
