import * as THREE from '../node_modules/three/build/three.module.js';
import {MarchingCubes} from '../node_modules/three/examples/jsm/objects/MarchingCubes.js';
import fs from 'fs';
const read=f=>fs.readFileSync(new URL('../src/'+f,import.meta.url),'utf8');
const head=read('chars.js').split('\nconst BAKED=')[0];
export const M=new Function('THREE','MarchingCubes','PI',head+'\n'+read('sdf.js')+'\nreturn {bodySDF,sdfGeometry,garmentField,GARMENTS,HEAD_Y,HEAD_SDF,HZ,NECK_Y,PLAIN_PROFILE};')(THREE,MarchingCubes,Math.PI);
