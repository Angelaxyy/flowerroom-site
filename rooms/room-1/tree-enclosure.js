import * as T from "three";

// Polar sections are centered on the entry, the long crown limbs and the rear hollow.
const radii = [11.65, 9.25, 10.4, 11.85, 10.6, 8.6, 10.9, 9.8, 10.6, 11.9, 9.9, 8.95];
const heights = [9.5, 10.1, 12.4, 15.8, 15.2, 13.9, 14.8, 13.1, 14.5, 15.7, 12, 10.5];
const step = Math.PI * 2 / radii.length;
function sample(values, angle) {
  const turn = T.MathUtils.euclideanModulo(angle / step, values.length);
  const i = Math.floor(turn), t = turn - i;
  return T.MathUtils.lerp(values[i], values[(i+1)%values.length], t*t*(3-2*t));
}
export function keepInside(position) {
  const angle = Math.atan2(position.x,position.z);
  const limit = sample(radii,angle) - .85;
  const r = Math.hypot(position.x,position.z);
  if (r > limit) { position.x *= limit/r; position.z *= limit/r; }
}
function rim(angle, height, inset=0) {
  const radius = sample(radii,angle)-inset;
  return new T.Vector3(radius*Math.sin(angle),height,radius*Math.cos(angle));
}

export function treeEnclosure(world, mesh, branch, cue, chalk) {
  const plaster=new T.MeshStandardMaterial({color:0xffffff,side:T.DoubleSide});
  const bays=[];
  // All skins share their edge samples, including the floor and sloped roof.
  function strip(parent, material, lower, upper) {
    const xyz=[], indices=[];
    for(let i=0;i<=12;i++){
      xyz.push(...lower(i/12).toArray(),...upper(i/12).toArray());
      if(i){const n=i*2;indices.push(n-2,n,n-1,n-1,n,n+1);}
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute("position",new T.Float32BufferAttribute(xyz,3));
    geo.setIndex(indices);geo.computeVertexNormals();
    return mesh(geo,material,[0,0,0],parent);
  }
  function bead(group, points, radius, material) {
    const curve=new T.CatmullRomCurve3(points);
    mesh(new T.TubeGeometry(curve,Math.max(20,points.length*2),radius,7,false),material,[0,0,0],group);
  }
  for(let i=0;i<radii.length;i++){
    const angle=i*step, angleAt=t=>angle+(t-.5)*step;
    const edge=(t,y,inset=0)=>rim(angleAt(t),y,inset);
    const top=t=>sample(heights,angleAt(t));
    const wall=new T.Group(), roof=new T.Group();
    world.add(wall,roof);
    bays.push({wall,roof,center:rim(angle,0)});
    strip(world,plaster,()=>new T.Vector3(),t=>edge(t,0));
    strip(wall,plaster,t=>edge(t,-.025),t=>edge(t,top(t)));
    const shoulder=t=>edge(t,top(t)*.32+11.15).multiply(new T.Vector3(.48,1,.48));
    strip(roof,plaster,t=>edge(t,top(t)),shoulder);
    strip(roof,plaster,shoulder,()=>new T.Vector3(0,16.3,0));
    cue(7.5+i*.065,2.1,p=>{wall.scale.y=p;});
    cue(9.4,1.3,p=>{roof.scale.set(p,1,p);});
    const line=fn=>Array.from({length:13},(_,n)=>fn(n/12));
    bead(wall,line(t=>edge(t,.24,.1)),.11,chalk);
    bead(wall,line(t=>edge(t,top(t)-.12,.1)),.15,chalk);
    // Blind niches retain solid backing. The entrance has a paired pointed arch;
    // the rear alcoves get book ledges to continue the owner's reading motif.
    const entry=i===0, library=i===6 || i===7;
    const jamb=entry?2.45:1.75;
    const arch=t=>jamb+(entry?3.15:2.2)*Math.sin(Math.PI*t);
    const bayAngle=t=>angle+(t-.5)*step*(entry?.87:.72);
    const niche=(t,y,d)=>rim(bayAngle(t),y,d);
    strip(wall,plaster,t=>niche(t,.18,.09),t=>niche(t,arch(t),.09));
    bead(wall,[niche(0,.15,.19),...line(t=>niche(t,arch(t),.19)),niche(1,.15,.19)],entry?.18:.11,chalk);
    if(entry){
      for(const sign of [-1,1]){
        const pts=[[-.43,.2],[-.39,2.45],[-.22,4],[.05,4.75],[.29,5.25]]
          .map(([u,y])=>rim(angle+sign*u*step,y,.4));
        bead(wall,pts,.13,chalk);
      }
    }
    if(library){
      for(const y of [.8,1.65,2.5]){
        bead(wall,line(t=>niche(t,y,.26)),.085,chalk);
        for(let n=0;n<6;n++){
          const t=.14+n*.13;
          const book=mesh(new T.BoxGeometry(.21,.42+(n%3)*.06,.21),chalk,niche(t,y+.31,.27).toArray(),wall);
          book.rotation.y=bayAngle(t);book.rotation.z=(n%3-1)*.09;
        }
      }
    }
    // Alternate structural ribs are continuous with the roots and overhead boughs.
    if(i%2===0){
      const foot=rim(angle,0,.26), x=foot.x,z=foot.z;
      const h=heights[i];
      branch([[0,.95,0],[x*.25,.19,z*.16],[x*.64,.12,z*.55],[x,.38,z]],.42,.09,1.4,3);
      branch([[x,.38,z],[x*.96,h*.32,z*.96],[x*.98,h*.68,z*.98],[x,h-.15,z],
        [x*.48,h*.32+10.98,z*.48],[0,16.1,0]],.35,.095,4.45,5);
    }
  }
  for(const [index,start] of [[3,6.1],[6,5.1],[9,4.2],[0,8.5]]){
    const a=index*step;
    const rise=Math.min(3.6,heights[index]-.35-start);
    const p=rim(a,start+rise,.15), q=rim(a+.27,Math.min(start+rise+.8,sample(heights,a+.27)-.3),.15);
    const fork=[p.x*.59+.55,start+rise*.7,p.z*.59-.65];
    branch([[0,start,0],[p.x*.23,start+rise*.31,p.z*.23],fork,p.toArray()],.62,.12);
    branch([fork,[q.x*.82,start+rise*.94,q.z*.8],q.toArray()],.3,.07);
  }
  return position=>{
    const radial=Math.hypot(position.x,position.z);
    const inside=radial <= sample(radii,Math.atan2(position.x,position.z));
    for(const {wall,roof,center} of bays){
      const farSide=position.x*center.x+position.z*center.z<=center.lengthSq();
      wall.visible=wall.scale.y>0 && (inside || farSide);
      roof.visible=roof.scale.x>0 && position.y<16.3 && (inside || farSide);
    }
  };
}
