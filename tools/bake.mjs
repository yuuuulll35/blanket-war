import {M} from './load.mjs';
import {MeshoptSimplifier as S,MeshoptEncoder as E} from 'meshoptimizer';
import fs from 'fs';
await Promise.all([S.ready,E.ready]);
function weld(g){
  const p=g.attributes.position.array,n=g.attributes.normal.array,seen=new Map(),P=[],N=[],I=[];
  for(let i=0;i<p.length;i+=3){
    const k=Math.round(p[i]*1e5)+','+Math.round(p[i+1]*1e5)+','+Math.round(p[i+2]*1e5);let v=seen.get(k);
    if(v===undefined){v=P.length/3;seen.set(k,v);P.push(p[i],p[i+1],p[i+2]);N.push(n[i],n[i+1],n[i+2])}
    I.push(v);
  }
  const J=[];for(let i=0;i<I.length;i+=3)if(I[i]!==I[i+1]&&I[i+1]!==I[i+2]&&I[i]!==I[i+2])J.push(I[i],I[i+1],I[i+2]);
  return{P:new Float32Array(P),N:new Float32Array(N),I:new Uint32Array(J)};
}
function pack(key,g,err){
  const{P,N,I}=weld(g),[J,e]=S.simplifyWithAttributes(I,P,3,N,3,[.35,.35,.35],null,3000,err,['ErrorAbsolute']);
  const[map,nv]=E.reorderMesh(J,true,true),p=new Array(nv),D=[];
  for(let v=0;v<map.length;v++)if(map[v]!==0xffffffff)p[map[v]]=v;
  const X=[],Y=[],Z=[],A=[],B=[],q=[0,0,0];
  for(const v of p){
    [X,Y,Z].forEach((o,k)=>{const w=Math.round(P[v*3+k]*2e4);o.push(w-q[k]);q[k]=w});
    let[a,b,c]=N.slice(v*3,v*3+3);const l=Math.abs(a)+Math.abs(b)+Math.abs(c);a/=l;b/=l;c/=l;
    if(c<0)[a,b]=[(1-Math.abs(b))*(a<0?-1:1),(1-Math.abs(a))*(b<0?-1:1)];
    A.push(Math.round(a*2047)*16);B.push(Math.round(b*2047)*16);
  }
  let last=0;for(const i of J){D.push(i-last);last=i}
  const all=[...X,...Y,...Z,...A,...B,...D];if(all.some(v=>v<-32768||v>32767))throw Error(key+' range');
  console.log(key.padEnd(14),I.length/3,'->',J.length/3,'triangles',nv,'vertices, error',e.toFixed(5));
  return[nv,J.length,Buffer.from(new Int16Array(all).buffer).toString('base64')];
}
const meshes={body:pack('body',M.sdfGeometry(M.bodySDF,0,.66,0,.76,150),.0012)};
for(const[k,sp]of Object.entries(M.GARMENTS))meshes[k]=pack(k,M.sdfGeometry(M.garmentField(sp),0,.3,0,.58,140),.0012);
fs.writeFileSync(new URL('../src/meshes.json',import.meta.url),JSON.stringify({neck:+M.NECK_Y.toFixed(4),profile:M.PLAIN_PROFILE.map(a=>a.map(v=>+v.toFixed(5))),meshes})+'\n');
