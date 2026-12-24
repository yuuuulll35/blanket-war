import {M} from './load.mjs';
const p=M.sdfGeometry(M.bodySDF,0,.66,0,.76,150).attributes.position.array;
for(const k of['shirt-top','tee-top','hood-top']){const sp=M.GARMENTS[k],g=M.garmentField(sp);let bad=0,n=0;
  for(let i=0;i<p.length;i+=3){const x=p[i],y=p[i+1],z=p[i+2];if(y<sp.y0+.02)continue;if(M.HEAD_SDF(Math.hypot(x,z/M.HZ),y-M.HEAD_Y)<.03)continue;
    n++;if(g(x,y,z)>-.004)bad++}
  console.log(k,'uncovered body verts (incl. intended paws):',bad,'/',n);}
