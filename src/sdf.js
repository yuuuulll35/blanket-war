const SDF={
  ell(px,py,pz,rx,ry,rz){const a=px/rx,b=py/ry,c=pz/rz,k0=Math.hypot(a,b,c),k1=Math.hypot(a/rx,b/ry,c/rz);return k1?k0*(k0-1)/k1:-Math.min(rx,ry,rz)},
  rcyl(px,py,pz,ra,rb,h){const dx=Math.hypot(px,pz)-ra+rb,dy=Math.abs(py)-h+rb;return Math.min(Math.max(dx,dy),0)+Math.hypot(Math.max(dx,0),Math.max(dy,0))-rb},
  smin(a,b,k){const h=Math.max(k-Math.abs(a-b),0)/k;return Math.min(a,b)-h*h*k*.25}
};
const TORSO={y:.22,ra:.268,rb:.07,h:.12},CAP={y:.33,r:[.268,.2,.245]},LEG={x:.127,y:.085,r:[.128,.088,.122]};
function armLocal(x,y,z,sx){const c=Math.cos(-sx*ARM.rot),s=Math.sin(-sx*ARM.rot),dx=x-sx*ARM.px,dy=y-ARM.py;return[c*dx-s*dy,s*dx+c*dy+ARM.off,z]}
function torsoLegSDF(x,y,zz){
  let d=SDF.smin(SDF.rcyl(x,y-TORSO.y,zz,TORSO.ra,TORSO.rb,TORSO.h),SDF.ell(x,y-CAP.y,zz,...CAP.r),.05);
  for(const sx of[-1,1])d=SDF.smin(d,SDF.ell(x-sx*LEG.x,y-LEG.y,zz,...LEG.r),.04);
  return d;
}
const HEAD_SDF=(()=>{
  const P=HP2,R0=0,R1=.75,Y0=-.65,Y1=.65,NR=220,NY=220,T=new Float32Array(NR*NY);
  for(let j=0;j<NY;j++)for(let i=0;i<NR;i++){
    const r=R0+(R1-R0)*i/(NR-1),y=Y0+(Y1-Y0)*j/(NY-1);let d=1e9,ins=false;
    for(let k=0;k<P.length-1;k++){const[ax,ay]=P[k],[bx,by]=P[k+1],vx=bx-ax,vy=by-ay,wx=r-ax,wy=y-ay;
      const t=Math.max(0,Math.min(1,(wx*vx+wy*vy)/(vx*vx+vy*vy||1)));d=Math.min(d,Math.hypot(wx-t*vx,wy-t*vy));
      if((ay>y)!==(by>y)&&r<ax+(y-ay)/(by-ay)*(bx-ax))ins=!ins}
    T[i+j*NR]=ins?-d:d}
  return(r,y)=>{const fi=(r-R0)/(R1-R0)*(NR-1),fj=(y-Y0)/(Y1-Y0)*(NY-1);if(fi<0||fj<0||fi>NR-2||fj>NY-2)return .3;
    const i=fi|0,j=fj|0,u=fi-i,v=fj-j,a=T[i+j*NR],b=T[i+1+j*NR],c2=T[i+(j+1)*NR],d2=T[i+1+(j+1)*NR];return a+(b-a)*u+(c2-a)*v+(a-b-c2+d2)*u*v};
})();
const armK=b=>.012+.048*Math.min(1,Math.max(0,(b+.04)/.14));
function bodySDF(x,y,z){
  const zz=z/HZ;
  let d=torsoLegSDF(x,y,zz);
  for(const sx of[-1,1]){const[a,b,cz]=armLocal(x,y,z,sx);d=SDF.smin(d,SDF.ell(a,b,cz-.01,...ARM.r),armK(b))}
  d=SDF.smin(d,HEAD_SDF(Math.hypot(x,zz),y-HEAD_Y),.045);
  return d;
}
function sdfGeometry(fn,cx,cy,cz,half,res){
  const mc=new MarchingCubes(res,new THREE.MeshBasicMaterial(),false,false,900000);mc.isolation=0;
  const f=mc.field,n=res;
  const at=(i,j,k)=>fn(cx+(i-n/2)/(n/2)*half,cy+(j-n/2)/(n/2)*half,cz+(k-n/2)/(n/2)*half);
  const B=5,far=B*2*half/n*2.2;
  for(let K=0;K<n;K+=B)for(let J=0;J<n;J+=B)for(let I=0;I<n;I+=B){
    const m=at(I+B/2,J+B/2,K+B/2),near=Math.abs(m)<far;
    for(let k=K;k<K+B&&k<n;k++)for(let j=J;j<J+B&&j<n;j++)for(let i=I;i<I+B&&i<n;i++)
      f[i+j*n+k*n*n]=(i<1||j<1||k<1||i>n-2||j>n-2||k>n-2)?-1:-(near?at(i,j,k):m);
  }
  mc.update();
  const cnt=mc.count,P=mc.positionArray.slice(0,cnt*3),N=mc.normalArray.slice(0,cnt*3);
  for(let i=0;i<P.length;i+=3){P[i]=P[i]*half+cx;P[i+1]=P[i+1]*half+cy;P[i+2]=P[i+2]*half+cz}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(N,3));
  for(let i=0;i<N.length;i+=3){const l=Math.hypot(N[i],N[i+1],N[i+2])||1;N[i]/=l;N[i+1]/=l;N[i+2]/=l}
  return g;
}
const torsoHeadSDF=(x,y,zz)=>SDF.smin(torsoLegSDF(x,y,zz),HEAD_SDF(Math.abs(x),y-HEAD_Y),.045);
function silR(y,f=torsoHeadSDF){let lo=0,hi=.7;if(f(.0001,y,0)>0&&f(.13,y,0)>0)return .02;
  for(let i=0;i<30;i++){const m=(lo+hi)/2;f(m,y,0)<0?lo=m:hi=m}return lo}
const NECK_Y=(()=>{for(let y=.3;y<.7;y+=.002)if(silR(y)>silR(y,torsoLegSDF)+.03)return y;return .5})();
const PLAIN_PROFILE=[];for(let i=0;i<=70;i++){const y=i/70*NECK_Y;PLAIN_PROFILE.push([Math.max(silR(y),.02),y])}
const SKIRT=(x,y,zz)=>{const r=.268+(.42-y)/.39*.075;return(Math.hypot(x,zz)-r)*.92};
function garmentField(sp){
  return(x,y,z)=>{
    const zz=z/HZ,t=sp.t;let d=torsoLegSDF(x,y,zz)-t;
    if(sp.skirt&&y<.44)d=SDF.smin(d,SKIRT(x,y,zz)-t,.05);
    if(!sp.noArms){
      const sx=x<0?-1:1,[a,b,cz]=armLocal(x,y,z,sx),da=SDF.ell(a,b,cz-.01,...ARM.r);
      d=SDF.smin(d,Math.max(da-t,-b-sp.cut),armK(b));
      const dh=HEAD_SDF(Math.hypot(x,zz),y-HEAD_Y);d=SDF.smin(d,dh-t,.045);
      d=Math.max(d,t+(sp.neck!=null&&y<HEAD_Y-.41?sp.neck:.008)-dh);
    }
    return Math.max(d,sp.y0-y,y-sp.y1);
  };
}
const GARMENTS={
  'shirt-top':{t:.024,y0:.15,y1:1.5,cut:.1},
  'long-pants':{t:.013,y0:.025,y1:.2,noArms:true},
  'tee-top':{t:.022,y0:.17,y1:1.5,cut:-.02},
  'shorts':{t:.013,y0:.075,y1:.2,noArms:true},
  'hood-top':{t:.028,y0:.12,y1:1.5,cut:.1},
  'long-pants-h':{t:.013,y0:.025,y1:.17,noArms:true},
  'gown':{t:.02,y0:.035,y1:1.5,cut:.0,skirt:true},
  'onesie':{t:.016,y0:.025,y1:1.5,cut:.12,neck:-.025},
};
