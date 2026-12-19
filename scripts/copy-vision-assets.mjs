import {cp,mkdir} from 'node:fs/promises';
await mkdir('public/vision/wasm',{recursive:true});
await cp('node_modules/@mediapipe/tasks-vision/wasm','public/vision/wasm',{recursive:true});
