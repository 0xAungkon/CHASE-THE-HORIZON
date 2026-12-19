import React,{useState,useRef,useCallback,useEffect} from 'react';
import {createRoot} from 'react-dom/client';
import {defaultSettings} from './gestures/pose.js';
import {useHeadTracking} from './gestures/useHeadTracking.js';
import {useGame} from './game/useGame.js';
import {CameraPanel} from './components/CameraPanel.jsx';
import {Header,Hud,Menu,Pause,Settings,Footer} from './components/GameUI.jsx';
import './style.css';
function App(){
 const [settings,setSettings]=useState(()=>{try{return {...defaultSettings,...JSON.parse(localStorage.getItem('gestureDriveSettingsV3')||'{}')}}catch{return defaultSettings}});
 const [settingsOpen,setSettingsOpen]=useState(false),[waiting,setWaiting]=useState(false),[toast,setToast]=useState('');
 const canvasRef=useRef(null),pendingRef=useRef(false),gameRef=useRef(null),lastMode=useRef('menu'),toastTimer=useRef(0);
 const notify=useCallback(message=>{setToast(message);clearTimeout(toastTimer.current);toastTimer.current=setTimeout(()=>setToast(''),2500)},[]);
 const head=useHeadTracking(settings,()=>{notify('Head calibrated — tilt left/right or nod forward/back.');if(pendingRef.current){pendingRef.current=false;setWaiting(false);gameRef.current?.start()}});
 const onEvent=useCallback((e,hp)=>{if(e==='collision')notify(hp?'Collision! '+hp+' hits remaining':'Vehicle damaged — run complete')},[notify]);
 const game=useGame(canvasRef,head.control,settings,onEvent);gameRef.current=game;
 useEffect(()=>{document.body.classList.toggle('menu',game.ui.mode==='menu');document.body.classList.toggle('play',game.ui.mode!=='menu')},[game.ui.mode]);
 useEffect(()=>{try{localStorage.setItem('gestureDriveSettingsV3',JSON.stringify(settings))}catch{}},[settings]);
 useEffect(()=>()=>clearTimeout(toastTimer.current),[]);
 const startKeyboard=()=>{head.stop();pendingRef.current=false;setWaiting(false);game.start()};
 const startHead=()=>{game.initAudio();if(head.status.ready){game.start();return}pendingRef.current=true;setWaiting(true);if(!head.status.active||head.status.stage==='error')head.start();else if(head.status.calibrated)head.calibrate()};
 const stopHead=()=>{head.stop();pendingRef.current=false;setWaiting(false)};
 const openSettings=()=>{lastMode.current=game.ui.mode;if(game.ui.mode==='play')game.setMode('pause');setSettingsOpen(true)};
 const closeSettings=()=>{setSettingsOpen(false);if(lastMode.current==='play')game.setMode('play')};
 const calibrate=()=>{setSettingsOpen(false);if(lastMode.current==='play')game.setMode('play');if(head.status.active&&head.status.stage!=='error')head.calibrate();else head.start()};
 return <main id="game"><canvas ref={canvasRef} id="road" aria-label="Canyon highway driving game"/><div className="vignette"/>
  <Header mode={game.ui.mode} camera={head.status.active} onCamera={()=>head.status.active?stopHead():head.start()} onSettings={openSettings} onPause={game.pause}/>
  <Hud ui={game.ui}/>
  {game.ui.mode==='menu'&&<Menu onPlay={startKeyboard} onFacePlay={startHead} best={game.ui.best} waiting={waiting&&head.status.stage!=='error'}/>}
  {(game.ui.mode==='pause'||game.ui.mode==='over')&&!settingsOpen&&<Pause ui={game.ui} onResume={()=>game.setMode('play')} onRestart={game.start} onMenu={()=>game.setMode('menu')}/>}
  <CameraPanel head={head} settings={settings} pending={waiting} onClose={stopHead} onRetry={()=>head.start()} onStart={()=>{pendingRef.current=false;setWaiting(false);game.start()}}/>
  {settingsOpen&&<Settings settings={settings} onChange={setSettings} onClose={closeSettings} onCalibrate={calibrate}/>}
  <div id="toast" className={toast?'show':''} role="status">{toast}</div>
  <Footer ui={game.ui} head={head} settings={settings} onPress={game.press}/>
 </main>
}
createRoot(document.getElementById('root')).render(<App/>);
