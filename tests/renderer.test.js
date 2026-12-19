import test from 'node:test';import assert from 'node:assert/strict';
import {createRenderer} from '../src/game/renderer.js';import {GameEngine} from '../src/game/engine.js';
test('Renderer accepts game state in menu, race and boost',()=>{
 globalThis.innerWidth=1200;globalThis.innerHeight=720;globalThis.devicePixelRatio=1;
 globalThis.window={addEventListener(){},removeEventListener(){}};
 const gradient={addColorStop(){}};
 const ctx=new Proxy({createLinearGradient:()=>gradient,createRadialGradient:()=>gradient},{get(target,key){return target[key]||(()=>{})}});
 const canvas={clientWidth:1200,clientHeight:720,getContext:()=>ctx};
 const renderer=createRenderer(canvas),engine=new GameEngine();
 assert.doesNotThrow(()=>renderer.draw(engine));
 engine.start();engine.tick(.05,{gas:true});
 assert.doesNotThrow(()=>renderer.draw(engine));
 renderer.dispose()
});
