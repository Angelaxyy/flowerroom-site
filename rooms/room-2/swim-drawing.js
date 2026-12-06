import * as T from "three";

const v = (x,y,z) => new T.Vector3(x,y,z);
const smooth = T.MathUtils.smootherstep;
export const entranceDuration = 19;

export function loop(center, horizontal, vertical) {
  const points = Array.from({length:48}, (_,i) => {
    const angle = 2*Math.PI*i/48;
    return center.clone().addScaledVector(horizontal,Math.cos(angle)).addScaledVector(vertical,Math.sin(angle));
  });
  return new T.CatmullRomCurve3(points,true);
}

export function swimDrawing(world, white, fishes, routes) {
  const structures = [], rings = 128, sides = 10;
  const forward = v(-1,0,0), tangent = v(0,0,0);
  function structure(curve,radius,start,end,material) {
    const geometry=new T.TubeGeometry(curve,rings,radius,sides,curve.closed === true);
    const mesh=new T.Mesh(geometry,material);
    world.add(mesh);
    structures.push({mesh,start,end});
    return {curve,start,end};
  }
  const tracks=routes.map(({entry,lines,home})=>{
    const segments=[];
    let position=entry, time=0;
    function travel(to,end){
      const offset=to.clone().sub(position);
      const bend=position.clone().addScaledVector(offset,.5);
      bend.y+=.55;
      const curve=new T.CatmullRomCurve3([position,bend,to]);
      segments.push({curve,start:time,end});
      position=to; time=end;
    }
    for(const {curve,radius,start,end,material=white} of lines){
      travel(curve.getPointAt(0),start);
      segments.push(structure(curve,radius,start,end,material));
      position=curve.getPointAt(1); time=end;
    }
    travel(home,entranceDuration);
    return segments;
  });
  return function draw(time){
    for(const {mesh,start,end} of structures){
      const built=Math.floor(rings*T.MathUtils.clamp((time-start)/(end-start),0,1));
      mesh.visible=built>0;
      mesh.geometry.setDrawRange(0,built*sides*6);
    }
    tracks.forEach((segments,i)=>{
      const segment=segments.find(s=>time<=s.end) ?? segments.at(-1);
      const t=T.MathUtils.clamp((time-segment.start)/(segment.end-segment.start),0,1);
      const fish=fishes[i];
      segment.curve.getPointAt(t,fish.position);
      segment.curve.getTangentAt(t,tangent);
      fish.quaternion.setFromUnitVectors(forward,tangent);
      // Swim beside the work, leaving a visible gap from the stationary structure.
      const clearance=1-smooth(time,17.7,entranceDuration);
      fish.position.y+=.32*clearance;
      fish.position.z+=.48*clearance;
      fish.scale.setScalar(smooth(time,0,.7));
    });
  };
}


