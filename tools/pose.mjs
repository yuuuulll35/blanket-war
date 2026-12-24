import {createRequire} from 'module';import fs from 'fs';
const require=createRequire(import.meta.url);let pw;try{pw=require('playwright')}catch(e){pw=require('/opt/node22/lib/node_modules/playwright')}
const arg=(k,d)=>(process.argv.find(a=>a.startsWith(`--${k}=`))||`--${k}=${d}`).split('=')[1];
const wearT=arg('wear','');
const pairs=(process.argv[2]||'back+back').split(',').map(p=>p.split('+'));
const [W,H]=arg('size','520x400').split('x').map(Number),views=arg('views','cam,front,side,back,top').split(','),t=+arg('t',130),bl=arg('bl','center'),out=arg('out','pose');
const POS={cam:[2.6,5.5,6.95],front:[0,2.6,7],side:[7,2.2,.4],left:[-6,2.2,.4],back:[1.5,4.5,-6],top:[0,8.5,.5],near:[1.6,3,3.6]};
fs.mkdirSync('shots',{recursive:true});
const b=await pw.chromium.launch({...(process.env.CHROME?{executablePath:process.env.CHROME}:{}),args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const pg=await b.newPage({viewport:{width:900,height:700}});
pg.on('pageerror',e=>console.log('PAGE ERROR',e.message));
await pg.route('**/index.local.html',async r=>{
  let s=fs.readFileSync('index.local.html','utf8');
  s=s.replace('\nrequestAnimationFrame(loop);\n',()=>`
const {bodySDF}=(()=>{${fs.readFileSync('src/sdf.js','utf8')}
return{bodySDF}})();
window.__t={THREE,chars,dress,blanket,setStep,setPose,look,drape,blOff,BL,renderer,scene,cam,KEYS,wallB,wallL,apply,settle:typeof settle==='function'?settle:null,bodySDF,plainGeo,setBl:v=>{blState=v}};\n`);
  await r.fulfill({contentType:'text/html',body:s})});
await pg.route(/fonts\.g/,r=>r.abort());
await pg.goto('http://localhost:8811/index.local.html');await pg.waitForFunction(()=>window.__t&&window.pageReady,null,{timeout:120000});
if(wearT)await pg.evaluate(w=>window.__t.chars.forEach((c,i)=>window.__t.dress(c,{type:w,color:i?'#5d6fb8':'#f4a7b9',pattern:'plain'})),wearT);
const cells=[];
for(const [a,c] of pairs){
  const r=await pg.evaluate(([a,c,t,bl,W,H,views,POS])=>{
    const q=window.__t,{THREE}=q;q.setStep('play');q.setPose(q.chars[0],a);q.setPose(q.chars[1],c);if(q.settle)q.settle();q.setBl(bl);for(const ch of q.chars){delete ch.awake;ch.face=0}
    for(const ch of q.chars){for(const k of q.KEYS)ch.cur[k]=ch.tgt[k];q.apply(ch,0,0)}
    const o=q.BL[bl]||q.BL.center;q.blOff.x=o[0];q.blOff.z=o[1];q.look(t);q.scene.updateMatrixWorld();q.drape();
    const ov=(A,B)=>{const p=q.plainGeo.attributes.position,v=new THREE.Vector3(),m=B.body.matrixWorld.clone().invert().multiply(A.body.matrixWorld);let d=0;for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(m);d=Math.min(d,q.bodySDF(v.x,v.y,v.z))}return -d};
    const depth=Math.max(ov(q.chars[0],q.chars[1]),ov(q.chars[1],q.chars[0]));
    let poke=0,sink=0;if(q.blanket.visible){const g=q.blanket.geometry.attributes.position,v=new THREE.Vector3(),hAt=(x,z)=>{const fx=(x-q.blOff.x+1.55)/.05,fz=(z-q.blOff.z+.95)/.05,i=Math.floor(fx),j=Math.floor(fz);if(i<0||j<0||i>61||j>37)return null;const u=fx-i,w=fz-j,H=(a,b)=>g.getY(a+b*63);return(H(i,j)*(1-u)+H(i+1,j)*u)*(1-w)+(H(i,j+1)*(1-u)+H(i+1,j+1)*u)*w};
      for(const ch of q.chars){const top=ch.pose==='across'||ch.pose==='flip';const ms=[ch.body],tails=new Set();ch.tail.traverse(o=>tails.add(o));ch.cloth.children.forEach(o=>o.isMesh&&ms.push(o));ch.tail.traverse(o=>o.isMesh&&ms.push(o));
        for(const m of ms){const p=m.geometry.attributes.position;for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);if(!top&&(m===ch.body||m.parent!==ch.cloth&&m.parent!==ch.tail)&&v.y>.44&&m===ch.body)continue;v.applyMatrix4(m.matrixWorld);if(Math.abs(v.x)>1.38||v.z>1.2)continue;const h=hAt(v.x,v.z);if(h===null)continue;top?(!tails.has(m)&&(sink=Math.max(sink,h-v.y))):(poke=Math.max(poke,v.y-h))}}}}
    const box=q.chars.map(ch=>{const p=q.plainGeo.attributes.position,v=new THREE.Vector3(),bb=new THREE.Box3();for(let i=0;i<p.count;i++)bb.expandByPoint(v.fromBufferAttribute(p,i).applyMatrix4(ch.body.matrixWorld));return[bb.min,bb.max].map(w=>w.toArray().map(n=>+n.toFixed(2)))});
    q.renderer.shadowMap.autoUpdate=true;q.renderer.setPixelRatio(1);q.renderer.setSize(W,H,false);const cam=new THREE.PerspectiveCamera(32,W/H,.1,60),imgs=[];
    if(views[0]!=='none')for(const n of views){cam.position.set(...POS[n]);cam.lookAt(0,.75,.05);q.wallB.visible=n!=='back';q.wallL.visible=n!=='left';q.renderer.render(q.scene,cam);imgs.push(q.renderer.domElement.toDataURL('image/png'))}
    return{depth,box,imgs,poke,sink}},[a,c,t,bl,W,H,views,POS]);
  console.log(`${a}+${c}`.padEnd(18),'overlap',r.depth.toFixed(3),'poke',r.poke.toFixed(3),'sink',r.sink.toFixed(3),'PC',JSON.stringify(r.box[0]),'NPC',JSON.stringify(r.box[1]));
  r.imgs.forEach((u,i)=>cells.push([`PC ${a} / NPC ${c} — ${views[i]} t${t}`,u]));
}
if(cells.length){const s=await b.newPage({viewport:{width:W*views.length,height:100}});
await s.setContent(`<body style="margin:0;display:grid;grid-template-columns:repeat(${views.length},${W}px);font:14px sans-serif">`+cells.map(([l,u])=>`<div style="position:relative"><img src="${u}" style="display:block"><b style="position:absolute;left:4px;top:2px;color:#ff0">${l}</b></div>`).join(''));
await s.screenshot({path:`shots/${out}.png`,fullPage:true});console.log('saved',`shots/${out}.png`)}
await b.close();
