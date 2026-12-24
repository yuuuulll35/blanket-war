import {createRequire} from 'module';import fs from 'fs';
const require=createRequire(import.meta.url);let pw;try{pw=require('playwright')}catch(e){pw=require('/opt/node22/lib/node_modules/playwright')}
const types=(process.argv[2]||'none,shirt,tee,hood,gown,onesie').split(',');fs.mkdirSync('shots',{recursive:true});
const b=await pw.chromium.launch({...(process.env.CHROME?{executablePath:process.env.CHROME}:{}),args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const pg=await b.newPage();pg.on('pageerror',e=>console.log('PAGE ERROR',e.message));
await pg.route(/fonts\.g/,r=>r.abort());
await pg.route('**/review.local.html',r=>r.fulfill({contentType:'text/html',body:fs.readFileSync('review.local.html','utf8').replace('(function f(){','window.__t={THREE,scene,renderer,cs};(function f(){return;')}));
await pg.goto('http://localhost:8811/review.local.html');await pg.waitForFunction(()=>window.__t,null,{timeout:90000});
for(const T of types){
  const u=await pg.evaluate(T=>{const{THREE,scene,renderer,cs}=__t,W=280,H=340;document.querySelector(`#ptype button[data-v=${T}]`).click();
    const cv=document.createElement('canvas');cv.width=W*cs.length;cv.height=H*4;const g=cv.getContext('2d');renderer.setPixelRatio(1);renderer.setSize(W,H,false);
    const cam=new THREE.PerspectiveCamera(13,W/H,.1,80);
    cs.forEach(c=>{c.root.visible=false;c.root.position.set(0,0,0);c.root.rotation.y=0});
    cs.forEach((c,i)=>{c.root.visible=true;[0,45,90,180].forEach((d,j)=>{const r=d*Math.PI/180;cam.position.set(Math.sin(r)*9,1.6,Math.cos(r)*9);cam.lookAt(0,.86,0);renderer.render(scene,cam);g.drawImage(renderer.domElement,i*W,j*H)});c.root.visible=false});
    return cv.toDataURL()},T);
  fs.writeFileSync(`shots/all_${T}.png`,Buffer.from(u.split(',')[1],'base64'));console.log('saved',`shots/all_${T}.png`)}
await b.close();
