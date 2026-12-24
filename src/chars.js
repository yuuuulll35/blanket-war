const ANIMALS=[['cat','고양이'],['rabbit','토끼'],['bear','곰'],['dog','강아지'],['fox','여우'],['wolf','늑대'],['lion','사자'],['mouse','쥐'],['hamster','햄스터']];
const EYES=[['button','단추눈'],['flat','ㅍㅍ눈']];
const soft=c=>new THREE.MeshStandardMaterial({color:c,roughness:.92,metalness:0});
const lathe=(pts,seg=64)=>new THREE.LatheGeometry(pts.map(([x,y])=>new THREE.Vector2(x,y)),seg);
const smooth=(pts,n=8)=>new THREE.SplineCurve(pts.map(([x,y])=>new THREE.Vector2(x,y))).getPoints(pts.length*n).map(p=>[Math.max(0,p.x),p.y]);

const HW=1.146,HH=.86,HZ=.91;
const HEAD_PROFILE=[[0.0,-0.4567],[0.0142,-0.4565],[0.0356,-0.4562],[0.057,-0.4557],[0.0783,-0.455],[0.0997,-0.454],[0.121,-0.4528],[0.1423,-0.4513],[0.1636,-0.4495],[0.1848,-0.4473],[0.206,-0.4446],[0.227,-0.4411],[0.2473,-0.4365],[0.2656,-0.4301],[0.2806,-0.4221],[0.2936,-0.4134],[0.3079,-0.4052],[0.3251,-0.3978],[0.3443,-0.3901],[0.3637,-0.3818],[0.3829,-0.3726],[0.4014,-0.3623],[0.4192,-0.351],[0.4363,-0.3386],[0.4526,-0.3252],[0.4681,-0.3109],[0.4827,-0.2958],[0.4962,-0.28],[0.5085,-0.2637],[0.5195,-0.2469],[0.5295,-0.2297],[0.5384,-0.212],[0.5462,-0.1939],[0.5529,-0.1753],[0.5585,-0.1563],[0.5632,-0.1368],[0.5667,-0.1169],[0.5693,-0.0967],[0.5709,-0.0762],[0.5714,-0.0556],[0.5708,-0.035],[0.5692,-0.0145],[0.5668,0.0059],[0.5635,0.0258],[0.5593,0.0455],[0.5545,0.0648],[0.5491,0.084],[0.5429,0.1028],[0.5361,0.1213],[0.5283,0.1395],[0.5198,0.1573],[0.511,0.1751],[0.5028,0.1934],[0.4956,0.2124],[0.4885,0.2319],[0.48,0.251],[0.4692,0.2691],[0.4563,0.2858],[0.4417,0.3011],[0.4257,0.315],[0.4087,0.3278],[0.3908,0.3394],[0.3723,0.35],[0.3533,0.3597],[0.3339,0.3686],[0.3142,0.3766],[0.2941,0.384],[0.2739,0.3907],[0.2534,0.3968],[0.2328,0.4022],[0.212,0.4072],[0.1911,0.4115],[0.1701,0.4154],[0.149,0.4188],[0.1278,0.4217],[0.1066,0.4241],[0.0853,0.4261],[0.064,0.4276],[0.0427,0.4287],[0.0214,0.4295],[0.0,0.43]];
const HP2=(()=>{
  const low=HEAD_PROFILE.filter(p=>p[1]<-.05);
  const a=Math.max(...HEAD_PROFILE.filter(p=>p[1]<0&&p[1]>-.12).map(p=>p[0])),y0=-.05,b=.43-y0,up=[];
  for(let i=1;i<=48;i++){const t=i/48*PI/2;up.push([a*Math.cos(t),y0+b*Math.sin(t)])}
  up[up.length-1][0]=0;return low.concat(up);
})();
const headGeo=lathe(HP2,96);
headGeo.scale(1,1,HZ);headGeo.computeVertexNormals();
const HEAD_Y=.92;
const ARM={px:.235,py:.47,rot:.55,off:.14,r:[.1,.15,.1]};
const BAKED=/*MESHES*/;
const NECK_Y=BAKED.neck,PLAIN_PROFILE=BAKED.profile,MESH_CACHE={};
function meshOf(key){
  if(MESH_CACHE[key])return MESH_CACHE[key];
  const[nv,ni,b64]=BAKED.meshes[key],raw=atob(b64),u8=new Uint8Array(raw.length);for(let i=0;i<raw.length;i++)u8[i]=raw.charCodeAt(i);
  const at=(o,n)=>new Int16Array(u8.buffer,o*2,n),[X,Y,Z,A,B]=[0,1,2,3,4].map(k=>at(k*nv,nv)),D=at(5*nv,ni);
  const P=[],N=[],U=[],I=new Array(ni),RU=6;let x=0,y=0,z=0,p=0;
  for(let i=0;i<nv;i++){
    x+=X[i];y+=Y[i];z+=Z[i];P.push(x/2e4,y/2e4,z/2e4);
    let a=A[i]/32767,b=B[i]/32767;const c=1-Math.abs(a)-Math.abs(b);if(c<0)[a,b]=[(1-Math.abs(b))*(a<0?-1:1),(1-Math.abs(a))*(b<0?-1:1)];
    const l=Math.hypot(a,b,c);N.push(a/l,b/l,c/l);U.push((Math.atan2(x,z)/(2*PI)+.5)*RU,y/2e4/.2);
  }
  for(let i=0;i<ni;i++)I[i]=p+=D[i];
  const twin=new Map();
  for(let i=0;i<ni;i+=3){
    const mx=Math.max(U[I[i]*2],U[I[i+1]*2],U[I[i+2]*2]);
    for(let k=i;k<i+3;k++){const v=I[k];if(mx-U[v*2]<=RU/2)continue;
      if(!twin.has(v)){twin.set(v,P.length/3);P.push(P[v*3],P[v*3+1],P[v*3+2]);N.push(N[v*3],N[v*3+1],N[v*3+2]);U.push(U[v*2]+RU,U[v*2+1])}
      I[k]=twin.get(v)}
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);
  return MESH_CACHE[key]=g;
}
const plainGeo=meshOf('body');

function decalOf(geo){
  const g=geo.index?geo.toNonIndexed():geo.clone(),p=g.attributes.position.array,out=[],uv=[];
  const a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3(),n=new THREE.Vector3();
  for(let i=0;i<p.length;i+=9){
    a.fromArray(p,i);b.fromArray(p,i+3);c.fromArray(p,i+6);
    n.subVectors(b,a).cross(c.clone().sub(a)).normalize();
    if(n.z>.12)for(const v of[a,b,c]){out.push(v.x*1.003,v.y*1.003,v.z*1.003);uv.push(v.x/HW+.5,v.y/HH+.5)}
  }
  const d=new THREE.BufferGeometry();
  d.setAttribute('position',new THREE.Float32BufferAttribute(out,3));
  d.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  d.computeVertexNormals();return d;
}
const decalGeo=decalOf(headGeo);

function faceTex(cfg,state){
  const S=1024,cv=document.createElement('canvas');cv.width=cv.height=S;
  const g=cv.getContext('2d'),kx=S/HW,ky=S/HH,X=x=>S/2+x*kx,Y=y=>S/2-y*ky,ink='#4b3933';
  const ell=(x,y,rx,ry)=>{g.beginPath();g.ellipse(X(x),Y(y),rx*kx,ry*ky,0,0,7);g.fill()};
  const arc=(x,y,r,a0,a1,w)=>{g.lineWidth=w*kx;g.beginPath();g.ellipse(X(x),Y(y),r*kx,r*ky,0,a0,a1);g.stroke()};
  const a=cfg.animal,bear=a==='bear'||a==='wolf'||a==='lion',ham=a==='hamster',ex=.247;
  if(bear){g.fillStyle=new THREE.Color(cfg.fur).lerp(new THREE.Color('#fff'),.72).getStyle();ell(0,-.195,.155,.105)}
  if(ham)for(const s of[-1,1]){g.save();g.translate(X(s*.36),Y(-.235));g.scale(.085*kx,.064*ky);const q=g.createRadialGradient(0,0,0,0,0,1);q.addColorStop(0,'rgba(248,150,156,.5)');q.addColorStop(.7,'rgba(248,150,156,.42)');q.addColorStop(1,'rgba(248,150,156,0)');g.fillStyle=q;g.beginPath();g.arc(0,0,1,0,7);g.fill();g.restore()}
  const fc=ham?hamTones(cfg.fur).cream:new THREE.Color(cfg.fur),lum=fc.r*.2126+fc.g*.7152+fc.b*.0722,inkE=lum<.17?fc.clone().lerp(new THREE.Color('#fff4e6'),.88).getStyle():lum<.4?'#2a1c18':ink,inkM=bear?ink:inkE;
  g.fillStyle=inkE;g.strokeStyle=inkE;g.lineCap='round';
  for(const s of[-1,1]){
    const x=s*ex,ic=state===1||state===2?(s<0?cfg.iris:cfg.irisR)||inkE:inkE;g.fillStyle=g.strokeStyle=ic;
    if(state===0){arc(x,-.045,.072,.15*PI,.85*PI,.026);continue}
    if(state===2){ell(x,-.085,.082,.088);continue}
    if(state===3){g.lineJoin='round';g.lineWidth=.028*kx;g.beginPath();g.moveTo(X(x+s*.06),Y(-.035));g.lineTo(X(x-s*.055),Y(-.085));g.lineTo(X(x+s*.06),Y(-.135));g.stroke();continue}
    if(state===4){arc(x,-.12,.07,1.12*PI,1.88*PI,.028);continue}
    if(cfg.eye==='flat'){
      g.beginPath();g.ellipse(X(x),Y(-.035),.074*kx,.074*ky,0,0,PI);g.fill();
      g.lineWidth=.03*kx;g.beginPath();g.moveTo(X(x-.12),Y(-.035));g.lineTo(X(x+.12),Y(-.035));g.stroke();
    }else ell(x,-.09,.068,.068);
  }
  g.fillStyle=inkM;g.strokeStyle=inkM;
  if(a==='mouse'){
    g.fillStyle='#e98a9b';ell(0,-.15,.036,.026);g.fillStyle=inkM;
    for(const s of[-1,1])for(const k of[-1,1]){g.lineWidth=.011*kx;g.beginPath();g.moveTo(X(s*.33),Y(-.165-k*.018));g.lineTo(X(s*.45),Y(-.16-k*.045));g.stroke()}
  }else if(bear||a==='dog')ell(0,bear?-.158:-.155,.034,.022);
  if(state===2)ell(0,bear?-.215:-.2,.024,.03);
  else if(state===3){for(const s of[-1,1])arc(s*.04,bear?-.222:-.2,.04,1.12*PI,1.88*PI,.021)}
  else for(const s of[-1,1])arc(s*.04,bear?-.2:ham?-.158:-.178,.04,(ham&&s<0?0:.12)*PI,(ham&&s>0?1:.88)*PI,ham?.026:.021);
  const t=new THREE.CanvasTexture(cv);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t;
}

const CHAR_GLOW={value:new THREE.Color(0,0,0)};
function glowMat(m){
  if(m.userData.glow)return;m.userData.glow=true;
  const prev=m.onBeforeCompile,key=m.customProgramCacheKey();
  m.onBeforeCompile=(sh,r)=>{prev.call(m,sh,r);sh.uniforms.uGlow=CHAR_GLOW;
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform vec3 uGlow;')
      .replace('#include <lights_fragment_end>','#include <lights_fragment_end>\n reflectedLight.indirectDiffuse+=diffuseColor.rgb*uGlow*(.45+.55*max(dot(normal,normalize(vViewPosition)),0.));')};
  m.customProgramCacheKey=()=>'glow|'+key;
}
const glowAll=o=>o.traverse(x=>{if(x.material)glowMat(x.material)});

function earShape(tri,rad,grow){
  const c=[0,1].map(k=>(tri[0][k]+tri[1][k]+tri[2][k])/3),P=tri.map(p=>new THREE.Vector2(...p)),out=[];
  for(let i=0;i<3;i++){
    const p=P[i],prev=P[(i+2)%3],next=P[(i+1)%3],s=p.clone().lerp(prev,rad/p.distanceTo(prev)),e=p.clone().lerp(next,rad/p.distanceTo(next));
    for(let k=0;k<=14;k++){const t=k/14,u=1-t;out.push([u*u*s.x+2*u*t*p.x+t*t*e.x,u*u*s.y+2*u*t*p.y+t*t*e.y])}
    for(let k=1;k<12;k++){const n=P[(i+1)%3],s2=n.clone().lerp(p,rad/n.distanceTo(p)),q=e.clone().lerp(s2,k/12);out.push([q.x,q.y])}
  }
  const area=out.reduce((a,p,i)=>{const q=out[(i+1)%out.length];return a+p[0]*q[1]-q[0]*p[1]},0),n=out.length;
  if(area<0)out.reverse();
  const rim=out.map((p,i)=>{const a=out[(i+n-1)%n],b=out[(i+1)%n],dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1;return[p[0]+dy/l*grow,p[1]-dx/l*grow]});
  return{c,rim};
}
const EAR_D=.12;
function earGeo(tri,rad){
  const{c,rim}=earShape(tri,rad,.04),y0=Math.min(...rim.map(p=>p[1])),y1=Math.max(...rim.map(p=>p[1]));
  const zOf=(k,y)=>EAR_D*(1-.5*(y-y0)/(y1-y0))*Math.pow(Math.max(0,1-Math.pow(k,2.6)),1/2.2);
  const front=(x,y)=>{const dx=x-c[0],dy=y-c[1];let m=1e9;
    for(let i=0;i<rim.length;i++){const a=rim[i],b=rim[(i+1)%rim.length],ex=b[0]-a[0],ey=b[1]-a[1],D=dx*ey-dy*ex;if(Math.abs(D)<1e-9)continue;
      const ax=a[0]-c[0],ay=a[1]-c[1],t=(ax*ey-ay*ex)/D,u=(ax*dy-ay*dx)/D;if(t>0&&u>=0&&u<=1)m=Math.min(m,t)}
    return zOf(Math.min(1,1/m),y)};
  return{geo:puff(c,rim,(k,x,y)=>zOf(k,y),true),front};
}
function puff(c,rim,z,back){
  const R=18,S=rim.length,P=[],idx=[];
  const side=sg=>{const o=P.length/3;P.push(c[0],c[1],sg*z(0,c[0],c[1]));
    for(let r=1;r<=R;r++){const k=Math.sin(r/R*PI/2);for(let s=0;s<S;s++){const x=c[0]+(rim[s][0]-c[0])*k,y=c[1]+(rim[s][1]-c[1])*k;P.push(x,y,sg*z(r===R?1:k,x,y))}}
    const v=(r,s)=>o+(r?1+(r-1)*S+s%S:0),tr=(a,b,d)=>sg>0?idx.push(a,b,d):idx.push(a,d,b);
    for(let s=0;s<S;s++)tr(v(0,0),v(1,s),v(1,s+1));
    for(let r=1;r<R;r++)for(let s=0;s<S;s++){tr(v(r,s),v(r+1,s),v(r+1,s+1));tr(v(r,s),v(r+1,s+1),v(r,s+1))}};
  side(1);if(back)side(-1);
  let g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(idx);
  if(back)g=mergeVertices(g,1e-5);g.computeVertexNormals();return g;
}
function triEar(G,tri,inTri,fur,inner){
  const{geo,front}=earGeo(tri,.07),e=new THREE.Mesh(geo,fur);e.position.z=-.03;e.castShadow=true;e.receiveShadow=true;G.add(e);
  const s=earShape(inTri,.05,.03),i=new THREE.Mesh(puff(s.c,s.rim,(k,x,y)=>front(x,y)+.012*Math.sqrt(Math.max(0,1-k**4))-.002,false),inner);i.position.z=-.03;i.receiveShadow=true;G.add(i);
}

const hamTones=fur=>{const f=new THREE.Color(fur),l=f.r*.2126+f.g*.7152+f.b*.0722;return{cream:f.clone().lerp(new THREE.Color('#fffaf5'),.86),stripe:l<.1?f.clone().lerp(new THREE.Color('#c99470'),.3):f.clone().multiply(new THREE.Color(.72,.6,.54))}};
const PUFF_FN=`uniform float uPuff;
float puffA(float y){float a=(y+.15)/.17,b=(y+.325)/.125;return(.022*exp(-a*a)+.066*exp(-b*b))*smoothstep(-.47,-.375,y);}
vec3 puffDir(vec3 q){float l=max(length(q.xz),1e-4),w=smoothstep(.25,.95,abs(q.x)/l);return vec3(q.x/l,0.,q.z/l)*mix(.3,1.,w)*uPuff*smoothstep(.02,.2,l);}`;
function puffy(m,u,y){
  const prev=m.onBeforeCompile;
  m.onBeforeCompile=(sh,k)=>{prev.call(m,sh,k);sh.uniforms.uPuff=u;const q=`vec3(position.x,position.y-${y.toFixed(3)},position.z)`;
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\n'+PUFF_FN)
      .replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>\n{vec3 pq=${q};objectNormal=normalize(objectNormal-vec3(0.,(puffA(pq.y+.01)-puffA(pq.y-.01))/.02*dot(puffDir(pq),objectNormal),0.));}`)
      .replace('#include <begin_vertex>',`#include <begin_vertex>\ntransformed+=puffDir(${q})*puffA(${q}.y);`)};
  const key=m.customProgramCacheKey();m.customProgramCacheKey=()=>'puff'+y+'|'+key;
}
function hamMat(){
  const m=soft('#fff'),u=m.userData.u={uTan:{value:new THREE.Color()},uStripe:{value:new THREE.Color()}};
  m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,u);
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vHam;').replace('#include <begin_vertex>','#include <begin_vertex>\nvHam=position;');
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vHam;uniform vec3 uTan,uStripe;')
      .replace('#include <color_fragment>',`#include <color_fragment>
{vec3 q=vHam-vec3(0.,${HEAD_Y},0.);float x=abs(q.x);
float yb=.005+.125*step(0.,q.z)*pow(max(0.,1.-x/.25),1.7)-.03*smoothstep(.36,.57,x)-.3*smoothstep(.05,-.32,q.z);
float d=q.y-yb,t=smoothstep(-fwidth(d),fwidth(d),d);
float w=.112*sqrt(clamp((q.y-(q.z>0.?.122:-.14))/.27,0.,1.)),e=w-x,k=smoothstep(-fwidth(e),fwidth(e),e)*step(.0001,w);
diffuseColor.rgb=mix(diffuseColor.rgb,mix(uTan,uStripe,k),t);}`)};
  m.customProgramCacheKey=()=>'ham';return m;
}
function makeChar(cfg,s){
  const c={cfg,s,pose:'back'};
  c.m={fur:soft(cfg.fur),pj:soft(cfg.pj),pt:soft(cfg.pt),light:soft('#fff'),mane:soft('#a5673f'),ham:hamMat(),white:soft('#fffaf4'),
    face:new THREE.MeshStandardMaterial({transparent:true,roughness:.92,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2})};
  const root=c.root=new THREE.Group(),tilt=c.tilt=new THREE.Group(),rig=c.rig=new THREE.Group();
  root.add(tilt);tilt.add(rig);scene.add(root);
  c.body=part(plainGeo,c.m.fur,rig,[0,0,0]);c.body.receiveShadow=true;
  const hp=c.hp=new THREE.Group();hp.position.set(0,.46,0);rig.add(hp);
  const head=c.head=new THREE.Group();head.position.set(0,HEAD_Y-.46,0);hp.add(head);
  c.faceM=new THREE.Mesh(decalGeo,c.m.face);head.add(c.faceM);
  c.ears=new THREE.Group();head.add(c.ears);
  c.tail=new THREE.Group();c.tail.position.set(0,.2,-.22);rig.add(c.tail);
  const arm=sx=>{const p=new THREE.Group();p.position.set(sx*ARM.px,ARM.py,0);rig.add(p);
    const q=new THREE.Group();q.rotation.z=sx*ARM.rot;p.add(q);
    const a=new THREE.Object3D();a.position.set(0,-ARM.off,0);q.add(a);p.userData.q=q;return[p,a]};
  const leg=sx=>{const p=new THREE.Group();p.position.set(sx*.12,.06,0);rig.add(p);const a=new THREE.Object3D();p.add(a);return[p,a]};
  let a1,a2,a3,a4;
  [c.ap,a1]=arm(1);[c.an,a2]=arm(-1);[c.lp,a3]=leg(1);[c.ln,a4]=leg(-1);
  const ab=new THREE.Object3D();ab.position.set(0,.3,0);rig.add(ab);
  c.anchors=[[ab,.28],[a1,.1],[a2,.1],[a3,.12],[a4,.12]];
  c.bolster=part(new THREE.CapsuleGeometry(.12,.34,8,16),soft('#fff1d2'),rig,[0,.2,.32]);c.bolster.visible=false;
  c.cloth=new THREE.Group();rig.add(c.cloth);
  c.burrito=part(new THREE.CapsuleGeometry(.34,.3,8,24),blMat,rig,[0,.27,0]);c.burrito.visible=false;
  c.puff={value:0};puffy(c.m.ham,c.puff,HEAD_Y);puffy(c.m.face,c.puff,0);
  glowMat(c.m.fur);glowMat(c.m.face);glowMat(c.m.mane);glowMat(c.m.ham);
  build(c);paint(c);if(cfg.wear)dress(c,cfg.wear);return c;
}

const maneGeo=(()=>{
  const N=14,A=N*14,B=20,P=[],idx=[];
  for(let i=0;i<=A;i++){const a=i/A*2*PI,ca=Math.cos(a),sa=Math.sin(a),k=Math.pow(Math.abs(Math.sin(a*N/2)),.75),r=.115+.075*k,z=.13+.05*k;
    for(let j=0;j<=B;j++){const b=j/B*2*PI,q=Math.cos(b)*r;P.push(ca*(.5+q),sa*(.36+q)+.01,Math.sin(b)*z-.06)}}
  for(let i=0;i<A;i++)for(let j=0;j<B;j++){const u=i*(B+1)+j,v=u+B+1;idx.push(u,v,u+1,v,v+1,u+1)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(idx);
  const m=mergeVertices(g,1e-5);m.computeVertexNormals();return m;
})();
const lightOf=fur=>new THREE.Color(fur).lerp(new THREE.Color('#ffffff'),.55);
const earTone=cfg=>({fox:'#fffaf4',mouse:'#f4a9b6',wolf:0,lion:0}[cfg.animal]??cfg.pt)||'#'+lightOf(cfg.fur).getHexString();
function earsInto(G,a,fur,inn0,mane){
  if(a==='lion'){
    part(maneGeo,mane,G,[0,0,0]);
    for(const sx of[-1,1]){const e=part(new THREE.SphereGeometry(.135,28,20),fur,G,[sx*.36,.42,.06],{scale:[1,1,.55]});part(new THREE.SphereGeometry(.08,20,14),inn0,e,[0,-.01,.1],{scale:[1,1,.55]})}
    return;
  }
  if(a==='mouse'){
    for(const sx of[-1,1]){const e=part(new THREE.SphereGeometry(.25,32,24),fur,G,[sx*.42,.4,-.02],{rot:[0,sx*-.12,sx*-.25],scale:[1,1,.38]});part(new THREE.SphereGeometry(.185,28,20),inn0,e,[0,-.01,.155],{scale:[1,1,.52]})}
    return;
  }
  for(const sx of[-1,1]){
    if(a==='wolf')triEar(G,[[sx*.4,.69],[sx*.47,.22],[sx*.14,.38]],[[sx*.39,.59],[sx*.43,.31],[sx*.22,.39]],fur,inn0);
    else if(a==='cat')triEar(G,[[sx*.405,.61],[sx*.43,.22],[sx*.11,.38]],[[sx*.4,.53],[sx*.41,.32],[sx*.19,.39]],fur,inn0);
    else if(a==='fox')triEar(G,[[sx*.37,.7],[sx*.43,.22],[sx*.13,.38]],[[sx*.37,.6],[sx*.41,.32],[sx*.2,.39]],fur,inn0);
    else if(a==='rabbit'){
      const f=new THREE.Group(),rz=-sx*.2,q=new THREE.Euler(-.05,0,rz),d=V(0,1,0).applyEuler(q);f.position.set(sx*.235,.66,-.03).addScaledVector(d,-.26);G.add(f);
      f.userData={dir:d,len:.61};(G.userData.folds??=[]).push(f);
      const o=part(new THREE.CapsuleGeometry(.112,.47,10,24),fur,f,d.clone().multiplyScalar(.26).toArray(),{rot:[-.05,0,rz],scale:[1,1,.56]});
      part(new THREE.CapsuleGeometry(.05,.3,6,16),inn0,o,[0,0,.1],{scale:[1,1,.5]});
    }else if(a==='hamster'){
      part(new THREE.SphereGeometry(.145,28,20),fur,G,[sx*.345,.365,-.02],{scale:[1,1,.55]});
    }else if(a==='bear'){
      part(new THREE.SphereGeometry(.19,28,20),fur,G,[sx*.36,.37,-.04],{scale:[1,1,.55]});
    }else{
      part(new THREE.SphereGeometry(.35,32,24),fur,G,[sx*.47,.08,.04],{rot:[0,0,sx*.5],scale:[.5,1,.45]});
    }
  }
}
function build(c){
  for(const g of[c.ears,c.tail])g.clear();c.ears.userData={};
  const{m}=c,a=c.cfg.animal;
  c.body.material=a==='hamster'?m.ham:m.fur;c.puff.value=a==='hamster'&&c.ears.visible?1:0;
  earsInto(c.ears,a,m.fur,m.pt,m.mane);c.folds=c.ears.userData.folds||[];
  const tube=(pts,r,mat)=>{const cv=new THREE.CatmullRomCurve3(pts.map(p=>V(...p)));part(new THREE.TubeGeometry(cv,30,r,16),mat,c.tail,null);part(new THREE.SphereGeometry(r,16,12),mat,c.tail,pts.at(-1))};
  if(a==='cat')tube([[0,0,0],[-.05,-.04,-.12],[-.2,-.02,-.2],[-.33,.06,-.16],[-.38,.17,-.08]],.055,m.fur);
  else if(a==='dog')tube([[0,0,0],[0,.05,-.12],[0,.17,-.18],[0,.25,-.13]],.06,m.fur);
  else if(a==='mouse')tube([[0,0,0],[-.06,-.07,-.1],[-.2,-.11,-.17],[-.36,-.06,-.16],[-.46,.05,-.12],[-.5,.17,-.1]],.026,m.pt);
  else if(a==='lion'){tube([[0,0,0],[.06,-.05,-.1],[.18,-.08,-.17],[.31,-.06,-.17],[.42,.0,-.12]],.042,m.fur);part(new THREE.SphereGeometry(.09,22,16),m.mane,c.tail,[.47,.05,-.09],{rot:[0,0,-.75],scale:[.95,1.3,.95]})}
  else if(a==='wolf'){const f=part(new THREE.SphereGeometry(.2,28,20),m.fur,c.tail,[0,.04,-.22],{rot:[1.05,0,0],scale:[.78,.78,1.5]});part(new THREE.SphereGeometry(.11,20,14),m.light,f,[0,0,-.16])}
  else if(a==='fox'){const f=part(new THREE.SphereGeometry(.18,28,20),m.fur,c.tail,[-.1,.1,-.2],{rot:[.6,-.5,0],scale:[.75,.75,1.4]});part(new THREE.SphereGeometry(.1,20,14),m.white,f,[0,0,-.17])}
  else part(new THREE.SphereGeometry(a==='rabbit'?.1:.08,20,14),a==='rabbit'?m.white:a==='hamster'?m.ham:m.fur,c.tail,[0,0,-.03]);
  glowAll(c.ears);glowAll(c.tail);
}
function paint(c){
  const{m,cfg}=c;
  m.fur.color.set(cfg.fur);m.pj.color.set(cfg.pj);m.pt.color.set(cfg.ear||earTone(cfg));
  {m.light.color.copy(lightOf(cfg.fur));{const t=hamTones(cfg.fur),u=m.ham.userData.u;m.ham.color.copy(t.cream);u.uTan.value.set(cfg.fur);u.uStripe.value.copy(t.stripe)}const f=new THREE.Color(cfg.fur),dark=f.r*.2126+f.g*.7152+f.b*.0722<.1;m.mane.color.set(cfg.fur).lerp(new THREE.Color(dark?'#c99470':'#7a3f22'),dark?.4:.55)}
  c.tx?.forEach(t=>t.dispose());c.tx=[faceTex(cfg,0),faceTex(cfg,1)];c.awake=-1;
}

const PJ_TYPES=[['none','없음'],['shirt','셔츠형'],['tee','티+반바지'],['hood','후드'],['gown','원피스'],['onesie','인형옷']];
const PJ_PATTERNS=[['plain','민무늬'],['stripe','줄무늬'],['check','체크'],['dot','땡땡이'],['star','별']];
function rAt(y){
  const P=PLAIN_PROFILE;let lo=0;for(let i=1;i<P.length;i++)if(P[i][1]<P[lo][1])lo=i;
  for(let i=lo+1;i<P.length;i++)if(P[i][1]>=y){const[a,b]=[P[i-1],P[i]],t=(y-a[1])/((b[1]-a[1])||1);return a[0]+(b[0]-a[0])*t}
  return P.at(-1)[0];
}
function patternTex(base,kind,ru,rv){
  const cv=document.createElement('canvas');cv.width=cv.height=128;const g=cv.getContext('2d');
  const b=new THREE.Color(base),l=b.getHSL({}).l,ink=b.clone().lerp(new THREE.Color(l>.55?'#4f4352':'#ffffff'),l>.55?.3:.6).getStyle();
  g.fillStyle=b.getStyle();g.fillRect(0,0,128,128);g.fillStyle=ink;
  if(kind==='stripe')for(let y=0;y<128;y+=32)g.fillRect(0,y+10,128,12);
  else if(kind==='check'){g.globalAlpha=.5;g.fillRect(0,0,64,128);g.fillRect(0,0,128,64);g.globalAlpha=1}
  else if(kind==='dot')for(const[x,y]of[[32,32],[96,96]]){g.beginPath();g.arc(x,y,12,0,7);g.fill()}
  else if(kind==='star')for(const[x,y]of[[32,34],[96,98]]){g.beginPath();for(let i=0;i<10;i++){const a=i*PI/5-PI/2,r=i%2?6.5:15;g.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r)}g.fill()}
  const t=new THREE.CanvasTexture(cv);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(ru,rv);t.anisotropy=4;return t;
}
function clothMat(w,ru,rv){
  return w.pattern==='plain'?new THREE.MeshStandardMaterial({color:w.color,roughness:.95,side:THREE.DoubleSide})
    :new THREE.MeshStandardMaterial({color:'#ffffff',map:patternTex(w.color,w.pattern,ru,rv),roughness:.95,side:THREE.DoubleSide});
}
function hoodGeo(){
  const pts=HP2.filter(p=>p[1]>-.45).map(([r,y])=>new THREE.Vector2(r*1.05+.02,y*1.04+.012));
  const g=new THREE.LatheGeometry(pts,96,PI,2*PI);g.scale(1,1,HZ);g.computeVertexNormals();return g;
}
function hoodMat(mat){
  mat.onBeforeCompile=sh=>{
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vOP;').replace('#include <begin_vertex>','#include <begin_vertex>\nvOP=position;');
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vOP;').replace('void main() {','void main() {\n if(vOP.z>0.0 && pow(vOP.x/.46,2.0)+pow((vOP.y+.1)/.3,2.0)<1.0) discard;');
  };
  return mat;
}
const HOOD_GEO=hoodGeo();
function triFlap(A,B,C,off){
  const n=16,P=[],idx=[],id={};
  const pt=(a,b)=>{const x=A[0]+a*(B[0]-A[0])+b*(C[0]-A[0]),y=A[1]+a*(B[1]-A[1])+b*(C[1]-A[1]);
    const r=rAt(Math.min(y,NECK_Y))+off,z=Math.sqrt(Math.max(1e-4,r*r-x*x))*HZ;return[x,y,z]};
  for(let i=0;i<=n;i++)for(let j=0;j<=n-i;j++){id[i+','+j]=P.length/3;P.push(...pt(i/n,j/n))}
  for(let i=0;i<n;i++)for(let j=0;j<n-i;j++){const a=id[i+','+j],b=id[(i+1)+','+j],d=id[i+','+(j+1)];idx.push(a,b,d);if(j<n-i-1)idx.push(b,id[(i+1)+','+(j+1)],d)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(idx);g.computeVertexNormals();
  if(g.attributes.normal.getZ(0)<0){const a=g.index.array;for(let i=0;i<a.length;i+=3){const t=a[i+1];a[i+1]=a[i+2];a[i+2]=t}g.computeVertexNormals()}
  return g;
}
function dress(c,w){
  c.cloth.clear();c.ears.visible=true;c.puff.value=c.ears.visible&&c.cfg.animal==='hamster'?1:0;c.hoodFolds=null;
  if(!w||w.type==='none')return;
  const t=w.type,M=()=>clothMat(w,1,1);
  const solid=new THREE.MeshStandardMaterial({color:w.color,roughness:.95});
  const trim=new THREE.MeshStandardMaterial({color:new THREE.Color(w.color).lerp(new THREE.Color('#ffffff'),.55),roughness:.9});
  const add=(geo,mat,pos=[0,0,0],o={})=>{const m=new THREE.Mesh(geo,mat);m.position.set(...pos);if(o.rot)m.rotation.set(...o.rot);if(o.scale)m.scale.set(...o.scale);m.castShadow=true;m.receiveShadow=true;c.cloth.add(m);return m};
  const G=(key,mat)=>add(meshOf(key),mat||M());
  const bottomColor=w.bottom||'#'+new THREE.Color(w.color).lerp(new THREE.Color('#3d4766'),.55).getHexString();
  const bottomMat=new THREE.MeshStandardMaterial({color:bottomColor,roughness:.95});
  const front=(y,off)=>(rAt(y)+off)*HZ;
  const TOP=NECK_Y;
  if(t==='shirt'){
    G('shirt-top');
    G('long-pants');
    const colM=new THREE.MeshStandardMaterial({color:'#ffffff',roughness:.88,side:THREE.DoubleSide});
    for(const sx of[-1,1]){const f=add(triFlap([0,TOP-.012],[sx*.17,TOP-.012],[sx*.085,TOP-.1],.034),colM);f.receiveShadow=false}
    for(const y of[.19,.25,.31])add(new THREE.SphereGeometry(.016,14,10),trim,[0,y,front(y,.03)],{scale:[1,1,.6]});
  }else if(t==='tee'){
    G('tee-top');
    G('shorts',bottomMat);
  }else if(t==='hood'){
    G('hood-top');
    G('long-pants-h');
    add(new THREE.SphereGeometry(.24,32,20),solid,[0,.47,-.24],{rot:[-.45,0,0],scale:[1,.5,.55]});
    add(new THREE.SphereGeometry(.16,28,16),solid,[0,.2,front(.2,.035)-.035],{scale:[1.15,.62,.32]});
    for(const sx of[-1,1])add(new THREE.CylinderGeometry(.01,.01,.13,8),trim,[sx*.06,.36,front(.36,.045)]);
  }else if(t==='gown'){
    G('gown');
    const hr=.268+(.42-.035)/.39*.075+.02;const m=add(new THREE.TorusGeometry(hr,.018,10,72),trim,[0,.035,0],{rot:[PI/2,0,0]});m.scale.set(1,HZ,1);
  }else if(t==='onesie'){
    G('onesie');
    const hood=new THREE.Group();hood.position.copy(c.head.position).add(c.hp.position);c.cloth.add(hood);
    const hm=new THREE.Mesh(HOOD_GEO,hoodMat(clothMat(w,1,1)));hood.add(hm);
    const ea=w.ears||(c.cfg.animal==='bear'?'rabbit':'bear'),eg=new THREE.Group();eg.scale.setScalar(1.06);hood.add(eg);
    earsInto(eg,ea,solid,trim,trim,trim);c.hoodFolds=eg.userData.folds;c.ears.visible=false;c.puff.value=c.ears.visible&&c.cfg.animal==='hamster'?1:0;
  }
  glowAll(c.cloth);
}
