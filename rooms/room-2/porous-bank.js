import * as T from "three";
import {bentElevation,elevationRows,wallInset} from "./window-wall.js";

// Stations follow the perimeter from the right window return to the left.
// The low openings, shoulder-height lookouts and high lights form separate bays.
export function porousBank(shell,material,bank,height,frontRows){
  const length=bank.getLength(),half=length/2;
  const openings=[
    [.059,2.38,1.35,1.26],[.114,4.32,.82,.83],[.157,1.07,1.05,.51],
    [.218,2.91,2.01,1.49],[.298,1.45,.81,.72],[.315,4.34,1.24,.92],
    [.382,2.22,1.28,1.07],[.462,4.85,.88,.65],[.509,2.45,2.65,1.60],
    [.606,1.35,1.06,.65],[.620,4.25,1.54,1.02],[.699,2.58,.99,1.04],
    [.766,1.62,1.72,.92],[.792,4.27,.83,.94],[.884,3.06,2.05,1.43],
    [.952,1.15,.66,.54]
  ].map(([t,y,rx,ry])=>[t*length,y,rx,ry]);
  const plan=bank.getSpacedPoints(256);
  const inward=plan.map((_,i)=>{
    const tangent=plan[Math.min(i+1,256)].clone().sub(plan[Math.max(0,i-1)]).normalize();
    return new T.Vector2(-tangent.y,tangent.x);
  });
  const a=new T.Vector2(),n=new T.Vector2();
  function point(s,y,lift=0){
    const t=T.MathUtils.clamp(s/length,0,1)*256,i=Math.min(255,Math.floor(t));
    a.lerpVectors(plan[i],plan[i+1],t-i);
    n.lerpVectors(inward[i],inward[i+1],t-i).normalize();
    const taper=T.MathUtils.smoothstep(s,0,2.1)*T.MathUtils.smoothstep(length-s,0,2.1);
    const mid=Math.sin(Math.PI*y/height),inset=1-wallInset(y,height);
    let wave=.48*Math.sin(.64*s+.83*y)+.24*Math.cos(1.05*s-.74*y);
    for(const [cx,cy,rx,ry] of openings){
      if(Math.abs(cx-s)>rx*1.65)continue;
      const r=Math.hypot((s-cx)/rx,(y-cy)/ry);
      wave+=.36*Math.exp(-((r-1.10)**2)/.085);
    }
    const displacement=lift+wave*taper*mid;
    return new T.Vector3(a.x*inset+n.x*displacement,
      y+.36*taper*mid*Math.sin(.83*s+.55*y),
      a.y*inset+n.y*displacement);
  }
  const holes=openings.map(([s,y,rx,ry])=>[s-half,y,rx,ry]);
  const levels=[...frontRows,...elevationRows(height,holes)].sort((a,b)=>a-b)
    .filter((y,i,all)=>!i || y-all[i-1]>1e-6);
  shell.add(new T.Mesh(bentElevation(half,height,holes,levels,(u,y,d=0)=>point(half+u,y,d),192,.48),material));
  // Plant islands stand beyond the opening, with separate near reeds and
  // distant crowns; the same sectional cut removes foreground islands in orbit.
  const land=new T.SphereGeometry(1,24,12), tree=new T.ConeGeometry(1,1,7);
  function island(geometry,s,y,d,w,h,b){
    const obj=new T.Mesh(geometry,material);
    obj.position.copy(point(s,y,d));obj.scale.set(w,h,b);shell.add(obj);
  }
  openings.forEach(([s,y,rx,ry],i)=>{
    if(y>3.5 || rx<1.2)return;
    island(land,s,.25,-2.8,2.45,.42,1.45);
    for(let j=0;j<5;j++){
      const h=.7+1.04*(.5+.5*Math.sin(i+3.8*j));
      island(tree,s+(j-2)*.63,.37+h*.5,-3.3-.35*Math.cos(j),.25+h*.09,h,.29+h*.09);
    }
    island(land,s-.4,.19,-1.7,1.52,.11,.73);
  });
  // The broad rear aperture frames a shared mountain backdrop beyond the trees.
  const rear=openings[8][0];
  const ridge=[[ -5,.9],[-3.4,2.4],[-2.2,1.7],[-.60,3.8],[.45,2.7],[1.50,3.10],[3.25,1.5],[5,2.4]];
  const verts=[],indices=[];
  ridge.forEach(([ds,h],i)=>{
    const base=point(rear+ds,0,-6.8),peak=base.clone(),foot=base.clone();
    peak.y=h;
    foot.lerp(point(rear+ds,0,-4.7),.8);
    verts.push(...base.toArray(),...peak.toArray(),...foot.toArray());
    if(i){const k=i*3-3;indices.push(k,k+1,k+3,k+3,k+1,k+4,k+1,k+2,k+4,k+2,k+5,k+4);}
  });
  const mountains=new T.BufferGeometry();
  mountains.setAttribute("position",new T.Float32BufferAttribute(verts,3));mountains.setIndex(indices);mountains.computeVertexNormals();
  shell.add(new T.Mesh(mountains,material));
  island(land,rear,.20,-4.2,4.0,.12,2.0);
  return {point,length,openings};
}

