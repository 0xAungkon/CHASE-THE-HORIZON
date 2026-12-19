import {useCallback,useEffect,useRef,useState} from 'react';
import {GameEngine} from './engine.js';
import {createRenderer} from './renderer.js';
const MAP={ArrowLeft:'left',a:'left',ArrowRight:'right',d:'right',ArrowUp:'gas',w:'gas',ArrowDown:'brake',s:'brake'};
export function useGame(canvasRef,gestureRef,settings,onEvent){
 const engineRef=useRef(null);if(!engineRef.current){engineRef.current=new GameEngine();try{engineRef.current.best=+localStorage.getItem('gestureDriveBest')||0}catch{}}
 const engine=engineRef.current, keys=useRef(new Set()), touches=useRef(new Set());
 const settingsRef=useRef(settings),eventRef=useRef(onEvent),audio=useRef(null);settingsRef.current=settings;eventRef.current=onEvent;
 const [ui,setUi]=useState(engine.snapshot());
 const sync=useCallback(()=>setUi(engine.snapshot()),[engine]);
 const initAudio=useCallback(()=>{try{if(!audio.current){const ac=new (window.AudioContext||window.webkitAudioContext)(),osc=ac.createOscillator(),gain=ac.createGain();osc.type='triangle';gain.gain.value=0;osc.connect(gain).connect(ac.destination);osc.start();audio.current={ac,osc,gain}}audio.current.ac.resume()}catch{}},[]);
 const start=useCallback(()=>{engine.start();initAudio();sync()},[engine,initAudio,sync]);
 const setMode=useCallback(mode=>{if(mode==='menu')engine.menu();else engine.mode=mode;sync()},[engine,sync]);
 const pause=useCallback(()=>{engine.togglePause();sync()},[engine,sync]);
 const press=useCallback((key,on)=>{if(on){if(engine.mode==='menu')start();touches.current.add(key)}else touches.current.delete(key)},[engine,start]);
 useEffect(()=>{
  const r=createRenderer(canvasRef.current);let frame=0,last=performance.now(),lastUi=0,lastBest=engine.best;
  const sound=(freq,len)=>{const a=audio.current;if(!a||!settingsRef.current.sound)return;try{const o=a.ac.createOscillator(),g=a.ac.createGain();o.frequency.value=freq;g.gain.setValueAtTime(.07,a.ac.currentTime);g.gain.exponentialRampToValueAtTime(.001,a.ac.currentTime+len);o.connect(g).connect(a.ac.destination);o.start();o.stop(a.ac.currentTime+len)}catch{}};
  const loop=now=>{const dt=Math.min(.08,(now-last)/1000);last=now;const controls={};for(const k of [...keys.current,...touches.current])controls[k]=true;
   const events=engine.tick(dt,controls,gestureRef.current,settingsRef.current);
   for(const e of events){if(e==='collision')sound(110,.24);if(e==='pass')sound(540,.1);eventRef.current?.(e,engine.hp)}
   const a=audio.current;if(a){a.gain.gain.setTargetAtTime(settingsRef.current.sound&&engine.mode==='play'?engine.speed/200*.045:0,a.ac.currentTime,.1);a.osc.frequency.setTargetAtTime(32+engine.speed*.55,a.ac.currentTime,.1)}
   r.draw(engine);if(now-lastUi>80||events.length){lastUi=now;sync()}
   if(engine.best!==lastBest){lastBest=engine.best;try{localStorage.setItem('gestureDriveBest',String(lastBest))}catch{}}
   frame=requestAnimationFrame(loop)
  };frame=requestAnimationFrame(loop);
  const keydown=e=>{if(e.target.matches('input,textarea,select'))return;const k=e.key.length===1?e.key.toLowerCase():e.key;if(k in MAP){e.preventDefault();keys.current.add(MAP[k]);if(engine.mode==='menu')start()}if((k===' '&&!e.target.matches('button'))||k==='p'||k==='Escape'){e.preventDefault();if(!e.repeat)pause()}};
  const keyup=e=>keys.current.delete(MAP[e.key.length===1?e.key.toLowerCase():e.key]);
  const blur=()=>{keys.current.clear();touches.current.clear();if(engine.mode==='play'){engine.mode='pause';sync()}};
  const visibility=()=>{if(document.hidden)blur()};
  window.addEventListener('keydown',keydown);window.addEventListener('keyup',keyup);window.addEventListener('blur',blur);document.addEventListener('visibilitychange',visibility);
  return()=>{cancelAnimationFrame(frame);r.dispose();window.removeEventListener('keydown',keydown);window.removeEventListener('keyup',keyup);window.removeEventListener('blur',blur);document.removeEventListener('visibilitychange',visibility);if(audio.current){audio.current.ac.close().catch(()=>{});audio.current=null}}
 },[canvasRef,engine,gestureRef,start,pause,sync]);
 return {ui,start,setMode,pause,press,initAudio}
}
